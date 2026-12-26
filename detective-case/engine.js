// מנוע התיקים: יסודות, ראיות ובניית תיק. כל תשובה היא true / false / null (null = לא כתוב בחומר, ואז לא משתמשים בצירוף הזה)
const L = t => `<bdi dir="ltr">${t}</bdi>`;
const EL = {};
const add = (id, n, name, fam, row, col, kind, state, more = {}) => EL[id] = { id, s: more.s || id, n, name, fam, row, col, kind, state, ...more };
// fam: alk / hal / nob / '' ; kind: m מתכת, x אל־מתכת, '' לא נשאל
add('H', 1, 'מימן', '', 1, 1, 'x', 'גז');
add('Li', 3, 'ליתיום', 'alk', 2, 1, 'm', 'מוצק'); add('Na', 11, 'נתרן', 'alk', 3, 1, 'm', 'מוצק'); add('K', 19, 'אשלגן', 'alk', 4, 1, 'm', 'מוצק');
add('Rb', 37, 'רובידיום', 'alk', 5, 1, 'm', 'מוצק'); add('Cs', 55, 'צזיום', 'alk', 6, 1, 'm', 'מוצק'); add('Fr', 87, 'פרנציום', 'alk', 7, 1, 'm', 'מוצק');
add('Be', 4, 'בריליום', '', 2, 2, 'm', 'מוצק'); add('Mg', 12, 'מגנזיום', '', 3, 2, 'm', 'מוצק'); add('Ca', 20, 'סידן', '', 4, 2, 'm', 'מוצק');
add('B', 5, 'בור', '', 2, 3, '', 'מוצק'); add('Al', 13, 'אלומיניום', '', 3, 3, 'm', 'מוצק');
add('C', 6, 'פחמן', '', 2, 4, 'x', 'מוצק'); add('Si', 14, 'צורן', '', 3, 4, '', 'מוצק');
add('N', 7, 'חנקן', '', 2, 5, 'x', 'גז'); add('P', 15, 'זרחן', '', 3, 5, 'x', 'מוצק');
add('O', 8, 'חמצן', '', 2, 6, 'x', 'גז'); add('S', 16, 'גופרית', '', 3, 6, 'x', 'מוצק', { look: 'מוצק צהוב', img: 'sulfur' });
add('F', 9, 'פלואור', 'hal', 2, 7, 'x', 'גז', { look: 'גז צהבהב', img: 'yellow' }); add('Cl', 17, 'כלור', 'hal', 3, 7, 'x', 'גז', { look: 'גז ירקרק', img: 'green' });
add('Br', 35, 'ברום', 'hal', 4, 7, 'x', 'נוזל', { look: 'נוזל אדום', img: 'redliq' }); add('I', 53, 'יוד', 'hal', 5, 7, 'x', 'מוצק', { look: 'מוצק סגול כהה', img: 'purple' }); add('At', 85, 'אסטטין', 'hal', 6, 7, 'x', 'מוצק');
add('He', 2, 'הליום', 'nob', 1, 8, 'x', 'גז'); add('Ne', 10, 'ניאון', 'nob', 2, 8, 'x', 'גז'); add('Ar', 18, 'ארגון', 'nob', 3, 8, 'x', 'גז');
add('Kr', 36, 'קריפטון', 'nob', 4, 8, 'x', 'גז'); add('Xe', 54, 'קסנון', 'nob', 5, 8, 'x', 'גז'); add('Rn', 86, 'רדון', 'nob', 6, 8, 'x', 'גז');
add('Fe', 26, 'ברזל', '', 4, 0, 'm', 'מוצק'); add('Cu', 29, 'נחושת', '', 4, 0, 'm', 'מוצק'); add('Au', 79, 'זהב', '', 6, 0, 'm', 'מוצק');
add('Hg', 80, 'כספית', '', 6, 0, 'm', 'נוזל', { look: 'מתכת נוזלית', img: 'mercury' });
add('gr', 6, 'גרפיט', '', 0, 0, 'x', 'מוצק', { s: 'C', form: 1 }); add('di', 6, 'יהלום', '', 0, 0, 'x', 'מוצק', { s: 'C', form: 1 });

