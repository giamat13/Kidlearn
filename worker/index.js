// Kidlearn Worker: serves the static site (assets), sends family letters from <username>@kidlearn.giamat13.com
// through Resend (POST /api/send), and turns email replies to <username>+<messageId>@... into thread entries.
// No Firebase secret: the kid's own ID token proves who is sending, and a reply only touches fields that
// firestore.rules already lets anyone with the message id append to (the same thing reply.html does).
import PostalMime from "postal-mime";

const DOMAIN = "kidlearn.giamat13.com";
const PROJECT = "kidlearn-giamat13";
const API_KEY = "AIzaSyC-pAwK_rcpgVeG4WVmhPQ0r21tvS1RmAs"; // public web key, same as shared/kidlearn-firebase-config.js
const DOCS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const MESSAGE_ID = /^[A-Za-z0-9]{20}$/;

const str = (doc, f) => (doc.fields && doc.fields[f] && doc.fields[f].stringValue) || "";
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });

async function getDoc(path, idToken) {
  const res = await fetch(`${DOCS}/${path}?key=${API_KEY}`, { headers: idToken ? { authorization: `Bearer ${idToken}` } : {} });
  return res.ok ? res.json() : null;
}

function uidFromToken(token) {
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(part)).user_id || null;
  } catch (e) { return null; }
}

export function letterHtml(fromName, avatar, subject, link) {
  return `<div dir="rtl" style="font-family:Arial,sans-serif;font-size:16px;line-height:1.7;color:#333;max-width:480px;margin:0 auto">
<div style="background:linear-gradient(90deg,#FF6B9D,#FF8AB3);padding:16px;border-radius:12px 12px 0 0;text-align:center">
<span style="font-size:22px;color:#fff;font-weight:bold">💌 מכתב מ-${esc(avatar)} ${esc(fromName)}</span></div>
<div style="background:#FFF5F8;padding:20px;border-radius:0 0 12px 12px">
<p style="font-weight:bold;margin:0 0 20px 0">${esc(subject)}</p>
<div style="text-align:center"><a href="${esc(link)}" style="display:inline-block;padding:12px 24px;background:#FF6B9D;color:#fff;border-radius:8px;text-decoration:none;font-weight:bold">💌 לצפייה במכתב</a></div>
<p style="color:#777;font-size:13px;margin-top:20px;text-align:center">אפשר גם פשוט להשיב למייל הזה, והתשובה תגיע ישר ל-KidLearn.</p>
</div></div>`;
}

async function handleSend(request, env) {
  if (!env.RESEND_API_KEY) return json({ error: "not-configured" }, 503);
  const idToken = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
  const uid = uidFromToken(idToken);
  let body;
  try { body = await request.json(); } catch (e) { return json({ error: "bad-request" }, 400); }
  const { contactId, messageId } = body || {};
  if (!uid || !MESSAGE_ID.test(messageId || "") || !/^[A-Za-z0-9]{1,40}$/.test(contactId || "")) return json({ error: "bad-request" }, 400);

  // Firestore checks the token: these reads only work for the signed-in owner of the account
  const [user, contact] = await Promise.all([getDoc(`users/${uid}`, idToken), getDoc(`users/${uid}/contacts/${contactId}`, idToken)]);
  if (!user || !contact) return json({ error: "unauthorized" }, 401);
  const username = str(user, "username");
  const to = str(contact, "email");
  if (!/^[a-z0-9_]{3,20}$/.test(username) || !to.includes("@")) return json({ error: "bad-contact" }, 400);

  const fromName = (str(user, "displayName") || username).replace(/["<>\r\n]/g, "");
  const avatar = str(user, "avatarEmoji") || "🙂";
  const subject = `הודעה מ: ${fromName} ${String(body.subject || "הודעה חדשה").slice(0, 150)}`.replace(/[\r\n]/g, " ");
  const link = `https://${DOMAIN}/family-mail/reply.html?id=${messageId}`;
  // shortcut: no per-account daily cap, Resend's free quota (100/day) is the only limit; add a KV counter if abused
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: `${fromName} <${username}@${DOMAIN}>`,
      to: [to],
      reply_to: `${username}+${messageId}@${DOMAIN}`,
      subject,
      html: letterHtml(fromName, avatar, subject, link),
      text: `${subject}\n\nלצפייה במכתב: ${link}\nאפשר גם להשיב למייל הזה.`,
    }),
  });
  if (!res.ok) return json({ error: "send-failed", status: res.status }, 502);
  return json({ ok: true });
}

// Keeps only the new text of a reply: cuts the quoted letter that mail apps add below it
export function stripQuoted(text) {
  const lines = String(text || "").replace(/\r/g, "").split("\n");
  const out = [];
  for (const line of lines) {
    const t = line.trim();
    if (/^>/.test(t) || /^On .+wrote:$/i.test(t) || /^בתאריך .+/.test(t) && /כתב|נכתב/.test(t) || /^-{2,}\s*Original Message/i.test(t) || /^(From|מאת):\s/.test(t)) break;
    out.push(line);
  }
  return out.join("\n").trim().slice(0, 5000);
}

