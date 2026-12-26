// מודל אטומים בתלת־ממד: כל אטום הוא "אצטדיון", ורמות האנרגיה הן המדרגות. אלקטרון (צהוב) עובר מהמתכת, מתחתיו מתגלה פלוס,
// והוא ממלא חור באל־מתכת. אחר כך היונים מתחברים. עובד לכל מתכת ואל־מתכת מהרשימה, גם כשצריך כמה אטומים (MgCl2, Al2O3).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const Study = window.KidLearnStudy, $ = i => document.getElementById(i), { PI, sin, cos, asin, min, max, hypot, abs, atan2 } = Math;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- היסודות: שם, פרוטונים, סידור אלקטרונים, צבע ----------
const EL = {
  Li: ['ליתיום', 3, [2, 1], '#cfc8bd'], Na: ['נתרן', 11, [2, 8, 1], '#c3c8cf'], K: ['אשלגן', 19, [2, 8, 8, 1], '#d6d3cc'], Mg: ['מגנזיום', 12, [2, 8, 2], '#aeb6c2'], Ca: ['סידן', 20, [2, 8, 8, 2], '#d9d2c0'], Al: ['אלומיניום', 13, [2, 8, 3], '#bcc6d3'],
  N: ['חנקן', 7, [2, 5], '#bcc6f2'], P: ['זרחן', 15, [2, 8, 5], '#f0b7a6'], O: ['חמצן', 8, [2, 6], '#f0dcae'], S: ['גופרית', 16, [2, 8, 6], '#f2e27a'], F: ['פלואור', 9, [2, 7], '#dcebb0'], Cl: ['כלור', 17, [2, 8, 7], '#b9d98c'],
  Ne: ['ניאון', 10, [2, 8], '#e3c4e6'], Ar: ['ארגון', 18, [2, 8, 8], '#c4e0e6'],
};
const METALS = ['Li', 'Na', 'K', 'Mg', 'Ca', 'Al'], NON = ['F', 'Cl', 'O', 'S', 'N', 'P', 'Ne', 'Ar'];
const name = e => EL[e][0], outer = e => EL[e][2].at(-1), metal = e => METALS.includes(e), noble = e => outer(e) === 8;
const swap = e => metal(e) ? outer(e) : 8 - outer(e); // כמה נותן, או כמה חסר לו
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const sup = n => `<sup>${abs(n) > 1 ? abs(n) : ''}${n > 0 ? '+' : '−'}</sup>`, ltr = h => `<bdi dir="ltr">${h}</bdi>`;
const formula = (m, x) => { const a = swap(m), b = swap(x), g = gcd(a, b), s = (e, k) => e + (k > 1 ? `<sub>${k}</sub>` : ''); return ltr(s(m, b / g) + s(x, a / g)); };

// ---------- במה ----------
const cv = $('gl'), R = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 10, 4000), ctl = new OrbitControls(cam, cv);
scene.background = new THREE.Color('#dfe7ee');
scene.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .55;
ctl.enableDamping = true; ctl.enablePan = false; ctl.maxPolarAngle = 1.35; ctl.minPolarAngle = .15;
const sun = new THREE.DirectionalLight('#fff4e2', 2.4); sun.position.set(-160, 380, 170); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .6;
const sc = sun.shadow.camera; sc.left = sc.bottom = -330; sc.right = sc.top = 330; sc.near = 50; sc.far = 900; scene.add(sun);
const floor = new THREE.Mesh(new THREE.CircleGeometry(2400, 64), new THREE.MeshStandardMaterial({ color: '#dfe7ee', roughness: 1, envMapIntensity: .6 })); floor.rotation.x = -PI / 2; floor.receiveShadow = true; scene.add(floor);
scene.fog = new THREE.Fog('#dfe7ee', 900, 2300);