const TABLE = Object.values(EL).filter(e => !e.form);
const MASS = { He: [4, 2], Li: [7, 4], C: [12, 6], N: [14, 7], O: [16, 8], F: [19, 10], Ne: [20, 10], Na: [23, 12], Mg: [24, 12], Al: [27, 14], P: [31, 16], S: [32, 16], Cl: [35, 18], Ar: [40, 22], K: [39, 20], Ca: [40, 20] };
const ISO = { Li: [3, 4], C: [6, 7], O: [8, 10], Ne: [10, 12], Mg: [12, 14], Cl: [18, 20], K: [20, 22], Ar: [18, 22] };
const shells = n => { const o = []; for (const c of [2, 8, 8, 2]) { if (n <= 0) break; o.push(Math.min(c, n)); n -= c; } return o.join(','); };
const desc = e => e.id === 'H' ? 'בטור 1, אבל הוא אל־מתכת' : e.fam === 'alk' ? 'מתכת אלקלית' : e.fam === 'hal' ? 'הלוגן, כלומר אל־מתכת' : e.fam === 'nob' ? 'גז אציל, כלומר אל־מתכת' : e.kind === 'm' ? 'מתכת, אבל לא אלקלית' : 'אל־מתכת';
const isM = e => e.kind === 'm', alk = e => e.fam === 'alk', hal = e => e.fam === 'hal', nob = e => e.fam === 'nob';
const inn = (e, s) => s.split(' ').includes(e.id);
// כמה אלקטרונים מוסר (חיובי) או מקבל (שלילי). 0 = לא הופך ליון. undefined = לא נשאל
const ion = e => nob(e) ? 0 : e.id === 'Fe' || e.id === 'Au' ? 3 : inn(e, 'H B C Si Cu Hg gr di') ? undefined : e.col <= 3 ? e.col : e.col - 8;
const el1 = k => k === 1 ? 'אלקטרון אחד' : `${k} אלקטרונים`;
const chg = c => L(Math.abs(c) + (c > 0 ? '+' : '−'));
const ionWhy = e => nob(e) ? 'גז אציל. הרמה האחרונה שלו מלאה, ולכן הוא לא הופך ליון.' : e.col === 4 ? 'טור 4, ולכן 4 אלקטרוני ערכיות.' : isM(e) ? `מתכת${e.col ? ' בטור ' + e.col : ''}. היא מוסרת ${ion(e) ? el1(ion(e)) : 'אלקטרונים'}.` : `אל־מתכת בטור ${e.col}. היא מקבלת ${el1(-ion(e))}.`;

