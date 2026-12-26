(function () {
const $ = i => document.getElementById(i), Study = KidLearnStudy;
let st, c, sel, phase = 'ask', opened, cross, pick, mode, drag = null, ptr = '', finished = false, MAT = null, sci = true;
const save = () => Study.state('detective-case', MAT.id, { ...st, used: st.used.slice(-8), finished });
const total = () => NOW.keys.length, done = () => NOW.keys.filter(k => closed(st.sk[k])).length;
const who = k => sci ? EL[k] : NOW.sus.find(e => e.id === k);

// ציורים קטנים לדו"ח
const dots = (cx, cy, r, k, a0 = -90) => [...Array(k)].map((_, i) => { const a = (a0 + i * 360 / k) * Math.PI / 180; return `<circle cx="${cx + r * Math.cos(a)}" cy="${cy + r * Math.sin(a)}" r="6" fill="#1757a6"/>`; }).join('');
const nuc = (x, y, r = 9) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#b8161b"/>`;
const svg = (w, h, b) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${b}</svg>`;
const ART = {
  levels: v => svg(200, 200, [...Array(v.k)].map((_, i) => `<circle cx="100" cy="100" r="${20 + (i + 1) * 76 / v.k}" fill="none" stroke="#1d1b18" stroke-width="2.5"/>`).join('') + nuc(100, 100, 10)),
  valence: v => svg(200, 200, `<circle cx="100" cy="100" r="86" fill="none" stroke="#1d1b18" stroke-width="2.5"/><circle cx="100" cy="100" r="52" fill="#d5dedb"/><text x="100" y="116" text-anchor="middle" font-size="46" font-weight="700" fill="#56686e">?</text>` + dots(100, 100, 86, v.k)),
  charge: v => { const n = Math.abs(v.k), out = v.k > 0; return svg(300, 130, `<circle cx="80" cy="65" r="46" fill="#d5dedb" stroke="#1d1b18" stroke-width="2.5"/><text x="80" y="81" text-anchor="middle" font-size="42" font-weight="700" fill="#56686e">?</text>` + [...Array(n)].map((_, i) => { const y = 65 + (i - (n - 1) / 2) * 34; return `<circle cx="256" cy="${y}" r="13" fill="#1757a6"/><path d="M250 ${y}h12" stroke="#fff" stroke-width="3"/><path d="${out ? `M140 ${y}H228m-12-8l13 8-13 8` : `M232 ${y}H142m12-8l-13 8 13 8`}" fill="none" stroke="#1d1b18" stroke-width="3"/>`; }).join('')); },
  plus: () => ART.pair('Cl', '+', '−'), minus: () => ART.pair('Na', '−', '+'),
  pair: (s, a, b) => svg(300, 130, `<circle cx="96" cy="65" r="46" fill="#d5dedb" stroke="#1d1b18" stroke-width="2.5"/><text x="96" y="80" text-anchor="middle" font-size="42" font-weight="700" fill="#56686e">?</text><circle cx="196" cy="65" r="46" fill="#fff" stroke="#1d1b18" stroke-width="2.5"/><text x="196" y="78" text-anchor="middle" font-size="36" font-weight="700" font-family="Frank Ruhl Libre,serif">${s}</text><text x="136" y="34" font-size="32" font-weight="700" fill="#b8161b" text-anchor="middle">${a}</text><text x="244" y="34" font-size="32" font-weight="700" fill="#b8161b" text-anchor="middle">${b}</text>`),
  charge2: () => '',
  pairs: () => svg(300, 130, [[50, 40], [160, 84], [226, 28]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="19" fill="#2f5d62"/><circle cx="${x + 31}" cy="${y + 8}" r="19" fill="#2f5d62"/>`).join('')),
  singles: () => svg(300, 130, [[45, 36], [118, 92], [170, 30], [238, 84]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="19" fill="#2f5d62"/>`).join('')),
  compound: () => svg(300, 130, [0, 1, 2, 3, 4, 5, 6, 7].map(i => `<circle cx="${84 + (i % 4) * 44}" cy="${42 + (i >> 2) * 44}" r="${(i + (i >> 2)) % 2 ? 23 : 17}" fill="${(i + (i >> 2)) % 2 ? '#8fb39a' : '#2f5d62'}"/>`).join('')),
};
const big = v => v.img ? `<div class="paper pin photo" id="cur"><img src="${v.img}.jpg" alt=""><p>${v.text}</p></div>` : `<div class="paper pin photo lab" id="cur"><p>${v.text}</p>${v.art ? ART[v.art](v) : ''}</div>`;
const small = (v, extra = '', cls = '', tag = 'div', at = '') => `<${tag} class="paper pin ev ${v.img ? '' : 'note'} ${cls}" ${at}>${v.img ? `<img src="${v.img}.jpg" alt="">` : ''}<span class="t">${v.text}</span>${extra}</${tag}>`;
const face = e => !sci ? `<span class="h own">${e.name}</span>` : `<span class="n">${e.n}</span><span class="s">${e.s}</span><span class="h">${e.name}</span>`;
const cellsHTML = tag => {
  if (!sci) { const by = {}; NOW.sus.forEach(e => (by[e.t] = by[e.t] || []).push(e)); const T = Object.keys(by);
    return T.map(t => `${T.length > 1 && t ? `<h3 class="grp">${Study.esc(t)}</h3>` : ''}<div class="mine">${by[t].map(e => `<${tag} class="cell own" data-e="${e.id}">${e.name}</${tag}>`).join('')}</div>`).join(''); }
  let h = '<span></span>' + [1, 2, 0, -1, 3, 4, 5, 6, 7, 8].map(k => k > 0 ? `<span class="num" data-col="${k}">${k}</span>` : '<span></span>').join('');
  const cell = e => `<${tag} class="cell" data-e="${e.id}" aria-label="${e.name}"><i>${e.n}</i><b>${e.s}</b><u>${e.name}</u></${tag}>`;
  const mid = { 4: ['Fe', 'Cu'], 6: ['Au', 'Hg'] };
  for (let r = 1; r <= 7; r++) { h += `<span class="num" data-row="${r}">${r}</span>`; for (const k of [1, 2, 0, -1, 3, 4, 5, 6, 7, 8]) { if (k < 1) { h += r === 3 && NOW.sus.includes(EL.Fe) ? (k ? '' : '<span class="other">מתכות נוספות</span>') : mid[r] && NOW.sus.includes(EL[mid[r][-k]]) ? cell(EL[mid[r][-k]]) : '<span></span>'; continue; } const e = NOW.sus.find(e => e.row === r && e.col === k); h += e ? cell(e) : '<span></span>'; } }
  return `<div class="grid">${h}</div>`;
};

function start() {
  document.body.classList.remove('kst-money');
  if (!finished && done() === total()) { finished = true; save(); return end(); }
  c = nextCase(st); if (!c) return menu(); clear();
}
function clear() { sel = new Set(); phase = 'ask'; opened = 1; cross = {}; pick = null; mode = 'x'; drag = null; draw(); scrollTo(0, 0); }
function reset() { st = fresh(); finished = false; save(); start(); }
function finish(good) { st.n++; st.solved++; save(); document.body.classList.add('kst-money'); if (good) Study.reward(MAT, 2, 'תיק חקירה'); }
function head() { $('ttl').textContent = `תיק ${st.n + (phase === 'end' ? 0 : 1)}`; const d = done(); $('pt').textContent = `סגרתם ${d} מתוך ${total()} סוגי ראיות`; $('pb').style.width = 100 * d / total() + '%'; }
const task = (t, s) => `<div class="paper pin task" id="task"><b>${t}</b>${s}</div>`;
const btn = (id, t, dis, two) => `<button class="go ${two ? 'two' : ''}" id="${id}" ${dis ? 'disabled' : ''}>${t}</button>`;

function draw() {
  head(); ({ B: drawB, C: drawC })[c.type]();
}
function drawB() {
  const s = c.secret, end = phase === 'end', n = c.ev.filter(v => v.holds(s) === false).length;
  const right = end ? c.ev.filter((v, i) => sel.has(i) === (v.holds(s) === false)).length : 0;
  $('m').innerHTML = task(end ? `צדקתם ב־${right} מתוך ${c.ev.length}` : `התיק של ${s.name}`, end ? `${n} ראיות היו מזויפות.` : `מישהו שתל כאן ראיות מזויפות. מסמנים כל ראיה שלא מתאימה ל${s.name}.`) +
    `<div class="B"><div class="paper pin card" id="who">${face(s)}</div><div class="evs">${c.ev.map((v, i) => { const f = v.holds(s) === false, ok = sel.has(i) === f; return small(v, end ? `<span class="tag ${f ? 'r' : ''}">${f ? 'מזויפת' : 'אמיתית'}</span>${!ok || f ? `<span class="why">${!ok ? '<b>טעיתם כאן.</b> ' : ''}${f ? v.no(s) : v.yes(s)}</span>` : ''}` : '', `${sel.has(i) && !end ? 'sel' : ''} ${end && !ok ? 'bad' : ''}`, 'button', `id="e${i}" data-i="${i}" aria-pressed="${sel.has(i)}" ${end ? 'disabled' : ''}`); }).join('')}</div></div>`;
  $('f').innerHTML = btn('go', end ? 'לתיק הבא' : `סימנו ${sel.size} מזויפות. לבדוק`, !end && !sel.size);
  document.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const i = +b.dataset.i; sel.has(i) ? sel.delete(i) : sel.add(i); draw(); $('e' + i).focus(); });
  $('go').onclick = () => { if (phase === 'end') return start(); c.ev.forEach((v, i) => mark(st, v.skill, sel.has(i) === (v.holds(s) === false), .5)); phase = 'end'; finish(c.ev.filter((v, i) => sel.has(i) === (v.holds(s) === false)).length > c.ev.length - 2); draw(); scrollTo(0, 0); };
}
function drawC() { // החשודים הם כל הטבלה. בלי נכון או לא בדרך, והאשמה אחת סוגרת את התיק
  const s = c.secret, end = phase === 'end', won = end && pick === s.id, name = k => who(k).name;
  const no = end && !won ? c.ev.filter(v => v.holds(who(pick)) === false) : [], early = no.length && no.every(v => c.ev.indexOf(v) >= opened);
  const vain = end ? Object.keys(cross).filter(k => c.ev.slice(0, cross[k] + 1).every(v => v.holds(who(k)) === true)) : [];
  const li = [...no.map(v => v.no(who(pick))), ...vain.slice(0, 4).map(k => `<b>${name(k)}</b>, לא היה צריך לפסול. ${c.ev[cross[k]].yes(who(k))}`)];
  const line = (v, i) => { const bad = end && no.includes(v); return `<li class="${bad ? 'bad' : ''}"><b>${i + 1}</b><span>${v.text}${end ? `<small>${v.yes(s)}</small>` : ''}</span></li>`; };
  const list = (end ? c.ev : c.ev.slice(0, opened - 1)).map(line).reverse(); if (end) list.reverse();
  $('m').innerHTML = task(end ? (won ? `תפסתם! זה ${s.name}` : `זה היה ${s.name}`) : sci ? 'מי היסוד הנעלם?' : 'מי או מה מסתתר בתיק?', end ? (won ? `פתחתם ${opened === 1 ? 'ראיה אחת' : opened + ' ראיות'} מתוך ${c.ev.length}.` : early ? `${name(pick)} התאים לראיות שפתחתם, אבל לא לכל הראיות.` : 'הנה איך כל ראיה מובילה אליו.') : `פוסלים את מי שלא מתאים, ופותחים עוד ראיות. ${NOW.need > 1 ? 'לא הבנתם ראיה? מדלגים, אפשר לפתור גם בלעדיה. ' : 'צריך את כל הראיות. '}יש לכם האשמה אחת.`) +
    `<div class="C"><div class="paper tbl">${end ? '' : '<div class="tools"><button class="tool" id="t-x">לפסול</button><button class="tool" id="t-p">להאשים</button><span id="left"></span></div>'}${cellsHTML('button')}${end ? '' : '<p class="tip">' + (sci ? 'אפשר לגרור כדי לפסול כמה ביחד, או ללחוץ על מספר של טור או שורה.' : 'אפשר לגרור כדי לפסול כמה ביחד.') + '</p>'}</div>` +
    `<div class="stack">${end ? '' : big(c.ev[opened - 1]).replace('<p>', `<p><em>ראיה ${opened}</em> `)}${li.length ? `<div class="paper fb" role="status"><b class="no">${no.length ? `למה לא ${name(pick)}?` : 'שים לב'}</b><ul>${li.map(x => `<li>${x}</li>`).join('')}</ul></div>` : ''}${list.length ? `<ol class="paper files">${list.join('')}</ol>` : ''}</div></div>`;
  const cells = [...document.querySelectorAll('#m .cell')];
  if (end) cells.forEach(b => { const k = b.dataset.e; b.disabled = true; b.classList.toggle('out', k in cross && k !== s.id); if (k === s.id) b.classList.add('sol'); else if (k === pick) b.classList.add('was'); });
  else {
    $('f').innerHTML = btn('more', '', 0) + btn('go', '', 0, 1);
    const paint = () => {
      const left = cells.filter(b => !(b.dataset.e in cross)); if (left.length === 1) pick = left[0].dataset.e;
      cells.forEach(b => { b.classList.toggle('out', b.dataset.e in cross); b.classList.toggle('pick', b.dataset.e === pick); b.setAttribute('aria-pressed', b.dataset.e in cross); });
      $('left').textContent = `נשארו ${left.length} חשודים`; $('t-x').classList.toggle('on', mode === 'x'); $('t-p').classList.toggle('on', mode === 'p');
      const rest = c.ev.length - opened; $('more').textContent = rest ? `עוד ראיה (${rest})` : 'אין עוד ראיות'; $('more').disabled = !rest;
      $('go').textContent = pick ? `להאשים את ${name(pick)}` : 'בוחרים את מי להאשים'; $('go').disabled = mode === 'p' && !pick;
    };
    const set = (k, on) => { if (on) { cross[k] = opened - 1; if (pick === k) pick = null; } else delete cross[k]; };
    const many = ks => { const on = ks.some(k => !(k in cross)); ks.forEach(k => { if (on !== k in cross) set(k, on); }); paint(); };
    cells.forEach(b => {
      const k = b.dataset.e;
      b.onclick = e => { if (mode === 'p') { delete cross[k]; pick = k; paint(); } else if (!e.detail || ptr === 'touch') { set(k, !(k in cross)); paint(); } };
      b.onpointerdown = e => { ptr = e.pointerType; if (mode === 'x' && e.pointerType !== 'touch' && !e.button) { e.preventDefault(); b.focus(); drag = !(k in cross); set(k, drag); paint(); } };
      b.onpointerenter = () => { if (drag !== null && mode === 'x' && drag !== k in cross) { set(k, drag); paint(); } };
    });
    document.querySelectorAll('#m [data-col],#m [data-row]').forEach(b => b.onclick = () => many(cells.map(x => x.dataset.e).filter(k => b.dataset.col ? EL[k].col === +b.dataset.col : EL[k].row === +b.dataset.row)));
    $('t-x').onclick = () => { mode = 'x'; paint(); }; $('t-p').onclick = () => { mode = 'p'; paint(); };
    $('more').onclick = () => { opened++; drawC(); if ($('more').disabled) $('go').focus(); else $('more').focus(); };
    $('go').onclick = () => {
      if (!pick) { mode = 'p'; return paint(); }
      const vainAt = new Set(Object.keys(cross).filter(k => c.ev.slice(0, cross[k] + 1).every(v => v.holds(who(k)) === true)).map(k => cross[k]));
      c.ev.slice(0, opened).forEach((v, i) => mark(st, v.skill, v.holds(who(pick)) !== false && !vainAt.has(i))); phase = 'end'; finish(pick === s.id); draw(); scrollTo(0, 0);
    };
    return paint();
  }
  $('f').innerHTML = btn('go', 'לתיק הבא'); $('go').onclick = start;
}
function end() {
  head(); $('m').innerHTML = `<div class="paper pin end"><h2>כל סוגי הראיות נסגרו</h2><p>פתרתם ${st.solved} תיקים, וזיהיתם נכון כל אחד מ־${total()} סוגי הראיות.</p><p>אפשר להמשיך לעוד תיקים, או להתחיל מההתחלה.</p></div>`;
  $('f').innerHTML = btn('go', 'עוד תיקים') + btn('re', 'להתחיל מההתחלה', 0, 1); $('go').onclick = start; $('re').onclick = reset;
}
$('tb').onclick = () => { const on = NOW.sus; NOW.sus = TABLE; $('dlg').innerHTML = cellsHTML('div') + '<p style="margin:14px 0 0;text-align:center"><button class="sm" id="cl">לסגור</button></p>'; NOW.sus = on; $('cl').onclick = () => $('dlg').close(); $('dlg').showModal(); }; $('dlg').onclick = e => { if (e.target === $('dlg')) $('dlg').close(); };
for (const x of ['pointerup', 'pointercancel', 'blur']) addEventListener(x, () => drag = null);
$('rs').onclick = () => { $('r-case').hidden = phase !== 'ask' || !!document.querySelector('.end'); $('ask').showModal(); };
$('r-no').onclick = () => $('ask').close(); $('r-case').onclick = () => { $('ask').close(); clear(); }; $('r-all').onclick = () => { $('ask').close(); reset(); };
$('ask').onclick = e => { if (e.target === $('ask')) $('ask').close(); };
addEventListener('keydown', e => { if (!MAT || $('dlg').open || $('ask').open || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Enter' && e.target.tagName !== 'BUTTON' && $('go') && !$('go').disabled) { e.preventDefault(); $('go').click(); } });

// ---------- בחירת החומר ----------
const pickThings = c => c.mat.things.filter(x => !c.pick.t || c.pick.t.includes(x.t || ''));
function use(c) { sci = !!c.mat.sci; if (sci) useScience(c.pick.ev, c.pick.sus, c.opts.lvl === 'easy', c.opts.mode); else useOwn(pickThings(c), c.opts.lvl === 'easy', c.opts.mode); }
const fits = new Map();
function fit(m) {
  if (m.sci) return ''; if ((m.things || []).length < 5) return 'צריך לפחות 5 דברים עם סימנים';
  if (!fits.has(m)) { useOwn(m.things, false, 'mix'); fits.set(m, NOW.poolC.length < 3 ? 'הסימנים דומים מדי, אי אפשר להבדיל' : ''); }
  return fits.get(m);
}
function menu() {
  MAT = null; document.body.classList.remove('kst-money'); $('m').innerHTML = $('f').innerHTML = '';
  Study.setup({ game: 'detective-case', title: 'תיק חקירה', sub: 'מישהו מסתתר בתיק. פותחים ראיות, פוסלים את מי שלא מתאים, ומאשימים אחד. נכון או לא נכון מגלים רק בסוף.', go: 'לפתוח תיק', fit,
    topics: m => m.sci ? [{ id: 'ev', label: 'אילו סוגי ראיות?', items: [['atom', 'מבנה האטום והטבלה'], ['ion', 'יונים'], ['fam', 'משפחות ותגובות'], ['met', 'מתכות ואל־מתכות']] }, { id: 'sus', label: 'מי החשודים?', items: [['a', 'יסודות 1 עד 20'], ['b', 'יסודות כבדים יותר']] }] : Study.topicGroup(m.things, 'מי החשודים?'),
    opts: [{ id: 'lvl', label: 'כמה קשה', values: [['easy', 'אפשר לדלג על ראיה'], ['hard', 'צריך את כולן']], def: 'easy' }, { id: 'mode', label: 'אילו תיקים', values: [['mix', 'גם וגם'], ['C', 'מי הנעלם'], ['B', 'ראיות מזויפות']], def: 'mix' }],
    count: c => { use(c); const n = NOW.sus.length; return { n, err: n < 5 ? 'צריך לפחות 5 חשודים' : NOW.keys.length < 5 ? 'צריך עוד סוג של ראיות' : c.opts.mode !== 'B' && NOW.poolC.length < 3 ? 'עם הראיות האלה אי אפשר להבדיל בין החשודים. מוסיפים עוד סוג' : '', label: k => `${k} חשודים, ${NOW.keys.length} סוגי ראיות` }; },
    start: c => {
      use(c); MAT = c.mat; const o = Study.state('detective-case', MAT.id); st = fresh(); finished = false;
      if (o && o.sk) { const sk = { ...st.sk }; for (const k in sk) if (o.sk[k]) sk[k] = o.sk[k]; st = { ...st, ...o, sk }; finished = !!o.finished && done() === total(); }
      $('tb').hidden = !sci; document.body.classList.toggle('mineown', !sci); start();
    } });
}
$('mt').onclick = menu;
menu();
})();