const mats = {}, mat = (c, r = .52) => mats[c + r] ||= new THREE.MeshStandardMaterial({ color: c, roughness: r, side: THREE.DoubleSide });
function soft(p, b = .7) { const o = [p[0]]; for (let i = 1; i < p.length - 1; i++) { const [a, c, d] = [p[i - 1], p[i], p[i + 1]], q = (u, v) => { const l = hypot(u[0] - v[0], u[1] - v[1]), k = min(b, l / 2) / l; return [v[0] + (u[0] - v[0]) * k, v[1] + (u[1] - v[1]) * k]; }; const f = q(a, c), g = q(d, c); o.push([f[0] + (a[0] - f[0]) * .02, f[1] + (a[1] - f[1]) * .02], f, g, [g[0] + (d[0] - g[0]) * .02, g[1] + (d[1] - g[1]) * .02]); } o.push(p.at(-1)); return o; }
const lathe = (p, m, b, seg = 96) => { const x = new THREE.Mesh(new THREE.LatheGeometry(soft(p, b).map(q => new THREE.Vector2(max(q[0], 0), q[1])), seg), m); x.castShadow = x.receiveShadow = true; return x; };
const box = (w, h, d, m) => { const x = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); x.castShadow = true; return x; };
const RED = '#d8412f', BLUE = '#2f6fd6', GOLD = '#ffb81c', INK = '#1f2a44';
function ball(r, h, c) { const g = new THREE.Group(); g.add(lathe([[0, 0], [r, 0], [r, h], [0, h]], mat(c, .35), min(r, h) * .42, 40)); const s = box(r * 1.05, .9, r * .34, mat(c === GOLD ? INK : '#ffffff')); s.position.y = h + .25; g.add(s); return g; }
function plus() { const g = new THREE.Group(); for (const k of [0, 1]) { const b = box(12, 4.4, 3.8, mat(RED, .4)); b.rotation.y = k * PI / 2; b.position.y = 2.2; g.add(b); } return g; }
function sign(sym, z) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '800 118px Rubik,Arial'; x.fillText(sym, 128, 128); x.font = '700 66px Rubik,Arial'; x.fillText('+' + z, 128, 206); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(21, 21), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -PI / 2; return m; }

