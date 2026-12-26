(function(){
const Study=KidLearnStudy;
let B={},N=20,MAT=null,CFG=null;
const FIRST=['order','he2','full','al','na28','s18','nacl','mgo','cas','nat','iso2','samerow','give','notne','o28','cl17','kcl','lif','salt','hal7'];
const PRIO=['comp','why','nature','table','who','atom','fam','props'];
const PUPILS={sci:['רון נויטרון','מגי נזיום','אלי אלקטרון','הלי הליום','אורי איזוטופ'],all:['נועה כמעטי','יואב בערכי','מיקה ניחושי','רון לאבטוח','שירה מהרי']};
let NAMES=PUPILS.all;
const $=i=>document.getElementById(i);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rich=s=>s.replace(/([A-Z][a-z]?)~(.+?)~/g,(_,e,c)=>`<bdi dir="ltr">${e}<sup>${c.replace('-','−')}</sup></bdi>`).replace(/#(.+?)#/g,(_,c)=>`<bdi dir="ltr">${c.replace('-','−')}</bdi>`);
const SUP='⁰¹²³⁴⁵⁶⁷⁸⁹';
const norm=s=>s.toLowerCase().replace(/[⁰¹²³⁴-⁹]/g,c=>SUP.indexOf(c)).replace(/⁺/g,'+').replace(/[⁻−–—]/g,'-').replace(/פלוס/g,'+').replace(/מינוס/g,'-').replace(/שני(ים|י)?(?![א-ת])|שתי(ים)?(?![א-ת])/g,'2').replace(/שלושה?|שלוש/g,'3').replace(/אחד|אחת/g,'1').replace(/([א-ת])-(?=[א-ת])/g,'$1').replace(/[\s,."'״׳()־]/g,'');
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
let S;
const hand=(html,seed)=>{let n=seed*7919+13;const rnd=()=>(n=(n*16807+11)%2147483647)/2147483647-.5;let y=0;
  return html.replace(/<[^>]+>|&[^;]+;|[א-תA-Za-z0-9]/g,m=>{if(m.length>1)return m;y=y*.6+rnd()*.075;return`<i style="top:${y.toFixed(3)}em;font-size:${(1+rnd()*.13).toFixed(3)}em;opacity:${(.9+rnd()*.2).toFixed(2)}">${m}</i>`})};

function build(ids,n,seen){ // 50 to 65% of the answers hold a mistake, more often in the weak topics
  const k=Math.round(ids.length*(.5+Math.random()*.15));
  const ranked=ids.map(id=>[id,Math.random()*(/comp|why/.test(B[id].t)?1.7:1)]).sort((a,b)=>b[1]-a[1]).slice(0,k).map(x=>x[0]);
  ids.forEach(id=>seen[id]=n+1);
  return{n,seen,grade:'',graded:false,items:ids.map(id=>{const it={id,bad:ranked.includes(id),x:{},f:{},done:false,r:''};if(B[id].own)it.w=Study.options(B[id].own,CFG.pool,1)[0];if(B[id].own&&!it.w)it.bad=false;return it})};
}
function nextIds(){
  const miss=S.items.filter(i=>i.r!=='ok').map(i=>i.id),out=[];
  const free=t=>shuffle(Object.keys(B).filter(id=>B[id].t===t&&!miss.includes(id)&&!out.includes(id))).sort((a,b)=>(S.seen[a]||0)-(S.seen[b]||0));
  const each=miss.length>7?1:2;
  for(const id of miss)out.push(...free(B[id].t).slice(0,each));
  const room=N-miss.length;
  out.length=Math.min(out.length,Math.max(room,0));
  const rest=shuffle(Object.keys(B)).filter(id=>!miss.includes(id)&&!out.includes(id)).sort((a,b)=>(S.seen[a]||0)-(S.seen[b]||0)||PRIO.indexOf(B[a].t)-PRIO.indexOf(B[b].t));
  while(out.length<room&&rest.length)out.push(rest.shift());
  return[...out,...miss].slice(0,N); // the missed ones themselves come back last
}
const plain=s=>esc(Study.bidi(s));
const full=(b,w)=>b.own?plain(b.own.a):rich(b.a.replace(/[[\]]/g,'').replace(/{(\d)}/g,(_,k)=>b.s[k][w]));
const save=()=>Study.state('teacher-game',MAT.id,S);

function answer(it,i){
  const b=B[it.id];let k=0;
  return b.a.replace(/\[(.+?)\]|{(\d)}|[^[{]+/g,(m,t,s)=>{
    if(t===undefined&&s===undefined)return hand(m,i*17+k+S.n);
    const id=k++,x=it.x[id],txt=s?(it.bad?it.w||b.s[s][1]:b.s[s][0]):t,lt=b.own?/^[^א-ת]+$/.test(txt):/[~#]/.test(txt)||/^\d+$/.test(txt);
    let h=`<button type="button" class="p" data-i="${i}" data-k="${id}" aria-pressed="${!!x}"${it.done?' disabled':''}>${hand(b.own?plain(txt):rich(txt),i*31+id+S.n)}</button>`;
    if(x)h+=it.done?(it.f[id]?`<span class="red wrote"><bdi dir="${lt?'ltr':'rtl'}">${esc(it.f[id])}</bdi></span>`:''):`<input class="fix" id="f${i}-${id}" data-i="${i}" data-k="${id}" dir="${lt?'ltr':'rtl'}" style="--w:${s&&b.s[s][3]?250:lt?110:170}px" maxlength="60" autocomplete="off" spellcheck="false" aria-label="מה נכון במקום" placeholder="${lt?'':'מה נכון?'}" value="${esc(it.f[id]||'')}">`;
    return h;
  });
}
function parts(b){const o=[];b.a.replace(/\[(.+?)\]|{(\d)}/g,(_,t,s)=>o.push(s===undefined?-1:+s));return o}
function judge(it){
  const b=B[it.id],p=parts(b),hit=Object.keys(it.x).filter(k=>it.x[k]).map(Number);
  if(!it.bad)return hit.length?'fp':'ok';
  const wrong=p.map((s,k)=>s>=0?k:-1).filter(k=>k>=0),got=hit.filter(k=>wrong.includes(k));
  if(!got.length)return hit.length?'off':'missed';
  if(hit.length>got.length)return'extra';
  if(got.some(k=>!b.s[p[k]][2].test(norm(it.f[k]||''))))return'fix';
  return got.length<wrong.length?'half':'ok';
}
const typed=it=>Object.keys(it.x).some(k=>it.x[k]&&(it.f[k]||'').trim());
function note(it,i){
  const b=B[it.id],key=`<span class="key pt-key">${full(b,0)}</span>`;
  const head={ok:it.bad?'תפסת ותיקנת נכון':'נכון, אין פה טעות',missed:'ברחה לך טעות',off:'הטעות במקום אחר',extra:'מצאת, אבל פסלת גם משהו נכון',fp:'התשובה הייתה נכונה',half:'יש פה עוד טעות אחת',fix:typed(it)?'מצאת את הטעות. במחוון כתוב תיקון אחר':'מצאת את הטעות'}[it.r];
  return`<aside class="note"><strong>${it.r==='ok'?V:''}${head}</strong>${it.bad&&it.r!=='ok'?key+'<br>':''}${b.own?plain(b.w):rich(b.w)}${it.r==='fix'&&typed(it)&&!it.self?`<div><button type="button" data-ok="${i}">לזה התכוונתי</button><button type="button" data-no="${i}">טעיתי</button></div>`:''}</aside>`;
}
const V='<svg class="tick v" viewBox="0 0 62 54" role="img" aria-label="נכון"><path d="M7 29c7 4 11 11 14 19C29 31 41 15 58 4"/></svg>',X='<svg class="tick" viewBox="0 0 62 54" role="img" aria-label="לא נכון"><path d="M11 7c10 12 25 25 40 39"/><path d="M51 6C39 16 23 33 10 48"/></svg>';
function mark(it,i){
  if(it.done)return it.bad?X:V;
  const on=Object.values(it.x).some(Boolean);
  return`<button type="button" class="go${on?' on':''}" data-go="${i}">${on?'תיקנתי':'✓ נכון'}</button>`;
}
function row(i){
  const it=S.items[i],b=B[it.id];
  return`<div class="main"><p class="q"><b>${i+1}.</b> ${b.own?plain(b.q):rich(b.q)} <small>(${100/S.items.length} נק')</small></p><div class="ans t${i%3}">${answer(it,i)}</div></div><div class="mark">${mark(it,i)}</div>${it.done?note(it,i):''}`;
}
function fit(li){const n=li.querySelector('.note');if(n)li.style.setProperty('--h',n.offsetHeight+30+'px')}
function paint(i){const li=$('list').children[i];li.className=S.items[i].done?'done':'';li.innerHTML=row(i);fit(li)}
const RING='<svg class="ring" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M58 6C28 1 5 22 6 50c1 28 24 45 48 43 26-2 42-21 40-46C92 22 72 6 44 9"/></svg>';
function foot(){
  const left=S.items.filter(i=>!i.done).length,good=S.items.filter(i=>!i.bad).length,pts=100/S.items.length,real=good*pts;
  $('pts').textContent=pts;
  $('top').innerHTML=S.graded?RING+`<span>${esc(S.grade)}</span>`:'';
  $('grade').innerHTML=left?'':S.graded?(+S.grade===real?'<p>זה גם הציון לפי המחוון.</p>':`<p>לפי המחוון הציון הוא <b>${real}</b>: ${good} תשובות נכונות לגמרי.</p>`):`<p><b>איזה ציון מגיע?</b><br>${pts} נקודות לכל תשובה שהייתה נכונה לגמרי.</p><div class="circle">${RING}<input id="g" inputmode="numeric" maxlength="3" dir="ltr" autocomplete="off" aria-label="ציון" placeholder="?" value="${esc(S.grade)}"></div><button type="button" class="go" id="give">תן ציון</button>`;
  if(!S.graded){$('end').innerHTML='';return}
  const bad=S.items.filter(i=>i.bad),caught=bad.filter(i=>!/missed|off/.test(i.r)).length,
   sets=[['טעויות שברחו לך',/missed|off|half/],['היה נכון, ופסלת',/fp|extra/],['מצאת, והתיקון עוד לא יושב',/fix/]].map(([h,r])=>[h,S.items.filter(i=>r.test(i.r))]).filter(x=>x[1].length),
   nm=NAMES[(S.n+1)%NAMES.length];
  $('end').innerHTML=`<h2>תפסת ${caught} מתוך ${bad.length} טעויות</h2><p>${sets.length?'על זה כדאי לחזור:':'לא ברח לך כלום, וגם לא פסלת שום דבר נכון.'}</p><div class="lists">${sets.map(([h,l])=>`<section><h3>${h}</h3>${l.map(i=>`<article><p>${B[i.id].own?plain(B[i.id].q):rich(B[i.id].q)}</p><p class="a">${full(B[i.id],0)}</p></article>`).join('')}</section>`).join('')}</div><button type="button" class="next" id="next">${sets.length?`למבחן של ${nm}, לפי מה שפספסת`:`למבחן של ${nm}, עם שאלות אחרות`}</button>`;
}
function draw(){$('name').innerHTML=hand(NAMES[S.n%NAMES.length],S.n);$('list').innerHTML=S.items.map((_,i)=>`<li${S.items[i].done?' class="done"':''}>${row(i)}</li>`).join('');[...$('list').children].forEach(fit);foot()}
function commit(i){
  const it=S.items[i];if(it.done)return;
  it.done=true;it.r=judge(it);Study.mark(MAT.id,it.id,it.r==='ok');paint(i);save();
  const n=S.items.findIndex(x=>!x.done);
  if(n<0){foot();$('g').focus({preventScroll:true})}
}
function give(){
  const v=$('g').value.trim();if(!/^\d{1,3}$/.test(v)||+v>100){$('g').value='';$('g').focus();return}
  S.grade=v;S.graded=true;save();foot();document.body.classList.add('kst-money');
  const ok=S.items.filter(i=>i.r==='ok').length;if(ok>=S.items.length*.6)Study.reward(MAT,Math.min(5,1+(ok/5|0)),'אתה המורה');$('end').scrollIntoView({behavior:'smooth',block:'nearest'});
}
document.addEventListener('click',e=>{
  const p=e.target.closest('button');if(!p)return;const d=p.dataset;
  if(p.classList.contains('p')){const it=S.items[d.i];it.x[d.k]=!it.x[d.k];paint(+d.i);save();if(it.x[d.k])$(`f${d.i}-${d.k}`).focus()}
  else if(d.go)commit(+d.go);
  else if(d.ok||d.no){const i=+(d.ok||d.no),it=S.items[i];it.self=1;
    if(d.ok){const w=parts(B[it.id]).map((s,k)=>s>=0?k:-1).filter(k=>k>=0);it.r=w.every(k=>it.x[k])?'ok':'half';if(it.r==='ok')Study.mark(MAT.id,it.id,true)}
    paint(i);save();if(S.graded)foot()}
  else if(p.id==='give')give();
  else if(p.id==='reset')begin();
  else if(p.id==='other')menu();
  else if(p.id==='next'){document.body.classList.remove('kst-money');S=build(nextIds(),S.n+1,S.seen);save();draw();scrollTo(0,0)}
});
document.addEventListener('input',e=>{const t=e.target;if(t.classList.contains('fix')){S.items[t.dataset.i].f[t.dataset.k]=t.value;save()}else if(t.id==='g')S.grade=t.value});
document.addEventListener('keydown',e=>{
  if(e.key!=='Enter')return;const t=e.target;
  if(t.id==='g')give();
  else if(t.classList.contains('fix')){e.preventDefault();const all=[...t.closest('li').querySelectorAll('.fix')],n=all.find(x=>x!==t&&!x.value.trim());if(n)n.focus();else commit(+t.dataset.i)}
});
addEventListener('resize',()=>[...$('list').children].forEach(fit));
const T=[[1,'H',1,1],[2,'He',1,8],[3,'Li',2,1],[4,'Be',2,2],[5,'B',2,3],[6,'C',2,4],[7,'N',2,5],[8,'O',2,6],[9,'F',2,7],[10,'Ne',2,8],[11,'Na',3,1],[12,'Mg',3,2],[13,'Al',3,3],[14,'Si',3,4],[15,'P',3,5],[16,'S',3,6],[17,'Cl',3,7],[18,'Ar',3,8],[19,'K',4,1],[20,'Ca',4,2]];
const HE='מימן הליום ליתיום בריליום בור פחמן חנקן חמצן פלואור ניאון נתרן מגנזיום אלומיניום צורן זרחן גופרית כלור ארגון אשלגן סידן'.split(' ');
$('grid').innerHTML=[1,2,3,4,5,6,7,8].map(c=>`<i>${c}</i>`).join('')+T.map(([z,s,r,c])=>`<span style="grid-area:${r+1}/${c}"><small>${z}</small>${s}<small>${HE[z-1]}</small></span>`).join('');

// ---------- בחירת החומר ----------
const TOPIC={comp:'תרכובות ויונים',why:'למה נוצר יון',who:'מי היון הזה',nature:'בטבע ובתגובה',table:'הטבלה',atom:'בתוך האטום',fam:'משפחות',props:'מתכות ואל־מתכות'};
const near=own=>{const a=norm(own.a);return{test:v=>v===a||a.length>2&&v.length>2&&(v.includes(a)||a.includes(v)&&v.length>=a.length*.6)}};
function rows(m){return m.sci?Object.keys(SCI).map(id=>({id,t:SCI[id].t})):Study.questions(m).map(q=>({id:q.id,t:q.t||'',q}))}
const pickRows=c=>rows(c.mat).filter(r=>!c.pick.t||c.pick.t.includes(r.t));
function load(c){
  CFG=c;MAT=c.mat;let r=pickRows(c);if(c.weak){const w=Study.weak(MAT.id,r.map(x=>x.id));r=r.filter(x=>w.includes(x.id))}
  B={};c.pool=MAT.sci?[]:Study.questions(MAT);
  for(const x of r)B[x.id]=MAT.sci?SCI[x.id]:{t:x.t,q:x.q.q,a:'{0}',own:x.q,s:[[x.q.a,'',near(x.q),x.q.a.length>14?1:0]],w:x.q.y||""};
  N=[20,10,5,4,2,1].find(k=>k<=Math.min(+c.opts.n,r.length));NAMES=MAT.sci?PUPILS.sci:PUPILS.all;
  $('title').textContent=MAT.sci?'מבחן במדעים: אטומים, יונים והטבלה המחזורית':`מבחן: ${MAT.name}`;$('pt').hidden=!MAT.sci;
}
function begin(){
  const ids=Object.keys(B),first=MAT.sci?FIRST.filter(id=>B[id]):[],perTopic=shuffle(ids);
  const mix=[];const by={};perTopic.forEach(id=>(by[B[id].t]=by[B[id].t]||[]).push(id));while(mix.length<ids.length)for(const t in by)if(by[t].length)mix.push(by[t].shift());
  S=build([...first,...mix.filter(id=>!first.includes(id))].slice(0,N),0,{});save();show();
}
function show(){document.body.classList.toggle('kst-money',!!S.graded);draw();scrollTo(0,0);document.fonts?.ready.then(()=>[...$('list').children].forEach(fit))}
const saved=m=>{const s=Study.state('teacher-game',m.id);if(!s||!Array.isArray(s.items)||!s.items.length)return null;const have=new Set(rows(m).map(r=>r.id));return s.items.every(i=>have.has(i.id))?s:null};
function menu(){
  document.body.classList.remove('kst-money');
  Study.setup({game:'teacher-game',title:'אתה המורה',sub:'תלמיד מומצא כבר ענה על המבחן, ויש לו טעויות. מוצאים אותן בעט אדום, מתקנים ונותנים ציון. המבחן הבא נבנה ממה שפספסתם.',
    fit:m=>m.sci||Study.questions(m).length>3?'':'צריך לפחות 4 שאלות',
    topics:m=>Study.topicGroup(rows(m)).map(g=>({...g,items:g.items.map(([t])=>[t,m.sci?TOPIC[t]:t])})),
    opts:[{id:'n',label:'כמה שאלות במבחן',values:[['5','5'],['10','10'],['20','20']],def:'20'}],
    count:c=>{const n=pickRows(c).length;return{n,err:n?'':'צריך לבחור לפחות נושא אחד',label:k=>k===1?'שאלה אחת במאגר':`${k} שאלות במאגר`}},
    weakCount:c=>Study.weak(c.mat.id,pickRows(c).map(r=>r.id)).length,
    resume:c=>{const s=saved(c.mat);return s&&!s.graded&&s.items.some(i=>i.done||Object.keys(i.x).length)?'להמשיך במבחן שהתחלתם':''},
    start:(c,resume)=>{if(resume){load({...c,weak:false,pick:{}});S=saved(MAT);show()}else{load(c);begin()}}});
}
menu();
})();
