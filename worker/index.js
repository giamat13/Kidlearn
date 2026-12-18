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

async function handleEmail(message) {
  const [, domain] = String(message.to).toLowerCase().split("@");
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
  let text = email.text || (email.html || "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "");
  text = stripQuoted(text);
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
    await handleEmail(message);
  },
};