// ---------- אטום. links = [{a: הכיוון לשכן, n: כמה אלקטרונים עוברים ביניהם}] ----------
const DECK = 21, SHELF = 26, size = e => { const L = EL[e][2].length, ro = 12.4 + 9 * (L - 1); return { L, ro, dock: ro + 11, rim: ro + 21 }; };
const OFF = { 1: [0], 2: [-12, 12], 3: [-18.5, 0, 18.5] };
const reach = (e, n) => { const d = size(e).dock, y = OFF[n].at(-1); return Math.sqrt(d * d - y * y); };
class Atom {
  constructor(e, links) {
    Object.assign(this, { e, met: metal(e), g: new THREE.Group(), seats: [], gain: 0 }); const { L, ro, dock, rim } = size(e), g = this.g, z = EL[e][1], cfg = EL[e][2], M = mat(EL[e][3]), top = this.met ? DECK : SHELF;
    const h = i => 4 + (DECK - 4) * i / L, steps = []; for (let i = L - 1; i >= 1; i--) { const r = 12.4 + 9 * i; steps.push([r, h(i)], [r - 9, h(i)]); } steps.push([12.4, 4], [0, 4]);
    g.add(lathe(this.met ? [[0, 0], [rim, 0], [rim, DECK], [ro, DECK], ...steps] : [[0, 0], [ro + .6, 0], [ro + .6, DECK], [rim, DECK], [rim, SHELF], [ro, SHELF], ...steps], M));
    const nu = lathe([[0, 4], [11.4, 4], [11.4, 15], [0, 15]], mat(RED, .4), 2.6, 48); g.add(nu); const s = sign(e, z); s.position.y = 15.2; g.add(s); this.sign = s;
    for (let i = 0; i < L - 1; i++) for (let k = 0; k < cfg[i]; k++) { const a = k / cfg[i] * 2 * PI + (cfg[i] === 2 ? PI / 2 : PI / 8), b = ball(3.7, 3.2, BLUE); b.position.set(cos(a) * (16.9 + 9 * i), h(i + 1), -sin(a) * (16.9 + 9 * i)); g.add(b); }
    for (const l of links) for (const y of OFF[l.n]) { const x = reach(e, l.n), p = V(x * cos(l.a) - y * sin(l.a), top, -(x * sin(l.a) + y * cos(l.a))); this.seats.push({ atom: this, p, el: null }); }
    if (!links.length) for (let k = 0; k < (this.met ? outer(e) : 0); k++) { const a = (k - (outer(e) - 1) / 2) * .62; this.seats.push({ atom: this, p: V(dock * cos(a), top, -dock * sin(a)), el: null }); }
    const used = this.seats.map(s => s.p), rest = 8 - used.length; // שאר המקומות ברמה האחרונה: אצל מתכת הם ריקים, אצל אל־מתכת מלאים
    for (let k = 0; k < rest; k++) { let best = null, bd = -1; for (let i = 0; i < 180; i++) { const a = i / 90 * PI, p = V(dock * cos(a), top, -dock * sin(a)), d = min(...used.map(q => q.distanceTo(p)), 1e3); if (d > bd + 1e-6) { bd = d; best = p; } } used.push(best); const o = this.met ? hole(7, '#00000030', M) : ball(7.4, 4.6, BLUE); o.position.copy(best); g.add(o); }
    for (const q of this.seats) { const o = this.met ? plus() : hole(8, '#3a2320', M); o.position.copy(q.p); g.add(o); q.mark = o; }
  }
  get charge() { return this.met ? this.seats.filter(s => !s.el).length : this.seats.filter(s => s.el).length * -1; }
}
function hole(r, c) { const g = new THREE.Group(), d = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshStandardMaterial({ color: c.length > 7 ? '#000' : c, transparent: true, opacity: c.length > 7 ? .13 : .82, roughness: .9 })), e = new THREE.Mesh(new THREE.RingGeometry(r, r + 1.1, 40), new THREE.MeshStandardMaterial({ color: '#fff', transparent: true, opacity: .55, roughness: .8 })); for (const m of [d, e]) { m.rotation.x = -PI / 2; m.position.y = .12; m.receiveShadow = true; g.add(m); } return g; }

// ---------- סידור: כמה אטומים, איפה עומדים כשהם מחוברים, ולאן מתרחקים ----------
function plan(m, x) {
  const base = view.w < view.h ? PI / 2 : 0;
  if (noble(x)) { const d = size(m).rim + size(x).rim + 26; return [{ e: m, links: [], at: [-d / 2, 0], base }, { e: x, links: [], at: [d / 2, 0], base }].map(o => ({ ...o, on: turn(o.at, base), off: turn(o.at, base) })); }
  const a = swap(m), b = swap(x), D = n => reach(m, n) + reach(x, n), out = [], add = (e, links, p, away) => out.push({ e, links: links.map(l => ({ ...l, a: l.a + base })), on: turn(p, base), off: turn([p[0] * away[0], p[1] * away[0]].map((v, i) => v + away[1 + i]), base) });
  if (a === b) { const d = D(a), G = 26; add(m, [{ a: 0, n: a }], [-d / 2, 0], [1, -G, 0]); add(x, [{ a: PI, n: a }], [d / 2, 0], [1, G, 0]); }
  else if (a === 1 || b === 1) { const k = max(a, b), c = a > b ? m : x, s = a > b ? x : m, d = D(1), L = [], th = i => (k === 2 ? i * PI : PI / 2 + i * 2 * PI / 3); for (let i = 0; i < k; i++) L.push({ a: th(i), n: 1 }); add(c, L, [0, 0], [1, 0, 0]); L.forEach(l => add(s, [{ a: l.a + PI, n: 1 }], [d * cos(l.a), d * sin(l.a)], [1.5, 0, 0])); }
  else { const T = a === 3 ? m : x, W = a === 3 ? x : m, d2 = D(2), d1 = D(1), k = 1.42; // 2:3 בשרשרת: W=T-W-T=W
    add(W, [{ a: 0, n: 2 }], [-d1 - d2, 0], [k, 0, 0]); add(T, [{ a: PI, n: 2 }, { a: 0, n: 1 }], [-d1, 0], [k, 0, 0]); add(W, [{ a: PI, n: 1 }, { a: 0, n: 1 }], [0, 0], [k, 0, 0]); add(T, [{ a: PI, n: 1 }, { a: 0, n: 2 }], [d1, 0], [k, 0, 0]); add(W, [{ a: PI, n: 2 }], [d1 + d2, 0], [k, 0, 0]); }
  return out;
}
const turn = ([x, y], t) => V(x * cos(t) - y * sin(t), 0, -(x * sin(t) + y * cos(t)));

