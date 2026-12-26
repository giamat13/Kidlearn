// שולחן ההרכבה: מרכיבים דבר שלם מהחלקים שלו, וגם להפך: רואים חלקים ואומרים מה יוצא. עובד עם "דבר = חלק + חלק", או עם "דבר: סימן, סימן"
(function () {
  const Study = KidLearnStudy, $ = i => document.getElementById(i), { esc, bidi, shuffle, hash } = Study, show = s => esc(bidi(s));

  // ---------- ציורים ----------
  const ingot = (c, d) => `<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="${d}" d="M3 5h10v1h1v2h1v5H1V8h1V6h1z"/><path fill="${c}" d="M3 6h10v2H3zM2 9h12v3H2z"/><path fill="#fff" opacity=".55" d="M4 6h4v1H4zM3 9h2v1H3z"/></svg>`;
  const drop = '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="#77808c" d="M7 2h2v2h1v2h1v2h1v4h-1v1h-1v1H6v-1H5v-1H4V8h1V6h1V4h1z"/><path fill="#d5dde8" d="M7 5h2v2h1v2h1v3h-1v1H6v-1H5V9h1V7h1z"/><path fill="#fff" d="M6 9h1v2H6z"/></svg>';
  const ball = (c, d, t) => `<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="${d}" d="M5 1h6v1h2v1h1v2h1v6h-1v2h-1v1h-2v1H5v-1H3v-1H2v-2H1V5h1V3h1V2h2z"/><path fill="${c}" d="M5 2h6v1h2v2h1v6h-1v2h-2v1H5v-1H3v-2H2V5h1V3h2z"/><path fill="#fff" opacity=".6" d="M5 3h3v1H5zM4 4h1v3H4z"/>${t ? `<text x="8" y="11" text-anchor="middle" font-size="7" font-weight="800" fill="#231f1a" font-family="Rubik,Arial" style="shape-rendering:auto">${t}</text>` : ''}</svg>`;
  const ICON = { 'נחושת': ingot('#e07b45', '#8c4321'), 'בדיל': ingot('#cfd4d2', '#7f8785'), 'ברזל': ingot('#8d8f96', '#4a4c53'), 'כרום': ingot('#a9d4ea', '#4d7f99'), 'כספית': drop, 'כסף': ingot('#f2f4f8', '#9aa2b1'), 'פחמן': ingot('#3d3a40', '#17151a'),
    'פרוטונים': ball('#f08a7c', '#a02a22', '+'), 'נויטרונים': ball('#c9c5bb', '#6d665c', ''), 'אלקטרונים': ball('#8cc3f5', '#23598f', '−'),
    'נתרן': ball('#ffcf8f', '#9b5b16', 'Na'), 'אשלגן': ball('#ffb8a8', '#9b3a26', 'K'), 'ליתיום': ball('#ffe08f', '#94700f', 'Li'), 'מגנזיום': ball('#e3e6ea', '#747d88', 'Mg'), 'סידן': ball('#f3ead8', '#8d7c58', 'Ca'), 'אלומיניום': ball('#d5dde8', '#66727f', 'Al'),
    'כלור': ball('#cfe88f', '#5f7d1e', 'Cl'), 'חמצן': ball('#a9d4f5', '#2d6a9b', 'O'), 'גופרית': ball('#fff07a', '#998a10', 'S'), 'פלואור': ball('#f3f0a0', '#8a861c', 'F'), 'חנקן': ball('#c3c9f7', '#474fa3', 'N') };
  const HUES = [[232, 140, 74], [104, 172, 214], [146, 196, 94], [214, 124, 176], [240, 200, 84], [150, 132, 214], [110, 196, 176], [206, 158, 112]];
  const icon = p => ICON[p] || (() => { const c = HUES[parseInt(hash(p), 36) % HUES.length], d = c.map(x => Math.round(x * .55)); return `<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="rgb(${d})" d="M1 1h14v14H1z"/><path fill="rgb(${c})" d="M2 2h12v12H2z"/><path fill="#fff" opacity=".45" d="M2 2h12v1H3v11H2z"/><text x="8" y="11.4" text-anchor="middle" font-size="9" font-weight="800" fill="#231f1a" font-family="Rubik,Arial" style="shape-rendering:auto">${esc([...p][0])}</text></svg>`; })();
  const DONE = { // לסגסוגות יש ציור וסיפור
    'ארד': ['<svg viewBox="0 0 64 64" role="img" aria-label="מצלתיים"><g stroke="#6b451c" stroke-width="2"><ellipse cx="23" cy="34" rx="12" ry="26" fill="#c98f3d"/><ellipse cx="41" cy="30" rx="12" ry="26" fill="#d9a14c"/></g><circle cx="23" cy="34" r="4" fill="#6b451c"/><circle cx="41" cy="30" r="4" fill="#6b451c"/></svg>', 'המצלתיים בתזמורת עשויים ארד.'],
    'נירוסטה': ['<svg viewBox="0 0 64 64" role="img" aria-label="כף נירוסטה"><g fill="#c3cbd6" stroke="#5b6472" stroke-width="2"><ellipse cx="32" cy="18" rx="12" ry="15"/><path d="M29 33h6l3 27h-12z"/></g></svg>', 'סכו״ם עשוי נירוסטה, כי היא לא מחלידה.'],
    'אמלגם': ['<svg viewBox="0 0 64 64" role="img" aria-label="שן עם סתימה"><path d="M14 8q9-5 18 2 9-7 18-2 8 8 2 24-3 8-5 24-6 6-9-12-6-9-12 0-3 18-9 12-2-16-5-24-6-16 2-24z" fill="#fbf7ee" stroke="#7d7466" stroke-width="2"/><ellipse cx="32" cy="18" rx="11" ry="6" fill="#aab3bf" stroke="#5b6472" stroke-width="2"/></svg>', 'הסתימה הכסופה בשן עשויה אמלגם.'],
    'פלדה': ['<svg viewBox="0 0 64 64" role="img" aria-label="קורת פלדה"><path d="M10 12h44v10H37v20h17v10H10V42h17V22H10z" fill="#8d97a5" stroke="#3d4653" stroke-width="2"/><path d="M12 14h40v3H12zM12 44h40v3H12z" fill="#c9d1db"/></svg>', 'פחמן הוא אל־מתכת, ופלדה היא בכל זאת סגסוגת.'] };

  // ---------- מה מרכיבים ----------
  const key = p => [...p].sort().join('|');
  function recipes(m) {
    let r = (m.parts || []).map(x => ({ n: x.n, t: x.t || '', p: [...new Set(x.p)] }));
    if (r.length < 3) r = (m.things || []).filter(x => x.s.length > 1).map(x => { // דבר עם סימנים: ארבעת הסימנים שהכי מייחדים אותו
      const own = s => m.things.filter(o => o.s.includes(s)).length; return { n: x.n, t: x.t || '', p: [...x.s].sort((a, b) => own(a) - own(b)).slice(0, 4), signs: true, all: x.s, un: x.u || [] }; });
    const seen = {}; r.forEach(x => { seen[key(x.p)] = (seen[key(x.p)] || 0) + 1; });
    return r.filter(x => seen[key(x.p)] === 1).map(x => ({ ...x, id: 'c' + hash(x.n) }));
  }
  const pickR = c => recipes(c.mat).filter(r => !c.pick.t || c.pick.t.includes(r.t));

  let MAT, OPT, ALL, by, S;
  function begin(ids) {
    const f = shuffle(ids).map(id => [id, 'f']), r = OPT.dir === 'f' ? [] : shuffle(ids).map(id => [id, 'r']);
    S = { q: OPT.dir === 'r' ? r : [...f, ...r], total: 0, good: 0, miss: {}, first: 0 }; S.total = S.q.length;
    document.body.classList.remove('kst-money'); $('game').hidden = false; next();
  }
  let cur, slots, over, missed, bank;
  const block = (p, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ing' + (p.length > 16 ? ' long' : ''); b.innerHTML = `${icon(p)}<b>${show(p)}</b>`; if (fn) b.onclick = fn; else b.disabled = true; return b; };
  function next() {
    if (!S.q.length) return end();
    const [id, dir] = S.q[0]; cur = { r: by[id], dir }; slots = []; over = false; missed = false;
    const no = x => !cur.r.p.includes(x) && !(cur.r.all || []).includes(x) && !(cur.r.un || []).includes(x), near = [...new Set(shuffle(ALL.filter(x => x.t === cur.r.t)).flatMap(x => x.p))].filter(no), far = shuffle([...new Set(ALL.flatMap(x => x.p))]).filter(x => no(x) && !near.includes(x));
    const size = Math.max(6, Math.min(9, cur.r.p.length * 3)); bank = dir === 'f' ? shuffle([...cur.r.p, ...[...near, ...far].slice(0, size - cur.r.p.length)]) : shuffle([cur.r, ...shuffle(ALL.filter(x => x !== cur.r)).sort((a, b) => (b.t === cur.r.t) - (a.t === cur.r.t)).slice(0, 3)]);
    draw();
  }
  function draw(text, bad) {
    const { r, dir } = cur, rev = dir === 'r', n = OPT.lvl === 'easy' || rev || over ? r.p.length : Math.max(3, r.p.length);
    $('prog').textContent = `${S.good} מתוך ${S.total}`; $('bar').style.width = S.good / S.total * 100 + '%';
    $('goal').textContent = rev ? 'מה יוצא מזה?' : `${r.signs ? 'מה שייך ל־' : 'להרכיב: '}${bidi(r.n)}`;
    $('sub').textContent = rev ? 'בוחרים את הדבר השלם' : OPT.lvl === 'easy' ? `${r.p.length} חלקים` : 'בוחרים את כל החלקים. לא כתוב כמה';
    const el = $('slots'); el.innerHTML = '';
    for (let i = 0; i < n; i++) { const d = document.createElement('div'), p = (rev ? r.p : slots)[i]; d.className = 'slot'; if (p) d.append(block(p, rev || over ? null : () => { slots.splice(i, 1); draw(); })); el.append(d); }
    const pic = MAT.sci && DONE[r.n]; $('out').className = over ? 'pop' : 'q'; $('out').innerHTML = over ? `<div>${pic ? pic[0] : ''}${show(r.n)}</div>` : '?';
    const b = $('bank'); b.innerHTML = ''; b.className = rev ? 'rev' : '';
    for (const x of bank) if (rev) { const q = document.createElement('button'); q.type = 'button'; q.className = 'pickb' + (over && x === r ? ' yes' : ''); q.innerHTML = show(x.n); q.disabled = over; q.onclick = () => x === r ? win() : miss(`${bidi(x.n)}: ${x.p.map(bidi).join(', ')}`); b.append(q); }
    else { const q = block(x, () => { if (slots.length < n) { slots.push(x); draw(); } }); q.disabled = over || slots.includes(x); b.append(q); }
    $('msg').textContent = text || (over ? 'נכון!' : ''); $('msg').className = bad ? 'bad' : '';
    $('fact').innerHTML = over && pic ? `${esc(pic[1])}` : '';
    $('act').hidden = rev && !over; $('act').textContent = over ? 'הבא' : 'להרכיב'; $('act').disabled = !over && !slots.length;
    $('peek').hidden = over; $('peek').textContent = 'לגלות'; delete $('peek').dataset.sure;
    if (over) $('act').focus({ preventScroll: true });
  }
  function win() { over = true; S.good++; if (!missed) { S.first++; Study.mark(MAT.id, cur.r.id, true); } S.q.shift(); draw(); }
  function miss(text) {
    if (!missed) { missed = true; Study.mark(MAT.id, cur.r.id, false); S.miss[cur.r.id] = 1; S.total++; S.q.splice(Math.min(4, S.q.length), 0, [cur.r.id, cur.dir]); }
    draw(text, true); const t = $('table'); t.classList.remove('shake'); void t.offsetWidth; t.classList.add('shake');
  }
  $('act').onclick = () => {
    if (over) return next();
    const wrong = slots.filter(x => !cur.r.p.includes(x));
    if (wrong.length) { slots = slots.filter(x => cur.r.p.includes(x)); miss(`לא שייך לכאן: ${wrong.map(bidi).join(', ')}`); }
    else if (slots.length < cur.r.p.length) miss('חסר עוד משהו'); else win();
  };
  $('peek').onclick = () => { const p = $('peek'); if (!p.dataset.sure) { p.dataset.sure = 1; p.textContent = 'בטוח? ללחוץ שוב'; return; } miss(`${bidi(cur.r.n)} = ${cur.r.p.map(bidi).join(' + ')}`); };
  function end() {
    const bad = Object.keys(S.miss), n = S.total - bad.length;
    $('bar').style.width = '100%'; $('goal').textContent = bad.length ? 'הסבב נגמר' : 'הכול נכון בפעם הראשונה!'; $('sub').textContent = `${S.first} נכון בפעם הראשונה`;
    $('slots').innerHTML = $('out').innerHTML = $('msg').textContent = $('fact').innerHTML = ''; $('table').hidden = true; $('bank').className = 'sumup';
    $('bank').innerHTML = (bad.length ? bad : ALL.map(r => r.id)).map(id => `<p>${show(by[id].n)} = <b>${by[id].p.map(show).join(' + ')}</b></p>`).join('');
    document.body.classList.add('kst-money'); if (S.first >= 4 && S.first / n > .6) Study.reward(MAT, Math.min(4, 1 + (S.first / 6 | 0)), 'שולחן ההרכבה');
    $('act').hidden = false; $('act').disabled = false; $('act').textContent = bad.length ? 'רק מה שטעינו בו' : 'עוד סבב'; $('peek').hidden = true;
    const was = $('act').onclick; $('act').onclick = () => { $('act').onclick = was; $('table').hidden = false; begin(bad.length ? bad : ALL.map(r => r.id)); };
    back = () => { $('act').onclick = was; $('table').hidden = false; };
  }
  let back = null;
  function menu() {
    if (back) { back(); back = null; } $('game').hidden = true; document.body.classList.remove('kst-money');
    Study.setup({ game: 'craft-table', title: 'שולחן ההרכבה', sub: 'מרכיבים דבר שלם מהחלקים שלו, ואז להפך: רואים את החלקים ואומרים מה יוצא.',
      fit: m => recipes(m).length > 2 ? '' : 'צריך לפחות 3 הרכבות: דבר = חלק + חלק',
      topics: m => Study.topicGroup(recipes(m), 'מה מרכיבים?'),
      opts: [{ id: 'lvl', label: 'כמה קשה', values: [['easy', 'רואים כמה חלקים'], ['hard', 'לא רואים']], def: 'hard' }, { id: 'dir', label: 'כיוון', values: [['both', 'גם וגם'], ['f', 'להרכיב'], ['r', 'מה יוצא']], def: 'both' }],
      count: c => { const n = pickR(c).length; return { n, err: n > 1 ? '' : 'צריך לפחות 2 הרכבות', label: k => k === 1 ? 'הרכבה אחת' : `${k} הרכבות` }; },
      weakCount: c => Study.weak(c.mat.id, pickR(c).map(r => r.id)).length,
      start: c => { MAT = c.mat; OPT = c.opts; ALL = pickR(c); by = Object.fromEntries(ALL.map(r => [r.id, r])); begin(c.weak ? Study.weak(MAT.id, ALL.map(r => r.id)) : ALL.map(r => r.id)); } });
  }
  $('menu').onclick = menu;
  menu();
})();