// כל ראיה: make(סוד) מחזיר {img?, text, art?, holds, no(e) למה לא מתאים, yes(e) למה כן}
const same = (t, h, no, yes, img, art) => s => h(s) === true ? { text: t, img, art, holds: h, no, yes } : null;
const EV = {
  water: { w: 1, make: same('שמנו במים. הוא צף, ויצאו בועות של מימן.', e => alk(e) ? (inn(e, 'Li Na K') ? true : null) : inn(e, 'Mg Ca Al Be B Si P Hg Au H') ? null : false, e => `${desc(e)}. רק מתכות אלקליות צפות ופולטות מימן.`, e => 'מתכת אלקלית. היא צפה ופולטת מימן.', 'water') },
  oil: { w: 1, make: same('מצאנו אותו שמור בצנצנת עם שמן.', e => alk(e) ? true : isM(e) && !inn(e, 'Fe Cu') || inn(e, 'P B Si') ? null : false, e => `${desc(e)}. בשמן או בנפט שומרים מתכות אלקליות.`, e => 'מתכת אלקלית. היא מגיבה עם חמצן ואדי מים, ולכן שומרים אותה בשמן.', 'oil') },
  knife: { w: 1, make: same('חתכנו אותו בסכין רגילה.', e => alk(e) ? true : inn(e, 'Fe Cu') || e.state !== 'מוצק' || inn(e, 'S di') ? false : null, e => e.state !== 'מוצק' ? `בטמפרטורת החדר הוא ${e.state}.` : `${desc(e)}. רק מתכות אלקליות רכות כל כך.`, e => 'מתכת אלקלית. היא רכה ונחתכת בסכין.', 'knife') },
  on: { w: 1, make: same('חיברנו אותו למעגל חשמלי. הנורה נדלקה.', e => isM(e) || e.id === 'gr' ? true : nob(e) || inn(e, 'C B Si H') ? null : false, e => e.id === 'di' ? 'גרפיט מוליך חשמל. יהלום לא.' : `${desc(e)}. אל־מתכות לא מוליכות חשמל, חוץ מגרפיט.`, e => e.id === 'gr' ? 'גרפיט הוא האל־מתכת היחידה שמוליכה חשמל.' : 'מתכות מוליכות חשמל.', 'on') },
  off: { w: 1, make: same('חיברנו אותו למעגל חשמלי. הנורה לא נדלקה.', e => isM(e) || e.id === 'gr' ? false : nob(e) || inn(e, 'C B Si H') ? null : true, e => e.id === 'gr' ? 'גרפיט הוא היוצא דופן: אל־מתכת שכן מוליכה חשמל.' : 'מתכות מוליכות חשמל.', e => 'אל־מתכות לא מוליכות חשמל, חוץ מגרפיט.', 'off') },
  flat: { w: 1, make: same('נתנו לו מכה בפטיש. הוא השתטח.', e => isM(e) && e.state === 'מוצק' ? true : inn(e, 'S I gr P') ? false : null, e => 'אל־מתכת מוצקה היא שבירה. היא מתפוררת.', e => 'מתכות ניתנות לריקוע.', 'flat') },
  crumb: { w: 1, make: same('נתנו לו מכה בפטיש. הוא התפורר.', e => isM(e) && e.state === 'מוצק' ? false : inn(e, 'S I gr') ? true : null, e => 'מתכת משתטחת. היא לא מתפוררת.', e => 'אל־מתכת מוצקה היא שבירה ופריכה.', 'crumb') },
  shiny: { w: 1, make: same('ניקינו אותו, ורואים ברק של מתכת.', e => isM(e) ? true : inn(e, 'I C gr di B Si At P H') ? null : false, e => `${desc(e)}. לאל־מתכות אין ברק.`, e => 'מתכות הן בעלות ברק.', 'shiny') },
  heat: { w: 1, make: same('חיממנו קצה אחד. החום עבר מהר לקצה השני.', e => isM(e) || e.id === 'di' ? true : inn(e, 'gr C B Si H') || e.state !== 'מוצק' ? null : false, e => `${desc(e)}. אל־מתכות לא מוליכות חום, חוץ מיהלום.`, e => e.id === 'di' ? 'יהלום הוא האל־מתכת היחידה שמוליכה חום היטב.' : 'מתכות מוליכות חום.') },
  clear: { w: 1.3, make: same('גז בלי צבע ובלי ריח.', e => nob(e) ? true : inn(e, 'O N H') ? null : false, e => hal(e) && e.state === 'גז' ? 'הלוגן. יש לו צבע וריח חריף.' : `בטמפרטורת החדר הוא ${e.state}.`, e => 'גזים אצילים הם חסרי צבע וחסרי ריח.', 'clear') },
  look: { w: .7, make: s => s.look ? { text: `כך הוא נראה: ${s.look}.`, img: s.img, holds: e => e === s ? true : e.id === 'P' || (e.id === 'At' && s.id === 'I') ? null : false, no: e => e.look ? `${e.name}: ${e.look}.` : e.state !== s.state ? `בטמפרטורת החדר הוא ${e.state}.` : `${desc(e)}. הוא לא נראה כך.`, yes: () => `${s.name}: ${s.look}.` } : null },
  state: { w: .6, make: s => ({ text: `בטמפרטורת החדר הוא ${s.state}.`, holds: e => e.state === s.state, no: e => `בטמפרטורת החדר הוא ${e.state}.`, yes: e => `נכון, הוא ${e.state}.` }) },
  smell: { w: 1.2, make: same('רעיל, ויש לו ריח חריף.', e => hal(e) ? true : nob(e) && e.id !== 'Rn' ? false : null, e => 'גז אציל. הוא חסר ריח.', e => 'הלוגנים רעילים ובעלי ריח חריף.') },
  salt: { w: 1.3, make: same('נפגש עם מתכת, ונוצר מלח.', e => hal(e) ? true : nob(e) || isM(e) && !inn(e, 'Hg Au') ? false : null, e => nob(e) ? 'גז אציל. הוא לא נוטה ליצור תרכובות.' : 'הוא עצמו מתכת. מלח נוצר ממתכת והלוגן.', e => 'הלוגן פירושו "יוצר מלח".', 'salt') },
  pairs: { w: 1.6, make: same('היסוד הטהור בנוי מזוגות של אטומים.', e => hal(e) || inn(e, 'O N') ? true : nob(e) ? false : null, e => 'גז אציל. הוא בנוי מאטומים בודדים.', e => hal(e) ? 'הלוגנים הם דו־אטומיים.' : `גם ${e.name} בנוי מזוגות: ${L(e.s + '₂')}.`, null, 'pairs') },
  singles: { w: 1.6, make: same('בטבע הוא נמצא כאטומים בודדים.', e => nob(e) ? true : hal(e) || alk(e) || inn(e, 'O N') ? false : null, e => alk(e) ? 'מתכת אלקלית. היא פעילה מאוד, ובטבע היא רק בתרכובות.' : `האטומים שלו באים בזוגות: ${L(e.s + '₂')}.`, e => 'גזים אצילים נמצאים בטבע כאטומים בודדים.', null, 'singles') },
  compound: { w: 2, make: same('בטבע לא מוצאים אותו לבד, רק בתוך תרכובות.', e => alk(e) ? true : nob(e) || inn(e, 'O N') ? false : null, e => nob(e) ? 'גז אציל. בטבע הוא נמצא לבד, כאטומים בודדים.' : 'הוא נמצא באוויר כיסוד.', e => 'מתכת אלקלית. היא פעילה מאוד, ולכן בטבע היא רק בתרכובות.', null, 'compound') },
  inert: { w: 1.4, make: same('ניסינו לחבר אותו ליסודות אחרים. הוא לא הגיב.', e => nob(e) ? true : alk(e) || hal(e) ? false : null, e => `${alk(e) ? 'מתכת אלקלית. היא פעילה' : 'הלוגן. הוא פעיל'} מאוד.`, e => 'גזים אצילים לא נוטים ליצור תרכובות.') },
  violent: { w: 1.1, make: same('שמנו במים. הוא הגיב חזק יותר מנתרן.', e => alk(e) ? e.n > 11 : nob(e) || inn(e, 'Fe Cu') ? false : null, e => alk(e) ? `מספר אטומי ${e.n}. התגובה חזקה יותר ככל שהמספר האטומי גדול יותר, ונתרן הוא 11.` : nob(e) ? 'גז אציל. הוא לא פעיל.' : 'רק מתכות אלקליות מגיבות כך עם מים.', e => `מתכת אלקלית עם מספר אטומי ${e.n}, גדול יותר מנתרן.`) },
  kind: { w: 1, make: s => s.kind ? { text: `המעבדה קבעה: זו ${s.kind === 'm' ? 'מתכת' : 'אל־מתכת'}.`, holds: e => e.kind ? e.kind === s.kind : null, no: e => e.id === 'H' ? 'מימן בטור 1, אבל הוא אל־מתכת.' : `${isM(e) ? 'מתכת' : 'אל־מתכת'}.`, yes: e => e.id === 'H' ? 'מימן בטור 1, אבל הוא אל־מתכת.' : `נכון, ${isM(e) ? 'מתכת' : 'אל־מתכת'}.` } : null },
  family: { w: 1.4, make: s => s.fam ? { text: `הוא שייך למשפחת ${{ alk: 'המתכות האלקליות', hal: 'ההלוגנים', nob: 'הגזים האצילים' }[s.fam]}.`, holds: e => e.fam === s.fam, no: e => e.id === 'H' ? 'מימן בטור 1, אבל הוא לא מתכת אלקלית.' : e.col ? `הוא בטור ${e.col}.` : 'הוא לא בטור של המשפחה הזו.', yes: e => `נכון, הוא בטור ${e.col}.` } : null },
  levels: { w: 1.6, make: s => s.row ? { text: s.row === 1 ? 'יש לו רמת אנרגיה אחת.' : `יש לו ${s.row} רמות אנרגיה.`, art: 'levels', k: s.row, holds: e => e.row ? e.row === s.row : null, no: e => `שורה ${e.row}, ולכן ${e.row === 1 ? 'רמה אחת' : e.row + ' רמות'}.`, yes: e => `שורה ${e.row}. מספר השורה הוא מספר הרמות.` } : null },
  valence: { w: 1.6, make: s => s.col && s.id !== 'He' ? { text: `ברמה האחרונה שלו יש ${el1(s.col)}.`, art: 'valence', k: s.col, holds: e => !e.col ? null : e.id === 'He' ? (s.col === 8 ? null : false) : e.col === s.col, no: e => e.id === 'He' ? 'גז אציל. הרמה האחרונה שלו מלאה.' : `טור ${e.col}, ולכן ${el1(e.col)} ברמה האחרונה.`, yes: e => `טור ${e.col}. מספר הטור הוא מספר אלקטרוני הערכיות.` } : null },
  charge: { w: 1.6, make: s => { const c = ion(s); return c ? { text: `בתגובה הוא ${c > 0 ? 'מסר' : 'קיבל'} ${el1(Math.abs(c))}.`, art: 'charge', k: c, holds: e => { const i = ion(e); return i !== undefined ? (e.id === 'Fe' && c === 2) || (e.id === 'Au' && c === 1) ? null : i === c : isM(e) ? (c < 0 ? false : null) : e.id === 'C' || e.id === 'Si' ? false : e.id === 'B' && c !== 3 ? false : e.id === 'H' && Math.abs(c) > 1 ? false : null; }, no: e => e.id === 'H' ? 'למימן יש רק אלקטרון אחד.' : e.id === 'B' ? 'טור 3, ולכן 3 אלקטרוני ערכיות.' : ionWhy(e), yes: ionWhy } : null; } },
  partner: { w: 2, make: s => { const m = isM(s); return ion(s) ? { text: m ? 'בתרכובת עם כלור, הוא היון החיובי.' : 'בתרכובת עם נתרן, הוא היון השלילי.', art: m ? 'plus' : 'minus', holds: e => { const i = ion(e); if (i === undefined) return isM(e) ? (e.id === 'Hg' ? null : m) : null; if (i === 0) return false; return m ? (i > 0 ? (e.id === 'Au' ? null : true) : e.fam === 'hal' ? false : null) : (i < 0); }, no: e => nob(e) ? 'גז אציל. הוא לא הופך ליון.' : isM(e) ? 'מתכת. היא מוסרת אלקטרונים, ולכן היא היון החיובי.' : 'אל־מתכת. היא מקבלת אלקטרונים, ולכן היא היון השלילי.', yes: e => isM(e) ? 'מתכת. היא מוסרת אלקטרונים ונעשית חיובית.' : 'אל־מתכת. היא מקבלת אלקטרונים ונעשית שלילית.' } : null; } },
  ionnum: { w: 1.5, one: 1, make: s => { const c = ion(s); return c && (s.n <= 20 || inn(s, 'Fe Au')) ? { text: `מצאנו יון שלו: ${s.n - c} אלקטרונים, מטען ${chg(c)}.`, art: 'charge2', k: c, holds: e => e.n === s.n, no: e => `ליון הזה יש ${s.n - c} אלקטרונים ומטען ${chg(c)}, ולכן ${s.n} פרוטונים. ל${e.name} יש ${e.n}.`, yes: e => `${s.n - c} אלקטרונים ומטען ${chg(c)} הם ${s.n} פרוטונים.` } : null; } },
  arrange: { w: 1.2, one: 1, make: s => s.n <= 20 && !s.form ? { text: `סידור האלקטרונים שלו: ${L(shells(s.n))}.`, holds: e => e.n === s.n, no: e => `ביחד אלה ${s.n} אלקטרונים. ל${e.name} יש ${e.n}.`, yes: e => `ביחד ${el1(s.n)}, וזה המספר האטומי של ${e.name}.` } : null },
  mass: { w: 1.2, one: 1, make: s => MASS[s.id] ? { text: `מספר המסה שלו ${MASS[s.id][0]}, ויש לו ${MASS[s.id][1]} נויטרונים.`, holds: e => e.n === s.n, no: e => `${L(`${MASS[s.id][0]} − ${MASS[s.id][1]} = ${s.n}`)} פרוטונים. ל${e.name} יש ${e.n}.`, yes: e => `${L(`${MASS[s.id][0]} − ${MASS[s.id][1]} = ${s.n}`)} פרוטונים.` } : null },
  iso: { w: 1.6, one: 1, make: s => ISO[s.id] ? { text: `מצאנו שני איזוטופים שלו: באחד ${s.n} פרוטונים ו־${ISO[s.id][0]} נויטרונים, ובשני ${s.n} פרוטונים ו־${ISO[s.id][1]} נויטרונים.`, holds: e => e.n === s.n, no: e => `הפרוטונים קובעים מי היסוד, לא הנויטרונים. ל${e.name} יש ${e.n} פרוטונים.`, yes: e => `${s.n} פרוטונים בשניהם, ולכן שניהם ${e.name}.` } : null },
  noshine: { w: 1, make: same('ניקינו אותו, ולא רואים ברק של מתכת.', e => isM(e) ? false : inn(e, 'I C gr di B Si At P H') ? null : true, e => 'מתכות הן בעלות ברק.', e => 'לאל־מתכות אין ברק.') },
  notsolid: { w: .7, make: same('בטמפרטורת החדר הוא לא מוצק.', e => e.state !== 'מוצק', e => 'בטמפרטורת החדר הוא מוצק.', e => `בטמפרטורת החדר הוא ${e.state}.`) },
  full: { w: 2, make: same('הרמה האחרונה שלו מלאה.', e => e.form ? null : nob(e), e => 'רק אצל הגזים האצילים הרמה האחרונה מלאה.', e => e.id === 'He' ? 'להליום יש רמה אחת, והיא מלאה ב־2 אלקטרונים.' : 'גז אציל. הרמה האחרונה שלו מלאה ב־8 אלקטרונים.') },
  noion: { w: 1.5, make: same('הוא לא נוטה להפוך ליון.', e => ion(e) === undefined ? (isM(e) ? false : null) : ion(e) === 0, e => ionWhy(e), e => ionWhy(e)) },
  sign: { w: 1.4, make: s => { const c = ion(s); return c ? { text: `היון שלו ${c > 0 ? 'חיובי' : 'שלילי'}.`, holds: e => { const i = ion(e); return i === undefined ? (isM(e) ? c > 0 : null) : i === 0 ? false : i > 0 === c > 0; }, no: ionWhy, yes: ionWhy } : null; } },
  likenoble: { w: 1.8, make: s => { const g = [2, 10, 18], n = s.n - (ion(s) || 0), nm = { 2: 'הליום', 10: 'ניאון', 18: 'ארגון' }[n]; return ion(s) && s.n <= 20 && nm ? { text: `אחרי התגובה היו לו ${n} אלקטרונים, כמו ל${nm}.`, holds: e => { const i = ion(e); return i === undefined ? null : i === 0 ? false : e.n - i === n; }, no: e => nob(e) ? 'גז אציל. הוא לא מוסר ולא מקבל אלקטרונים.' : `${ionWhy(e)} ואז יש לו ${e.n - ion(e)}.`, yes: e => `${e.n} אלקטרונים, ${ion(e) > 0 ? 'מסר' : 'קיבל'} ${el1(Math.abs(ion(e)))}, ולכן ${n}.` } : null; } },
  samecol: { w: 1.4, make: s => { const o = s.col && shuffle(TABLE.filter(e => e.col === s.col && e !== s && e.id !== 'He'))[0]; return o ? { text: `מספר אלקטרוני הערכיות שלו זהה לזה של ${o.name}.`, ref: o.id, holds: e => !e.col ? null : e === o ? false : e.id === 'He' ? (o.col === 8 || o.col === 2 ? null : false) : e.col === o.col, no: e => e === o ? 'הראיה משווה אותו ליסוד אחר, ולכן זה לא הוא עצמו.' : `הוא בטור ${e.col}, ו${o.name} בטור ${o.col}.`, yes: e => `שניהם בטור ${e.col}.` } : null; } },
  samerow: { w: 1.4, make: s => { const o = s.row && shuffle(TABLE.filter(e => e.row === s.row && e !== s && e.col))[0]; return o ? { text: `מספר רמות האנרגיה שלו זהה לזה של ${o.name}.`, ref: o.id, holds: e => !e.row ? null : e !== o && e.row === o.row, no: e => e === o ? 'הראיה משווה אותו ליסוד אחר, ולכן זה לא הוא עצמו.' : `הוא בשורה ${e.row}, ו${o.name} בשורה ${o.row}.`, yes: e => `שניהם בשורה ${e.row}.` } : null; } },
  protons: { w: .6, make: s => { if (s.form) return null; const up = Math.random() < .5, d = 1 + rnd(4), k = up ? Math.max(1, s.n - d) : s.n + d; return s.n === 1 && up ? null : { text: `יש בגרעין שלו ${up ? 'יותר' : 'פחות'} מ־${k} פרוטונים.`, holds: e => up ? e.n > k : e.n < k, no: e => `המספר האטומי שלו ${e.n}, ולכן יש לו ${e.n === 1 ? 'פרוטון אחד' : e.n + ' פרוטונים'}.`, yes: e => `המספר האטומי שלו ${e.n}, ולכן יש לו ${e.n === 1 ? 'פרוטון אחד' : e.n + ' פרוטונים'}.` }; } },
  stairs: { w: 1.3, make: s => s.kind && !s.form ? (r => ({ text: `בטבלה הוא נמצא ${r ? 'מימין' : 'משמאל'} לקו המדורג.`, holds: e => e.form || !e.kind ? null : (e.kind === 'x' && e.id !== 'H') === r, no: e => e.id === 'H' ? 'מימן יוצא דופן: הוא אל־מתכת, אבל נמצא בצד שמאל, בטור 1.' : isM(e) ? 'מתכת. המתכות משמאל לקו.' : 'אל־מתכת. האל־מתכות מימין לקו.', yes: e => e.id === 'H' ? 'מימן יוצא דופן: הוא אל־מתכת, אבל נמצא בצד שמאל, בטור 1.' : isM(e) ? 'מתכת. המתכות משמאל לקו.' : 'אל־מתכת. האל־מתכות מימין לקו.' }))(s.kind === 'x' && s.id !== 'H') : null },
};
for (const k in EV) EV[k].id = k;