// ---------- מצב ----------
const view = { w: 1, h: 1, px: 0, py: 0 }; let CFG = null, atoms = [], elecs = [], anims = [], M = 'Na', X = 'Cl', phase = 'menu', G = new THREE.Group(), bag = [], held = null, asked = 0, slip = false, radius = 100;
scene.add(G);
const anim = (dur, f, end) => { anims.push({ t: 0, dur: CALM ? .01 : dur, f, end }); };
const ease = t => t * t * (3 - 2 * t);
function world(s, y = 0) { return s.p.clone().add(s.atom.g.position).add(V(0, y, 0)); }

function build(m, x) {
  layout(); M = m; X = x; anims = []; held = null; asked = 0; slip = false; ctl.enabled = true;
  G.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map) o.material.map.dispose(); }); scene.remove(G); G = new THREE.Group(); scene.add(G); $('labs').innerHTML = '';
  atoms = plan(m, x).map(o => { const a = new Atom(o.e, o.links); a.on = o.on; a.off = o.off; a.g.position.copy(o.off); G.add(a.g); a.lab = document.createElement('div'); a.lab.className = 'lab'; $('labs').append(a.lab); return a; });
  elecs = atoms.filter(a => a.met).flatMap(a => a.seats.map(s => { const g = ball(9, 7, GOLD); g.position.copy(world(s)); G.add(g); const e = { g, seat: s, home: s }; s.el = e; g.traverse(o => { o.userData.e = e; }); return e; }));
  radius = max(...atoms.map(a => a.off.length() + size(a.e).rim)); $('sm').value = m; $('sx').value = x;
  phase = 'move'; labels(); say(); look(true);
}
const left = () => elecs.filter(e => e.seat.atom.met).length, gaps = () => atoms.filter(a => !a.met).flatMap(a => a.seats).filter(s => !s.el);
function labels() {
  const know = CFG.opts.mode === 'show' || phase === 'done' || phase === 'joined' || phase === 'move' && left() && !noble(X);
  const seen = new Set();
  for (const a of atoms) { a.lab.hidden = phase === 'joined' && atoms.length > 2 && seen.has(a.e); seen.add(a.e); const c = a.charge, z = EL[a.e][1], n = z - c, ion = c && know; a.lab.className = 'lab' + (ion ? c > 0 ? ' pos' : ' neg' : '');
    a.lab.innerHTML = `<b>${name(a.e)} ${ltr(a.e + (ion ? sup(c) : ''))}</b><span>${ltr(`+${z} −${n} = ${c === 0 ? 0 : know ? (c > 0 ? '+' : '−') + abs(c) : '?'}`)}</span>`; a.lw = a.lab.offsetWidth; a.lh = a.lab.offsetHeight; }
}
const many = n => n === 1 ? 'אלקטרון אחד' : `${n} אלקטרונים`;
function say(extra) {
  const t = $('t'), y = $('y'), o = $('opts'), go = $('go'); o.innerHTML = ''; go.hidden = false; go.disabled = false;
  if (phase === 'move' && noble(X)) { t.textContent = `${name(M)} פוגש ${name(X)}`; y.textContent = extra || 'מנסים להעביר אלקטרון. גוררים את הצהוב אל האל־מתכת.'; go.textContent = 'לנסות להעביר'; }
  else if (phase === 'move') { const n = left(), all = elecs.length; t.textContent = n === all ? `${name(M)} נותן. ${name(X)} מקבל` : n > 1 ? `נשארו עוד ${n} אלקטרונים` : 'נשאר עוד אלקטרון אחד'; y.innerHTML = extra || (n === all ? `ל${name(M)} יש ${many(outer(M))} ברמה האחרונה. ל${name(X)} חסר${swap(X) > 1 ? 'ים ' + swap(X) : ' אחד'}. גוררים את האלקטרונים הצהובים אל החורים.` : 'מתחת לאלקטרון שיצא התגלה פלוס.'); go.textContent = 'להעביר אלקטרון'; }
  else if (phase === 'ask') { go.hidden = true;
    if (asked === 0) { t.textContent = 'מי עכשיו הפלוס?'; y.textContent = extra || ''; quiz([[M, name(M)], [X, name(X)]].sort(() => Math.random() - .5), M, `${name(M)} נתן אלקטרונים, אז נשארו בו יותר פרוטונים מאלקטרונים.`); }
    else if (asked === 1) { t.innerHTML = `מה המטען של ${name(M)}?`; y.textContent = extra || ''; quiz([1, 2, 3].map(k => [k, ltr(k > 1 ? k + '+' : '+')]), swap(M), `הוא נתן ${many(swap(M))}.`); }
    else { t.innerHTML = `ומה המטען של ${name(X)}?`; y.textContent = extra || ''; quiz([1, 2, 3].map(k => [k, ltr(k > 1 ? k + '−' : '−')]), swap(X), `כל אטום קיבל ${many(swap(X))}.`); } }
  else if (phase === 'done') { t.innerHTML = `${ltr(M + sup(swap(M)))} וגם ${ltr(X + sup(-swap(X)))}`; const c = atoms.filter(a => a.met).length, d = atoms.length - c; y.textContent = extra || (c === d ? 'פלוס ומינוס נמשכים. מחברים אותם.' : `כדי שהכול יתאזן צריך ${c} ${name(M)} ו־${d} ${name(X)}.`); go.textContent = 'לחבר'; }
  else { t.innerHTML = noble(X) ? 'שום דבר לא קורה' : formula(M, X); y.textContent = noble(X) ? `${name(X)} הוא גז אציל. הרמה האחרונה שלו מלאה, ואין מקום לעוד אלקטרון.` : M === 'Na' && X === 'Cl' ? 'מלח בישול. הפלוס של הנתרן נכנס מתחת לאלקטרון שהכלור קיבל.' : `תרכובת של ${name(M)} ו${name(X)}. הסכום של כל המטענים הוא 0.`; go.textContent = noble(X) ? 'זוג אחר' : 'להפריד'; }
  $('nx').hidden = noble(X) && phase === 'joined'; layout();
}
function quiz(o, right, why) { $('opts').innerHTML = o.map(([v, h]) => `<button type="button" data-v="${v}">${h}</button>`).join('');
  $('opts').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled || phase !== 'ask') return; if (b.dataset.v !== String(right)) { slip = true; b.className = 'no'; b.disabled = true; $('y').textContent = why; return; }
    b.className = 'ok'; $('opts').onclick = null; $('y').textContent = 'נכון. ' + why; const at = M + X; setTimeout(() => { if (phase !== 'ask' || M + X !== at) return; if (++asked > 2) finish(); else say(); }, 1100); }; }
