// דף החומר: כותבים או מדביקים, רואים מה הובן, ושומרים. ?id= עריכה, ?back= המשחק שחוזרים אליו, #add= חומר שהגיע בקישור
(function () {
  const S = KidLearnStudy, $ = i => document.getElementById(i), P = new URLSearchParams(location.search);
  const GAMES = { 'zik-tower': 'זיק והמגדל', 'teacher-game': 'אתה המורה', 'detective-case': 'תיק חקירה', 'craft-table': 'שולחן ההרכבה' };
  const back = GAMES[P.get('back')] ? P.get('back') : null, ICONS = ['📘', '📜', '🌍', '🔤', '🧬', '⚛️', '🏛️', '➗', '🎵', '🎨', '⚽', '💡'];
  let id = P.get('id'), icon = ICONS[0], dirty = false;
  $('back').href = back ? `../${back}/index.html` : '../index.html';
  $('back').textContent = back ? `← חזרה ל${GAMES[back]}` : '← חזרה';

  const icons = () => { $('icons').innerHTML = [...new Set([...ICONS, icon])].map(x => `<button type="button" aria-pressed="${x === icon}" aria-label="סמל ${x}">${x}</button>`).join(''); };
  $('icons').onclick = e => { const b = e.target.closest('button'); if (b) { icon = b.textContent; dirty = true; icons(); } };

  function fill() {
    const m = id && S.isMine(id) && S.get(id);
    if (m) { $('ttl').textContent = 'עריכת חומר'; $('name').value = m.name; icon = m.icon || icon; $('text').value = S.toText(m); $('del').hidden = false; }
    else {
      id = null;
      const h = location.hash.match(/^#add=(.+)$/);
      if (h) try {
        const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(h[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
        $('name').value = String(d.n || '').slice(0, 50); if (typeof d.i === 'string' && [...d.i].length <= 3) icon = d.i; $('text').value = String(d.t || '').slice(0, S.MAX_TEXT);
        $('msg').textContent = 'חומר מקישור. כדאי לעבור עליו לפני ששומרים.'; dirty = true;
      } catch (e) { $('msg').textContent = 'הקישור לא תקין.'; }
    }
    icons(); show();
  }
  const cur = () => S.parse($('text').value);
  function show() {
    const m = cur(), e = S.esc, all = S.questions(m), n = [[m.qs.length, 'שאלות', 'שאלה אחת'], [m.things.length, 'דברים עם סימנים', 'דבר אחד עם סימנים'], [m.parts.length, 'הרכבות', 'הרכבה אחת']].filter(x => x[0]).map(x => x[0] === 1 ? x[2] : `${x[0]} ${x[1]}`);
    $('sum').textContent = n.join(' · ') || 'עוד אין כאן כלום.';
    $('bad').innerHTML = m.bad.slice(0, 5).map(([i, l]) => `<p>שורה ${i} לא ברורה: ${e(l.slice(0, 60))}</p>`).join('') + (m.bad.length > 5 ? `<p>ועוד ${m.bad.length - 5}.</p>` : '');
    const signs = new Set(m.things.flatMap(x => x.s)).size;
    const fit = [['זיק והמגדל', all.length > 3 ? '' : 'צריך לפחות 4 שאלות'], ['אתה המורה', all.length > 3 ? '' : 'צריך לפחות 4 שאלות'], ['תיק חקירה', m.things.length > 4 && signs > 4 ? '' : 'צריך לפחות 5 דברים עם סימנים'], ['שולחן ההרכבה', m.parts.length > 2 || m.things.filter(x => x.s.length > 1).length > 4 ? '' : 'צריך לפחות 3 הרכבות']];
    $('games').innerHTML = fit.map(([g, no]) => `<li class="${no ? 'no' : ''}"><i>${no ? '✕' : '✓'}</i><span>${g}${no ? `: ${no}` : ''}</span></li>`).join('');
    const by = {}; const put = (t, h) => (by[t || ''] = by[t || ''] || []).push(h);
    m.qs.forEach(q => put(q.t, `${e(q.q)} <b>${e(q.a)}</b>${q.w.length ? ` <s>${q.w.map(e).join(' / ')}</s>` : ''}${q.y ? `<br><small>${e(q.y)}</small>` : ''}`));
    m.parts.forEach(q => put(q.t, `${e(q.n)} <b>${q.p.map(e).join(' + ')}</b>`));
    m.things.forEach(q => put(q.t, `${e(q.n)} <b>${q.s.map(e).join(', ')}</b>${q.u.length ? ` <small>לא בטוח: ${q.u.map(e).join(', ')}</small>` : ''}`));
    $('list').innerHTML = Object.keys(by).map(t => (t ? `<h3>${e(t)}</h3>` : '') + by[t].slice(0, 80).map(x => `<p>${x}</p>`).join('')).join('');
    $('save').disabled = $('share').disabled = all.length < 1 && !m.things.length;
    return m;
  }
  let t; $('text').oninput = () => { dirty = true; clearTimeout(t); t = setTimeout(show, 200); };
  $('name').oninput = () => { dirty = true; };
  $('quick').onsubmit = e => {
    e.preventDefault(); const q = $('q').value.trim(), a = $('a').value.trim(); if (!q || !a) return $(q ? 'a' : 'q').focus();
    const c = x => x.replace(/\s+=\s+/g, '='), w = $('w').value.split('/').map(x => x.trim()).filter(Boolean);
    $('text').value = `${$('text').value.replace(/\s+$/, '')}\n${c(q)} = ${[a, ...w].map(c).join(' / ')}`.trim(); dirty = true;
    $('q').value = $('a').value = $('w').value = ''; show(); $('q').focus();
  };
  const PROMPT = `הכן לי מהחומר שצירפתי חומר לימוד למשחקים. ענה רק ברשימה, בלי הקדמה, בבלוק קוד אחד, ובדיוק בפורמט הזה:

# שם הנושא
שאלה קצרה? = התשובה הנכונה / תשובה שגויה / תשובה שגויה / תשובה שגויה ! הסבר קצר במשפט אחד
דבר: סימן, סימן, סימן, סימן
דבר שלם = חלק + חלק

כללים:
- רק מה שכתוב בחומר. לא להוסיף עובדות מבחוץ.
- לפחות 25 שאלות, מחולקות ל-3 עד 6 נושאים. שאלה עד 60 תווים, תשובה עד 30 תווים.
- תשובות שגויות: טעויות שתלמיד באמת היה עושה, ושבטוח אינן נכונות.
- "דבר: סימנים": אם יש בחומר דמויות, מקומות, חומרים, תקופות או מושגים להשוות ביניהם, כתוב לפחות 8 כאלה, עם 4 סימנים או יותר לכל אחד. להשתמש באותם סימנים אצל כמה דברים, מילה במילה. סימן שלא כתוב אצל דבר נחשב לא נכון לגביו, ואם לא ברור מהחומר, לכתוב אותו עם סימן שאלה בסוף.
- "דבר שלם = חלק + חלק": רק אם יש בחומר דברים שמורכבים מחלקים.
- לא להשתמש בתווים = / : ! + בתוך שאלה, תשובה או סימן.`;
  async function copy(text, ok) {
    try { await navigator.clipboard.writeText(text); }
    catch (e) { const x = document.createElement('textarea'); x.value = text; document.body.append(x); x.select(); document.execCommand('copy'); x.remove(); }
    $('msg').textContent = ok;
  }
  $('ask').onclick = () => copy(PROMPT, 'הבקשה הועתקה. שולחים אותה ל-Claude עם החומר.');
  $('share').onclick = () => {
    const d = { n: $('name').value.trim(), i: icon, t: S.toText(cur()) }, b = new TextEncoder().encode(JSON.stringify(d)); let s = ''; b.forEach(c => { s += String.fromCharCode(c); });
    copy(location.href.split(/[?#]/)[0] + '#add=' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), 'הקישור הועתק. מי שפותח אותו מקבל עותק.');
  };
  $('save').onclick = () => {
    const m = show(), name = $('name').value.trim(); if (!name) { $('msg').textContent = 'חסר שם לחומר.'; return $('name').focus(); }
    const o = S.put({ id, name, icon, qs: m.qs, things: m.things, parts: m.parts }); id = o.id; dirty = false;
    if (back) { location.href = `../${back}/index.html?material=${id}`; return; }
    history.replaceState(null, '', `?id=${id}`); $('ttl').textContent = 'עריכת חומר'; $('del').hidden = false; $('msg').textContent = 'נשמר. החומר מחכה בכל משחקי הלימוד.';
  };
  $('del').onclick = () => {
    if (!$('del').dataset.sure) { $('del').dataset.sure = 1; $('del').textContent = 'בטוח? ללחוץ שוב'; return setTimeout(() => { delete $('del').dataset.sure; $('del').textContent = 'מחיקה'; }, 4000); }
    S.remove(id); dirty = false; location.href = $('back').href;
  };
  addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });
  // בקשת הענן מגיעה אחרי הטעינה: אם פתחנו חומר לעריכה והוא עוד לא כאן, מחכים לו
  if (id && !S.isMine(id) && window.firebase) KidLearn.onAuthChange(p => { if (p) setTimeout(() => { if (!dirty) { id = P.get('id'); fill(); } }, 1500); });
  fill();
})();