// ---- מה משחקים עכשיו: אילו סוגי ראיות, מי החשודים, וכמה קל (useScience / useOwn) ----
const KIND = { atom: 'arrange mass iso protons levels valence samecol samerow full', ion: 'charge partner ionnum sign likenoble noion', fam: 'water oil knife violent family smell salt pairs singles compound inert clear look', met: 'on off flat crumb shiny heat kind noshine stairs state notsolid' };
const NOW = { ev: EV, keys: Object.keys(EV), sus: TABLE, poolB: [], poolC: [], need: 2, mode: 'mix', min: 8, max: 10 };
const make = (k, s) => { const o = NOW.ev[k].make(s); return o && o.holds(s) === true && { ...o, skill: k }; };

const rnd = n => Math.floor(Math.random() * n);
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pickW = (a, w) => { let t = a.reduce((s, x) => s + w(x), 0) * Math.random(); for (const x of a) if ((t -= w(x)) <= 0) return x; return a[a.length - 1]; };

// ---- מה סגור ומה חוזר ----
const fresh = () => ({ sk: Object.fromEntries(Object.keys(NOW.ev).map(k => [k, { p: 0, miss: 0, due: 0 }])), n: 0, solved: 0, used: [] });
const closed = q => q.p >= (q.miss ? 2 : 1);
const weight = (st, k) => { const q = st.sk[k]; if (closed(q)) return .05; if (q.miss && q.due <= st.n) return 9; if (q.miss) return .1; return NOW.ev[k].w; };
const mark = (st, k, ok, part = 1) => { const q = st.sk[k]; if (ok) q.p += part; else { q.miss++; q.p = 0; q.due = st.n + 2; } };

