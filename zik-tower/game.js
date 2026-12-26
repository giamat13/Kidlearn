/* ===== drawing kit: everything is original vector art ===== */
const NS='http://www.w3.org/2000/svg',svg=document.getElementById('g');
const INK='#1c1433';
function G(html,parent,attrs){const g=document.createElementNS(NS,'g');g.innerHTML=html||'';for(const k in attrs||{})g.setAttribute(k,attrs[k]);(parent||layer.world).appendChild(g);return g}
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
function T(x,y,s,size=20,fill='#fff',w=600,ltr=false,extra=''){return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${w}" fill="${fill}" text-anchor="middle" direction="${ltr?'ltr':'rtl'}" ${extra}>${esc(s)}</text>`}
function lines(s,max){const out=[''];for(const w of String(s).split(' ')){const c=out[out.length-1];if(c&&(c+' '+w).length>max)out.push(w);else out[out.length-1]=c?c+' '+w:w}return out}
const R=(x,y,w,h,r,fill,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
const C=(x,y,r,fill,extra='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const E=(x,y,rx,ry,fill,extra='')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const P=(d,fill,extra='')=>`<path d="${d}" fill="${fill}" ${extra}/>`;
const OL=(w=3)=>`stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const grad=(id,a,b,extra='x1="0" y1="0" x2="0" y2="1"')=>`<linearGradient id="${id}" ${extra}><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const radial=(id,a,b)=>`<radialGradient id="${id}" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`;
const DEFS=`<defs>
${radial('hero','#fff8cf','#ff9d1c')}${radial('halo','#ffd45a','#ffd45a00')}
${radial('silver','#ffffff','#8d97b5')}${radial('copper','#ffc69a','#a4501f')}${radial('gold','#fff0a8','#d69212')}
${radial('nucGood','#b8ffd0','#2fae6a')}${radial('nucBad','#ffd0bd','#e4603f')}${radial('el','#ffffff','#ffc21f')}${radial('inner','#e8f8ff','#4aa8e0')}
${radial('orb','#ffffff','#b9b4ea')}${radial('moon','#fffdf0','#ffe9a8')}
${grad('water','#7fd8ff','#1f6fc0')}${grad('oil','#ffe08a','#c8871a')}${grad('wood','#b9774a','#7a4628')}${grad('stone','#8f8aa8','#57516f')}${grad('metal','#eef2ff','#8c94b4')}
</defs>`;

/* ---------- backgrounds ---------- */
const THEMES={
 canyon:['#3b2a6e','#ff9a6b','#8a4a78','#5d2f62','#c9734a','#7a3b39'],
 night:['#0f1440','#3d4a9a','#26306b','#1a2150','#3f7a63','#243a4a'],
 cliff:['#3f8fd6','#c5ecff','#7fa8cc','#56809f','#79b35a','#6a5040'],
 cave:['#0d0a1c','#2c2148','#221a3a','#17112b','#4d4468','#241d38'],
 village:['#6fa8ee','#ffe3c2','#a8c8a0','#6f9f7e','#69b25c','#5b4636'],
 sky:['#2f7fdc','#d8f3ff','#a9d2ee','#7fb0d8','#7ab863','#66503c'],
 mill:['#4f9fd8','#e2f6d8','#7fb58a','#4c8a6a','#5ea850','#54402f'],
 snow:['#526aa8','#dbe8ff','#a9b8dc','#7d8fbe','#eef4ff','#6c6f99'],
 forge:['#241326','#7a3426','#3b1d2a','#2a1420','#6b5a66','#2c1d26'],
 castle:['#171246','#7b4f9e','#3a2a6e','#261c52','#5a4f86','#2a2248']};
function background(theme,gap){
  const [a,b,far,near,top,soil]=THEMES[theme];let s=`<defs>${grad('sky',a,b)}</defs>`+R(0,0,1000,625,0,'url(#sky)');
  if(['night','castle','cave'].includes(theme)){for(let i=0;i<46;i++)s+=C((i*137)%1000,(i*89)%330+10,i%5?1.4:2.6,theme==='cave'?'#9a86d8':'#fff',`class="twinkle" style="animation-delay:${i%7*.3}s"`)}
  if(theme==='night'||theme==='castle')s+=C(150,185,70,'url(#halo)')+C(150,185,34,'url(#moon)');
  if(['cliff','village','sky','mill'].includes(theme))for(const [x,y,k] of [[140,150,1],[520,120,.7],[850,190,1.2]])s+=`<g transform="translate(${x} ${y}) scale(${k})" opacity=".85">${E(0,0,60,20,'#fff')}${C(-18,-10,24,'#fff')}${C(16,-16,30,'#fff')}</g>`;
  if(theme==='cave'){s+=P('M0 0H1000V60L950 130L900 50L820 90L770 40L700 120L640 45L560 70L500 30L430 100L370 40L300 75L230 35L170 125L110 45L50 90L0 50Z',near);
    for(const [x,y] of [[60,430],[940,400],[120,470]])s+=P(`M${x} ${y}l14 -34l14 34l-6 30h-16Z`,'#8fe3ff','opacity=".7"')+P(`M${x+26} ${y+10}l10 -24l10 24l-4 20h-12Z`,'#c79bff','opacity=".7"')}
  else if(theme==='forge'){for(let y=110;y<500;y+=44)for(let x=(y/44%2)*40-40;x<1000;x+=84)s+=R(x,y,78,38,6,'#ffffff','opacity=".045"')}
  else{s+=P('M0 380Q90 300 190 350T400 320Q520 250 640 340T850 300Q940 270 1000 330V520H0Z',far,'opacity=".8"')+P('M0 440Q140 370 280 425T560 415Q700 360 820 420T1000 405V520H0Z',near)}
  if(theme==='castle'){s+=R(80,190,90,310,4,'#1d1540')+R(64,170,122,34,4,'#1d1540')+P('M60 172L125 90L190 172Z','#4a2f74')+R(112,230,26,40,13,'#ffd76a')+R(112,330,26,40,13,'#ffd76a')}
  /* ground */
  const piece=(x,w)=>R(x,500,w,125,0,soil)+R(x,494,w,22,9,top)+Array.from({length:Math.floor(w/60)},(_,i)=>E(x+30+i*60,520+(i%3)*6,9,4,'#00000033')).join('');
  if(gap){s+=R(gap[0],500,gap[1]-gap[0],125,0,'#120c26')+P(`M${gap[0]} 610q50 -16 100 0t100 0t100 0t100 0V625H${gap[0]}Z`,'#3f8fd6')+piece(0,gap[0])+piece(gap[1],1000-gap[1])}else s+=piece(0,1000);
  return s;
}
/* ---------- characters and objects (drawn around 0,0) ---------- */
function heroArt(){return `<g class="bob">${C(0,-2,56,'url(#halo)')}
 ${P('M-14 -24Q-22 -52 -2 -44Q-2 -68 14 -46Q30 -50 16 -24Z','#ff7a1a',OL(3)+' class="flame"')}
 ${C(0,0,30,'url(#hero)',OL(3.5))}
 ${E(-11,-5,8,10,'#fff',OL(2))}${E(11,-5,8,10,'#fff',OL(2))}${C(-13,-4,4.5,INK)}${C(9,-4,4.5,INK)}${C(-15,-6,1.6,'#fff')}${C(7,-6,1.6,'#fff')}
 ${P('M-9 11Q0 19 9 11','none',OL(3))}${E(-19,7,5,3,'#ff6b6b','opacity=".55"')}${E(19,7,5,3,'#ff6b6b','opacity=".55"')}
 ${R(-17,27,12,12,5,INK)}${R(5,27,12,12,5,INK)}</g>`}
const label=(name,y=44)=>{const w=Math.max(56,name.length*11+20);return R(-w/2,y-17,w,25,12,INK,'opacity=".88"')+T(0,y+1,name,17,'#fff')};
const chunk=(fill,sym,name)=>P('M-34 8L-26 -22L-4 -34L24 -26L36 -2L26 24L-6 30L-28 24Z',fill,OL(3.5))+P('M-26 -22L-6 -8L24 -26M-6 -8L-6 30M-6 -8L36 -2','none','stroke="#ffffff88" stroke-width="2"')+(sym?C(0,-2,17,'#fff',OL(2))+T(0,5,sym,19,INK,800,true):'')+label(name);
const ART={
 copper:n=>chunk('url(#copper)','',n),
 sulfur:n=>[[-22,6,.9],[18,8,.8],[0,-8,1.25]].map(([x,y,k])=>`<g transform="translate(${x} ${y}) scale(${k})">${P('M0 -28L14 -8L10 20L-10 20L-14 -8Z','#ffe345',OL(3))}${P('M0 -28L0 20M-14 -8L14 -8','none','stroke="#c79a00" stroke-width="2"')}</g>`).join('')+label(n),
 coal:n=>P('M-34 14L-28 -14L-8 -20L0 -32L22 -22L34 2L28 24L-18 28Z','#2b2836',OL(3.5))+P('M-28 -14L-6 2L22 -22M-6 2L-18 28M-6 2L34 2','none','stroke="#6c6884" stroke-width="2.5"')+label(n),
 graphite:n=>P('M-36 -6L-14 -26L36 -18L14 2Z','#8b8fa6',OL(3))+P('M-36 -6L14 2V26L-36 16Z','#4b4e62',OL(3))+P('M14 2L36 -18V6L14 26Z','#33364a',OL(3))+P('M-34 2L12 10M-34 10L12 18','none','stroke="#a7abc4" stroke-width="2"')+label(n),
 diamond:n=>P('M-34 -12L-18 -30H18L34 -12L0 30Z','#aef1ff',OL(3.5))+P('M-34 -12H34M-18 -30L-10 -12L0 30L10 -12L18 -30M-10 -12L0 -30L10 -12','none','stroke="#3aa9c9" stroke-width="2.5"')+`<g class="twinkle">${P('M22 -30l3 8l8 3l-8 3l-3 8l-3 -8l-8 -3l8 -3Z','#fff')}</g>`+label(n),
 phos:n=>P('M-30 10Q-36 -18 -10 -22Q4 -38 22 -20Q40 -8 28 16Q14 34 -10 28Q-28 28 -30 10Z','#d9424f',OL(3.5))+C(-10,-4,5,'#f4828b')+C(12,8,7,'#a82835')+C(14,-12,4,'#f4828b')+label(n),
 metal:(sym,n)=>chunk('url(#silver)',sym,n),
 gas:(sym,n)=>R(-12,-44,24,12,4,'url(#stone)',OL(3))+R(-6,-52,12,10,3,'#e4603f',OL(3))+R(-27,-34,54,64,18,'url(#metal)',OL(3.5))+R(-19,-18,38,34,8,'#fff',OL(2))+T(0,7,sym,22,INK,800,true)+R(-21,-28,6,48,3,'#ffffffaa')+label(n,50),
 ingot:(sym,n,fill)=>P('M-40 20L-28 -12H28L40 20Z',fill,OL(3.5))+P('M-28 -12L-20 -22H20L28 -12Z','#ffffffaa',OL(3))+T(0,13,sym,23,INK,800,true)+label(n),
 liquid:(sym,n)=>P('M-9 -40H9V-20L28 10Q34 30 14 30H-14Q-34 30 -28 10L-9 -20Z','#dff3ff',OL(3.5))+P('M-21 4L21 4L27 14Q30 27 14 27H-14Q-30 27 -27 14Z','url(#silver)')+T(0,21,sym,18,INK,800,true)+R(-12,-46,24,9,3,'#b9774a',OL(3))+label(n),
 creature:(sym,n,fill)=>C(0,-4,35,fill||'url(#orb)',OL(3.5))+T(0,-8,sym,24,INK,800,true)+C(-10,7,3.5,INK)+C(10,7,3.5,INK)+P('M-7 17Q0 22 7 17','none',OL(2.5))+label(n,48),
 medal:t=>C(0,0,34,'url(#gold)',OL(3.5))+C(0,0,27,'none','stroke="#fff6" stroke-width="2"')+T(0,10,t,30,INK,800,true)
};
const shelf=(y=228)=>P(`M70 92V${y}M930 92V${y}`,'none','stroke="#c9a57a" stroke-width="5" stroke-dasharray="3 5"')+R(48,y,904,18,9,'url(#wood)',OL(3))+P(`M70 ${y+7}H420M520 ${y+11}H880`,'none','stroke="#00000033" stroke-width="2"');
function jar(kind,name){
  let inside='';
  if(kind==='water')inside=P('M-52 -30Q-30 -44 0 -30T52 -30V44Q52 58 38 58H-38Q-52 58 -52 44Z','url(#water)')+C(-20,10,6,'#ffffff77')+C(18,28,9,'#ffffff55')+C(8,-6,4,'#ffffff88');
  if(kind==='oil')inside=P('M-52 -30H52V44Q52 58 38 58H-38Q-52 58 -52 44Z','url(#oil)')+E(0,-30,52,8,'#ffeeb0')+E(-18,16,7,11,'#ffffff55');
  if(kind==='air')inside=P('M-34 -20q22 -16 40 0t24 -6M-38 14q24 -14 44 2t26 -4M-26 42q16 -10 30 0t18 -4','none','stroke="#fff" stroke-width="5" stroke-linecap="round" class="twinkle"');
  return inside+P('M-56 -66V42Q-56 62 -36 62H36Q56 62 56 42V-66','#ffffff1f','stroke="#e8f6ff" stroke-width="6" stroke-linecap="round"')+R(-64,-76,128,14,7,'#e8f6ff',OL(3))+R(-42,-52,9,80,4,'#ffffff88')+label(name,96);
}
function house(roof,sign){return R(-95,-70,190,150,10,'#ffe9c4',OL(4))+P('M-118 -62L0 -150L118 -62Z',roof,OL(4))+R(58,-140,24,44,4,'#b9774a',OL(3))+C(0,-96,17,'#8fd6ff',OL(3))+P('M-38 80V16Q-38 -22 0 -22T38 16V80Z','#6d3f2a',OL(4))+C(20,38,5,'url(#gold)')+R(-70,-2,26,30,6,'#8fd6ff',OL(3))+R(44,-2,26,30,6,'#8fd6ff',OL(3))+sign.map((t,i)=>R(-96,98+i*30,192,28,9,INK,'opacity=".85"')+T(0,118+i*30,t,19,'#fff')).join('')}
const rockArt=P('M-110 40L-92 -50L-42 -112L30 -104L96 -46L112 40Z','url(#stone)',OL(5))+P('M-42 -112L-20 -50L-60 -6M-20 -50L40 -30L96 -46M40 -30L30 20','none','stroke="#3b3656" stroke-width="4" stroke-linecap="round"')+P('M-70 -55L-48 -80','none','stroke="#ffffff66" stroke-width="6" stroke-linecap="round"');
const anvilArt=P('M-70 -40H60Q82 -40 92 -24Q62 -22 46 -8H22L30 20H46V36H-46V20H-28L-18 -8Q-54 -10 -70 -40Z','url(#stone)',OL(4))+R(-62,-40,116,8,3,'#ffffff55')+R(-54,36,108,22,6,'url(#wood)',OL(4));
const hammerArt=R(-6,-6,100,13,6,'url(#wood)',OL(3))+R(-30,-28,34,56,7,'url(#metal)',OL(4));
const fireArt=(k=1)=>`<g transform="scale(${k})">${R(-48,6,96,16,8,'url(#wood)',OL(3))}<g class="flame">${P('M-36 6Q-50 -30 -18 -48Q-22 -24 -6 -28Q-12 -62 14 -86Q12 -52 32 -40Q56 -16 36 6Z','#ff6a1a',OL(3))}${P('M-20 6Q-26 -18 -4 -26Q0 -14 6 -28Q10 -46 16 -50Q14 -28 24 -16Q32 -4 20 6Z','#ffd23f')}</g></g>`;
function burst(x,y,r,color='#ffb52e'){let d='';for(let i=0;i<24;i++){const t=i/24*6.283,q=i%2?r*.55:r;d+=(i?'L':'M')+(x+q*Math.cos(t))+' '+(y+q*Math.sin(t))}return P(d+'Z',color,OL(4))+C(x,y,r*.34,'#fff6b8')}
/* ===== Zik defends the tower: every shot is an answer ===== */
const $=i=>document.getElementById(i);
const layer={};
for(const n of ['bg','world','fx','ui','over'])layer[n]=document.createElementNS(NS,'g');
svg.innerHTML=DEFS;for(const n in layer)svg.appendChild(layer[n]);
const Study=KidLearnStudy,shuffle=Study.shuffle;
let MAT=null,OPT={time:'75',lvl:'reg'},CFG=null;
/* wraps and shrinks a text until it fits: [size, lines] */
function fit(s,w,h,sizes){for(const z of sizes){const ls=lines(s,Math.max(4,Math.floor(w/(z*.54))));if(ls.length*z*1.18<=h&&ls.every(l=>l.length*z*.54<=w*1.08))return[z,ls]}const z=sizes[sizes.length-1];return[z,lines(s,Math.floor(w/(z*.54))).slice(0,Math.max(1,Math.floor(h/(z*1.18))))]}
const move=(el,x,y,k=1,r=0)=>el.setAttribute('transform',`translate(${x} ${y}) rotate(${r}) scale(${k})`);

/* ---------- content: only the teacher's sheet and the class PDFs ----------
   A fact has several forms; each time it comes back it looks different. */
const NAMES={Li:'ליתיום',Na:'נתרן',K:'אשלגן',Mg:'מגנזיום',Ca:'סידן',F:'פלואור',Cl:'כלור',O:'חמצן',S:'גופרית',Ne:'ניאון',Ar:'ארגון'};
const facts={};
const fact=(id,topic,why,memo,forms)=>facts[id]={id,topic,why,memo,forms};
const FAM={alk:'אלקליות',hal:'הלוגנים',nob:'אצילים'},FAMO=Object.entries(FAM);
function sciFacts(){
const ION=[['+1'],['+2'],['−1'],['−2'],['no','לא יון']];
const SHELLS={Li:[2,1],Na:[2,8,1],K:[2,8,8,1],Mg:[2,8,2],Ca:[2,8,8,2],F:[2,7],Cl:[2,8,7],O:[2,6],S:[2,8,6],Ne:[2,8],Ar:[2,8,8]};
const IN={Na:['NaCl'],K:['KCl','KF'],Li:['LiF'],Mg:['MgO','MgS'],Ca:['CaO','CaS'],F:['LiF','NaF'],Cl:['NaCl','KCl'],O:['MgO','CaO'],S:['CaS','MgS']};
for(const e in IN){
  const q={Na:1,K:1,Li:1,Mg:2,Ca:2,F:1,Cl:1,O:2,S:2}[e],metal=['Na','K','Li','Mg','Ca'].includes(e),a=(metal?'+':'−')+q,sh=SHELLS[e],c=IN[e];
  const two=x=>x.match(/[A-Z][a-z]?/g);
  fact('i'+e,'יונים',metal?`${NAMES[e]} מתכת: נותן ${q}. נותנים = פלוס`:`${NAMES[e]} אל-מתכת: מקבל ${q}. מקבלים = מינוס`,`${NAMES[e]}: \u2066${a}\u2069`,[
    {kind:'shells',sym:e,shells:sh,ask:'איזה יון יהיה?',opts:ION,a},
    {kind:'compound',sym:e,compound:c[0],ask:'איזה יון המסומן?',opts:ION,a},
    {kind:'text',text:`ב-${c[c.length-1]}`,sub:`מי מהם \u2066${a}\u2069?`,opts:two(c[c.length-1]).map(x=>[x,NAMES[x]]),a:e}]);
}
for(const e of ['Ne','Ar'])fact('i'+e,'יונים','הרמה האחרונה כבר מלאה: גז אציל לא הופך ליון',`${NAMES[e]}: לא יון`,[{kind:'shells',sym:e,shells:SHELLS[e],ask:'איזה יון יהיה?',opts:ION,a:'no'}]);
const Q=(text,opts,a,sub)=>({kind:'text',text,sub,opts:opts.map(o=>[o,o]),a});
fact('w1','יונים','כדי שהרמה האחרונה תהיה מלאה, כמו בגזים אצילים','אטום הופך ליון כדי למלא את הרמה האחרונה',[Q('למה אטום הופך ליון?',['למלא את הרמה האחרונה','להוסיף פרוטונים','להגדיל את הגרעין'],'למלא את הרמה האחרונה')]);
fact('w2','יונים','רק אלקטרונים עוברים. פרוטונים לא יוצאים מהגרעין','ביון משתנה רק מספר האלקטרונים',[Q('מה עובר כשנוצר יון?',['אלקטרונים','פרוטונים','נויטרונים'],'אלקטרונים')]);
/* families */
const TRAITS={alk:['רכות, נחתכות בסכין','נשמרות בשמן או בנפט','עם מים פולטות מימן','בטור הראשון','צפות על המים'],
 hal:['רעילים, ריח חריף','יוצרים מלחים עם מתכות','7 אלקטרוני ערכיות','טהור: שני אטומים יחד'],
 nob:['חסרי צבע וריח','כמעט לא יוצרים תרכובות','בטור 8, רמה אחרונה מלאה']};
let fn=0;
for(const k in TRAITS)for(const t of TRAITS[k]){
  const others=Object.keys(TRAITS).filter(x=>x!==k).map((x,i)=>TRAITS[x][(fn+i)%TRAITS[x].length]);
  fact('f'+fn++,'משפחות',`זה של ${FAM[k]}`,`${t}: ${FAM[k]}`,[{kind:'text',text:t,sub:'של איזו משפחה?',opts:FAMO,a:k},{kind:'text',text:FAM[k],sub:'מה נכון עליהם?',opts:[t,...others].map(o=>[o,o]),a:t}]);
}
/* how it is found */
const FORM={cmp:'רק בתרכובת',one:'אטום בודד',two:'זוג אטומים'};
const NAT=[['נתרן','cmp'],['אשלגן','cmp'],['ניאון','one'],['ארגון','one'],['כלור טהור','two'],['פלואור טהור','two']];
NAT.forEach(([t,k],i)=>{const others=['cmp','one','two'].filter(x=>x!==k).map(x=>NAT.filter(n=>n[1]===x)[i%2][0]);
  fact('n'+i,'צורה בטבע',{cmp:'אלקליות פעילות מאוד: בטבע רק בתרכובות',one:'גז אציל לא מתחבר: אטום בודד',two:'הלוגן טהור: מולקולה של שני אטומים'}[k],`${t}: ${FORM[k]}`,[
   {kind:'text',text:t,sub:'באיזו צורה נמצא?',opts:Object.entries(FORM),a:k},
   {kind:'text',text:FORM[k],sub:'מי מהם?',opts:[t,...others].map(o=>[o,o]),a:t}])});
/* metals and non-metals */
const MN=[['m','מתכת'],['n','אל-מתכת']];
[['ניתן לריקוע','m','מתכות ניתנות לריקוע ולמתיחה','מה אפשר לרקע לפח דק?',['נחושת','גופרית','פחם']],
 ['שביר ופריך','n','אל-מתכות שבירות ופריכות','מה יתפורר בפטיש?',['גופרית','ברזל','נחושת']],
 ['מוליך חשמל: גרפיט','n','גרפיט: אל-מתכת שמוליכה חשמל','אל-מתכת שמוליכה חשמל',['גרפיט','יהלום','גופרית','זרחן']],
 ['מוליך חום: יהלום','n','יהלום: אל-מתכת שמוליכה חום','אל-מתכת שמוליכה חום',['יהלום','גרפיט','גופרית','זרחן']],
 ['נוזלית: כספית','m','כספית היא מתכת למרות שהיא נוזל','מתכת נוזלית',['כספית','נחושת','ברזל']],
 ['בטור הראשון: מימן','n','מימן הוא אל-מתכת, יוצא הדופן של טור 1','אל-מתכת בטור הראשון',['מימן','ליתיום','נתרן']],
 ['יוצר יון חיובי','m','מתכות נותנות אלקטרונים: פלוס','מי ייצור יון חיובי?',['מגנזיום','חמצן','כלור']],
 ['משמאל לקו המדורג','m','משמאל לקו: מתכות. מימין: אל-מתכות','מה מימין לקו המדורג?',['אל-מתכות','מתכות']]
].forEach(([t,k,why,rev,o],i)=>fact('m'+i,'מתכות',why,why,[{kind:'text',text:t,sub:'מתכת או אל-מתכת?',opts:MN,a:k},Q(rev,o,o[0])]));
/* alloys, from the class presentation */
const ALLOY=[['נירוסטה','ברזל וכרום'],['ארד','נחושת ובדיל'],['אמלגם','כספית, נחושת, כסף']];
ALLOY.forEach(([n,m],i)=>fact('a'+i,'מתכות',`${n}: ${m}`,`${n}: ${m}`,[Q(n,ALLOY.map(x=>x[1]),m,'ממה היא עשויה?'),Q(m,ALLOY.map(x=>x[0]),n,'איזו סגסוגת?')]));
/* how the table is built */
[['מה קובע כמה רמות אנרגיה?','שורה','מספר השורה = מספר רמות האנרגיה'],['מה קובע כמה אלקטרוני ערכיות?','טור','מספר הטור = אלקטרוני הערכיות'],['משפחה כימית היא','טור','משפחה היא טור']].forEach(([t,a,why],i)=>fact('x'+i,'הטבלה',why,why,[Q(t,['טור','שורה'],a)]));
}
/* any other material: every question is a fact. Short pairs also come back the other way round */
function ownFacts(qs){
  const B2=Study.bidi;
  const twice={};for(const q of qs)twice[Study.norm(q.a)]=(twice[Study.norm(q.a)]||0)+1;
  for(const q of qs){
    const opts=()=>shuffle([q.a,...Study.options(q,qs,2+(OPT.lvl==='hard'))]).map(o=>[o,B2(o)]),forms=[{kind:'text',text:B2(q.q),opts,a:q.a}];
    if(!Study.isNum(q.a)&&!/[?？]/.test(q.q)&&q.q.length<26&&twice[Study.norm(q.a)]===1&&qs.length>4)forms.push({kind:'text',text:B2(q.a),sub:'מה מתאים?',a:q.q,
      opts:()=>shuffle([q.q,...shuffle(qs.filter(x=>x!==q&&x.t===q.t&&Study.norm(x.a)!==Study.norm(q.a)&&x.q.length<26)).slice(0,2).map(x=>x.q)]).map(o=>[o,B2(o)])});
    fact(q.id,q.t||'',B2(q.y||`${q.q} ${q.a}`),/^[\d\s.,()+\-−×*:÷/^]+$/.test(q.q)&&Study.isNum(q.a)?B2(`${q.q} = ${q.a}`):/[?？]\s*$/.test(q.q)?`${B2(q.q)} ${B2(q.a)}`:`${B2(q.q)}: ${B2(q.a)}`,forms);
  }
}
const SCOUT=['iNa','iO','iMg','iCl','f1','f5','f9','n0','n2','m2','m7','w2'];
const THEME=['night','cave','village','canyon','cliff','castle'];
const BODY={'יונים':'#8f7bff','משפחות':'#ff8a5c','צורה בטבע':'#f2c14e','מתכות':'#6cb6ff','הטבלה':'#ef6f9b'},PAL=['#8f7bff','#ff8a5c','#f2c14e','#6cb6ff','#ef6f9b','#63c987'];
const bodyOf=t=>BODY[t]||PAL[parseInt(Study.hash(t||'x'),36)%PAL.length];

/* ---------- state ----------
   st[id]: need = clean answers still owed, seen = times shown, missed = was wrong or slow */
let G_,cur=null,paused=false,playing=false,last=0,enemyG=null,ammoG=null,heroG=null,noteG=null,hudG=null,tableOpen=false;
const START=40,END=770;
function fresh(ids,scout){
  const st={};for(const id of ids)st[id]={need:1,seen:0,missed:false,fast:false};
  const first=!scout?[]:MAT.sci?SCOUT.filter(i=>st[i]):shuffle(ids).slice(0,Math.min(12,Math.ceil(ids.length/3)));
  return{q:[...shuffle(first),...shuffle(ids.filter(i=>!first.includes(i)))],st,scout:first.length,shots:0,good:0,combo:0,best:0,score:0,hp:5,kills:0,theme:0,total:ids.length,only:!scout};
}
const formOf=id=>{const f=facts[id],n=G_.st[id].seen;return f.forms[n%f.forms.length]};
/* ---------- drawing ---------- */
const towerArt=()=>{let s=R(830,250,150,250,6,'url(#stone)',OL(5));for(let y=270;y<490;y+=34)for(let x=842+((y/34|0)%2)*18;x<960;x+=42)s+=R(x,y,34,22,4,'#00000022');
  for(let i=0;i<4;i++)s+=R(824+i*43,222,32,36,4,'url(#stone)',OL(4));
  s+=P('M880 500V440Q880 408 905 408T930 440V500Z','#3a2318',OL(4))+R(892,300,26,44,13,'#ffd76a',OL(3));
  const cracks=['M850 300l18 20l-10 18l16 16','M960 330l-20 24l14 16l-18 26','M862 420l26 8l4 26','M945 440l-24 -8l-6 20','M905 260l-6 24l14 10'];
  return s+cracks.slice(0,5-G_.hp).map(d=>P(d,'none',OL(4))).join('')};
function signText(t,y,size){const ls=lines(t,20);return ls.map((l,i)=>T(0,y+i*(size+6)-(ls.length-1)*(size+6)/2,l,size,INK,800)).join('')}
function monster(f,color){
  let s=E(0,128,66,12,'#00000055')+`<g class="bob">`;
  if(f.kind==='shells'){
    f.shells.forEach((n,i)=>{const r=44+i*22;s+=C(0,40,r,'none',`stroke="#fff" stroke-width="2.5" opacity=".75"`);for(let k=0;k<n;k++){const t=k/n*6.283-1.571+i*.25,outer=i===f.shells.length-1;s+=C(r*Math.cos(t),40+r*Math.sin(t),outer?8:5,outer?'url(#el)':'url(#inner)',OL(1.5))}});
    s+=C(0,40,32,color,OL(4))+T(0,37,f.sym,24,INK,800,true)+C(-10,50,3.5,INK)+C(10,50,3.5,INK)+P('M-8 61h16','none',OL(3));
    s+=R(-135,-118,270,58,22,'#fff8e6',OL(4))+T(0,-93,NAMES[f.sym],23,INK,800)+T(0,-70,f.ask,18,'#6b6288');
  }else{
    s+=P('M-58 96Q-78 30 -36 6Q0 -18 36 6Q78 30 58 96Q40 120 0 118Q-40 120 -58 96Z',color,OL(5))+P('M-34 6L-46 -22L-16 -4M34 6L46 -22L16 -4',color,OL(4));
    s+=E(-20,44,13,16,'#fff',OL(3))+E(20,44,13,16,'#fff',OL(3))+C(-15,48,6,INK)+C(25,48,6,INK)+P('M-38 22L-8 34M38 22L8 34','none',OL(5))+P('M-26 82Q0 66 26 82L18 92L8 80L0 92L-8 80L-18 92Z','#fff',OL(3));
    if(f.kind==='compound'){
      s+=R(-135,-146,270,122,26,'#fff8e6',OL(4))+T(0,-42,f.ask,19,'#6b6288');
      f.compound.match(/[A-Z][a-z]?/g).forEach((p,i)=>{const x=i?46:-46;if(p===f.sym)s+=C(x,-102,33,'url(#gold)',OL(4)+' class="pulse"');s+=T(x,-89,p,36,p===f.sym?INK:'#8d86a8',800,true)});
    }else{
      const L=f.text.length,big=L>90,[z,ls]=fit(f.text,big?326:290,big?168:f.sub?64:92,L<=40?[27,24]:[24,21,18,16]),H=Math.max(108,ls.length*z*1.2+(f.sub?52:32)),W=big?356:320;
      s+=R(-W/2,-20-H,W,H,24,'#fff8e6',OL(4))+ls.map((l,i)=>T(0,-20-H+(H-(f.sub?30:0))/2-(ls.length-1)*z*.6+i*z*1.2+z*.36,l,z,INK,800)).join('')+(f.sub?T(0,-38,f.sub,19,'#6b6288'):'');
    }
  }
  return s+'</g>';
}
function draw(){
  const done=Object.values(G_.st).filter(x=>!x.need).length,frac=done/G_.total,sc=G_.scout>0;
  $('p-hud').textContent=(sc?`סיור: עוד ${G_.scout}`:`יושב: ${done} מתוך ${G_.total}`)+`  ·  ${G_.score} נק'`+(G_.combo>1?`  ·  רצף ×${G_.combo}`:'');
  hudG.innerHTML=(MAT.sci?R(12,10,104,40,20,'url(#gold)',OL(3))+T(64,37,'טבלה',20,INK,800):'')+R(12,MAT.sci?58:10,104,40,20,INK,'opacity=".88"')+T(64,MAT.sci?85:37,'יציאה',20,'#fff',800)+
    R(690,10,298,40,20,INK,'opacity=".88"')+T(839,37,sc?`סיור: עוד ${G_.scout}`:`יושב: ${done} מתוך ${G_.total}`,20,'#fff',800)+
    R(132,22,300,16,8,INK,'opacity=".7"')+R(132+300*(1-frac),22,300*frac,16,8,'#7dffb0')+
    R(452,10,218,40,20,INK,'opacity=".88"')+T(561,37,`${G_.score} נק'`,20,'#fff',800)+
    (G_.combo>1?`<g transform="translate(500 90)"><g class="pulse">${T(0,0,'רצף ×'+G_.combo,28,'#ffd23f',800,false,`stroke="${INK}" stroke-width="7" paint-order="stroke"`)}</g></g>`:'');
  layer.world.querySelector('[data-tower]').innerHTML=towerArt();
}
function note(t,kind){
  noteG.innerHTML='';$('p-note').textContent=t||'';$('p-note').className=kind||'';if(!t)return;
  const fill=kind==='bad'?'#a0264a':'#221a48',[z,ls]=fit(t,800,96,[23,20,18,16]),H=Math.max(46,ls.length*z*1.25+18);
  noteG.innerHTML=R(80,514-H,840,H,23,fill,'stroke="#ffffffaa" stroke-width="3"')+ls.map((l,i)=>T(500,514-H/2-(ls.length-1)*z*.625+i*z*1.25+z*.36,l,z,'#fff',800)).join('');
}
function ammo(opts,hot){
  ammoG.innerHTML='';
  $('p-ans').innerHTML=opts.map(([id,label],i)=>`<button type="button" data-i="${i}" class="${hot===id?'hot':''}" ${label?'':'dir="ltr"'}>${Study.esc(label||id)}</button>`).join('');
  const n=opts.length,max=n>3?190:310,w=Math.min(max,(968-(n-1)*12)/n),total=n*w+(n-1)*12;
  opts.forEach(([id,label],i)=>{
    const x=500+total/2-(i+1)*w-i*12,right=hot===id,l=label||id,[size,ls]=label?fit(l,w-44,66,[27,23,20,18,16,14,12]):[40,[l]];
    const g=G(R(x,536,w,74,20,'#00000066')+R(x,530,w,72,20,right?'#7dffb0':'url(#gold)',OL(4)+(right?' class="pulse"':''))+ls.map((q,k)=>T(x+w/2,566-(ls.length-1)*size*.57+k*size*1.14+size*.36,q,size,INK,800,!label||/^[\d.,+\-−]+$/.test(q))).join('')+C(x+w-16,536,11,INK)+T(x+w-16,541,String(i+1),14,'#fff',800,true),ammoG,{class:'press','data-a':id});
    g.addEventListener('pointerdown',e=>{e.preventDefault();shoot(id)});
  });
}
/* ---------- the loop ---------- */
function spawn(){
  if(!G_.q.length)return end();
  const id=G_.q[0],f=formOf(id),fo=typeof f.opts==='function'?f.opts():f.opts,opts=f.kind==='text'&&f.opts!==FAMO?shuffle(fo):fo;
  const scouting=G_.scout>0;
  cur={id,f,opts,x:START+150,wrong:false,waiting:G_.first,age:0,time:OPT.time==='0'?0:+OPT.time*(scouting?4/3:1)};
  G_.first=false;
  enemyG.innerHTML=monster(f,bodyOf(facts[id].topic));$('p-q').innerHTML=`<svg viewBox="-184 ${f.kind==='shells'?'-124 368 272':f.kind==='compound'?'-150 368 250':f.text.length>90?'-215 368 330':'-150 368 270'}" direction="rtl">${enemyG.innerHTML}</svg>`;move(enemyG,cur.x,330);ammo(opts);
}
function tick(t){
  requestAnimationFrame(tick);
  const dt=Math.min(.05,(t-last)/1000||0);last=t;
  if(!playing||paused||tableOpen||!cur||cur.wrong)return;
  cur.age+=dt;
  if(cur.waiting)return;
  if(cur.time)cur.x+=(END-START-150)/cur.time*dt;
  if(cur.x>=END-60){cur.x=END-60;miss('הגיע למגדל! ')}
  move(enemyG,cur.x,330);
}
function miss(prefix){
  cur.wrong=true;G_.combo=0;G_.hp=Math.max(0,G_.hp-1);
  const st=G_.st[cur.id];st.missed=true;st.need=2;Study.mark(MAT.id,cur.id,false);
  note(prefix+facts[cur.id].why,'bad');ammo(cur.opts,cur.f.a);draw();
  layer.world.classList.remove('shake');void layer.world.getBoundingClientRect();layer.world.classList.add('shake');
}
function shoot(a){
  if(!playing||!cur||tableOpen||!cur.opts.some(x=>x[0]===a))return;
  const id=cur.id,st=G_.st[id];
  if(!cur.wrong){G_.shots++;cur.waiting=false}
  if(a!==cur.f.a){if(!cur.wrong)miss('');return}
  bolt(cur.x,370);
  G_.q.shift();st.seen++;
  let msg='';
  if(!cur.wrong){
    Study.mark(MAT.id,id,true);G_.good++;G_.combo++;G_.best=Math.max(G_.best,G_.combo);G_.score+=10*Math.min(G_.combo,5);if(G_.combo%8===0)G_.hp=Math.min(5,G_.hp+1);
    /* right but slow is not yet solid: it gets one more turn */
    const slow=OPT.time!=='0'&&cur.age>30;
    if(slow&&!st.missed&&st.seen===1){st.missed=true;msg='נכון, אבל לקח זמן. זה יחזור.'}
    else{st.need--;if(!st.missed)st.fast=true}
  }else msg='זה יחזור עוד מעט, בצורה אחרת.';
  /* a fact that keeps failing leaves after five turns and is listed at the end */
  if(st.need>0&&st.seen<5)G_.q.splice(Math.min(G_.q.length,cur.wrong?3:5),0,id);
  if(G_.scout>0&&!--G_.scout)msg='הסיור נגמר. עכשיו קרב: על מה שלא ידעתם.';
  if(++G_.kills%10===0){G_.theme++;layer.bg.innerHTML=background(THEME[G_.theme%THEME.length])}
  note(msg);cur=null;draw();spawn();
}
function bolt(x,y){
  const g=G('',layer.world,{'pointer-events':'none'});if(enemyG&&enemyG.parentNode===layer.world)layer.world.insertBefore(g,enemyG);let t0=null;
  const step=t=>{if(t0===null)t0=t;const p=(t-t0)/420;
    if(p<.3){const k=p/.3;g.innerHTML=P(`M872 200L${872+(x-872)*k} ${200+(y-200)*k}`,'none','stroke="#ffe86b" stroke-width="12" stroke-linecap="round"')+C(872+(x-872)*k,200+(y-200)*k,15,'url(#el)',OL(3))}
    else{const k=(p-.3)/.7;g.innerHTML=burst(x,y,30+90*k,'#ffb52e');g.setAttribute('opacity',String(Math.max(0,1-k)))}
    if(p<1)requestAnimationFrame(step);else g.remove()};
  requestAnimationFrame(step);
  heroG.classList.remove('shake');void heroG.getBoundingClientRect();heroG.classList.add('shake');
}
/* ---------- screens ---------- */
function scene(theme){
  for(const n in layer)layer[n].innerHTML='';
  layer.bg.innerHTML=background(theme);
  G('',layer.world,{'data-tower':1}).innerHTML=towerArt();
  heroG=G('',layer.world);G(heroArt(),G('',heroG,{transform:'translate(905 188)'}));
}
function battle(msg){
  G_.first=true;scene(THEME[G_.theme%THEME.length]);
  enemyG=G('',layer.world);hudG=G('',layer.ui,{class:'pad-hide'});noteG=G('',layer.ui,{class:'pad-hide'});ammoG=G('',layer.ui,{class:'pad-hide'});
  hudG.addEventListener('pointerdown',e=>{const p=point(e);if(p.x>120||p.y>104)return;if(MAT.sci&&p.y<54)showTable();else menu()});
  playing=true;cur=null;draw();note(msg);spawn();
}
function point(e){const m=svg.getScreenCTM&&svg.getScreenCTM();if(!m)return{x:e.clientX,y:e.clientY};const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(m.inverse())}
function button(x,y,w,text,fn){const g=G(R(x-w/2,y-24,w,56,28,'#b86a00')+R(x-w/2,y-30,w,56,28,'url(#gold)',OL(4))+T(x,y+7,text,26,INK,800),layer.ui,{class:'press pad-hide','data-btn':text});g.addEventListener('click',fn);return g}
function start(){$('pad').hidden=false;document.body.classList.remove('kst-money');G_=fresh(IDS,IDS.length>15);battle(G_.scout?'סיור קצר: נגלה מה אתם כבר יודעים. לוחצים, או מספר במקלדת.':'כל ירייה היא תשובה. לוחצים, או מספר במקלדת.')}
function again(ids){$('pad').hidden=false;document.body.classList.remove('kst-money');G_=fresh(ids,false);battle('רק מה שלא ישב.')}
function end(){
  playing=false;cur=null;
  const st=G_.st,ids=Object.keys(st);
  if(G_.shots>7&&G_.good/G_.shots>=.6)Study.reward(MAT,Math.min(5,1+(G_.good/12|0)),'זיק והמגדל');document.body.classList.add('kst-money');
  const solid=ids.filter(i=>st[i].fast&&!st[i].need),learned=ids.filter(i=>!st[i].fast&&!st[i].need),open=ids.filter(i=>st[i].need);
  const weak=[...open,...learned];
  $('p-hud').textContent='';$('p-note').textContent='';$('p-note').className='';
  $('p-q').innerHTML=`<div class="done"><h2>${weak.length?'המגדל ניצל!':'הכול יושב!'}</h2><p>ידעתם מהר: ${solid.length} · למדתם עכשיו: ${learned.length} · עוד לא: ${open.length}</p>${weak.slice(0,11).map(id=>`<p class="${st[id].need?'no':''}">${Study.esc(facts[id].memo)}</p>`).join('')}</div>`;
  $('p-ans').innerHTML=(weak.length?'<button type="button" data-do="again">עוד סיבוב על החלשים</button>':'')+'<button type="button" data-do="new">משחק חדש</button>';
  $('p-ans').onclick=e=>{const d=e.target.dataset&&e.target.dataset.do;if(d){$('p-ans').onclick=null;d==='new'?start():again(weak)}};
  scene('night');
  const pan=G('',layer.ui,{class:'pad-hide'});G(R(30,24,770,462,28,'#1a1340','opacity=".95" stroke="#ffd76a" stroke-width="4"')+T(415,76,weak.length?'המגדל ניצל!':'הכל יושב!',42,'#ffd76a',800)+
    T(415,114,`ידעתם מהר: ${solid.length}   למדתם עכשיו: ${learned.length}   עוד לא: ${open.length}`,22,'#7dffb0',800)+
    (weak.length?T(415,150,'לקרוא פעם אחת:',20,'#cfc3ff',800)+weak.slice(0,11).map((id,i)=>T(415,182+i*28,(st[id].need?'● ':'')+(facts[id].memo.length>74?facts[id].memo.slice(0,72)+'…':facts[id].memo),facts[id].memo.length>58?15:18,st[id].need?'#ff9db4':'#fff',600)).join(''):''),pan);
  if(weak.length)button(640,545,300,'עוד סיבוב על החלשים',()=>again(weak));
  button(weak.length?380:520,545,190,'משחק חדש',start);button(weak.length?170:300,545,190,'חומר אחר',menu);
}
function showTable(){
  const TB=[[1,'H',1,1,'מימן'],[2,'He',1,8,'הליום'],[3,'Li',2,1,'ליתיום'],[4,'Be',2,2,'בריליום'],[5,'B',2,3,'בור'],[6,'C',2,4,'פחמן'],[7,'N',2,5,'חנקן'],[8,'O',2,6,'חמצן'],[9,'F',2,7,'פלואור'],[10,'Ne',2,8,'ניאון'],[11,'Na',3,1,'נתרן'],[12,'Mg',3,2,'מגנזיום'],[13,'Al',3,3,'אלומיניום'],[14,'Si',3,4,'צורן'],[15,'P',3,5,'זרחן'],[16,'S',3,6,'גופרית'],[17,'Cl',3,7,'כלור'],[18,'Ar',3,8,'ארגון'],[19,'K',4,1,'אשלגן'],[20,'Ca',4,2,'סידן'],[35,'Br',4,7,'ברום'],[36,'Kr',4,8,'קריפטון'],[37,'Rb',5,1,'רובידיום'],[53,'I',5,7,'יוד'],[54,'Xe',5,8,'קסנון'],[55,'Cs',6,1,'צזיום'],[85,'At',6,7,'אסטטין'],[86,'Rn',6,8,'רדון'],[87,'Fr',7,1,'פרנציום']];
  const tint={1:'#ffd0c2',7:'#d5f5b8',8:'#cfe4ff'};tableOpen=true;
  const g=G(R(0,0,1000,625,0,'#0b0820','opacity=".95"')+TB.map(([n,s,r,c,h])=>{const x=150+(c-1)*88,y=18+(r-1)*82;return R(x,y,84,78,8,tint[c]||'#fff3d6',OL(2))+T(x+18,y+20,String(n),14,INK,400,true)+T(x+42,y+47,s,28,INK,800,true)+T(x+42,y+70,h,15,INK,600)}).join('')+T(500,612,'לחיצה סוגרת',18,'#fff'),layer.over,{class:'press'});
  g.addEventListener('pointerdown',()=>{g.remove();tableOpen=false});
}
window.addEventListener('keydown',e=>{const n=+e.key;if(playing&&cur&&n>=1&&n<=cur.opts.length)shoot(cur.opts[n-1][0])});
document.addEventListener('visibilitychange',()=>{paused=document.hidden});
/* ---------- choosing the material ---------- */
let IDS=[];
function build(mat){for(const k in facts)delete facts[k];if(mat.sci)sciFacts();else ownFacts(Study.questions(mat));return Object.values(facts)}
const idsOf=c=>build(c.mat).filter(f=>!c.pick.t||c.pick.t.includes(f.topic)).map(f=>f.id);
function menu(){
  playing=false;cur=null;G_=fresh([],false);$('pad').hidden=true;document.body.classList.remove('kst-money');scene('night');
  Study.setup({game:'zik-tower',title:'זיק והמגדל',sub:'המפלצות באות למגדל, וכל ירייה היא תשובה. מה שאתם יודעים יוצא מהמשחק, ומה שלא חוזר בצורה אחרת.',
    fit:m=>m.sci||Study.questions(m).length>3?'':'צריך לפחות 4 שאלות',
    topics:m=>Study.topicGroup(build(m).map(f=>({t:f.topic}))),
    opts:[{id:'time',label:'כמה זמן לכל מפלצת',values:[['0','בלי שעון'],['150','הרבה'],['75','רגיל'],['35','מהר']],def:'75'},{id:'lvl',label:'כמה תשובות לבחור מהן',when:m=>!m.sci,values:[['reg','3'],['hard','4']],def:'reg'}],
    count:c=>{const n=idsOf(c).length;return{n,err:n?'':'צריך לבחור לפחות נושא אחד',label:k=>k===1?'שאלה אחת':`${k} שאלות`}},
    weakCount:c=>Study.weak(c.mat.id,idsOf(c)).length,
    start:c=>{CFG=c;MAT=c.mat;OPT=c.opts;IDS=idsOf(c);if(c.weak)IDS=Study.weak(MAT.id,IDS);$('pad').hidden=false;$('p-table').hidden=!MAT.sci;start()}});
}
$('p-ans').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&cur)shoot(cur.opts[+b.dataset.i][0])});
$('p-table').onclick=()=>showTable();$('p-exit').onclick=menu;
requestAnimationFrame(tick);menu();
