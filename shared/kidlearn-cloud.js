// KidLearn cloud account: username+password (no email required), cloud game saves,
// family contacts, and family email sending. Include after the firebase-*-compat.js
// CDN scripts and shared/kidlearn-firebase-config.js, then call KidLearn.init().
(function () {
  const AUTH_DOMAIN_SUFFIX = "@kidlearn.local";
  // Every kid gets <username>@MAIL_DOMAIN; replies go to <username>+<messageId>@MAIL_DOMAIN (worker/index.js)
  const MAIL_DOMAIN = "kidlearn.giamat13.com";

  function usernameToAuthEmail(username) {
    const clean = String(username || "").trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
    return clean + AUTH_DOMAIN_SUFFIX;
  }

  function isValidUsername(username) {
    return /^[a-z0-9_]{3,20}$/.test(String(username || "").trim().toLowerCase());
  }

  function isValidDisplayName(name) {
    const clean = String(name || "").trim();
    return clean.length >= 1 && clean.length <= 30;
  }

  // Same keys as "grade" in games.json and the grade select on index.html.
  // The rules in firestore.rules accept the same list.
  const GRADES = [
    "preschool", "kindergarten", "first", "second", "third", "fourth", "fifth",
    "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth",
  ];

  function isValidGrade(grade) {
    return GRADES.includes(grade);
  }

  let app, auth, db;
  let currentProfile = null; // { uid, username }
  const authListeners = [];

  function init(config) {
    config = config || window.KIDLEARN_FIREBASE_CONFIG;
    app = firebase.initializeApp(config);
    auth = firebase.auth();
    db = firebase.firestore();
    if (window.KIDLEARN_EMAILJS_CONFIG && window.emailjs) {
      window.emailjs.init(window.KIDLEARN_EMAILJS_CONFIG.publicKey);
    }
    auth.onAuthStateChanged(async (user) => {
      if (!user) {
        currentProfile = null;
        authListeners.forEach((cb) => cb(null));
        return;
      }
      const snap = await db.collection("users").doc(user.uid).get();
      const stored = snap.data() || {};
      // Signed in with Google for the first time: no profile yet. Counts as signed out until the
      // login page has asked for username, name and grade (completeGoogleProfile).
      if (!snap.exists && isGoogleUser(user)) {
        currentProfile = null;
        authListeners.forEach((cb) => cb(null));
        return;
      }
      mailReady = loadMailSettings(user.uid);
      currentProfile = {
        uid: user.uid,
        username: stored.username || (user.email || "").split("@")[0],
        avatarEmoji: stored.avatarEmoji || "🙂",
        displayName: stored.displayName || "",
        grade: stored.grade || null,
      };
      authListeners.forEach((cb) => cb(currentProfile));
      ensureUsernameIndex(user.uid, stored.username); // lets friends find this account (older accounts get it on login)
    });
  }

  function onAuthChange(cb) {
    authListeners.push(cb);
    if (currentProfile !== undefined) cb(currentProfile);
  }

  function currentUser() {
    return currentProfile;
  }

  async function signUp(username, password, displayName, grade) {
    if (!isValidUsername(username)) {
      throw new Error("שם משתמש חייב להיות 3-20 תווים באנגלית/מספרים בלבד");
    }
    if (!isValidDisplayName(displayName)) {
      throw new Error("צריך להזין שם (עד 30 תווים)");
    }
    if (!isValidGrade(grade)) {
      throw new Error("צריך לבחור כיתה");
    }
    const cred = await auth.createUserWithEmailAndPassword(usernameToAuthEmail(username), password);
    // A Google account may already own this username (Auth only knows password accounts by name)
    const taken = await db.collection("usernames").doc(username.trim().toLowerCase()).get().catch(() => null);
    if (taken && taken.exists && taken.data().uid !== cred.user.uid) {
      await cred.user.delete();
      throw new Error("שם המשתמש הזה כבר תפוס. נסו שם אחר.");
    }
    // name and grade are written in the same call as the username, so a new profile is never half-filled
    await db.collection("users").doc(cred.user.uid).set({
      username: username.trim().toLowerCase(),
      displayName: displayName.trim(),
      grade,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    });
    await ensureUsernameIndex(cred.user.uid, username.trim().toLowerCase());
    return cred.user.uid;
  }

  async function logIn(username, password) {
    await auth.signInWithEmailAndPassword(usernameToAuthEmail(username), password);
  }

  // ---- Google sign-in -------------------------------------------------------------
  const GMAIL_SCOPE = "https://www.googleapis.com/auth/gmail.send";

  function isGoogleUser(user) {
    return !!user && user.providerData.some((p) => p.providerId === "google.com");
  }

  // Returns { needsProfile: true } the first time, so the login page asks for username, name and grade
  async function signInWithGoogle() {
    const result = await auth.signInWithPopup(new firebase.auth.GoogleAuthProvider());
    const snap = await db.collection("users").doc(result.user.uid).get();
    return { needsProfile: !snap.exists };
  }

  async function completeGoogleProfile(username, displayName, grade) {
    if (!auth.currentUser) throw new Error("צריך להתחבר עם Google קודם");
    username = String(username || "").trim().toLowerCase();
    if (!isValidUsername(username)) throw new Error("שם משתמש חייב להיות 3-20 תווים באנגלית/מספרים בלבד");
    if (!isValidDisplayName(displayName)) throw new Error("צריך להזין שם (עד 30 תווים)");
    if (!isValidGrade(grade)) throw new Error("צריך לבחור כיתה");
    const uid = auth.currentUser.uid;
    // A password account owns the address username@kidlearn.local; a Google account claims the name in usernames/
    const taken = await db.collection("usernames").doc(username).get();
    if (taken.exists && taken.data().uid !== uid) throw new Error("שם המשתמש הזה כבר תפוס. נסו שם אחר.");
    const methods = await auth.fetchSignInMethodsForEmail(usernameToAuthEmail(username)).catch(() => []);
    if (methods.length) throw new Error("שם המשתמש הזה כבר תפוס. נסו שם אחר.");
    await db.collection("users").doc(uid).set({
      username, displayName: displayName.trim(), grade,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    });
    await ensureUsernameIndex(uid, username);
    await auth.currentUser.reload();
    // onAuthStateChanged does not fire again for the same user: publish the new profile here
    currentProfile = { uid, username, avatarEmoji: "🙂", displayName: displayName.trim(), grade };
    mailReady = loadMailSettings(uid);
    authListeners.forEach((cb) => cb(currentProfile));
  }

  // Lets a username+password account also sign in with Google from now on
  async function linkGoogle() {
    requireAuth();
    if (isGoogleUser(auth.currentUser)) return auth.currentUser.providerData.find((p) => p.providerId === "google.com").email;
    const result = await auth.currentUser.linkWithPopup(new firebase.auth.GoogleAuthProvider());
    return result.user.providerData.find((p) => p.providerId === "google.com").email;
  }

  function googleEmail() {
    const u = auth && auth.currentUser;
    const g = u && u.providerData.find((p) => p.providerId === "google.com");
    return g ? g.email : null;
  }

  // ---- The kid's own Gmail (optional) ---------------------------------------------
  // Stored in users/{uid}/saves/mail-settings = { gmail: "kid@gmail.com" | null }.
  // The Gmail access token lasts an hour and is kept for this tab only (sessionStorage).
  let mailSettings = {};
  let mailReady = Promise.resolve();
  const GMAIL_TOKEN_KEY = "kidlearn-gmail-token";

  async function loadMailSettings(uid) {
    try {
      const snap = await db.collection("users").doc(uid).collection("saves").doc("mail-settings").get();
      mailSettings = snap.data() || {};
    } catch (e) { mailSettings = {}; }
  }

  function kidEmailAddress() {
    return currentProfile && currentProfile.username ? currentProfile.username + "@" + MAIL_DOMAIN : null;
  }

  function connectedGmail() {
    return mailSettings.gmail || null;
  }

  function mailSettingsReady() {
    return mailReady;
  }

  function gmailProvider() {
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.addScope(GMAIL_SCOPE);
    if (mailSettings.gmail) provider.setCustomParameters({ login_hint: mailSettings.gmail });
    return provider;
  }

  // Needs a click (opens Google's window). Links Google to the account if it is not linked yet.
  async function requestGmailToken() {
    requireAuth();
    const result = isGoogleUser(auth.currentUser)
      ? await auth.currentUser.reauthenticateWithPopup(gmailProvider())
      : await auth.currentUser.linkWithPopup(gmailProvider());
    const token = result.credential && result.credential.accessToken;
    if (!token) throw new Error("לא קיבלנו הרשאה לשלוח מה-Gmail");
    sessionStorage.setItem(GMAIL_TOKEN_KEY, JSON.stringify({ token, exp: Date.now() + 50 * 60 * 1000 }));
    return { token, email: result.user.providerData.find((p) => p.providerId === "google.com").email };
  }

  async function connectGmail() {
    const { email } = await requestGmailToken();
    mailSettings = { gmail: email };
    await db.collection("users").doc(auth.currentUser.uid).collection("saves").doc("mail-settings").set(mailSettings);
    return email;
  }

  async function disconnectGmail() {
    requireAuth();
    mailSettings = { gmail: null };
    sessionStorage.removeItem(GMAIL_TOKEN_KEY);
    await db.collection("users").doc(auth.currentUser.uid).collection("saves").doc("mail-settings").set(mailSettings);
  }

  async function gmailToken() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(GMAIL_TOKEN_KEY) || "null");
      if (saved && saved.exp > Date.now()) return saved.token;
    } catch (e) { /* fall through to a new token */ }
    return (await requestGmailToken()).token;
  }

  function utf8Base64(s) {
    return btoa(unescape(encodeURIComponent(s)));
  }

  async function sendViaGmail(token, { to, toName, subject, html, replyTo }) {
    const raw = [
      `To: =?UTF-8?B?${utf8Base64(toName || "")}?= <${to}>`,
      `Reply-To: ${replyTo}`,
      `Subject: =?UTF-8?B?${utf8Base64(subject)}?=`,
      "MIME-Version: 1.0",
      "Content-Type: text/html; charset=UTF-8",
      "Content-Transfer-Encoding: base64",
      "",
      utf8Base64(html),
    ].join("\r\n");
    const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: { authorization: "Bearer " + token, "content-type": "application/json" },
      body: JSON.stringify({ raw: utf8Base64(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") }),
    });
    if (res.status === 401) sessionStorage.removeItem(GMAIL_TOKEN_KEY);
    if (!res.ok) throw new Error("השליחה מה-Gmail לא הצליחה. נסו שוב.");
  }

  function letterHtml(fromName, avatar, subject, link) {
    const e = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    return `<div dir="rtl" style="font-family:Arial,sans-serif;font-size:16px;line-height:1.7;color:#333;max-width:480px;margin:0 auto">` +
      `<div style="background:linear-gradient(90deg,#FF6B9D,#FF8AB3);padding:16px;border-radius:12px 12px 0 0;text-align:center">` +
      `<span style="font-size:22px;color:#fff;font-weight:bold">💌 מכתב מ-${e(avatar)} ${e(fromName)}</span></div>` +
      `<div style="background:#FFF5F8;padding:20px;border-radius:0 0 12px 12px"><p style="font-weight:bold;margin:0 0 20px 0">${e(subject)}</p>` +
      `<div style="text-align:center"><a href="${e(link)}" style="display:inline-block;padding:12px 24px;background:#FF6B9D;color:#fff;border-radius:8px;text-decoration:none;font-weight:bold">💌 לצפייה במכתב</a></div>` +
      `<p style="color:#777;font-size:13px;margin-top:20px;text-align:center">אפשר גם פשוט להשיב למייל הזה, והתשובה תגיע ישר ל-KidLearn.</p></div></div>`;
  }

  function logOut() {
    mailSettings = {};
    sessionStorage.removeItem(GMAIL_TOKEN_KEY);
    return auth.signOut();
  }

  // Recovery email is stored for future reference only; it is not yet wired to a
  // password-reset flow (would need its own emailing, same as sendFamilyMessage).
  async function linkEmail(email) {
    requireAuth();
    await db.collection("users").doc(auth.currentUser.uid).set({ recoveryEmail: email }, { merge: true });
  }

  // Per-game switches, stored per account in users/{uid}/gameSettings/{gameId} = { off: true | false }.
  // A game with no document keeps its default from games.json ("defaultOff").
  // Without an account the switches are kept on this device (localStorage), so they work for everyone.
  const LOCAL_GAMES_KEY = "kidlearn-games-off";

  function readLocalGamesOff() {
    try {
      return JSON.parse(localStorage.getItem(LOCAL_GAMES_KEY) || "{}") || {};
    } catch (e) {
      return {};
    }
  }

  function writeLocalGamesOff(off) {
    try {
      localStorage.setItem(LOCAL_GAMES_KEY, JSON.stringify(off));
    } catch (e) {
      // storage is blocked (private window): the switch works until the page is closed
    }
  }

  // Returns { gameId: true | false } for every game that was switched at least once.
  // A game that is not in the map keeps its default (games.json "defaultOff").
  async function getGamesOff() {
    if (!auth || !auth.currentUser) return readLocalGamesOff();
    const snap = await db.collection("users").doc(auth.currentUser.uid).collection("gameSettings").get();
    const off = {};
    snap.docs.forEach((d) => {
      off[d.id] = d.data().off === true;
    });
    return off;
  }

  async function setGameOff(gameId, off) {
    if (!/^[a-z0-9-]{1,60}$/.test(String(gameId || ""))) {
      throw new Error("מזהה משחק לא תקין");
    }
    if (!auth || !auth.currentUser) {
      const local = readLocalGamesOff();
      local[gameId] = off === true;
      writeLocalGamesOff(local);
      return off === true;
    }
    await db.collection("users").doc(auth.currentUser.uid).collection("gameSettings").doc(gameId)
      .set({ off: off === true });
    return off === true;
  }

  async function setAvatar(emoji) {
    requireAuth();
    await db.collection("users").doc(auth.currentUser.uid).set({ avatarEmoji: emoji }, { merge: true });
    if (currentProfile) currentProfile.avatarEmoji = emoji;
  }

  function requireAuth() {
    if (!auth.currentUser) throw new Error("צריך להתחבר קודם");
  }

  async function saveData(gameId, data) {
    requireAuth();
    await db.collection("users").doc(auth.currentUser.uid).collection("saves").doc(gameId)
      .set({ data, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
  }

  async function deleteData(gameId) {
    requireAuth();
    await db.collection("users").doc(auth.currentUser.uid).collection("saves").doc(gameId).delete();
  }

  async function loadData(gameId) {
    requireAuth();
    const snap = await db.collection("users").doc(auth.currentUser.uid).collection("saves").doc(gameId).get();
    return snap.exists ? snap.data().data : null;
  }

  const contacts = {
    async list() {
      requireAuth();
      const snap = await db.collection("users").doc(auth.currentUser.uid).collection("contacts").orderBy("createdAt").get();
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    },
    // `email` is a real email, or a KidLearn username (no "@") for a KidLearn friend.
    async add(name, email) {
      requireAuth();
      email = String(email || "").trim();
      if (!email.includes("@")) {
        email = email.toLowerCase();
        if (!isValidUsername(email)) throw new Error("שם משתמש KidLearn לא תקין (אותיות באנגלית ומספרים)");
        if (email === (currentProfile || {}).username) throw new Error("זה השם שלכם 🙂");
        const found = await db.collection("usernames").doc(email).get();
        if (!found.exists) throw new Error("לא מצאנו משתמש KidLearn בשם הזה");
      }
      const ref = await db.collection("users").doc(auth.currentUser.uid).collection("contacts").add({
        name, email, createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      });
      return ref.id;
    },
    // Merge extra fields onto a contact (e.g. { city, lat, lon } used by the weather game).
    async update(contactId, fields) {
      requireAuth();
      await db.collection("users").doc(auth.currentUser.uid).collection("contacts").doc(contactId).set(fields, { merge: true });
    },
    async remove(contactId) {
      requireAuth();
      await db.collection("users").doc(auth.currentUser.uid).collection("contacts").doc(contactId).delete();
    },
  };

  // From <username>@kidlearn.giamat13.com through the site's Worker (Resend). false = use the fallback.
  async function sendViaKidAddress(contactId, messageId, subject) {
    if (location.hostname !== MAIL_DOMAIN) return false;
    try {
      const res = await fetch("/api/send", {
        method: "POST",
        headers: { authorization: "Bearer " + (await auth.currentUser.getIdToken()), "content-type": "application/json" },
        body: JSON.stringify({ contactId, messageId, subject }),
      });
      return res.ok;
    } catch (e) { return false; }
  }

  // Sends through, in order: the kid's own Gmail (if connected), <username>@kidlearn.giamat13.com
  // (Worker + Resend, free quota), then EmailJS (needs shared/kidlearn-emailjs-config.js and its SDK).
  async function sendFamilyMessage(contactId, subject, body, bgTheme, imageData) {
    requireAuth();
    // Before any other wait: if the kid's Gmail token expired, Google's window must open while the click still counts
    const gmail = connectedGmail();
    const token = gmail ? await gmailToken() : null;

    const uid = auth.currentUser.uid;
    const contactSnap = await db.collection("users").doc(uid).collection("contacts").doc(contactId).get();
    if (!contactSnap.exists) throw new Error("איש הקשר לא נמצא");
    const contact = contactSnap.data();

    const userSnap = await db.collection("users").doc(uid).get();
    const fromUsername = (userSnap.data() || {}).username || "ילד/ה מ-KidLearn";
    const fromAvatar = (userSnap.data() || {}).avatarEmoji || "🙂";
    const fromName = (userSnap.data() || {}).displayName || fromUsername;

    // Send first, and only record the message in history if the email actually went out -
    // otherwise a bad contact address would still show up as "sent" even though nothing went out.
    const messageRef = db.collection("messages").doc();
    const replyLink = "https://" + MAIL_DOMAIN + "/family-mail/reply.html?id=" + messageRef.id;
    const replyTo = fromUsername + "+" + messageRef.id + "@" + MAIL_DOMAIN;
    // The email itself only carries the subject and a link - the body, avatar, background and image
    // are shown on reply.html. A reply to the email lands in the same thread (worker/index.js).
    const fullSubject = `הודעה מ: ${fromName} ${subject || "הודעה חדשה"}`;

    if (token) {
      await sendViaGmail(token, { to: contact.email, toName: contact.name, subject: fullSubject, html: letterHtml(fromName, fromAvatar, fullSubject, replyLink), replyTo });
    } else if (!(await sendViaKidAddress(contactId, messageRef.id, subject))) {
      // Fallback (Resend not set up, over its free daily quota, or not on the live site): EmailJS as before
      if (!window.emailjs || !window.KIDLEARN_EMAILJS_CONFIG) {
        throw new Error("EmailJS לא הוגדר - ראו shared/kidlearn-emailjs-config.js");
      }
      const { serviceId, templateId } = window.KIDLEARN_EMAILJS_CONFIG;
      await window.emailjs.send(serviceId, templateId, {
        to_email: contact.email,
        to_name: contact.name,
        from_username: fromUsername,
        from_avatar: fromAvatar,
        subject: `הודעה מ: ${fromUsername} ${subject || "הודעה חדשה"}`,
        reply_link: replyLink,
        reply_to: replyTo,
      });
    }

    await messageRef.set({
      fromUid: uid,
      fromUsername,
      fromAvatar,
      toName: contact.name,
      toEmail: contact.email,
      subject: subject || "הודעה חדשה מ-KidLearn",
      body,
      bgTheme: bgTheme || null,
      image: imageData || null,
      replied: false,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    });

    return { messageId: messageRef.id };
  }

  // ---- Friends inside KidLearn --------------------------------------------------
  // usernames/{username} = { uid } is the only public lookup (get by exact name, no listing).
  // A contact whose "email" has no "@" is a KidLearn username (see isKidLearnContact).
  // friendLetters/{id} are letters to such a contact; `amount` is KidLearn money that
  // the sender's wallet paid and the recipient's wallet receives when the letter is opened.
  const MAX_LETTER_BODY = 10000;

  async function ensureUsernameIndex(uid, username) {
    if (!db || !username) return;
    try {
      const ref = db.collection("usernames").doc(username);
      const snap = await ref.get();
      if (!snap.exists) await ref.set({ uid });
    } catch (e) { /* offline or rules not updated yet: friends just can't find this account */ }
  }

  function isKidLearnContact(contact) {
    return !!contact && !String(contact.email || "").includes("@");
  }

  // Letter to a KidLearn username. `amount` of KidLearn money is taken from this wallet now.
  async function sendFriendLetter(username, { subject, body, bgTheme, image, amount }) {
    requireAuth();
    const profile = currentProfile || {};
    const target = await db.collection("usernames").doc(String(username || "").trim().toLowerCase()).get();
    if (!target.exists) throw new Error("לא מצאנו משתמש KidLearn בשם הזה");
    const friendUid = target.data().uid;
    amount = Math.floor(+amount || 0);
    if (amount < 0) throw new Error("הסכום לא תקין");
    if (!body || body.length > MAX_LETTER_BODY) throw new Error("המכתב ריק או ארוך מדי");
    if (amount > 0 && !(window.KidLearnWallet && KidLearnWallet.spend(amount))) {
      throw new Error("אין לכם מספיק כסף Kidlearn");
    }
    try {
      const ref = await db.collection("friendLetters").add({
        fromUid: auth.currentUser.uid,
        toUid: friendUid,
        toUsername: String(username).trim().toLowerCase(),
        fromName: profile.displayName || profile.username || "",
        fromUsername: profile.username || "",
        fromAvatar: profile.avatarEmoji || "🙂",
        subject: subject || "הודעה חדשה",
        body,
        bgTheme: bgTheme || null,
        image: image || null,
        amount,
        read: false,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      });
      return { letterId: ref.id };
    } catch (e) {
      if (amount > 0) KidLearnWallet.earn(amount, { silent: true }); // the letter did not go out: give the money back
      throw e;
    }
  }

  async function listFriendLetters(direction) {
    requireAuth();
    const field = direction === "sent" ? "fromUid" : "toUid";
    const snap = await db.collection("friendLetters").where(field, "==", auth.currentUser.uid).get();
    const letters = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    letters.sort((a, b) => (b.createdAt ? b.createdAt.toMillis() : 0) - (a.createdAt ? a.createdAt.toMillis() : 0));
    return letters;
  }

  // Marks a received letter as read. The transaction makes sure the attached money is paid only once:
  // returns the amount to add to the wallet (0 if the letter was already opened).
  async function openFriendLetter(letterId) {
    requireAuth();
    const uid = auth.currentUser.uid;
    const ref = db.collection("friendLetters").doc(letterId);
    return db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const d = snap.data();
      if (!d || d.toUid !== uid || d.read) return 0;
      tx.update(ref, { read: true });
      return Math.max(0, Math.floor(+d.amount || 0));
    });
  }

  // ---- Debug code log: every use of a debug code is recorded in users/{uid}/debugLog ----
  // A copy is kept on this device too, so uses without an account (or offline) are not lost.
  const DEBUG_LOG_KEY = "kidlearn-debug-log";

  function readLocalDebugLog() {
    try {
      const list = JSON.parse(localStorage.getItem(DEBUG_LOG_KEY) || "[]");
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }

  // `amount` (optional integer): how much the code changed, e.g. +100 or -50 coins
  async function logDebugCode(code, amount) {
    code = String(code || "").trim().toUpperCase().slice(0, 60);
    if (!code) return;
    const hasAmount = Number.isInteger(amount);
    const local = readLocalDebugLog();
    local.push(hasAmount ? { code, amount, at: Date.now() } : { code, at: Date.now() });
    try { localStorage.setItem(DEBUG_LOG_KEY, JSON.stringify(local.slice(-100))); } catch (e) {}
    if (!auth || !auth.currentUser) return;
    try {
      const entry = { code, at: firebase.firestore.FieldValue.serverTimestamp() };
      if (hasAmount) entry.amount = amount;
      await db.collection("users").doc(auth.currentUser.uid).collection("debugLog").add(entry);
    } catch (e) { /* offline or rules not updated: the device copy stays */ }
  }

  // Newest first: [{ code, at (ms) }]. Signed in = the account's log, otherwise this device's log.
  async function listDebugLog() {
    if (!auth || !auth.currentUser) return readLocalDebugLog().reverse();
    const snap = await db.collection("users").doc(auth.currentUser.uid).collection("debugLog").get();
    const list = snap.docs.map((d) => {
      const x = d.data();
      return { code: x.code, amount: x.amount, at: x.at ? x.at.toMillis() : Date.now() };
    });
    list.sort((a, b) => b.at - a.at);
    return list;
  }

  // Generic localStorage<->cloud bridge so existing games can gain cloud saves
  // with two calls instead of a rewrite: pull once at startup, push after a local write.
  async function pullLocalStorageKey(key) {
    if (!auth.currentUser) return;
    const cloud = await loadData(key);
    if (cloud && typeof cloud.raw === "string") localStorage.setItem(key, cloud.raw);
  }

  async function pushLocalStorageKey(key) {
    if (!auth.currentUser) return;
    const raw = localStorage.getItem(key);
    if (raw != null) await saveData(key, { raw });
  }

  async function listSentMessages() {
    requireAuth();
    // Sorted client-side to avoid needing a composite Firestore index for this query.
    const snap = await db.collection("messages").where("fromUid", "==", auth.currentUser.uid).get();
    const messages = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    messages.sort((a, b) => (b.createdAt ? b.createdAt.toMillis() : 0) - (a.createdAt ? a.createdAt.toMillis() : 0));
    return messages;
  }

  async function getUnseenReplies() {
    const messages = await listSentMessages();
    return messages.filter((m) => m.replied && !m.replySeenByKid);
  }

  async function markReplySeen(messageId) {
    requireAuth();
    await db.collection("messages").doc(messageId).update({ replySeenByKid: true });
  }

  // Keeps localStorage keys in step with the account (games that save to localStorage).
  // Signed in: a cloud copy replaces a different local copy (returns true if anything changed);
  // with no cloud copy, the local copy is uploaded.
  async function syncKeys(keys) {
    if (!auth || !auth.currentUser) return false;
    let changed = false;
    for (const key of keys) {
      try {
        const cloud = await loadData(key);
        if (cloud && typeof cloud.raw === "string") {
          if (localStorage.getItem(key) !== cloud.raw) {
            localStorage.setItem(key, cloud.raw);
            changed = true;
          }
        } else {
          await pushLocalStorageKey(key);
        }
      } catch (e) { /* offline: the game keeps working on this device */ }
    }
    return changed;
  }

  // Call once after init(). On every sign-in the keys are synced, and the page reloads once
  // if the cloud brought new data, so the game reads it at startup.
  function watchKeys(keys) {
    onAuthChange(async (profile) => {
      if (!profile) return;
      if (await syncKeys(keys)) location.reload();
    });
  }

  // Upload one localStorage key after a write. Never throws (offline is fine).
  function backupKey(key) {
    return pushLocalStorageKey(key).catch(() => {});
  }

  window.KidLearn = {
    init, onAuthChange, currentUser, signUp, logIn, logOut, linkEmail,
    signInWithGoogle, completeGoogleProfile, linkGoogle, googleEmail,
    kidEmailAddress, connectedGmail, mailSettingsReady, connectGmail, disconnectGmail,
    saveData, loadData, deleteData, contacts, sendFamilyMessage, listSentMessages,
    logDebugCode, listDebugLog, isKidLearnContact, sendFriendLetter, listFriendLetters, openFriendLetter,
    getUnseenReplies, markReplySeen, setAvatar, getGamesOff, setGameOff,
    pullLocalStorageKey, pushLocalStorageKey, syncKeys, watchKeys, backupKey,
    _internal: { usernameToAuthEmail, isValidUsername, isValidDisplayName, isValidGrade },
  };
})();