function finish() { phase = 'done'; Study.mark('sci', 'atom-' + M + X, !slip); if (!slip && CFG.opts.mode === 'ask') Study.reward(CFG.mat, 1, 'אטומים שמתחברים'); labels(); say(); }

function put(e, s) { // האלקטרון עף למקום החדש
  const a = e.g.position.clone(), b = world(s); e.seat.el = null; e.seat = s; s.el = e; const h = max(30, a.distanceTo(b) * .22); e.fly = true;
  anim(.75, t => { const k = ease(t); e.g.position.lerpVectors(a, b, k); e.g.position.y += sin(k * PI) * h; }, () => { e.fly = false; if (s.mark && !s.atom.met) s.mark.visible = false; labels(); if (phase === 'move' && !left()) { if (CFG.opts.mode === 'ask') { phase = 'ask'; asked = 0; labels(); say(); } else finish(); } else say(); });
  labels();
}
function bounce(e) { const a = e.g.position.clone(), b = world(e.seat); e.fly = true; anim(.45, t => { e.g.position.lerpVectors(a, b, ease(t)); }, () => { e.fly = false; }); }
function reject(e) { const a = e.g.position.clone(), x = atoms.find(q => !q.met), b = world(e.seat), c = x.g.position.clone().lerp(b, .38).setY(52); e.fly = true;
  anim(.8, t => { e.g.position.lerpVectors(a, c, ease(t)); }, () => anim(.6, t => { e.g.position.lerpVectors(c, b, ease(t)); }, () => { e.fly = false; phase = 'joined'; Study.mark('sci', 'atom-' + M + X, true); labels(); say(); })); }
