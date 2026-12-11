// "כסף Kidlearn" - one shared wallet for every game.
//
// Include with <script src="../shared/kidlearn-wallet.js"></script> (path relative to the page).
// Works offline (localStorage) and syncs through KidLearn cloud saves when the kid is logged in
// (kidlearn-cloud.js is optional and may load before or after this file).
//
// API (window.KidLearnWallet):
//   balance()                     -> current balance (integer)
//   reward(amount, level, {reason, silent, play, flat}) -> THE way games pay. level = the grade the
//                                   content belongs to (a key of GRADES). Applies the grade formula
//                                   below, returns the coins actually paid.
//   rewardOnce(id, amount, level, opts) -> like reward, but each id pays only once ever (synced)
//   earn(amount, {reason, silent}) -> raw add with no rules: only refunds and money transfers
//   spend(amount)                 -> true and deducts if affordable, otherwise false
//   onChange(cb)                  -> cb(balance) now and after every change (also from other tabs / cloud)
//   migrateLegacy(gameId, amount) -> one-time import of a game's old private coins
//   REWARDS                       -> the price unit (city prices are built on it)
//
// Grade formula (reward):
//   content below the child's grade ........ 0 (no money at all)
//   content at the child's grade ........... amount
//   1 grade above ×1.5, 2+ grades above ×2. Never boosted: play income, and flat (a game with no
//   difficulty setting passes the top grade it is meant for, which is not harder content)
//   no grade known (no login, no grade cookie) -> 0, with a "choose a class" message
// Amounts (no daily cap: every game simply pays a small, sensible amount; money is meant to be hard):
//   a single correct answer ........ 1
//   finishing a round / level ...... 2-5, perfect round up to 8
//   play (city, zoo, coloring, series) pays less than learning
// Prices follow the same scale: a hint costs 2, a cheap item ~4-8 (a few minutes of answers),
// big items and themes 20-60.
(function () {
  const KEY = "kidlearn-wallet";
  const REWARDS = { answer: 1, smallSuccess: 1, round: 3, level: 4, perfect: 8, create: 2 };

  // Same keys as GRADES in kidlearn-cloud.js and the grade select on index.html.
  const GRADES = [
    "preschool", "kindergarten", "first", "second", "third", "fourth", "fifth",
    "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth",
  ];
  let state = { balance: 0, ops: 0, migrated: {}, once: {} };
  const listeners = [];
  let pushTimer = null;

  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || "{}");
      state = {
        balance: Math.max(0, Math.floor(+d.balance || 0)),
        ops: +d.ops || 0,
        migrated: d.migrated && typeof d.migrated === "object" ? d.migrated : {},
        once: d.once && typeof d.once === "object" ? d.once : {},
      };
    } catch (e) { /* storage unavailable: in-memory only */ }
  }

  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      if (window.KidLearn && KidLearn.currentUser && KidLearn.currentUser()) {
        KidLearn.pushLocalStorageKey(KEY).catch(() => {});
      }
    }, 600);
  }

  function notify() {
    updateBadge();
    listeners.forEach((cb) => { try { cb(state.balance); } catch (e) {} });
  }

  function balance() { return state.balance; }

  function earn(amount, opts) {
    amount = Math.floor(+amount || 0);
    if (amount <= 0) return state.balance;
    opts = opts || {};
    state.balance += amount;
    state.ops++;
    persist();
    notify();
    if (!opts.silent) toast("+" + amount + " 💰 כסף Kidlearn" + (opts.reason ? " · " + opts.reason : ""));
    return state.balance;
  }

  function childGrade() {
    const u = window.KidLearn && KidLearn.currentUser && KidLearn.currentUser();
    if (u && u.grade) return u.grade;
    const m = document.cookie.match(/(?:^|; )studentGrade=([^;]*)/);
    return m ? decodeURIComponent(m[1]) : null;
  }

  // 0 = below the child's grade (no money), 1 = at grade, up to 2 above it
  function gradeFactor(level, noBoost) {
    const c = GRADES.indexOf(childGrade()), l = GRADES.indexOf(level);
    if (c < 0 || l < 0) return 1;
    if (l < c) return 0;
    return noBoost ? 1 : Math.min(2, 1 + 0.5 * (l - c));
  }

  const noticeAt = {};
  // automatic income (silent) repeats its notice at most every 10 minutes, the rest every minute
  function notice(key, msg, silent) {
    if (Date.now() - (noticeAt[key] || 0) < (silent ? 600000 : 60000)) return;
    noticeAt[key] = Date.now();
    toast(msg);
  }

  function reward(amount, level, opts) {
    opts = opts || {};
    const play = !!opts.play;
    if (!childGrade()) {
      // no grade = we can't tell easy from hard, so no money until a class is chosen
      notice("nograde", "בחרו כיתה בדף הבית כדי להרוויח מטבעות 🪙", opts.silent);
      return 0;
    }
    const f = gradeFactor(level, play || opts.flat);
    if (f === 0) {
      notice("easy" + level, "זה קל מדי לכיתה שלך, אין כאן כסף. נסו רמה קשה יותר 💪", opts.silent);
      return 0;
    }
    const n = Math.floor((+amount || 0) * f);
    if (n <= 0) return 0;
    earn(n, opts);
    return n;
  }

  function rewardOnce(id, amount, level, opts) {
    if (state.once[id]) return 0;
    const n = reward(amount, level, opts);
    if (n > 0) { state.once[id] = 1; persist(); }
    return n;
  }

  function spend(amount) {
    amount = Math.floor(+amount || 0);
    if (amount < 0 || amount > state.balance) return false;
    state.balance -= amount;
    state.ops++;
    persist();
    notify();
    return true;
  }

  function onChange(cb) {
    listeners.push(cb);
    cb(state.balance);
  }

  // One-time import of coins a game used to keep for itself.
  function migrateLegacy(gameId, amount) {
    if (state.migrated[gameId]) return false;
    state.migrated[gameId] = true;
    amount = Math.floor(+amount || 0);
    if (amount > 0) state.balance += amount;
    state.ops++;
    persist();
    notify();
    return true;
  }

  // ---- UI: balance badge + toast -------------------------------------------------
  let badge, toastBox;

  function injectUI() {
    if (badge || !document.body) return;
    const style = document.createElement("style");
    style.textContent = `
      #klw-badge{position:fixed;bottom:14px;right:14px;z-index:9998;background:#fff8dc;color:#7a5200;
        border:2px solid #f2b705;border-radius:20px;padding:6px 12px;font:bold 14px sans-serif;
        box-shadow:0 2px 8px rgba(0,0,0,.25);direction:rtl;pointer-events:none}
      #klw-toast{position:fixed;top:16px;left:50%;transform:translateX(-50%) translateY(-80px);z-index:10001;
        background:#f2b705;color:#3b2a00;border-radius:22px;padding:8px 18px;font:bold 16px sans-serif;
        box-shadow:0 4px 14px rgba(0,0,0,.3);transition:transform .35s;pointer-events:none;direction:rtl}
      #klw-toast.show{transform:translateX(-50%) translateY(0)}
      @media print{#klw-badge,#klw-toast{display:none!important}}
    `;
    document.head.appendChild(style);
    badge = document.createElement("div");
    badge.id = "klw-badge";
    badge.title = "כסף Kidlearn";
    document.body.appendChild(badge);
    toastBox = document.createElement("div");
    toastBox.id = "klw-toast";
    document.body.appendChild(toastBox);
    updateBadge();
  }

  function updateBadge() {
    if (badge) badge.textContent = "💰 " + state.balance + " כסף Kidlearn";
  }

  let toastTimer;
  function toast(msg) {
    injectUI();
    if (!toastBox) return;
    toastBox.textContent = msg;
    toastBox.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastBox.classList.remove("show"), 1800);
  }

  // ---- cloud sync ----------------------------------------------------------------
  // The side with more recorded operations wins; if local is ahead we push it up.
  async function syncWithCloud() {
    try {
      const cloud = await KidLearn.loadData(KEY);
      const remote = cloud && typeof cloud.raw === "string" ? JSON.parse(cloud.raw) : null;
      if (remote && (+remote.ops || 0) > state.ops) {
        state = {
          balance: Math.max(0, Math.floor(+remote.balance || 0)),
          ops: +remote.ops || 0,
          migrated: Object.assign({}, remote.migrated || {}, state.migrated),
          once: Object.assign({}, remote.once || {}, state.once),
        };
        try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
        notify();
      } else {
        await KidLearn.pushLocalStorageKey(KEY);
      }
    } catch (e) { /* offline or not logged in: stay local */ }
  }

  function hookCloud() {
    let tries = 0;
    const t = setInterval(() => {
      if (window.KidLearn && KidLearn.onAuthChange) {
        clearInterval(t);
        KidLearn.onAuthChange((profile) => { if (profile) syncWithCloud(); });
      } else if (++tries > 40) {
        clearInterval(t);
      }
    }, 250);
  }

  // another tab changed the wallet
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    load();
    notify();
  });

  load();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", injectUI);
  else injectUI();
  hookCloud();

  window.KidLearnWallet = { balance, earn, reward, rewardOnce, gradeFactor, childGrade, GRADES, spend, onChange, migrateLegacy, toast, REWARDS };
})();
