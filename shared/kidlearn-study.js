// חומרי לימוד משותפים לכל משחקי הלימוד: "זיק והמגדל", "אתה המורה", "תיק חקירה", "שולחן ההרכבה", ומסך הבחירה גם של המעבדה והמודל.
//
//   KidLearnStudy.setup({ game, title, sub, fit, topics, opts, count, start })   מסך פתיחה: חומר, נושאים, התאמה אישית
//   KidLearnStudy.mark(matId, id, ok) / .weak(matId, ids)                       מה יושב ומה עוד לא, משותף לכל המשחקים
//   KidLearnStudy.state(game, matId [, value])                                   שמירה של משחק
//   KidLearnStudy.parse(text) / .toText(mat)                                     הפורמט שבו כותבים חומר
//
// חומר: { id, name, icon, qs:[{id,t,q,a,w:[],y}], things:[{n,t,s:[],u:[]}], parts:[{n,t,p:[]}] }
//   qs = שאלות (w תשובות שגויות, y הסבר). things = דברים וסימנים (u = לא ידוע). parts = דבר שמורכב מחלקים.
// הכול נשמר ב-localStorage ("kidlearn-study"), ובחשבון של הילד כשמחוברים (users/{uid}/saves/kidlearn-study).
(function () {
  const KEY = 'kidlearn-study', MAX_TEXT = 60000;
  const BASE = document.currentScript ? new URL('../', document.currentScript.src).href : '../';
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const rnd = n => Math.floor(Math.random() * n);
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const hash = s => { let h = 5381; for (const c of s) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
  const norm = s => String(s).toLowerCase().replace(/[֑-ׇ]/g, '').replace(/[\s.,;:!?"'״׳()\-־–—]+/g, ' ').trim();
  const isNum = s => /^[-−+]?\d+([.,]\d+)?$/.test(String(s).trim());

  // תרגיל בתוך עברית (56 : 7) חייב להישאר משמאל לימין
  const bidi = s => String(s).replace(/[\d(][\d.,()]*(?:\s*[×:+\-−÷*/=<>^]\s*[\d(][\d.,()]*)+|[−+-]\d[\d.,]*/g, m => '\u2066' + m.replace(/ /g, '\u00a0') + '\u2069');

  // ---------- שמירה ----------
  const blank = () => ({ v: 1, owner: null, mats: {}, prog: {}, set: {}, games: {} });
  let st = blank(), timer = null, onChange = null;
  function load() {
    try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && d.v === 1) st = Object.assign(blank(), d); } catch (e) { /* אין אחסון: עובדים בזיכרון */ }
  }
  function save(now) {
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* אחסון חסום או מלא */ }
    clearTimeout(timer);
    timer = setTimeout(push, now ? 0 : 900);
  }
  function push() {
    if (window.KidLearn && KidLearn.currentUser && KidLearn.currentUser()) KidLearn.pushLocalStorageKey(KEY).catch(() => {});
  }
  const sum = p => p[0] + p[1];
  function merge(remote) {
    for (const id in remote.mats || {}) if (!st.mats[id] || (remote.mats[id].at || 0) > (st.mats[id].at || 0)) st.mats[id] = remote.mats[id];
    for (const m in remote.prog || {}) { const mine = st.prog[m] = st.prog[m] || {}; for (const q in remote.prog[m]) if (!mine[q] || sum(remote.prog[m][q]) > sum(mine[q])) mine[q] = remote.prog[m][q]; }
    for (const g in remote.games || {}) if (!st.games[g] || (remote.games[g].at || 0) > (st.games[g].at || 0)) st.games[g] = remote.games[g];
    for (const g in remote.set || {}) if (!st.set[g]) st.set[g] = remote.set[g];
  }
  function hookCloud() {
    if (!(window.KidLearn && KidLearn.onAuthChange && window.firebase)) return;
    KidLearn.onAuthChange(async profile => {
      if (!profile) return;
      try {
        const cloud = await KidLearn.loadData(KEY), remote = cloud && typeof cloud.raw === 'string' ? JSON.parse(cloud.raw) : null;
        if (st.owner && st.owner !== profile.uid) st = blank(); // ילד אחר נכנס במחשב הזה: לא מערבבים חשבונות
        if (remote) merge(remote);
        st.owner = profile.uid;
        save(true);
        if (onChange) onChange();
      } catch (e) { /* אין רשת: נשארים מקומית */ }
    });
  }

  // ---------- כתיבה וקריאה של חומר ----------
  const clean = (s, n) => s.replace(/\s+/g, ' ').trim().slice(0, n);
  function parse(text) {
    const qs = [], things = [], parts = [], bad = [];
    let t = '';
    String(text).slice(0, MAX_TEXT).split(/\r?\n/).forEach((raw, i) => {
      const line = raw.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim();
      if (!line) return;
      if (line[0] === '#') { t = clean(line.replace(/^#+/, ''), 40); return; }
      let q, right;
      if (raw.includes('\t')) { const c = raw.split('\t').map(x => x.trim()).filter(Boolean); q = c[0]; right = c.slice(1).join(' / '); }
      else { const m = line.match(/^(.*?\S)\s+=\s+(.+)$/) || line.match(/^([^=]*[^=\s])=([^=].*)$/); if (m) { q = m[1]; right = m[2]; } }
      if (q && right) {
        let y = ''; const e = right.match(/^(.*?\S)\s+!\s+(.+)$/); if (e) { right = e[1]; y = clean(e[2], 240); }
        const o = right.split(/\s+[/|]\s+/).map(x => clean(x, 120)).filter(Boolean);
        q = clean(q, 220);
        if (!o.length) return bad.push([i + 1, line]);
        const p = o[0].split(/\s+\+\s+/).filter(Boolean);
        if (o.length === 1 && p.length > 1 && p.length <= 5 && !p.some(isNum)) parts.push({ n: q, t, p: p.map(x => clean(x, 40)) });
        else qs.push({ id: hash(q + '|' + o[0]), t, q, a: o[0], w: o.slice(1, 6).filter(x => norm(x) !== norm(o[0])), y });
        return;
      }
      const c = line.match(/^([^:]{1,60}?)\s*:\s*(.+)$/);
      if (c) {
        const s = c[2].split(/\s*[,،;]\s*/).map(x => clean(x, 80)).filter(Boolean);
        if (s.length) return things.push({ n: clean(c[1], 60), t, s: s.filter(x => !x.endsWith('?')), u: s.filter(x => x.endsWith('?')).map(x => x.slice(0, -1).trim()) });
      }
      bad.push([i + 1, line]);
    });
    const seen = new Set();
    return { qs: qs.filter(q => !seen.has(q.id) && seen.add(q.id)), things, parts, bad };
  }
  const autoQs = m => { // מ"דברים וסימנים" ומ"חלקים" יוצאות גם שאלות, כדי שאפשר יהיה לשחק בהן בכל משחק
    const out = [], own = {}, T = m.things || [];
    for (const x of T) for (const s of x.s) (own[s] = own[s] || []).push(x);
    const add = (t, q, a, w, y) => out.push({ id: hash(q + '|' + a), t, q, a, w, y: y || '' });
    for (const x of T) {
      for (const s of x.s) if (own[s].length === 1 && T.length > 2) add(x.t, `למי או למה זה מתאים: ${s}?`, x.n, shuffle(T.filter(o => o !== x && !(o.u || []).includes(s))).slice(0, 3).map(o => o.n), `${x.n}: ${s}`);
      const no = Object.keys(own).filter(s => !x.s.includes(s) && !(x.u || []).includes(s));
      if (no.length > 1) for (const s of x.s.filter(s => own[s].length > 1).slice(0, 3)) add(x.t, `מה נכון על ${x.n}?`, s, shuffle(no).slice(0, 3), `${x.n}: ${x.s.join(', ')}`);
    }
    const P = m.parts || [];
    if (P.length > 1) for (const x of P) add(x.t, `ממה מורכב: ${x.n}?`, x.p.join(' + '), shuffle(P.filter(o => o !== x)).slice(0, 3).map(o => o.p.join(' + ')), '');
    return out;
  };
  const toText = m => {
    const by = {}; const put = (t, l) => (by[t || ''] = by[t || ''] || []).push(l);
    for (const q of m.qs || []) put(q.t, `${q.q} = ${[q.a, ...(q.w || [])].join(' / ')}${q.y ? ' ! ' + q.y : ''}`);
    for (const p of m.parts || []) put(p.t, `${p.n} = ${p.p.join(' + ')}`);
    for (const x of m.things || []) put(x.t, `${x.n}: ${[...x.s, ...(x.u || []).map(u => u + '?')].join(', ')}`);
    return Object.keys(by).sort((a, b) => !!a - !!b).map(t => (t ? `# ${t}\n` : '') + by[t].join('\n')).join('\n\n');
  };

  // ---------- חומרים ----------
  const READY = () => (window.KIDLEARN_MATERIALS || []);
  const mine = () => Object.values(st.mats).filter(m => !m.del).sort((a, b) => b.at - a.at);
  const all = () => [...mine(), ...READY()];
  const get = id => all().find(m => m.id === id);
  function put(m) { m.id = m.id || 'm' + Date.now().toString(36) + rnd(1e6).toString(36); m.at = Date.now(); st.mats[m.id] = m; save(true); return m; }
  function remove(id) { if (st.mats[id]) { st.mats[id] = { id, del: 1, at: Date.now() }; delete st.prog[id]; save(true); } }
  const cache = new Map();
  function questions(m) { // כל השאלות של חומר, עם אלה שנוצרו מהסימנים
    if (!cache.has(m)) { const q = [...(m.qs || []), ...(m.noauto ? [] : autoQs(m))], s = new Set(); cache.set(m, q.filter(x => !s.has(x.id) && s.add(x.id))); }
    return cache.get(m);
  }
  function options(q, pool, n) { // תשובות שגויות: קודם מה שכתבו, ואז תשובות של שאלות דומות
    const out = [], used = new Set([norm(q.a)]), add = x => { const k = norm(x); if (out.length < n && k && !used.has(k)) { used.add(k); out.push(x); } };
    shuffle(q.w || []).forEach(add);
    if (out.length < n && isNum(q.a) && /^\d+$/.test(q.a)) { const v = +q.a; for (const d of shuffle([1, -1, 2, -2, 10, -10, 3, -3])) if (v + d > 0 && Math.abs(d) < Math.max(4, v / 2)) add(String(v + d)); }
    const like = x => (x.t === q.t ? 0 : 40) + Math.abs(x.a.length - q.a.length) + (isNum(x.a) === isNum(q.a) ? 0 : 60) + Math.random() * 8;
    if (out.length < n) pool.filter(x => x.id !== q.id && norm(x.q) !== norm(q.q)).map(x => [like(x), x.a]).sort((a, b) => a[0] - b[0]).forEach(x => add(x[1]));
    return out;
  }

  // ---------- מה יושב ----------
  const prog = id => st.prog[id] = st.prog[id] || {};
  function mark(matId, id, ok) { const p = prog(matId), r = p[id] = p[id] || [0, 0, 0]; if (ok) { r[0]++; r[2]++; } else { r[1]++; r[2] = 0; } save(); }
  const weak = (matId, ids) => ids.filter(i => { const r = prog(matId)[i]; return r && r[1] && r[2] < 2; });
  function state(game, matId, val) {
    const k = game + '|' + matId;
    if (val === undefined) return st.games[k] ? st.games[k].d : null;
    if (val === null) delete st.games[k]; else st.games[k] = { at: Date.now(), d: val };
    save();
  }
  // מטבעות: חומר מוכן לפי הכיתה שלו. חומר שהילד כתב בעצמו שווה כמו משחק (בלי בונוס)
  function reward(m, amount, reason) {
    if (!window.KidLearnWallet) return;
    const own = !!st.mats[m.id], g = own ? KidLearnWallet.childGrade() || 'first' : m.grade;
    KidLearnWallet.reward(own ? Math.min(2, amount) : amount, g, { reason, play: own, flat: true });
  }

  // ---------- מסך הפתיחה ----------
  function setup(o) {
    const root = document.createElement('div');
    root.className = 'kst'; root.dir = 'rtl';
    document.body.append(root); document.body.classList.add('kst-open');
    const s = Object.assign({ mat: null, topics: {}, opts: {}, weak: false }, st.set[o.game]);
    const q0 = new URLSearchParams(location.search).get('material'); if (q0 && get(q0)) s.mat = q0;
    const why = m => o.fit ? o.fit(m) : '';
    const list = () => o.only ? READY().filter(m => m.id === o.only) : all();
    let m, cfg;
    const chosen = groups => Object.fromEntries(groups.map(g => { const off = (s.topics[m.id] || {})[g.id] || []; return [g.id, g.items.map(x => x[0]).filter(x => !off.includes(x))]; }));
    function draw() {
      const L = list(); m = L.find(x => x.id === s.mat && !why(x)) || L.find(x => !why(x)) || L[0];
      const groups = o.topics ? o.topics(m).filter(g => g.items.length > 1) : [];
      const pick = chosen(groups), opts = {}, O = (o.opts || []).filter(p => !p.when || p.when(m)); for (const p of o.opts || []) opts[p.id] = p.values.some(v => v[0] === s.opts[p.id]) ? s.opts[p.id] : p.def;
      cfg = { mat: m, pick, opts, weak: s.weak };
      const c = o.count(cfg), wk = o.weakCount ? o.weakCount(cfg) : 0; if (!wk) cfg.weak = false;
      const n = cfg.weak ? wk : c.n, err = c.err || '';
      root.innerHTML = `<div class="kst-in"><header><a class="kst-back" href="${BASE}index.html" data-gamepad-back>← חזרה ל-KidLearn</a><span class="kst-user"></span></header>
        <h1>${o.title}</h1><p class="kst-sub">${o.sub}</p>
        ${o.only ? '' : `<h2>איזה חומר?</h2><div class="kst-mats">${L.map(x => { const no = why(x), my = !!st.mats[x.id]; return `<div class="kst-mat${x.id === m.id ? ' on' : ''}${no ? ' no' : ''}"><button type="button" data-mat="${x.id}" ${no ? 'disabled' : ''} aria-pressed="${x.id === m.id}"><i>${esc(x.icon || '📘')}</i><b>${esc(x.name)}</b><small>${no || esc(x.about || about(x))}</small></button>${my ? `<a href="${BASE}study-material/index.html?id=${x.id}&back=${o.game}">עריכה</a>` : ''}</div>`; }).join('')}
          <div class="kst-mat new"><a class="kst-new" href="${BASE}study-material/index.html?back=${o.game}"><i>＋</i><b>חומר חדש</b><small>כותבים, מדביקים או מבקשים מ-Claude</small></a></div></div>`}
        ${groups.map(g => `<h2>${g.label}<button type="button" class="kst-all" data-all="${g.id}">${pick[g.id].length === g.items.length ? 'לנקות' : 'הכול'}</button></h2><div class="kst-chips${g.big ? ' big' : ''}">${g.items.map(([id, label]) => `<button type="button" data-g="${g.id}" data-t="${esc(id)}" aria-pressed="${pick[g.id].includes(id)}">${esc(label || 'בלי נושא')}</button>`).join('')}</div>`).join('')}
        ${O.length || wk ? `<h2>מותאם לכם</h2><div class="kst-opts">${O.map(p => `<fieldset><legend>${p.label}</legend><div class="kst-seg">${p.values.map(([v, l]) => `<button type="button" data-o="${p.id}" data-v="${v}" aria-pressed="${opts[p.id] === v}">${l}</button>`).join('')}</div></fieldset>`).join('')}
          ${wk ? `<fieldset><legend>מה לתרגל</legend><div class="kst-seg"><button type="button" data-w="0" aria-pressed="${!cfg.weak}">הכול</button><button type="button" data-w="1" aria-pressed="${cfg.weak}">רק מה שקשה לי (${wk})</button></div></fieldset>` : ''}</div>` : ''}
        <div class="kst-go"><button type="button" id="kst-start" ${err ? 'disabled' : ''}>${o.go || 'מתחילים'}</button><span>${err || c.label(n)}</span>${o.resume && o.resume(cfg) ? `<button type="button" id="kst-res">${o.resume(cfg)}</button>` : ''}</div></div>`;
      const u = window.KidLearn && KidLearn.currentUser && KidLearn.currentUser(), el = root.querySelector('.kst-user');
      if (u) el.textContent = `נשמר בחשבון של ${u.displayName || u.username}`;
      else if (window.firebase) { const a = document.createElement('a'); a.href = `${BASE}login/index.html?next=${encodeURIComponent(location.href)}`; a.textContent = 'התחברות, כדי שהכול יישמר'; el.append(a); }
    }
    const keep = () => { st.set[o.game] = s; save(); };
    function go(resume) { s.mat = m.id; keep(); root.remove(); document.body.classList.remove('kst-open'); onChange = null; scrollTo(0, 0); o.start(cfg, resume); }
    root.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset, top = root.scrollTop; let sel = '';
      if (b.id === 'kst-start') return go(false);
      if (b.id === 'kst-res') return go(true);
      if (d.mat) { s.mat = d.mat; s.weak = false; sel = `[data-mat="${d.mat}"]`; }
      else if (d.g || d.all) {
        const T = s.topics[m.id] = s.topics[m.id] || {}, id = d.g || d.all, g = o.topics(m).find(x => x.id === id), off = T[id] || [];
        if (d.all) T[id] = off.length ? [] : g.items.map(x => x[0]); else T[id] = off.includes(d.t) ? off.filter(x => x !== d.t) : [...off, d.t];
        sel = d.all ? `[data-all="${id}"]` : `[data-g="${id}"][data-t="${CSS.escape(d.t)}"]`;
      } else if (d.o) { const p = o.opts.find(x => x.id === d.o); s.opts[d.o] = p.values.find(v => String(v[0]) === d.v)[0]; sel = `[data-o="${d.o}"][data-v="${d.v}"]`; }
      else if (d.w) { s.weak = d.w === '1'; sel = `[data-w="${d.w}"]`; }
      keep(); draw(); root.scrollTop = top; const f = sel && root.querySelector(sel); if (f) f.focus({ preventScroll: true });
    };
    onChange = () => { const x = st.set[o.game]; if (x && !s.mat) Object.assign(s, x); draw(); };
    draw();
  }
  const about = m => { const q = questions(m).length, t = (m.things || []).length; return [q ? `${q} שאלות` : '', t ? `${t} דברים` : ''].filter(Boolean).join(' · ') || 'ריק'; };
  // קבוצת נושאים רגילה, לכל חומר שיש בו שאלות
  const topicGroup = (rows, label) => { const seen = [...new Set(rows.map(r => r.t || ''))]; return [{ id: 't', label: label || 'אילו נושאים?', items: seen.map(t => [t, t]) }]; };

  load();
  window.addEventListener('storage', e => { if (e.key === KEY) { load(); if (onChange) onChange(); } });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hookCloud); else hookCloud();
  window.KidLearnStudy = { all, mine, get, put, remove, parse, toText, questions, options, mark, weak, state, reward, setup, topicGroup, about, esc, shuffle, norm, isNum, rnd, hash, bidi, MAX_TEXT, isMine: id => !!st.mats[id] };
})();