function send() { const e = elecs.find(q => q.seat.atom.met && !q.fly); if (!e) return; if (noble(X)) return reject(e); const g = gaps(), p = world(e.seat); if (g.length) put(e, g.sort((a, b) => world(a).distanceTo(p) - world(b).distanceTo(p))[0]); }
function join(on) { phase = 'busy'; $('go').disabled = true; const from = atoms.map(a => a.g.position.clone()), to = atoms.map(a => on ? a.on : a.off), s0 = span(!on, view.px, view.py), s1 = span(on, view.px, view.py); let zoom = 1; ctl.minDistance = 1; ctl.maxDistance = 1e5;
  anim(1.5, t => { const k = ease(t); atoms.forEach((a, i) => { a.g.position.lerpVectors(from[i], to[i], k); if (!a.met) a.g.position.y = sin(k * PI) * 34; }); elecs.forEach(e => e.g.position.copy(world(e.seat))); const z = 1 + (s1 / s0 - 1) * k; cam.position.sub(ctl.target).multiplyScalar(z / zoom).add(ctl.target); zoom = z; }, () => { phase = on ? 'joined' : 'done'; labels(); say(); look(); }); }
$('go').onclick = () => { if (phase === 'move') send(); else if (phase === 'done') join(true); else if (phase === 'joined') noble(X) ? next() : join(false); };
$('nx').onclick = () => next();

// ---------- גרירה ----------
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), plane = new THREE.Plane(V(0, 1, 0), -40), hit = V();
const aim = e => { const r = cv.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, cam); };
const under = e => { aim(e); const c = elecs.filter(q => q.seat.atom.met && !q.fly); const h = ray.intersectObjects(c.map(q => q.g), true)[0]; if (h) return h.object.userData.e;
  const r = cv.getBoundingClientRect(), near = c.map(q => { const p = q.g.position.clone().project(cam); return [hypot((p.x * .5 + .5) * r.width - e.clientX + r.left, (-p.y * .5 + .5) * r.height - e.clientY + r.top), q]; }).sort((a, b) => a[0] - b[0])[0]; return near && near[0] < 26 ? near[1] : null; };
cv.addEventListener('pointerdown', e => { if (phase !== 'move') return; const q = under(e); if (!q) return; held = q; ctl.enabled = false; cv.setPointerCapture(e.pointerId); cv.classList.add('drag'); }, true);
cv.addEventListener('pointermove', e => { if (!held) { if (phase === 'move' && e.pointerType === 'mouse') cv.classList.toggle('on', !!under(e)); return; } aim(e); if (ray.ray.intersectPlane(plane, hit)) held.g.position.copy(hit); });
const drop = e => { if (!held) return; const q = held; held = null; ctl.enabled = true; cv.classList.remove('drag'); const p = q.g.position, x = atoms.filter(a => !a.met).find(a => hypot(a.g.position.x - p.x, a.g.position.z - p.z) < size(a.e).rim + 16);
  if (!x) return bounce(q); if (noble(X)) return reject(q); const g = x.seats.filter(s => !s.el); if (g.length) return put(q, g.sort((a, b) => world(a).distanceTo(p) - world(b).distanceTo(p))[0]); bounce(q); say(`ב${name(x.e)} הזה הרמה כבר מלאה. מעבירים לאטום אחר.`); };
cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);

// ---------- מצלמה ----------
function layout() { const w = innerWidth, h = innerHeight; view.w = w; view.h = h; R.setPixelRatio(min(devicePixelRatio || 1, 2)); R.setSize(w, h, false); const b = $('panel').getBoundingClientRect(), wide = w >= 820, top = $('bar').getBoundingClientRect().bottom;
  view.top = top; view.panel = b; view.px = wide ? b.width + 20 : 0; view.py = wide ? 0 : b.height; if (wide && atoms.length > 2 && span(false, 0, b.height + 20) < span(false, view.px, 0)) { view.px = 0; view.py = b.height + 20; }
  cam.aspect = w / h; cam.setViewOffset(w, h, view.px / 2, (view.py - top) / 2, w, h); cam.updateProjectionMatrix(); }
function span(on, px, py) { const f = Math.tan(cam.fov * PI / 360), aw = (view.w - px - 16) / view.h, ah = (view.h - py - view.top - 70) / view.h; let bx = 0, bz = 0; for (const a of atoms) { const r = size(a.e).rim, p = on ? a.on : a.off; bx = max(bx, abs(p.x) + r); bz = max(bz, abs(p.z) + r); } return max(bx / (f * aw), (bz * .84 + 22) / (f * ah)) * 1.08; }
function look(reset) { layout(); const on = phase === 'joined', d = span(on, view.px, view.py); if (reset) { cam.position.set(0, d * .8, d * .6); ctl.target.set(0, 8, 0); } ctl.minDistance = d * .4; ctl.maxDistance = d * 2.2; ctl.update(); scene.fog.near = d * 2; scene.fog.far = d * 5; }
// תווית לכל אטום: מתחת, בצד או מעל, איפה שלא מכסים אטום אחר, תווית אחרת או את הכרטיס
const hitBox = (a, b) => max(0, min(a[2], b[2]) - max(a[0], b[0])) * max(0, min(a[3], b[3]) - max(a[1], b[1]));
function tags() {
  const scr = v => { v.project(cam); return [(v.x * .5 + .5) * view.w, (-v.y * .5 + .5) * view.h]; };
  const box = atoms.map(a => { const r = size(a.e).rim, p = a.g.position, e = [[r, 0], [-r, 0], [0, r], [0, -r]].map(([x, z]) => scr(tv.copy(p).add(V(x, z > 0 ? -8 : 6, z)))); return [min(...e.map(q => q[0])), min(...e.map(q => q[1])), max(...e.map(q => q[0])), max(...e.map(q => q[1]))]; });
  const used = [], b = view.panel, wall = [[b.left - 6, b.top - 6, view.w, view.h], [0, 0, view.w < 820 ? view.w : 560, view.top]];
  atoms.forEach((a, i) => { if (a.lab.hidden) return; const [l, t, r, d] = box[i], cx = (l + r) / 2, cy = (t + d) / 2, w = a.lw, h = a.lh, c = [[cx - w / 2, d + 5], [r + 5, cy - h / 2], [l - w - 5, cy - h / 2], [cx - w / 2, t - h - 5], [r - w * .3, d - h * .4], [l - w * .7, d - h * .4]];
    let best = 0, low = 1e9; c.forEach(([x, y], k) => { const q = [x, y, x + w, y + h]; let bad = k * 25 - (a.spot === k ? 60 : 0); box.forEach((o, n) => { bad += hitBox(q, [o[0] + 6, o[1] + 6, o[2] - 6, o[3] - 6]) * (n === i ? .6 : 1); }); for (const u of used) bad += hitBox(q, u) * 4; for (const u of wall) bad += hitBox(q, u) * 4; bad += (max(0, -x + 4) + max(0, x + w + 4 - view.w)) * h * 4; if (bad < low) { low = bad; best = k; } });
    a.spot = best; const [x, y] = c[best]; used.push([x - 3, y - 3, x + w + 3, y + h + 3]); const o = a.lp; if (!o || CALM) a.lp = [x, y]; else { o[0] += (x - o[0]) * .3; o[1] += (y - o[1]) * .3; }
    a.lab.style.transform = `translate(${a.lp[0]}px,${a.lp[1]}px)`; });
}
addEventListener('resize', () => { if (CFG && phase !== 'menu') { const was = view.w < view.h; view.w = innerWidth; view.h = innerHeight; if (was !== view.w < view.h && phase === 'move' && left() === elecs.length) build(M, X); else look(true); } });
const tv = V();
let last = 0;
function loop(now) { requestAnimationFrame(loop); const dt = min(.05, (now - last) / 1000 || 0); last = now; if (phase === 'menu') return; step(dt); }
function step(dt, quiet) {
  for (const a of [...anims]) { a.t = min(1, a.t + dt / a.dur); a.f(a.t); if (a.t >= 1) { anims.splice(anims.indexOf(a), 1); a.end && a.end(); } }
  const n = performance.now() / 1000; if (phase === 'move' && !held && !CALM) for (const e of elecs) if (e.seat.atom.met && !e.fly) e.g.position.y = DECK + 1.6 + 1.6 * sin(n * 3);
  ctl.update(); if (!quiet) R.render(scene, cam);
  if (!quiet) tags();
}