// Google OAuth token for the service account in the FIREBASE_SA secret (JSON key). Bypasses rules: only used
// to deliver fresh mail, after checking the sender is in the kid's contacts.
async function adminToken(env) {
  const sa = JSON.parse(env.FIREBASE_SA);
  const b64 = (o) => btoa(typeof o === "string" ? o : String.fromCharCode(...new Uint8Array(o))).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
  const now = Math.floor(Date.now() / 1000);
  const unsigned = b64(JSON.stringify({ alg: "RS256", typ: "JWT" })) + "." + b64(JSON.stringify({
    iss: sa.client_email, scope: "https://www.googleapis.com/auth/datastore", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }));
  const der = Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----|\s/g, "")), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const jwt = unsigned + "." + b64(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned)));
  const res = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: "grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=" + jwt });
  if (!res.ok) throw new Error("token failed: " + res.status);
  return (await res.json()).access_token;
}

function emailText(email) {
  return stripQuoted(email.text || (email.html || "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, ""));
}

// A new email (not a reply) to <username>@...: delivered only if the sender is one of the kid's contacts
async function handleFreshEmail(message, env, username) {
  if (!env.FIREBASE_SA) { message.setReject("To write to a KidLearn kid, reply to an email you received from them."); return; }
  const token = await adminToken(env);
  const auth = { authorization: `Bearer ${token}`, "content-type": "application/json" };
  const nameDoc = await getDoc(`usernames/${username.toLowerCase()}`, token);
  const uid = nameDoc && str(nameDoc, "uid");
  if (!uid) { message.setReject("No such KidLearn user."); return; }
  const email = await PostalMime.parse(message.raw);
  const senders = [String((email.from && email.from.address) || ""), String(message.from)].map((s) => s.toLowerCase()).filter(Boolean);
  const [contactsRes, user] = await Promise.all([fetch(`${DOCS}/users/${uid}/contacts?pageSize=300`, { headers: auth }).then((r) => r.json()), getDoc(`users/${uid}`, token)]);
  const contact = (contactsRes.documents || []).find((d) => senders.includes(str(d, "email").toLowerCase()));
  if (!contact || !user) { message.setReject("This KidLearn kid only gets mail from their contacts."); return; }
  const text = emailText(email) || String(email.subject || "").trim();
  if (!text) return;
  const now = new Date().toISOString();
  const s = (v) => ({ stringValue: v });
  const entry = { mapValue: { fields: { from: s("family"), text: s(text), at: { integerValue: String(Date.now()) }, via: s("email") } } };
  // Same shape as a kid's letter (shared/kidlearn-cloud.js), with the kid's part empty and the mail as the first reply
  const res = await fetch(`${DOCS}/messages`, { method: "POST", headers: auth, body: JSON.stringify({ fields: {
    fromUid: s(uid), fromName: s(str(user, "displayName") || username), fromUsername: s(str(user, "username")), fromAvatar: s(str(user, "avatarEmoji") || "🙂"),
    toName: s(str(contact, "name")), toEmail: s(str(contact, "email")), subject: s(String(email.subject || "מכתב חדש").slice(0, 200)), body: s(""),
    incoming: { booleanValue: true }, replied: { booleanValue: true }, replySeenByKid: { booleanValue: false },
    thread: { arrayValue: { values: [entry] } }, createdAt: { timestampValue: now }, repliedAt: { timestampValue: now } } }) });
  if (!res.ok) throw new Error("Firestore create failed: " + res.status + " " + (await res.text()).slice(0, 300));
}

async function handleEmail(message, env) {
  const [local, domain] = String(message.to).toLowerCase().split("@");
  if (domain === DOMAIN && /^[a-z0-9_]{3,20}$/.test(local)) return handleFreshEmail(message, env, local);
  const m = /^([a-z0-9_]{3,20})\+([a-z0-9]{20})$/i.exec(String(message.to).split("@")[0]);
  if (domain !== DOMAIN || !m) {
    message.setReject("To write to a KidLearn kid, reply to an email you received from them.");
    return;
  }
  const [, username, messageId] = m;
  const doc = await getDoc(`messages/${messageId}`);
  if (!doc || str(doc, "fromUsername").toLowerCase() !== username.toLowerCase()) {
    message.setReject("Unknown KidLearn letter.");
    return;
  }
  const email = await PostalMime.parse(message.raw);
  const sender = String((email.from && email.from.address) || message.from).toLowerCase();
  // Only the family member the letter was sent to may answer it
  if (sender !== str(doc, "toEmail").toLowerCase() && String(message.from).toLowerCase() !== str(doc, "toEmail").toLowerCase()) {
    message.setReject("Only the person this letter was sent to can reply.");
    return;
  }
  const text = emailText(email);
  if (!text) return;

  const name = `projects/${PROJECT}/databases/(default)/documents/messages/${messageId}`;
  const entry = { mapValue: { fields: { from: { stringValue: "family" }, text: { stringValue: text }, at: { integerValue: String(Date.now()) }, via: { stringValue: "email" } } } };
  const res = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents:commit?key=${API_KEY}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ writes: [{
      update: { name, fields: { replied: { booleanValue: true }, replySeenByKid: { booleanValue: false } } },
      updateMask: { fieldPaths: ["replied", "replySeenByKid"] },
      updateTransforms: [
        { fieldPath: "thread", appendMissingElements: { values: [entry] } },
        { fieldPath: "repliedAt", setToServerValue: "REQUEST_TIME" },
      ],
      currentDocument: { exists: true },
    }] }),
  });
  if (!res.ok) throw new Error("Firestore write failed: " + res.status + " " + (await res.text()).slice(0, 300));
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/send" && request.method === "POST") return handleSend(request, env);
    if (url.pathname.startsWith("/api/")) return json({ error: "not-found" }, 404);
    return env.ASSETS.fetch(request);
  },
  async email(message, env) {
    await handleEmail(message, env);
  },
};