const POOL_C = 'H He Li C N O F Ne Na Mg Al P S Cl Ar K Ca Br I Kr Xe Rb Cs Fe Hg Au'.split(' ').map(x => EL[x]);
const POOL_B = 'Li Na K F Cl Br I He Ne Ar O Mg Al S Ca Fe gr di'.split(' ').map(x => EL[x]);
const recent = (st, e) => st.used.slice(-5).includes(e.id) ? .1 : 1;
const lead = (st, ks) => pickW(ks, k => weight(st, k));
const uniq = (es, all) => all.filter(e => es.every(v => v.holds(e) !== false));

function forged(st) { // ראיות מזויפות
  const all = NOW.keys, want = Math.min(9, all.length);
  for (let t = 0; t < 4000; t++) {
    const first = lead(st, all), sec = pickW(NOW.poolB, e => recent(st, e) * (e.fam ? 2 : 1));
    const opts = {}; for (const k of all) { const o = []; const m = make(k, sec); if (m) o.push(m); const bad = shuffle(NOW.poolB).map(x => make(k, x)).find(m => m && m.holds(sec) === false); if (bad) o.push(bad); if (o.length) opts[k] = o; }
    if (!opts[first]) continue;
    const ks = [first], rest = Object.keys(opts).filter(k => k !== first);
    while (ks.length < want && rest.length) { const k = pickW(rest, k => weight(st, k)); rest.splice(rest.indexOf(k), 1); ks.push(k); }
    if (ks.length < Math.min(want, 5)) continue;
    const ev = ks.map(k => opts[k][rnd(opts[k].length)]), n = ev.filter(v => v.holds(sec) === false).length;
    if (n < Math.min(3, ks.length >> 1) || n > Math.min(5, ks.length - 2)) continue;
    const imgs = ev.filter(v => v.img).map(v => v.img); if (new Set(imgs).size !== imgs.length) continue;
    return { type: 'B', secret: sec, ev: shuffle(ev) };
  }
}
// פתיר תמיד: כל יסוד אחר נפסל לפחות בשתי ראיות, ולכן נשאר פתרון אחד גם אם מדלגים על ראיה אחת, לא משנה איזו
const robust = (ev, sec, need = NOW.need) => NOW.sus.every(e => e === sec || ev.filter(v => v.holds(e) === false).length >= need);
function hidden(st) { // נעלם: החשודים הם כל הטבלה, וכל ראיה מצמצמת עוד קצת
  const all = NOW.keys, start = Math.min(5, NOW.sus.length >> 1); let best;
  for (let t = 0; t < 400 || !best; t++) {
    if (t > 6000) return null;
    const first = lead(st, all), cand = NOW.poolC.filter(e => make(first, e)); if (!cand.length) continue;
    const sec = pickW(cand, e => recent(st, e)), rest = all.filter(k => k !== first), lead1 = make(first, sec), pool = [lead1]; if (!lead1) continue;
    const size = 14 + Math.min(24, t >> 4);
    while (pool.length < size && rest.length) { const k = pickW(rest, k => weight(st, k)); rest.splice(rest.indexOf(k), 1); const v = make(k, sec); if (v) pool.push(v); }
    if (!robust(pool, sec)) continue;
    let ev = [...pool]; // מורידים ראיות כל עוד התיק נשאר פתיר גם בלי אחת מהן
    for (const v of shuffle(pool).sort((a, b) => weight(st, a.skill) - weight(st, b.skill))) if (v !== lead1 && ev.length > NOW.min) { const w = ev.filter(x => x !== v); if (robust(w, sec)) ev = w; }
    if (ev.length > NOW.max + (t >> 6)) continue;
    let cur = NOW.sus, left = ev; const out = []; // הסדר: קודם מה שמצמצם הכי מעט
    while (left.length) { const o = left.map(v => [v, cur.filter(e => v.holds(e) !== false).length]).sort((a, b) => b[1] - a[1]); const x = (o.find(q => q[1] < cur.length) || o[0])[0]; out.push(x); left = left.filter(v => v !== x); cur = cur.filter(e => x.holds(e) !== false); }
    if (uniq(out.slice(0, 1), NOW.sus).length < start && t < 3000) continue;
    const c = { type: 'C', secret: sec, ev: out }; if (uniq(out.slice(0, 3), NOW.sus).length > 1) return c; best = best || c;
  }
  return best;
}
const nextCase = st => { const f = NOW.mode === 'B' || NOW.mode === 'mix' && st.n % 3 === 2, c = (f ? forged : hidden)(st) || (f ? hidden : forged)(st); if (!c) return null; st.used.push(c.secret.id); return c; };
// מי יכול להיות הנעלם: מי שכל הראיות יחד מבדילות אותו מכל השאר
const solvable = need => NOW.sus.filter(s => robust(NOW.keys.map(k => make(k, s)).filter(Boolean), s, need));
function ready(easy) { // קל: אפשר לדלג על כל ראיה אחת. קשה: צריך את כולן, ויש פחות
  NOW.need = easy ? 2 : 1; NOW.min = Math.min(easy ? 8 : 5, NOW.keys.length); NOW.max = easy ? 10 : 7;
  let c = solvable(NOW.need); if (c.length < 3 && easy) { NOW.need = 1; c = solvable(1); }
  return c;
}
function useScience(kinds, groups, easy, mode) {
  const keep = new Set(kinds.flatMap(k => KIND[k].split(' ')));
  Object.assign(NOW, { ev: EV, keys: Object.keys(EV).filter(k => keep.has(k)), sus: TABLE.filter(e => groups.includes(e.n <= 20 ? 'a' : 'b')), mode });
  const c = NOW.sus.length > 4 ? ready(easy) : [];
  NOW.poolC = POOL_C.filter(e => c.includes(e)); NOW.poolB = POOL_B.filter(e => e.form || NOW.sus.includes(e));
}
function useOwn(things, easy, mode) { // כל חומר: כל סימן הוא ראיה, וגם מה שלא נכון הוא ראיה
  const S = KidLearnStudy, show = t => S.esc(S.bidi(t));
  const sus = things.map((x, i) => ({ id: 'o' + i, name: show(x.n), t: x.t || '', has: new Set(x.s), un: new Set(x.u || []) })), ev = {}, all = [...new Set(things.flatMap(x => x.s))];
  const flip = v => v === null ? null : !v;
  for (const s of all) {
    const h = e => e.has.has(s) ? true : e.un.has(s) ? null : false, n = sus.filter(e => h(e) === true).length, t = show(s), id = S.hash(s);
    ev['p' + id] = { w: n === 1 ? .25 : 1.6, make: x => h(x) === true ? { text: t, holds: h, no: e => `אצל ${e.name} זה לא נכון.`, yes: e => `אצל ${e.name} זה נכון.` } : null };
    if (n > 1) ev['n' + id] = { w: .12, make: x => h(x) === false ? { text: `<em class="not">לא נכון:</em> ${t}`, holds: e => flip(h(e)), no: e => `אצל ${e.name} זה דווקא נכון.`, yes: e => `אצל ${e.name} זה באמת לא נכון.` } : null };
  }
  for (const k in ev) ev[k].id = k;
  Object.assign(NOW, { ev, keys: Object.keys(ev), sus, mode });
  NOW.poolC = sus.length > 4 ? ready(easy) : []; NOW.poolB = sus.filter(e => e.has.size > 1);
}
if (typeof module !== 'undefined') module.exports = { NOW, useScience, useOwn, EL, EV, TABLE, make, fresh, closed, mark, nextCase, forged, hidden, robust, uniq, shells, POOL_B, POOL_C };