// ---------- בחירה ----------
const pairs = c => c.pick.m.flatMap(m => c.pick.x.map(x => m + '-' + x));
function next() { if (!bag.length) { bag = Study.shuffle(CFG.weak ? hard(CFG) : pairs(CFG)); if (bag.length > 1 && bag.at(-1) === M + '-' + X) bag.unshift(bag.pop()); } build(...bag.pop().split('-')); }
const hard = c => pairs(c).filter(p => Study.weak('sci', ['atom-' + p.replace('-', '')]).length);
function menu() {
  phase = 'menu'; $('labs').innerHTML = '';
  Study.setup({ game: 'atom-model', only: 'sci', title: 'אטומים שמתחברים', sub: 'מעבירים אלקטרון ביד, רואים מי נשאר פלוס, ומחברים. זה מודל של כימיה, אז כאן בוחרים יסודות: כל מתכת עם כל אל־מתכת.',
    topics: () => [{ id: 'm', label: 'מתכות', items: METALS.map(e => [e, name(e)]) }, { id: 'x', label: 'אל־מתכות', items: NON.map(e => [e, name(e)]) }],
    opts: [{ id: 'mode', label: 'איך לתרגל', values: [['ask', 'שישאל אותי'], ['show', 'רק להראות']], def: 'ask' }],
    count: c => { const n = pairs(c).length; return { n, err: n ? '' : 'צריך לפחות מתכת אחת ואל־מתכת אחת', label: k => k === 1 ? 'זוג אחד' : `${k} זוגות` }; },
    weakCount: c => hard(c).length,
    start: c => { CFG = c; bag = []; M = X = ''; if (c.pick.m.includes('Na') && c.pick.x.includes('Cl') && !Study.state('atom-model', 'sci')) { Study.state('atom-model', 'sci', { seen: 1 }); build('Na', 'Cl'); } else next(); } });
}
$('sm').innerHTML = METALS.map(e => `<option value="${e}">${name(e)}</option>`).join(''); $('sx').innerHTML = NON.map(e => `<option value="${e}">${name(e)}</option>`).join('');
$('sm').onchange = $('sx').onchange = () => build($('sm').value, $('sx').value); $('mn').onclick = menu;
$('load').remove(); menu();
if (location.hash === '#test') window.A = { build, step, send, join, get phase() { return phase; }, get atoms() { return atoms; }, get elecs() { return elecs; }, METALS, NON, noble, world, size, swap }; else requestAnimationFrame(loop);
