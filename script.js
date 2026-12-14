'use strict';
/* =====================================================================
   LES CARNETS DE MAOMAO — tamagotchi roguelike
   ===================================================================== */

/* =====================================================================
   ✍️ LA LETTRE DE NOËL — C'EST ICI QUE TU ÉCRIS (modifie seulement ce bloc)
   ===================================================================== */
// Le cadeau apparaît le 24/12/2026 à 18h00 (heure du téléphone) et reste à vie, sans limite de temps.
// Mois : 0 = janvier ... 11 = décembre. Format : (année, mois, jour, heure, minute, seconde)
const GIFT_DATE=new Date(2026,11,24,18,0,0).getTime();

// Ta lettre : écris entre les deux accents graves ` `. Les retours à la ligne sont conservés tels quels.
const LETTER_TEXT=`Joyeux Noël,

Écris ici ta lettre.
Tu peux faire plusieurs paragraphes,
des phrases courtes ou longues.

— Ton prénom`;
// ⚠️ Dans la lettre, n'utilise ni le caractère ` (accent grave) ni la suite ${
// Tout le reste est permis : accents, apostrophes, guillemets, emojis.
/* ============================ FIN DU BLOC LETTRE ============================ */

const HOUR=36e5, KEY='maomao:save:v1';
const $=s=>document.querySelector(s);
const clamp=(v,a=0,b=100)=>Math.max(a,Math.min(b,v));
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
const now=()=>Date.now();
const add=(o,k,n=1)=>{o[k]=(o[k]||0)+n};
const DEBUG=/[?&]debug=1/.test(location.search);
const fmtT=ms=>{const m=Math.max(1,Math.ceil(ms/6e4));return m>=60?Math.floor(m/60)+'h'+String(m%60).padStart(2,'0'):m+' min'};

/* ===================== SECRETS, DÉCORS & ISIS (bloc ajouté) ===================== */
const SECRET_LIEN=80;                      // niveau (lien) à atteindre pour recevoir la « page arrachée »
const SEQ_ISIS='G,G,G,W,W,S';              // 3× jardin, 2× tenues, 1× dormir (ouvrir puis fermer), puis toucher Maomao
const ISIS_KEY='maomao:isis:v1';           // Isis est mémorisée à part : elle survit même à « Tout effacer »
const RESET_ACT=['openFeed','wash','openPlay','kitchen','shop','heal','tapJ','tapG','letter','settings'];   // ces actions cassent la séquence
const NOEL_END=new Date(2027,11,31,23,59,59).getTime();   // dernier jour pour acheter les objets de Noël
const PAGE_TEXT='Là où tout commence, sur le seuil du jeu des pistes :<br>salue trois fois, montre ton accès deux fois,<br>puis compte tes étoiles une fois.<br>Alors, quelqu’un traversera les pistes.';

const hasIsis=()=>{try{return localStorage.getItem(ISIS_KEY)==='1'}catch(e){return false}};
const setIsis=()=>{try{localStorage.setItem(ISIS_KEY,'1')}catch(e){}};
let seq=[],cpT=null;
const seqPush=k=>{seq.push(k);if(seq.length>6)seq.shift()};
const seqReset=()=>{seq=[]};
function seqClose(){if(!isOpen())return;if(curView===showGarden)seqPush('G');else if(curView===showWardrobe)seqPush('W')}
function trySecret(){const ok=!S.dead&&!S.isis&&seq.join()===SEQ_ISIS;seqReset();if(ok){unlockIsis();return true}return false}
function unlockIsis(){
  S.isis=true;setIsis();save();render();fx('🐾',6);fx('✨',6);
  say('maomao','…D’où sort ce chat ? Il s’appelle Isis, apparemment. Et il ne compte pas partir.',6500);
}
function tapI(){say('','<b>Isis</b> — '+pick(['Mrrrrp.','*ronronne*','Miaou.','*s’étire et te regarde de haut*','Prrrt ?']));fx('🐾',2)}
function checkPage(){
  if(S.lien<SECRET_LIEN||S.page||S.dead)return;
  if(isOpen()||busy||sleeping){cpT=setTimeout(checkPage,3000);return}
  S.page=true;save();showPage();
}
function showPage(){
  openModal('📜 Page arrachée',`<p style="font-style:italic;line-height:1.8;text-align:center">${PAGE_TEXT}</p><p class="hint center">Un morceau de page, arraché d’un vieux carnet…</p><button class="btn gold big" data-a="closeM">Refermer le carnet</button>`);
}

/* ---------- CADEAU DE NOËL : paquet dans la scène + lettre ---------- */
let giftEl=null,giftForce=false,giftAnn=false;
const giftReady=()=>!S.letter&&(now()>=GIFT_DATE||giftForce);   // visible dès GIFT_DATE, jusqu'à ce qu'on l'ouvre (pas de limite de temps)
const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
function giftSVG(){
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
<ellipse cx="50" cy="92" rx="36" ry="5" fill="rgba(0,0,0,.28)"/>
<rect x="16" y="50" width="68" height="40" rx="4" fill="#b52d35"/>
<rect x="10" y="38" width="80" height="16" rx="4" fill="#d9414a"/>
<rect x="43" y="38" width="14" height="52" fill="#f0c75e"/>
<path d="M50 36C40 14 20 20 29 33C34 39 44 38 50 36Z" fill="#f0c75e" stroke="#c99a2e" stroke-width="2"/>
<path d="M50 36C60 14 80 20 71 33C66 39 56 38 50 36Z" fill="#f0c75e" stroke="#c99a2e" stroke-width="2"/>
<circle cx="50" cy="36" r="6" fill="#f0c75e" stroke="#c99a2e" stroke-width="2"/>
${star(14,24,8,'#fff')}${star(88,44,6,'#f0c75e')}${star(80,12,5,'#fff')}</svg>`;
}
function buildGift(){
  const st=document.createElement('style');
  st.textContent='#gift{position:absolute;left:1%;bottom:3%;width:15%;cursor:pointer;z-index:2}'+
    '#gift.hidden{display:none}'+
    '.letter{background:#f6ead0;color:#2a1a1e;border:1px solid #d9c49a;border-radius:10px;padding:18px 16px;font-family:Georgia,serif;font-size:.98rem;line-height:1.75;white-space:pre-line;box-shadow:0 6px 18px rgba(0,0,0,.45);animation:letterIn .9s ease-out both}'+
    '.env{font-size:2.6rem;text-align:center;margin-bottom:6px;animation:letterIn .6s ease-out both}'+
    '@keyframes letterIn{0%{opacity:0;transform:translateY(60px) rotate(-3deg) scale(.85)}60%{opacity:1;transform:translateY(-6px) rotate(1deg) scale(1.02)}100%{opacity:1;transform:none}}';
  (document.head||document.body).appendChild(st);
  giftEl=document.createElement('div');giftEl.id='gift';giftEl.className='hidden';giftEl.title='Un cadeau';giftEl.dataset.a='tapG';
  $('#scene').appendChild(giftEl);
}
function tapG(){
  if(!giftReady())return;
  fx('🎁',5);fx('✨',6);
  const first=!S.letter;
  S.letter=1;save();render();       // le paquet disparaît de la scène ; la lettre est ensuite relisible dans ⚙️
  showLetter(first);
}
function showLetter(first){
  openModal('💌 Une lettre pour toi',`<div class="env">💌</div><div class="letter">${esc(LETTER_TEXT)}</div><button class="btn gold big" style="margin-top:12px" data-a="closeLetter" data-arg="${first?1:''}">Refermer la lettre</button>`);
}
function closeLetter(first){closeModal();if(first)say('maomao','…Je ne l’ai pas lue. Enfin… pas en entier. Garde-la précieusement.',6000)}

/* ---------- ISIS : chat écaille de tortue (dessiné en SVG) ---------- */
function isisSVG(p){
  const K='#2a2322',K2='#3a3130',O='#e08a2e',B='#a35a22',E='#f0c040',N='#e59aa0';
  const st=(d,w,c)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const eye=(x,y)=>`<ellipse cx="${x}" cy="${y}" rx="4.4" ry="5" fill="${E}"/><ellipse cx="${x}" cy="${y}" rx="1.5" ry="4.2" fill="#111"/><circle cx="${x-1.6}" cy="${y-2}" r="1.1" fill="#fff"/>`;
  const sh='<ellipse cx="50" cy="93" rx="30" ry="4" fill="rgba(0,0,0,.25)"/>';
  let b='';
  if(p==='sleep'){
    b=sh+
    `<ellipse cx="52" cy="76" rx="35" ry="17" fill="${K}"/>`+
    `<ellipse cx="64" cy="70" rx="13" ry="8" fill="${O}" transform="rotate(-15 64 70)"/><ellipse cx="42" cy="82" rx="11" ry="6" fill="${B}"/><ellipse cx="78" cy="80" rx="6" ry="5" fill="${O}"/>`+
    st('M84 82Q72 93 40 91Q26 89 24 82',9,K)+st('M40 91Q26 89 24 82',6,O)+
    `<circle cx="31" cy="72" r="14" fill="${K}"/>`+
    `<path d="M19 64L18 48L30 57Z" fill="${K}"/><path d="M42 62L45 48L33 57Z" fill="${O}"/>`+
    `<path d="M32 62Q42 60 44 70Q42 80 34 80Z" fill="${O}"/>`+
    st('M23 71Q26.5 74.500 30 71',1.8,'#111')+st('M33 71Q36.5 74.500 40 71',1.8,'#111')+
    `<path d="M29.500 76L33.500 76L31.500 78.500Z" fill="${N}"/>`;
  }else if(p==='run1'||p==='run2'){
    const A=p==='run1';
    const legs=A?
      st('M28 66Q16 74 10 86',7,K2)+st('M60 66Q74 72 84 80',7,K2)+st('M34 68Q26 80 24 90',7,K)+st('M54 68Q66 80 74 88',7,K):
      st('M28 66Q30 80 36 90',7,K2)+st('M64 64Q70 76 76 84',7,K2)+st('M34 68Q42 78 46 88',7,K)+st('M58 66Q56 80 60 90',7,K);
    b='<ellipse cx="46" cy="93" rx="32" ry="3.500" fill="rgba(0,0,0,.22)"/>'+
    st('M18 54Q2 50 6 28',6.500,K)+st('M6 28Q5 36 8 41',5,O)+
    legs+
    `<ellipse cx="44" cy="58" rx="27" ry="13" fill="${K}"/>`+
    `<ellipse cx="40" cy="52" rx="10" ry="6" fill="${O}"/><ellipse cx="57" cy="62" rx="8" ry="5" fill="${B}"/><ellipse cx="29" cy="61" rx="6" ry="4" fill="${O}"/>`+
    `<circle cx="76" cy="45" r="12" fill="${K}"/>`+
    `<path d="M67 38L67 24L77 33Z" fill="${K}"/><path d="M79 34L87 23L89 38Z" fill="${O}"/>`+
    `<path d="M80 45Q91 40 90 51Q86 57 78 55Z" fill="${O}"/>`+
    `<ellipse cx="82" cy="42" rx="2.800" ry="3.200" fill="${E}"/><ellipse cx="82.500" cy="42" rx=".9" ry="2.700" fill="#111"/>`+
    `<circle cx="89.500" cy="47" r="1.600" fill="${N}"/>`+
    st('M86 50L96 52M86 52L95 56',.8,'#fff');
  }else{
    b=sh+
    st('M66 90Q92 94 90 68Q89 58 80 60',8,K)+st('M90 68Q89 58 80 60',5.500,O)+
    `<path d="M26 93Q22 62 50 54Q78 62 74 93Z" fill="${K}"/>`+
    `<ellipse cx="36" cy="75" rx="7" ry="11" fill="${O}" transform="rotate(-8 36 75)"/><ellipse cx="62" cy="68" rx="6" ry="8" fill="${B}"/><ellipse cx="60" cy="85" rx="7" ry="6" fill="${O}"/>`+
    `<path d="M38 93V76Q38 71 42.500 71Q47 71 47 76V93Z" fill="${K2}"/><path d="M53 93V76Q53 71 57.500 71Q62 71 62 76V93Z" fill="${K2}"/>`+
    `<ellipse cx="42.500" cy="92.500" rx="6.500" ry="3.500" fill="${K}"/><ellipse cx="57.500" cy="92.500" rx="6.500" ry="3.500" fill="${K}"/>`+
    `<ellipse cx="50" cy="38" rx="20" ry="17" fill="${K}"/>`+
    `<path d="M32 30L33 9L47 22Z" fill="${K}"/><path d="M68 30L67 9L53 22Z" fill="${O}"/>`+
    `<path d="M35 25L35.500 14L43 22Z" fill="${N}"/><path d="M65 25L64.500 14L57 22Z" fill="${N}"/>`+
    `<path d="M52 21Q66 21 69 33Q69 43 58 48Q53 40 52 21Z" fill="${O}"/><path d="M36 28Q41 24 45 27Q42 33 36 33Z" fill="${B}"/>`+
    eye(41,38)+eye(59,38)+
    `<path d="M47 44.500L53 44.500L50 48Z" fill="${N}"/>`+
    st('M50 48Q47.500 52 44.500 50.500',1.2,'#111')+st('M50 48Q52.500 52 55.500 50.500',1.2,'#111')+
    `<path d="M36 46L24 44M36 49L24 51M64 46L76 44M64 49L76 51" stroke="#fff" stroke-opacity=".55" stroke-width=".9" fill="none"/>`;
  }
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
}

/* ---------- DÉCORS (SVG) ---------- */
const BGINFO={
  pavillon:{n:'Pavillon impérial',p:0},
  bambou:{n:'Forêt de bambous',p:40},
  pivoines:{n:'Jardin des pivoines',p:60},
  lotus:{n:'Étang aux lotus',p:80},
  apo:{n:'Apothicairerie',p:100},
  noel:{n:'Pavillon sous la neige',p:100,until:NOEL_END}
};
const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const SKY='<rect width="360" height="320" fill="url(#sky)"/><g class="st" fill="#fff"><circle cx="40" cy="30" r="1.5"/><circle cx="110" cy="52" r="1.2"/><circle cx="190" cy="24" r="1.6"/><circle cx="240" cy="70" r="1.2"/><circle cx="320" cy="34" r="1.4"/><circle cx="150" cy="86" r="1"/><circle cx="60" cy="90" r="1.1"/></g>';
const bloom=(x,y,c,r=6)=>rep(5,i=>{const a=i*1.2566;return `<circle cx="${(x+Math.cos(a)*r).toFixed(1)}" cy="${(y+Math.sin(a)*r).toFixed(1)}" r="${(r*.8).toFixed(1)}" fill="${c}"/>`})+`<circle cx="${x}" cy="${y}" r="${(r*.45).toFixed(1)}" fill="#f0c75e"/>`;
const flakes=(n,col,o)=>rep(n,i=>`<circle class="fl" cx="${(i*47+13)%350+5}" cy="-8" r="${(1.6+(i%3)*.7).toFixed(1)}" fill="${col}" opacity="${o}" style="animation-duration:${6+(i*7)%5}s;animation-delay:-${((i*13)%60)/10}s"/>`);
const bamboo=(x,w)=>`<rect x="${x}" y="-4" width="${w}" height="264" fill="#5aa05a"/><rect x="${x+w*.62}" y="-4" width="${(w*.22).toFixed(1)}" height="264" fill="#86cd78" opacity=".55"/>`+rep(6,i=>`<rect x="${x-1}" y="${26+i*44+(x%7)}" width="${w+2}" height="3.5" fill="#2f6b3a"/>`)+rep(3,i=>{const y=40+i*80+(x%11),s=i%2?-1:1,ex=s>0?x+w:x;return `<path d="M${ex} ${y}q${22*s} -16 ${44*s} -6q${-20*s} 14 ${-44*s} 6z" fill="#7cc46a"/><path d="M${ex} ${y+16}q${16*s} -12 ${32*s} -2q${-14*s} 12 ${-32*s} 2z" fill="#5fae58"/>`});
const lantern=(x,snow)=>`<g class="sw"><line x1="${x}" y1="0" x2="${x}" y2="46" stroke="#e6bd5a" stroke-width="2"/><circle class="glow" cx="${x}" cy="66" r="36" fill="#ffb84a"/><ellipse cx="${x}" cy="66" rx="16" ry="20" fill="#c8353b"/><rect x="${x-8}" y="44" width="16" height="5" fill="#e6bd5a"/><rect x="${x-8}" y="84" width="16" height="5" fill="#e6bd5a"/>${snow?`<ellipse cx="${x}" cy="44" rx="14" ry="5.5" fill="#fff"/>`:''}</g>`;
const BGS={
pavillon:SKY+`<circle class="orb" cx="180" cy="84" r="24"/>
<path d="M50 214 Q100 204 130 182 Q160 160 180 132 Q200 160 230 182 Q260 204 310 214 Z" fill="#3a1f2c"/>
<rect x="88" y="214" width="184" height="40" fill="#2a1620"/>
<rect x="0" y="246" width="360" height="74" fill="#4a2b1f"/>
<g stroke="#3a2016" stroke-width="2"><path d="M0 266H360M0 288H360M0 310H360"/><path d="M60 246V266M200 246V266M120 266V288M280 266V288M40 288V310M220 288V310"/></g>
<rect x="14" y="60" width="22" height="200" fill="#8f2b2f"/><rect x="324" y="60" width="22" height="200" fill="#8f2b2f"/>
<rect x="10" y="54" width="30" height="10" fill="#e6bd5a"/><rect x="320" y="54" width="30" height="10" fill="#e6bd5a"/>
<rect x="10" y="244" width="30" height="8" fill="#e6bd5a"/><rect x="320" y="244" width="30" height="8" fill="#e6bd5a"/>
<g class="sw"><line x1="76" y1="0" x2="76" y2="46" stroke="#e6bd5a" stroke-width="2"/><circle class="glow" cx="76" cy="66" r="36" fill="#ffb84a"/><ellipse cx="76" cy="66" rx="16" ry="20" fill="#c8353b"/><rect x="68" y="44" width="16" height="5" fill="#e6bd5a"/><rect x="68" y="84" width="16" height="5" fill="#e6bd5a"/></g>
<g class="sw" style="animation-delay:-1.4s"><line x1="284" y1="0" x2="284" y2="46" stroke="#e6bd5a" stroke-width="2"/><circle class="glow" cx="284" cy="66" r="36" fill="#ffb84a"/><ellipse cx="284" cy="66" rx="16" ry="20" fill="#c8353b"/><rect x="276" y="44" width="16" height="5" fill="#e6bd5a"/><rect x="276" y="84" width="16" height="5" fill="#e6bd5a"/></g>`,

bambou:SKY+`<circle class="orb" cx="250" cy="66" r="22"/>
<path d="M0 196Q50 150 110 186T230 174T360 190V262H0Z" fill="#7a6a8e" opacity=".45"/>
<path d="M0 216Q70 178 140 210T290 200T360 212V262H0Z" fill="#4f7468" opacity=".8"/>
<rect y="246" width="360" height="74" fill="#2e4a38"/>
<path d="M0 246Q90 238 180 246T360 244V258H0Z" fill="#3f6a49"/>
<g fill="#7b7564">${rep(5,i=>`<ellipse cx="${46+i*66}" cy="${288+(i%2)*14}" rx="24" ry="7"/>`)}</g>
${bamboo(16,12)}${bamboo(46,10)}${bamboo(76,13)}${bamboo(296,12)}${bamboo(322,10)}${bamboo(344,13)}`,

pivoines:SKY+`<circle class="orb" cx="270" cy="62" r="22"/>
<path d="M0 204Q70 162 150 198T300 188T360 198V252H0Z" fill="#a9cc92" opacity=".65"/>
<path d="M0 224Q90 194 180 220T360 214V252H0Z" fill="#76b36e"/>
<path d="M58 252Q62 196 54 150" stroke="#5a3a2a" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M304 252Q300 196 308 140" stroke="#5a3a2a" stroke-width="12" fill="none" stroke-linecap="round"/>
<g fill="#f7b6c8"><circle cx="54" cy="124" r="32"/><circle cx="26" cy="148" r="26"/><circle cx="84" cy="146" r="26"/><circle cx="310" cy="112" r="32"/><circle cx="336" cy="140" r="26"/><circle cx="280" cy="138" r="26"/></g>
<g fill="#f08fb0" opacity=".8"><circle cx="46" cy="118" r="14"/><circle cx="74" cy="148" r="12"/><circle cx="20" cy="144" r="11"/><circle cx="318" cy="106" r="14"/><circle cx="290" cy="140" r="12"/><circle cx="338" cy="138" r="11"/></g>
<rect y="246" width="360" height="74" fill="#5aa05a"/>
<path d="M0 246Q90 238 180 246T360 244V258H0Z" fill="#74bb6c"/>
<g fill="#cfc7b8">${rep(5,i=>`<ellipse cx="${46+i*66}" cy="${296+(i%2)*10}" rx="20" ry="6"/>`)}</g>
${bloom(30,262,'#e8507a',7)}${bloom(86,282,'#fff',6)}${bloom(142,260,'#f48fb1',7)}${bloom(210,276,'#e8507a',6)}${bloom(262,262,'#fff',7)}${bloom(318,284,'#f48fb1',7)}${bloom(344,258,'#e8507a',6)}${bloom(120,306,'#f48fb1',6)}${bloom(236,308,'#fff',6)}${bloom(20,304,'#fff',6)}
${flakes(9,'#ffc6d8',.9)}`,

lotus:SKY+`<circle class="orb" cx="96" cy="62" r="22"/>
<path d="M0 206Q40 152 84 202T176 196T266 188T360 200V236H0Z" fill="#3d5a52" opacity=".75"/>
<rect y="198" width="360" height="66" fill="#2f7d86"/><rect y="198" width="360" height="22" fill="#5ab0b2" opacity=".5"/>
<g fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="1.5">${rep(6,i=>`<ellipse cx="${30+i*60}" cy="${222+(i%3)*14}" rx="${18+(i%2)*8}" ry="3"/>`)}</g>
<path d="M0 226Q66 164 132 226" fill="none" stroke="#8f2b2f" stroke-width="9"/><path d="M0 212Q66 152 132 212" fill="none" stroke="#e6bd5a" stroke-width="2.5"/>
<g stroke="#e6bd5a" stroke-width="2">${rep(6,i=>`<path d="M${i*22+6} ${[214,198,184,184,198,214][i]}V${[222,210,200,200,210,222][i]}"/>`)}</g>
<g fill="#3f9a5a">${[[230,226],[290,244],[166,240],[326,224],[70,248]].map(p=>`<ellipse cx="${p[0]}" cy="${p[1]}" rx="18" ry="6.5"/>`).join('')}</g>
<g fill="#2f7a48">${[[230,226],[290,244],[166,240],[326,224],[70,248]].map(p=>`<path d="M${p[0]} ${p[1]}L${p[0]+17} ${p[1]-2}L${p[0]+14} ${p[1]+3}Z"/>`).join('')}</g>
${[[236,216],[294,234],[172,230]].map(p=>rep(5,i=>`<ellipse cx="${p[0]+(i-2)*5}" cy="${p[1]-5-(2-Math.abs(i-2))*2}" rx="4.5" ry="9" fill="${i%2?'#f6a6c0':'#ffc9dc'}" transform="rotate(${(i-2)*24} ${p[0]+(i-2)*5} ${p[1]})"/>`)+`<circle cx="${p[0]}" cy="${p[1]-2}" r="3.5" fill="#f0c75e"/>`).join('')}
<rect y="252" width="360" height="68" fill="#6a4a30"/>
<g stroke="#4a3220" stroke-width="2"><path d="M0 270H360M0 290H360M0 309H360"/><path d="M50 252V270M170 252V270M290 252V270M110 270V290M230 270V290M350 270V290M30 290V309M160 290V309M270 290V309"/></g>
<rect y="248" width="360" height="6" fill="#8a6342"/>`,

apo:`<rect width="360" height="320" fill="#5b3b2b"/>
<g stroke="#4a2f22" stroke-width="2">${rep(8,i=>`<path d="M${i*46+10} 22V246"/>`)}</g>
<rect y="0" width="360" height="24" fill="#34200f"/>
<rect x="128" y="44" width="104" height="100" rx="4" fill="url(#sky)"/>
<path d="M180 44V144M128 94H232" stroke="#34200f" stroke-width="4"/><rect x="128" y="44" width="104" height="100" rx="4" fill="none" stroke="#34200f" stroke-width="7"/>
<rect x="116" y="146" width="128" height="7" fill="#34200f"/>
${[[124,'#c8353b'],[148,'#e6bd5a'],[172,'#4fb08f'],[196,'#a56ad0'],[220,'#e8e0c8']].map(j=>`<rect x="${j[0]}" y="124" width="16" height="22" rx="4" fill="${j[1]}" opacity=".95"/><rect x="${j[0]+2}" y="119" width="12" height="6" rx="2" fill="#34200f"/>`).join('')}
${[14,250].map(x=>`<rect x="${x}" y="40" width="96" height="206" fill="#7a4a2e" stroke="#34200f" stroke-width="3"/>`+rep(4,c=>rep(6,r=>`<rect x="${x+6+c*22}" y="${46+r*33}" width="20" height="29" rx="2" fill="#96603a" stroke="#34200f" stroke-width="1.5"/><circle cx="${x+16+c*22}" cy="${64+r*33}" r="2.2" fill="#e6bd5a"/><rect x="${x+11+c*22}" y="${51+r*33}" width="10" height="6" fill="#f1e2bd"/>`))).join('')}
<path d="M118 28Q180 44 242 28" fill="none" stroke="#c9a468" stroke-width="2"/>
${rep(6,i=>{const t=(i+.5)/6,x=118+124*t,y=28+16*4*t*(1-t)*.5+0;return `<path d="M${x.toFixed(1)} ${y.toFixed(1)}V${(y+14+(i%2)*8).toFixed(1)}" stroke="#c9a468" stroke-width="1.5"/><ellipse cx="${x.toFixed(1)}" cy="${(y+22+(i%2)*8).toFixed(1)}" rx="5" ry="9" fill="${['#5f9a4d','#a8924a','#7aa85a','#8a6a3a','#5f9a4d','#a8924a'][i]}"/>`})}
<rect x="0" y="246" width="360" height="74" fill="#4a2b1f"/>
<g stroke="#34200f" stroke-width="2"><path d="M0 268H360M0 292H360"/><path d="M60 246V268M200 246V268M300 246V268M120 268V292M250 268V292M40 292V320M180 292V320M320 292V320"/></g>`,

noel:SKY+`<circle class="orb" cx="140" cy="52" r="20"/>
<path d="M0 198L58 142L104 184L176 122L250 186L308 150L360 192V250H0Z" fill="#b9c6de" opacity=".8"/>
<path d="M176 122L156 142L168 138L180 150L192 138L206 146Z M58 142L44 156L56 152L66 158L76 150Z M308 150L294 164L306 160L316 166L326 158Z" fill="#fff"/>
<path d="M50 214 Q100 204 130 182 Q160 160 180 132 Q200 160 230 182 Q260 204 310 214 Z" fill="#3a1f2c"/>
<path d="M82 207Q110 196 136 178Q160 156 180 126Q200 156 224 178Q250 196 278 207Q250 202 226 188Q202 170 180 142Q158 170 134 188Q110 202 82 207Z" fill="#f4f8ff"/>
<rect x="88" y="214" width="184" height="40" fill="#2a1620"/><rect x="150" y="224" width="60" height="22" rx="2" fill="#ffcf6b" opacity=".9"/><path d="M180 224V246M150 235H210" stroke="#2a1620" stroke-width="2"/>
<rect x="0" y="246" width="360" height="74" fill="#eaf1fc"/>
<path d="M0 262Q90 250 180 262T360 258V320H0Z" fill="#d6e2f5"/><path d="M0 296Q100 286 200 298T360 292V320H0Z" fill="#c4d4ee"/>
<rect x="14" y="60" width="22" height="200" fill="#8f2b2f"/><rect x="324" y="60" width="22" height="200" fill="#8f2b2f"/>
<rect x="10" y="54" width="30" height="10" fill="#e6bd5a"/><rect x="320" y="54" width="30" height="10" fill="#e6bd5a"/>
<ellipse cx="25" cy="52" rx="19" ry="6" fill="#fff"/><ellipse cx="335" cy="52" rx="19" ry="6" fill="#fff"/>
${lantern(76,1)}${lantern(284,1)}
<path d="M36 70Q108 118 180 72Q252 118 324 70" fill="none" stroke="#2f6b4a" stroke-width="3.5"/>
${[[36,70,108,118,180,72],[180,72,252,118,324,70]].map((q,s)=>rep(5,i=>{const t=(i+.5)/5,a=(1-t)*(1-t),b=2*(1-t)*t,c=t*t;return `<circle class="tw" cx="${(a*q[0]+b*q[2]+c*q[4]).toFixed(1)}" cy="${(a*q[1]+b*q[3]+c*q[5]+4).toFixed(1)}" r="4" fill="${['#ff5a5a','#ffd54a','#5ab0ff','#7dff7d','#ff9ad5'][(i+s*2)%5]}" style="animation-delay:-${(i*.37+s*.5).toFixed(2)}s"/>`})).join('')}
<rect x="293" y="238" width="14" height="14" fill="#5a3a2a"/>
<path d="M300 94L272 144H328Z" fill="#2f6b4a"/><path d="M300 118L266 188H334Z" fill="#2a6244"/><path d="M300 160L258 244H342Z" fill="#245a3e"/>
<path d="M300 94L286 120L294 116L300 124L306 116L314 120Z M300 118L282 156L290 152L300 160L310 152L318 156Z M300 160L272 214L282 208L292 218L300 210L310 218L318 208L328 214Z" fill="#fff" opacity=".92"/>
${star2(300,90,9,'#ffd54a')}
${[[290,138,'#e0505a'],[312,150,'#ffd54a'],[282,176,'#5ab0ff'],[318,186,'#e0505a'],[300,172,'#ffd54a'],[274,222,'#e0505a'],[300,230,'#5ab0ff'],[326,224,'#ffd54a'],[292,206,'#ffd54a'],[312,208,'#5ab0ff']].map(b=>`<circle cx="${b[0]}" cy="${b[1]}" r="4.5" fill="${b[2]}"/><circle cx="${b[0]-1.4}" cy="${b[1]-1.6}" r="1.3" fill="#fff" opacity=".8"/>`).join('')}
<g>${[[262,262],[96,276],[196,300]].map(p=>`<rect x="${p[0]}" y="${p[1]}" width="24" height="18" fill="#c8353b"/><path d="M${p[0]+12} ${p[1]}V${p[1]+18}M${p[0]} ${p[1]+9}H${p[0]+24}" stroke="#ffd54a" stroke-width="3"/>`).join('')}</g>
${flakes(16,'#fff','.95')}`
};
function star2(cx,cy,r,f){let d='';for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,rr=i%2?r*.42:r;d+=(i?'L':'M')+(cx+Math.cos(a)*rr).toFixed(1)+' '+(cy+Math.sin(a)*rr).toFixed(1)}return `<path d="${d}Z" fill="${f}"/>`}

/* ---------- DONNÉES ---------- */
const ING={radis:['Radis blanc','🥕'],jujube:['Jujubes','🍒'],chrys:['Chrysanthème','🌼'],ginseng:['Ginseng','🌿'],lingzhi:['Lingzhi','🍄'],aconit:['Aconit (poison)','☠️']};
const SEEDS={radis:{p:4,h:2,y:[2,3]},jujube:{p:6,h:4,y:[2,3]},chrys:{p:8,h:5,y:[2,2]},aconit:{p:12,h:10,y:[1,2]},lingzhi:{p:15,h:8,y:[1,2]},ginseng:{p:20,h:12,y:[1,2]}};
const DISH={
  soupe:{n:'Soupe de radis',e:'🍲',need:{radis:2},fx:{sat:40,cur:5},d:'Satiété +40'},
  congee:{n:'Congee aux jujubes',e:'🥣',need:{jujube:2},fx:{sat:45,ene:10},d:'Satiété +45, énergie +10'},
  the:{n:'Thé de chrysanthème',e:'🍵',need:{chrys:1},fx:{cur:25,ene:10,sat:8},d:'Curiosité +25, énergie +10'},
  tonique:{n:'Tonique de ginseng',e:'🧉',need:{ginseng:1,jujube:1},fx:{ene:50,sat:10},d:'Énergie +50'},
  ragout:{n:'Ragoût de lingzhi',e:'🍛',need:{lingzhi:1,radis:1},fx:{sat:50,cur:10},lien:2,d:'Satiété +50, lien +2'},
  poison:{n:'Dégustation de poison',e:'☠️',need:{aconit:1},fx:{cur:60},lien:3,risk:.3,d:'Curiosité +60, lien +3 — 30 % de risque de maladie'}
};
const REMEDY={n:'Remède du pavillon',e:'💊',need:{ginseng:1,chrys:1}};
const OUT={
  servante:{n:'Tenue de servante',p:0,robe:'#7f9a82',trim:'#d8c48a',acc:'none'},
  apo:{n:'Blouse d’apothicaire',p:25,robe:'#6aa58a',trim:'#f6ead0',acc:'apron'},
  gouteuse:{n:'Tenue de goûteuse',p:60,robe:'#54406e',trim:'#b79be0',acc:'skull'},
  banquet:{n:'Robe du banquet',p:90,robe:'#b4313c',trim:'#f0c75e',acc:'flower'},
  lotus:{n:'Robe lotus',p:130,robe:'#e8a3b8',trim:'#fff4f0',acc:'lotus'},
  jade:{n:'Robe de jade impériale',p:200,robe:'#2d8c78',trim:'#f0c75e',acc:'crown'},
  noel:{n:'Robe de Noël',p:110,robe:'#c0282f',trim:'#ffffff',acc:'santa',until:NOEL_END}
};
const RANKS=[[0,'Servante du Palais Intérieur'],[20,'Aide de l’apothicaire'],[40,'Goûteuse de confiance'],[60,'Apothicaire du Pavillon de Jade'],[80,'Conseillère de l’ombre'],[100,'Légende du Palais']];
const ML={
  neutral:['…','Je voudrais juste lire mes carnets en paix.','Un bon poison se savoure lentement.','Tu me regardes pour quelle raison, au juste ?','Ce pavillon manque cruellement d’herbes intéressantes.'],
  happy:['Hm. Pas mal.','Je ne dis pas que je suis contente… mais presque.','Cette herbe est fascinante. Tu en as d’autres ?','Aujourd’hui, aucun incident. Suspect.'],
  sad:['J’ai un peu faim. Ou sommeil. Ou les deux.','Ce palais est impitoyable pour l’estomac.','Prends soin de moi, ou je teste une plante sur toi.'],
  sick:['Je me soigne seule d’habitude… mais là…','Ginseng et chrysanthème. Vite.','Note pour plus tard : ne pas goûter ça deux fois.'],
  sleep:['Zzz…'],dead:['…'],joy:['Ehehe…'],eat:['Mmh.'],bath:['…']
};
const JL={
  1:['Oh, Maomao… Encore plongée dans tes herbes ? Regarde-moi un peu.','Je passais par là. Tout à fait par hasard.','Tu pourrais au moins me sourire, Maomao.'],
  2:['Je t’ai apporté du thé. Ne le teste pas, s’il te plaît.','Tu as l’air de t’épanouir ici. J’en suis ravi.','Beaucoup de dames rêveraient que je les regarde ainsi. Toi, tu bâilles.'],
  3:['Reste près de moi, Maomao. Ce n’est pas un ordre… enfin, presque.','Tu es la seule qui résiste à mon charme. C’est précisément pour ça.']
};
const SYM=[['Fièvre persistante','chrys'],['Grande fatigue','ginseng'],['Insomnie agitée','jujube'],['Teint très pâle','lingzhi'],['Mal de ventre','radis']];

/* ---------- ÉTAT & SAUVEGARDE ---------- */
/* RÈGLE D'OR : pour ajouter une nouvelle donnée plus tard, ajoute-la ICI avec une valeur par défaut.
   Ne change JAMAIS KEY ni v:1, et ne supprime ni ne renomme un champ existant : les anciennes sauvegardes
   (et les codes de sauvegarde) continuent alors de fonctionner et reçoivent la valeur par défaut. */
function fresh(){const t=now();return{v:1,gen:1,tokens:10,born:t,last:t,sat:75,hyg:75,ene:75,cur:75,lien:0,sick:null,dead:null,zeroH:0,
  inv:{},dishes:{},remedy:0,seeds:{radis:3,jujube:1},plots:[{},{},{},{}],owned:['servante'],outfit:'servante',
  best:{lien:0,days:0},jGift:0,lastEvent:t,memorial:null,intro:0,bg:'pavillon',bgs:['pavillon'],isis:hasIsis(),page:0,letter:0}}
function load(){try{const j=JSON.parse(localStorage.getItem(KEY));if(j&&j.v===1)return Object.assign(fresh(),j)}catch(e){}return fresh()}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
let S=load();

/* ---------- TEMPS : le cœur du jeu ---------- */
// +24 h sans visite => malade ; +24 h de maladie sans remède => elle s'éteint (donc 48 h au total)
function advance(){
  const t=now(),dt=Math.max(0,(t-S.last)/HOUR);
  if(!S.dead&&dt>0){
    if(!S.sick&&t-S.last>24*HOUR)S.sick=S.last+24*HOUR;
    const z=Math.max(0,dt-S.sat/3.2,dt-S.hyg/2);
    S.sat=clamp(S.sat-3.2*dt);S.hyg=clamp(S.hyg-2*dt);S.ene=clamp(S.ene-2.5*dt);S.cur=clamp(S.cur-2.8*dt);
    if(z>0){S.zeroH+=z;S.lien=clamp(S.lien-Math.min(8,z*2))}else S.zeroH=0;
    if(!S.sick&&S.zeroH>=6)S.sick=t;
    if(S.sick&&t-S.sick>=24*HOUR)die(S.sick+24*HOUR);
  }
  S.last=t;
}
function die(t){
  const days=Math.floor((t-S.born)/(24*HOUR)),lien=Math.round(S.lien),reward=Math.round(lien*.7+days*10+5);
  S.dead=t;S.tokens+=reward;S.best.lien=Math.max(S.best.lien,lien);S.best.days=Math.max(S.best.days,days);
  S.memorial={gen:S.gen,lien,days,reward};
}
function rebirth(){
  const t=now();
  Object.assign(S,{gen:S.gen+1,born:t,last:t,sat:75,hyg:75,ene:75,cur:75,lien:Math.floor(S.best.lien*.2),sick:null,dead:null,zeroH:0,memorial:null,jGift:0,lastEvent:t});
  save();closeModal();render();say('maomao','…Un nouveau matin au palais. Les herbes sont toujours là, au moins.');
}

/* ---------- DESSIN DES PERSONNAGES (SVG) ---------- */
const star=(cx,cy,r,f,c='tw')=>`<path class="${c}" d="M${cx} ${cy-r}L${cx+r*.28} ${cy-r*.28}L${cx+r} ${cy}L${cx+r*.28} ${cy+r*.28}L${cx} ${cy+r}L${cx-r*.28} ${cy+r*.28}L${cx-r} ${cy}L${cx-r*.28} ${cy-r*.28}Z" fill="${f}"/>`;
const flower=(x,y,c,r=6)=>[0,1,2,3,4].map(i=>{const a=i*1.2566;return `<circle cx="${(x+Math.cos(a)*r).toFixed(1)}" cy="${(y+Math.sin(a)*r).toFixed(1)}" r="${r*.8}" fill="${c}"/>`}).join('')+`<circle cx="${x}" cy="${y}" r="${r*.45}" fill="#f0c75e"/>`;

function maomaoSVG(m,oid,pin){
  const o=OUT[oid]||OUT.servante,H='#5b3a29',HL='#8a6350',SK='#f6dcc4',D='#2a1c15';
  const X=[78,122];
  let eyes='',mouth='',face='',over='';
  const half=x=>`<ellipse cx="${x}" cy="104" rx="7.5" ry="8.5" fill="${D}"/><circle cx="${x-2}" cy="101" r="2.4" fill="#fff"/><path d="M${x-10} 93H${x+10}V101H${x-10}Z" fill="${SK}"/><path d="M${x-10} 101Q${x} 98 ${x+10} 101" stroke="${D}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  const full=x=>`<ellipse cx="${x}" cy="104" rx="7.5" ry="9" fill="${D}"/><circle cx="${x-2}" cy="101" r="2.6" fill="#fff"/><circle cx="${x+2.5}" cy="108" r="1.2" fill="#fff"/>`;
  const arc=(x,up)=>`<path d="M${x-8} ${up?106:103}Q${x} ${up?96:110} ${x+8} ${up?106:103}" stroke="${D}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
  const blush=`<ellipse cx="64" cy="117" rx="9" ry="5" fill="#f08a8a" opacity=".5"/><ellipse cx="136" cy="117" rx="9" ry="5" fill="#f08a8a" opacity=".5"/>`;
  switch(m){
    case'happy':eyes=X.map(x=>arc(x,1)).join('');mouth=`<path d="M90 122Q100 134 110 122" stroke="${D}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;face=blush;break;
    case'sad':eyes=X.map(full).join('')+`<path d="M66 98L89 92M134 98L111 92" stroke="${D}" stroke-width="2.6" stroke-linecap="round"/><path d="M71 114Q69 122 72 126" stroke="#7ec8f0" stroke-width="3" fill="none" stroke-linecap="round"/>`;mouth=`<path d="M91 128Q100 120 109 128" stroke="${D}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;break;
    case'sick':eyes=X.map(x=>`<circle cx="${x}" cy="104" r="8.5" fill="#fff" stroke="${D}" stroke-width="1.6"/><path d="M${x} 104m-4.5 0a4.5 4.5 0 1 1 4.5 4.5a2.5 2.5 0 1 1 -2.5-2.5" stroke="${D}" stroke-width="1.6" fill="none"/>`).join('');
      mouth=`<path d="M90 126q5-5 10 0t10 0" stroke="${D}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;face=`<ellipse cx="100" cy="106" rx="44" ry="38" fill="#9bd36b" opacity=".32"/>`;over=`<path d="M150 66q-7 11 0 15q7-4 0-15z" fill="#7ec8f0"/>`;break;
    case'sleep':eyes=X.map(x=>arc(x,0)).join('');mouth=`<ellipse cx="100" cy="127" rx="3.2" ry="2.6" fill="#a8626a"/>`;face=blush;break;
    case'eat':eyes=X.map(x=>arc(x,1)).join('');mouth=`<ellipse cx="100" cy="126" rx="6.5" ry="5.5" fill="#8a2d33"/>`;face=blush;
      over=`<path d="M70 208H130Q128 236 100 238Q72 236 70 208Z" fill="#f6ead0" stroke="#a8323a" stroke-width="3"/><ellipse cx="100" cy="208" rx="30" ry="6" fill="#d9b47a"/><path d="M90 196q-4-8 0-14M104 196q-4-8 0-14" stroke="#fff" stroke-width="2.5" fill="none" opacity=".7" stroke-linecap="round"/>`;break;
    case'joy':eyes=X.map(x=>`<ellipse cx="${x}" cy="104" rx="8.5" ry="10" fill="${D}"/><circle cx="${x-3}" cy="100" r="3.8" fill="#fff"/><circle cx="${x+3}" cy="108" r="2" fill="#fff"/>`).join('');
      mouth=`<path d="M88 120Q100 140 112 120Z" fill="#8a2d33"/>`;face=blush;over=star(40,110,9,'#f0c75e')+star(162,92,7,'#f0c75e')+star(150,150,6,'#fff');break;
    case'bath':eyes=X.map(x=>arc(x,1)).join('');mouth=`<path d="M93 125Q100 129 107 125" stroke="${D}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;face=blush;
      over=`<g fill="#fff" stroke="#bfe6f5" stroke-width="2"><ellipse cx="100" cy="48" rx="30" ry="13" stroke="none"/><circle cx="76" cy="42" r="10" stroke="none"/><circle cx="124" cy="42" r="10" stroke="none"/><circle cx="48" cy="140" r="9" fill="none"/><circle cx="154" cy="124" r="12" fill="none"/><circle cx="62" cy="176" r="6" fill="none"/><circle cx="146" cy="170" r="7" fill="none"/></g>`;break;
    case'dead':eyes=X.map(x=>`<path d="M${x-7} 98L${x+7} 110M${x+7} 98L${x-7} 110" stroke="${D}" stroke-width="3" stroke-linecap="round"/>`).join('');mouth=`<path d="M92 127H108" stroke="${D}" stroke-width="2.4" stroke-linecap="round"/>`;over=`<ellipse cx="100" cy="30" rx="26" ry="7" fill="none" stroke="#f0c75e" stroke-width="4"/>`;break;
    default:eyes=X.map(half).join('');mouth=`<path d="M91 125H109" stroke="${D}" stroke-width="2.4" stroke-linecap="round"/>`;
  }
  let acc='';
  switch(o.acc){
    case'apron':acc=`<path d="M78 166H122L130 240Q100 248 70 240Z" fill="#fffaf0" opacity=".96"/><rect x="88" y="208" width="24" height="16" rx="3" fill="none" stroke="#cdbfa0" stroke-width="2"/><path d="M80 166L88 150M120 166L112 150" stroke="#fffaf0" stroke-width="4"/>`;break;
    case'flower':acc=flower(148,46,'#f06a7a');break;
    case'lotus':acc=flower(148,44,'#ffc2d4',8)+flower(158,56,'#fff',5);break;
    case'skull':acc=`<g transform="translate(148 46)"><circle r="9" fill="#f4f0e6"/><rect x="-5" y="4" width="10" height="7" rx="2" fill="#f4f0e6"/><circle cx="-3.4" cy="-1" r="2.4" fill="${D}"/><circle cx="3.4" cy="-1" r="2.4" fill="${D}"/></g>`;break;
    case'crown':acc=`<path d="M72 56L80 36L92 52L100 30L108 52L120 36L128 56Z" fill="#f0c75e" stroke="#b98a2a" stroke-width="2" stroke-linejoin="round"/><circle cx="100" cy="42" r="3" fill="#e0505a"/><circle cx="84" cy="48" r="2.2" fill="#4fb08f"/><circle cx="116" cy="48" r="2.2" fill="#4fb08f"/>`;break;
    case'santa':acc=`<rect x="54" y="38" width="92" height="17" rx="8.5" fill="#fff"/><path d="M62 42Q64 10 104 8Q140 8 156 42Z" fill="#c9262e"/><path d="M120 10Q158 6 170 44" stroke="#c9262e" stroke-width="16" fill="none" stroke-linecap="round"/><circle cx="170" cy="50" r="8" fill="#fff"/>`;break;
  }
  const hairpin=pin?`<path d="M30 36L66 68" stroke="#f0c75e" stroke-width="3.2" stroke-linecap="round"/><circle cx="30" cy="36" r="5.5" fill="#f0c75e"/><path d="M30 42Q25 54 29 64" stroke="#f0c75e" stroke-width="1.6" fill="none"/><circle cx="29" cy="67" r="3.6" fill="#e0505a"/>`:'';
  const fr=[72,79,86,114,121,128].map((x,i)=>`<circle cx="${x}" cy="${[118,121,118,118,121,118][i]}" r="1.7"/>`).join('')+'<circle cx="96" cy="113" r="1.3"/><circle cx="104" cy="113" r="1.3"/>';
  return `<svg viewBox="0 0 200 260" xmlns="http://www.w3.org/2000/svg">
<ellipse cx="100" cy="250" rx="52" ry="8" fill="rgba(0,0,0,.28)"/>
<path d="M66 148Q100 136 134 148L154 238Q100 252 46 238Z" fill="${o.robe}"/>
<path d="M66 148Q100 136 134 148L140 176Q100 160 60 176Z" fill="rgba(0,0,0,.09)"/>
<rect x="60" y="190" width="80" height="10" rx="5" fill="${o.trim}"/>
<path d="M68 152Q38 176 42 222L66 224Q66 190 80 168Z" fill="${o.robe}" stroke="rgba(0,0,0,.2)" stroke-width="1.5"/>
<path d="M132 152Q162 176 158 222L134 224Q134 190 120 168Z" fill="${o.robe}" stroke="rgba(0,0,0,.2)" stroke-width="1.5"/>
<rect x="42" y="217" width="24" height="6" rx="3" fill="${o.trim}"/><rect x="134" y="217" width="24" height="6" rx="3" fill="${o.trim}"/>
<circle cx="54" cy="229" r="9" fill="${SK}"/><circle cx="146" cy="229" r="9" fill="${SK}"/>
${o.acc==='apron'?acc:''}
<path d="M82 144L100 186L118 144" fill="none" stroke="${o.trim}" stroke-width="7" stroke-linejoin="round"/>
<rect x="90" y="128" width="20" height="24" fill="#e9c6a8"/>
<path d="M50 96Q46 40 100 38Q154 40 150 96Q152 124 138 134L62 134Q48 124 50 96Z" fill="${H}"/>
<circle cx="55" cy="104" r="7" fill="${SK}"/><circle cx="145" cy="104" r="7" fill="${SK}"/>
<ellipse cx="100" cy="100" rx="45" ry="42" fill="${SK}"/>
${face}
<g fill="#c58f6a">${fr}</g>
${eyes}${mouth}
<path d="M53 92Q54 52 100 50Q146 52 147 92Q134 72 120 80Q108 62 96 80Q80 68 53 92Z" fill="${H}"/>
<path d="M70 62Q86 54 100 56" stroke="${HL}" stroke-width="3" fill="none" stroke-linecap="round"/>
<path d="M53 92Q50 118 58 134L64 132Q60 112 62 96ZM147 92Q150 118 142 134L136 132Q140 112 138 96Z" fill="${H}"/>
<circle cx="52" cy="58" r="15" fill="${H}"/><circle cx="148" cy="58" r="15" fill="${H}"/>
<path d="M44 52Q50 46 58 50" stroke="${HL}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
<circle cx="52" cy="70" r="3.6" fill="${o.trim}"/><circle cx="148" cy="70" r="3.6" fill="${o.trim}"/>
${o.acc!=='apron'?acc:''}${hairpin}${over}</svg>`;
}

function jinshiSVG(m){
  const HR='#1b1526',SK='#fdebdc',R='#6a4aa8',R2='#8466c4',G='#f0c75e';
  const sp=m==='sparkle'||m==='love';
  const mouth=m==='love'?`<path d="M92 126Q100 135 108 126" stroke="#b8574f" stroke-width="2.4" fill="none" stroke-linecap="round"/>`:`<path d="M92 127Q101 132 109 124" stroke="#b8574f" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  const eye=x=>`<ellipse cx="${x}" cy="104" rx="6.2" ry="8.2" fill="#2b1b10"/><ellipse cx="${x}" cy="105" rx="3.6" ry="5.2" fill="#c9902a"/><circle cx="${x-2}" cy="101" r="2.2" fill="#fff"/><path d="M${x-9} 97Q${x} 91 ${x+9} 97" stroke="${HR}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M${x-9} 87Q${x} 83 ${x+9} 86" stroke="${HR}" stroke-width="1.6" fill="none"/>`;
  const sparks=sp?star(30,70,8,G)+star(172,60,6,'#fff')+star(166,150,7,G)+star(36,160,5,'#fff'):'';
  const hearts=m==='love'?`<path class="tw" d="M160 40c-6-8-16 0-8 8l8 7l8-7c8-8-2-16-8-8z" fill="#f0788a"/>`:'';
  return `<svg viewBox="0 0 200 260" xmlns="http://www.w3.org/2000/svg">
<ellipse cx="100" cy="250" rx="52" ry="8" fill="rgba(0,0,0,.28)"/>
<path d="M46 92Q32 172 50 246Q100 258 150 246Q168 172 154 92Z" fill="${HR}"/>
<path d="M62 148Q100 136 138 148L158 240Q100 254 42 240Z" fill="${R}"/>
<path d="M62 148Q100 136 138 148L144 176Q100 160 56 176Z" fill="rgba(0,0,0,.1)"/>
<g fill="${G}" opacity=".85"><circle cx="64" cy="214" r="3"/><circle cx="136" cy="214" r="3"/><circle cx="52" cy="232" r="3"/><circle cx="148" cy="232" r="3"/><circle cx="100" cy="226" r="3"/></g>
<path d="M84 144L100 188L116 144Z" fill="#f6efe6"/>
<path d="M80 146L100 190L120 146" fill="none" stroke="${G}" stroke-width="5" stroke-linejoin="round"/>
<rect x="62" y="196" width="76" height="10" rx="5" fill="${G}"/>
<path d="M66 152Q38 178 42 224L66 226Q66 190 80 168Z" fill="${R2}" stroke="rgba(0,0,0,.2)" stroke-width="1.5"/>
<path d="M134 152Q162 178 158 224L134 226Q134 190 120 168Z" fill="${R2}" stroke="rgba(0,0,0,.2)" stroke-width="1.5"/>
<rect x="42" y="219" width="24" height="6" rx="3" fill="${G}"/><rect x="134" y="219" width="24" height="6" rx="3" fill="${G}"/>
<circle cx="54" cy="231" r="9" fill="${SK}"/><circle cx="146" cy="231" r="9" fill="${SK}"/>
<rect x="90" y="128" width="20" height="24" fill="#efd0b8"/>
<path d="M50 92Q40 160 56 226L74 220Q62 160 66 104ZM150 92Q160 160 144 226L126 220Q138 160 134 104Z" fill="${HR}"/>
<ellipse cx="100" cy="101" rx="41" ry="44" fill="${SK}"/>
<ellipse cx="66" cy="118" rx="8" ry="4.6" fill="#f5aab5" opacity="${m==='love'?.7:.4}"/><ellipse cx="134" cy="118" rx="8" ry="4.6" fill="#f5aab5" opacity="${m==='love'?.7:.4}"/>
${eye(80)}${eye(120)}${mouth}
<path d="M56 98Q52 54 100 50Q148 54 144 98Q138 74 120 70Q112 82 100 74Q88 82 80 70Q62 74 56 98Z" fill="${HR}"/>
<circle cx="100" cy="42" r="12" fill="${HR}"/>
<path d="M88 50Q100 30 112 50Z" fill="${G}"/><rect x="74" y="44" width="52" height="4.5" rx="2" fill="${G}"/>
<circle cx="130" cy="46" r="3.4" fill="#e0505a"/><path d="M130 49Q132 60 129 68" stroke="${G}" stroke-width="1.6" fill="none"/><circle cx="129" cy="70" r="2.8" fill="#e0505a"/>
${sparks}${hearts}</svg>`;
}

/* ---------- AFFICHAGE ---------- */
let sleeping=false,busy=false,tmpMood=null,tmpT=0,bubbleT,curView=null,MG=null;
function mood(){
  if(S.dead)return'dead';if(sleeping)return'sleep';if(tmpMood&&now()<tmpT)return tmpMood;if(S.sick)return'sick';
  const lo=Math.min(S.sat,S.hyg,S.ene,S.cur),av=(S.sat+S.hyg+S.ene+S.cur)/4;return lo<20?'sad':av>=70?'happy':'neutral';
}
function setMood(m,ms=2500){tmpMood=m;tmpT=now()+ms;render();setTimeout(render,ms+60)}
function setHTML(el,h){if(el._h!==h){el._h=h;el.innerHTML=h}}
const rankOf=l=>{let r=RANKS[0][1];RANKS.forEach(x=>{if(l>=x[0])r=x[1]});return r};
const BARS=[['sat','🍚','Satiété'],['hyg','🛁','Propreté'],['ene','🌙','Énergie'],['cur','🔍','Curiosité']];
function buildUI(){
  $('#stats').innerHTML=BARS.map(b=>`<div class="bar" id="b_${b[0]}">${b[1]} ${b[2]}<i><b></b></i></div>`).join('');
  $('#lienbox').innerHTML='<div class="bar" id="b_lien">❤ Lien <span class="r" id="rank"></span><i><b></b></i><div id="lhint" style="margin-top:3px"></div></div>';
  buildGift();
}
function render(){
  const m=mood(),hr=new Date().getHours(),sc=$('#scene');
  sc.className=(hr<6||hr>=20?'night':'day')+(S.lien>=15&&!S.dead?' duo':'')+(sleeping?' sleep':'')+(S.dead?' dead':'');
  setHTML($('#maomao'),'<div class="bob">'+maomaoSVG(m,S.outfit,S.lien>=60)+'</div>');
  const jt=S.lien>=100?'love':S.lien>=60?'sparkle':'smirk';
  $('#jinshi').className=S.lien>=30?'':S.lien>=15?'shade':'off';
  setHTML($('#jinshi'),S.lien>=15?'<div class="bob">'+jinshiSVG(jt)+'</div>':'');
  setHTML($('#bgart'),BGS[S.bg]||BGS.pavillon);
  if(S.isis&&!hasIsis())setIsis();
  const tmp=(typeof TEMP_ISIS!=='undefined'&&TEMP_ISIS.on)?TEMP_ISIS:null;   // TEMP_ISIS : aperçu temporaire (peut rester, inoffensif)
  const isisOn=S.isis||!!tmp;
  const is=$('#isis');is.className=isisOn?'':'off';
  setHTML(is,isisOn?'<div class="cat">'+isisSVG(tmp?tmp.pose:(sleeping||hr<6||hr>=22?'sleep':'sit'))+'</div>':'');
  if(giftEl){
    const gr=giftReady();
    giftEl.className=gr?'':'hidden';
    setHTML(giftEl,gr?'<div class="bob">'+giftSVG()+'</div>':'');
    if(gr&&!giftAnn&&!isOpen()){giftAnn=true;say('maomao','…Un paquet est arrivé devant la porte. Il y a ton nom dessus.',6500);fx('🎁',4)}
  }
  if(S.lien>=SECRET_LIEN&&!S.page&&!S.dead){clearTimeout(cpT);cpT=setTimeout(checkPage,1200)}
  $('#tokens').textContent='🪙 '+S.tokens;
  $('#sub').textContent='Génération '+S.gen+(S.best.days?' · record '+S.best.days+' j':'');
  BARS.forEach(b=>{const e=$('#b_'+b[0]);e.classList.toggle('low',S[b[0]]<25);e.querySelector('b').style.width=Math.round(S[b[0]])+'%'});
  $('#b_lien b').style.width=Math.round(S.lien)+'%';
  $('#rank').textContent=rankOf(S.lien);
  $('#lhint').textContent=S.lien<15?'Une présence s’approche à 15 ❤…':S.lien<30?'Quelqu’un observe depuis l’ombre… (30 ❤)':S.lien<60?'Une épingle spéciale à 60 ❤':'';
  const bn=$('#banner');
  if(S.dead){bn.className='bn dead';setHTML(bn,'<span>🕯 Maomao s’est éteinte…</span><button class="btn gold" data-a="memorial">Voir</button>')}
  else if(S.sick){bn.className='bn';setHTML(bn,`<span>🤒 Maomao est malade ! Il reste ${fmtT(24*HOUR-(now()-S.sick))} pour la soigner.</span><button class="btn gold" data-a="heal">💊 Soigner (${S.remedy})</button>`)}
  else bn.className='bn hidden';
  const off=S.dead||busy||sleeping;
  document.querySelectorAll('.act').forEach(b=>{b.disabled=off&&b.dataset.a!=='shop'&&b.dataset.a!=='wardrobe'&&b.dataset.a!=='garden'&&b.dataset.a!=='kitchen'});
}
function say(who,txt,ms=3800){
  const b=$('#bubble');b.innerHTML=(who==='jinshi'?'<b>Jinshi</b> — ':who==='maomao'?'<b>Maomao</b> — ':'')+txt;
  b.className='show';clearTimeout(bubbleT);bubbleT=setTimeout(()=>{b.className=''},ms);
}
function fx(e,n=6){const f=$('#fx');for(let i=0;i<n;i++){const s=document.createElement('span');s.textContent=e;s.style.left=(22+Math.random()*56)+'%';s.style.animationDelay=(Math.random()*.7)+'s';f.appendChild(s);setTimeout(()=>s.remove(),2900)}}
function toast(t){const e=$('#toast');e.textContent=t;e.className='show';clearTimeout(e._t);e._t=setTimeout(()=>{e.className=''},2000)}
function after(){save();render()}
const gain=o=>{for(const k in o)S[k]=clamp(S[k]+o[k])};
const can=()=>!(S.dead||busy||sleeping);

/* ---------- FENÊTRES ---------- */
function clearMG(){if(MG){clearInterval(MG.iv);clearInterval(MG.tk)}}
function openModal(title,html,view){clearMG();curView=view||null;$('#mbody').innerHTML='<h2>'+title+'</h2>'+html;$('#modal').classList.remove('hidden')}
function closeModal(){seqClose();clearMG();MG=null;curView=null;$('#modal').classList.add('hidden')}
const isOpen=()=>!$('#modal').classList.contains('hidden');
function refreshView(){if(curView&&isOpen()){const sh=document.querySelector('.sheet'),y=sh.scrollTop;curView();sh.scrollTop=y}}
const have=n=>Object.entries(n).every(([k,v])=>(S.inv[k]||0)>=v);
const needTxt=n=>Object.entries(n).map(([k,v])=>`<span style="color:${(S.inv[k]||0)>=v?'#8fe0b5':'#ff8a8a'}">${ING[k][1]}×${v}</span>`).join(' ');
const stock=()=>`<div class="chips">${Object.keys(ING).map(k=>`<span class="chip">${ING[k][1]} ${S.inv[k]||0}</span>`).join('')}</div>`;

/* --- Nourrir --- */
function showFeed(){
  if(!can())return;
  let h=`<div class="row"><div class="e">🍚</div><div class="t">Riz nature<small>Satiété +18 · gratuit</small></div><button class="btn" data-a="feed" data-arg="riz">Donner</button></div>`;
  const ds=Object.keys(DISH).filter(k=>S.dishes[k]>0);
  h+=ds.map(k=>`<div class="row"><div class="e">${DISH[k].e}</div><div class="t">${DISH[k].n} ×${S.dishes[k]}<small>${DISH[k].d}</small></div><button class="btn" data-a="feed" data-arg="${k}">Donner</button></div>`).join('');
  if(!ds.length)h+='<p class="hint">Cultive des herbes au jardin, puis prépare des plats à la cuisine pour la régaler.</p>';
  openModal('Nourrir Maomao',h);
}
function feed(id){
  if(!can())return;
  const d=id==='riz'?{fx:{sat:18}}:DISH[id];
  if(id!=='riz'&&!(S.dishes[id]>0))return;
  if(d.fx.sat&&S.sat>=92){say('maomao','Je n’ai plus faim.');closeModal();return}
  if(id!=='riz')S.dishes[id]--;
  gain(d.fx);gain({lien:(d.lien||0)+1});closeModal();
  if(d.risk&&Math.random()<d.risk&&!S.sick){S.sick=now();say('maomao','Ehehe… *tousse* … c’était une belle dose.');setMood('sick',3500);fx('💀',3)}
  else{say('maomao',id==='poison'?'Ehehe… Très instructif. Encore !':pick(['Merci pour le repas.','C’est… correct. Pour de la cuisine de palais.','Hm. Je finis mon bol.']));setMood(id==='poison'?'joy':'eat',2400);fx(id==='poison'?'✨':'❤',5)}
  after();
}
/* --- Laver / Dormir / Soigner --- */
function wash(){
  if(!can())return;if(S.hyg>=90){say('maomao','Je suis déjà propre.');return}
  busy=true;setMood('bath',2200);fx('💧',10);render();
  setTimeout(()=>{busy=false;gain({hyg:50,lien:1});say('maomao','…Je pouvais me laver toute seule.');after()},2200);
}
function sleep(){
  if(!can())return;seqPush('S');if(S.ene>=85){say('maomao','Pas fatiguée. Les carnets m’attendent.');return}
  sleeping=true;render();fx('💤',6);
  setTimeout(()=>{sleeping=false;gain({ene:55,sat:-6,cur:-3,lien:1});say('maomao','…Bien dormi. Où sont mes notes ?');after()},4200);
}
function heal(){
  if(S.dead)return;
  if(!S.sick){say('maomao','Je ne suis pas malade. Pour l’instant.');return}
  if(S.remedy<1){toast('Pas de remède ! Cuisine ou boutique.');showKitchen();return}
  S.remedy--;S.sick=null;S.zeroH=0;gain({lien:3,cur:10});closeModal();say('maomao','…Ça va mieux. Je reconnais cette recette.');setMood('happy',3000);fx('✨',6);after();
}
/* --- Tap sur les personnages --- */
function tapM(){if(trySecret())return;say('maomao',pick(ML[mood()]||ML.neutral));if(!S.dead&&!sleeping)fx('❤',2)}
function tapJ(){
  if(S.dead)return;
  if(S.lien<30){say('','Une ombre se tient derrière la porte… Continue de prendre soin de Maomao.');return}
  const tier=S.lien>=100?3:S.lien>=60?2:1;let t=pick(JL[tier]);
  if(now()-S.jGift>6*HOUR){
    const g=rnd(6,12)+tier*4;S.tokens+=g;S.jGift=now();gain({lien:2});t+=` <i>(+${g} 🪙)</i>`;
    if(tier>=2&&Math.random()<.5){const k=pick(Object.keys(SEEDS));add(S.seeds,k);t+=` <i>+ graine ${ING[k][1]}</i>`}
  }
  say('jinshi',t,5000);fx('✨',6);after();
}

/* --- Jardin --- */
function plotHTML(p,i){
  if(!p.s)return `<div class="plot"><div class="pe">🟫</div><small>Parcelle libre</small><button class="btn" data-a="plant" data-arg="${i}">Planter</button></div>`;
  const left=p.t+SEEDS[p.s].h*HOUR*(p.w?.75:1)-now();
  if(left<=0)return `<div class="plot ready"><div class="pe">${ING[p.s][1]}</div><small>${ING[p.s][0]} — prêt !</small><button class="btn gold" data-a="harvest" data-arg="${i}">Récolter</button></div>`;
  return `<div class="plot"><div class="pe">🌱</div><small>${ING[p.s][0]} · ${fmtT(left)}</small>${p.w?'<small>💧 arrosé (−25 %)</small>':`<button class="btn" data-a="water" data-arg="${i}">Arroser</button>`}</div>`;
}
function showGarden(){openModal('Jardin d’herbes',stock()+`<div class="grid2">${S.plots.map(plotHTML).join('')}</div><p class="hint">Les plantes poussent en temps réel, même quand tu n’es pas là. Arroser raccourcit la pousse de 25 %.</p>`,showGarden)}
function plant(i){
  const ks=Object.keys(SEEDS).filter(k=>S.seeds[k]>0);
  const h=ks.length?ks.map(k=>`<div class="row"><div class="e">${ING[k][1]}</div><div class="t">${ING[k][0]} ×${S.seeds[k]}<small>Pousse en ${SEEDS[k].h} h</small></div><button class="btn" data-a="sow" data-arg="${i}" data-b="${k}">Planter</button></div>`).join(''):'<p class="hint">Plus de graines. Passe à la boutique 🏮.</p>';
  openModal('Choisir une graine',h+`<button class="btn big" data-a="garden" style="margin-top:8px;background:#4a2d33">← Retour</button>`);
}
function sow(i,k){if(!(S.seeds[k]>0))return;S.seeds[k]--;S.plots[i]={s:k,t:now(),w:false};save();showGarden()}
function water(i){S.plots[i].w=true;save();showGarden()}
function harvest(i){const p=S.plots[i],y=SEEDS[p.s].y,n=rnd(y[0],y[1]);add(S.inv,p.s,n);toast(`+${n} ${ING[p.s][1]} ${ING[p.s][0]}`);S.plots[i]={};save();showGarden()}

/* --- Cuisine --- */
function showKitchen(){
  const rows=Object.keys(DISH).map(k=>`<div class="row"><div class="e">${DISH[k].e}</div><div class="t">${DISH[k].n}<small>${needTxt(DISH[k].need)} · ${DISH[k].d}</small></div><button class="btn" data-a="cook" data-arg="${k}" ${have(DISH[k].need)?'':'disabled'}>Cuisiner</button></div>`).join('');
  const rem=`<div class="row"><div class="e">💊</div><div class="t">${REMEDY.n} (en stock : ${S.remedy})<small>${needTxt(REMEDY.need)} · guérit la maladie</small></div><button class="btn gold" data-a="cook" data-arg="remedy" ${have(REMEDY.need)?'':'disabled'}>Préparer</button></div>`;
  openModal('Cuisine & apothicairerie',stock()+'<h3>Remède</h3>'+rem+'<h3>Plats</h3>'+rows,showKitchen);
}
function cook(id){
  const r=id==='remedy'?REMEDY:DISH[id];if(!have(r.need))return;
  for(const k in r.need)S.inv[k]-=r.need[k];
  if(id==='remedy')S.remedy++;else add(S.dishes,id);
  toast(`${r.e} ${r.n} prêt !`);save();showKitchen();
}
/* --- Boutique --- */
function showShop(){
  const seeds=Object.keys(SEEDS).map(k=>`<div class="row"><div class="e">${ING[k][1]}</div><div class="t">Graine : ${ING[k][0]}<small>Pousse en ${SEEDS[k].h} h · en stock : ${S.seeds[k]||0}</small></div><button class="btn" data-a="buySeed" data-arg="${k}" ${S.tokens>=SEEDS[k].p?'':'disabled'}>🪙 ${SEEDS[k].p}</button></div>`).join('');
  const np=S.plots.length,pc=(np-3)*30;
  const plot=np<6?`<div class="row"><div class="e">🟫</div><div class="t">Nouvelle parcelle<small>${np}/6</small></div><button class="btn" data-a="buyPlot" ${S.tokens>=pc?'':'disabled'}>🪙 ${pc}</button></div>`:'';
  const rem=`<div class="row"><div class="e">💊</div><div class="t">Remède du pavillon<small>Guérit la maladie</small></div><button class="btn" data-a="buyRemedy" ${S.tokens>=45?'':'disabled'}>🪙 45</button></div>`;
  openModal('Boutique du marchand',`<p class="hint">Tu as 🪙 ${S.tokens}. Gagne des jetons avec les mini-jeux, Jinshi… et quand Maomao s’éteint.</p><h3>Soins</h3>${rem}<h3>Jardin</h3>${plot}${seeds}`,showShop);
}
function buySeed(k){const p=SEEDS[k].p;if(S.tokens<p)return;S.tokens-=p;add(S.seeds,k);save();render();showShop()}
function buyPlot(){const pc=(S.plots.length-3)*30;if(S.tokens<pc||S.plots.length>=6)return;S.tokens-=pc;S.plots.push({});save();render();showShop()}
function buyRemedy(){if(S.tokens<45)return;S.tokens-=45;S.remedy++;save();render();showShop()}
/* --- Tenues & décors --- */
const limOpen=o=>!o.until||now()<=o.until;
const dateFR=t=>new Date(t).toLocaleDateString('fr-FR');
function showWardrobe(){
  const rows=Object.keys(OUT).map(k=>{const o=OUT[k],own=S.owned.includes(k),cur=S.outfit===k;
    if(!own&&!limOpen(o))return'';
    const lim=o.until?`<br>🎄 Édition limitée · jusqu’au ${dateFR(o.until)}`:'';
    return `<div class="row ${cur?'cur':''}"><div class="pv">${maomaoSVG('happy',k,false)}</div><div class="t">${o.n}<small>${cur?'Portée actuellement':own?'Dans ton armoire':'🪙 '+o.p}${lim}</small></div>${cur?'':own?`<button class="btn gold" data-a="wear" data-arg="${k}">Porter</button>`:`<button class="btn" data-a="buyOut" data-arg="${k}" ${S.tokens>=o.p?'':'disabled'}>Acheter</button>`}</div>`}).join('');
  const bgs=Object.keys(BGINFO).map(k=>{const o=BGINFO[k],own=S.bgs.includes(k),cur=S.bg===k;
    if(!own&&!limOpen(o))return'';
    const lim=o.until?`<br>🎄 Édition limitée · jusqu’au ${dateFR(o.until)}`:'';
    return `<div class="row ${cur?'cur':''}"><div class="bgv"><svg viewBox="0 0 360 320" preserveAspectRatio="xMidYMid slice">${BGS[k]}</svg></div><div class="t">${o.n}<small>${cur?'Décor actuel':own?'Dans ton armoire':'🪙 '+o.p}${lim}</small></div>${cur?'':own?`<button class="btn gold" data-a="useBg" data-arg="${k}">Choisir</button>`:`<button class="btn" data-a="buyBg" data-arg="${k}" ${S.tokens>=o.p?'':'disabled'}>Acheter</button>`}</div>`}).join('');
  openModal('Tenues & décors',`<p class="hint">Les achats sont à toi pour toujours, même après une mort.</p><h3>👘 Tenues</h3>`+rows+`<h3>🏯 Décors</h3>`+bgs,showWardrobe);
}
function buyOut(k){const o=OUT[k];if(S.owned.includes(k)||S.tokens<o.p||!limOpen(o))return;S.tokens-=o.p;S.owned.push(k);S.outfit=k;save();render();showWardrobe();say('maomao','…Elle est jolie. Je ne l’admettrai pas deux fois.')}
function wear(k){if(S.owned.includes(k)){S.outfit=k;save();render();showWardrobe()}}
function buyBg(k){const o=BGINFO[k];if(!o||S.bgs.includes(k)||S.tokens<o.p||!limOpen(o))return;S.tokens-=o.p;S.bgs.push(k);S.bg=k;save();render();showWardrobe();say('maomao','…Ce décor est acceptable. Je ne le dirai pas deux fois.')}
function useBg(k){if(S.bgs.includes(k)){S.bg=k;save();render();showWardrobe()}}

/* --- Jouer / mini-jeux --- */
function showPlay(){
  if(!can())return;
  const ok=!S.sick&&S.ene>=15;
  const g=(a,e,n,d)=>`<div class="row"><div class="e">${e}</div><div class="t">${n}<small>${d}</small></div><button class="btn" data-a="${a}" ${ok?'':'disabled'}>Jouer</button></div>`;
  openModal('Mini-jeux',`<p class="hint">Chaque partie coûte 10 d’énergie, rapporte des jetons 🪙 et de la curiosité.${ok?'':' <b>Maomao est trop fatiguée ou malade.</b>'}</p>`+
    g('startMem','🃏','Mémoire des herbes','Retrouve les paires — jusqu’à 14 🪙')+
    g('startCatch','🧺','Cueillette au clair de lune','20 secondes pour attraper les herbes — jusqu’à 15 🪙')+
    g('startQuiz','🩺','Diagnostic de l’apothicaire','5 patients, la bonne herbe — jusqu’à 16 🪙'));
}
function payEnergy(){
  if(S.sick||S.ene<15){say('maomao','Pas dans cet état…');closeModal();return false}
  S.ene-=10;save();render();return true;
}
function endGame(r,title){
  clearMG();S.tokens+=r;gain({cur:25,lien:1});save();render();setMood('joy',2500);
  openModal(title||'Terminé !',`<div class="big-e">🪙</div><p class="center"><b>+${r} jetons</b> · curiosité +25</p><div class="grid2"><button class="btn gold big" data-a="openPlay">Rejouer</button><button class="btn big" data-a="closeM">Fermer</button></div>`);
}
// Mémoire
function startMem(){
  if(!payEnergy())return;
  const em=Object.values(ING).map(x=>x[1]);
  MG={k:'mem',c:shuffle([...em,...em]).map(e=>({e,s:0})),open:[],err:0,lock:false};drawMem();
}
function drawMem(){openModal('Mémoire des herbes',`<p class="hint">Erreurs : ${MG.err}</p><div class="mem">${MG.c.map((x,i)=>`<button class="card ${x.s==1?'up':x.s==2?'ok':''}" data-a="flip" data-arg="${i}">${x.s?x.e:'❔'}</button>`).join('')}</div>`)}
function flip(i){
  i=+i;if(!MG||MG.k!=='mem'||MG.lock||MG.c[i].s!==0)return;
  MG.c[i].s=1;MG.open.push(i);
  if(MG.open.length===2){
    const [a,b]=MG.open;
    if(MG.c[a].e===MG.c[b].e){MG.c[a].s=MG.c[b].s=2;MG.open=[];if(MG.c.every(x=>x.s===2)){drawMem();setTimeout(()=>MG&&endGame(Math.max(3,14-MG.err),'Bravo !'),600);return}}
    else{MG.err++;MG.lock=true;drawMem();setTimeout(()=>{if(!MG)return;MG.c[a].s=0;MG.c[b].s=0;MG.open=[];MG.lock=false;drawMem()},750);return}
  }
  drawMem();
}
// Cueillette
function startCatch(){
  if(!payEnergy())return;
  MG={k:'catch',score:0,left:20};
  openModal('Cueillette au clair de lune','<p class="hint">Touche les herbes ! Évite les 🐛 (−2). Score : <b id="cs">0</b> · Temps : <b id="ct">20</b> s</p><div id="area"></div>');
  const area=$('#area'),g=MG;
  g.iv=setInterval(()=>{
    const bad=Math.random()<.25,b=document.createElement('button');
    b.className='fall';b.textContent=bad?'🐛':pick(['🌿','🌼','🍄','🍃','🍒']);
    b.style.left=rnd(3,82)+'%';b.style.animationDuration=(1.9+Math.random()*1.4)+'s';
    b.addEventListener('pointerdown',e=>{e.preventDefault();g.score+=bad?-2:1;const cs=$('#cs');if(cs)cs.textContent=g.score;b.remove()});
    b.addEventListener('animationend',()=>b.remove());
    area.appendChild(b);
  },620);
  g.tk=setInterval(()=>{g.left--;const ct=$('#ct');if(ct)ct.textContent=g.left;if(g.left<=0){clearInterval(g.iv);clearInterval(g.tk);endGame(clamp(Math.floor(g.score/2)+2,2,15),'Cueillette terminée !')}},1000);
}
// Diagnostic
function startQuiz(){if(!payEnergy())return;MG={k:'quiz',q:shuffle(SYM).slice(0,5),i:0,ok:0};drawQuiz()}
function drawQuiz(){
  const [s,a]=MG.q[MG.i],opts=shuffle([a,...shuffle(Object.keys(ING).filter(k=>k!==a)).slice(0,2)]);
  openModal('Diagnostic de l’apothicaire',`<p class="hint">Patient ${MG.i+1}/5 — « ${s} ». Quelle herbe prescrire ?</p><div class="grid2" style="grid-template-columns:1fr">${opts.map(k=>`<button class="btn big" data-a="ans" data-arg="${k}">${ING[k][1]} ${ING[k][0]}</button>`).join('')}</div>`);
}
function ans(k){
  if(!MG||MG.k!=='quiz')return;
  const good=MG.q[MG.i][1];
  if(k===good){MG.ok++;toast('✔ Bon diagnostic !')}else toast('✘ C’était '+ING[good][0]);
  MG.i++;MG.i>=5?endGame(MG.ok*3+1,'Consultation terminée'):drawQuiz();
}

/* --- Événements aléatoires (roguelike) --- */
const EV=[
  {t:'🧳 Un marchand ambulant s’arrête au pavillon : « Une graine rare, pour quelques jetons ? »',c:[['Acheter (10 🪙)',()=>{if(S.tokens<10)return'Pas assez de jetons… Le marchand repart.';S.tokens-=10;const k=pick(['lingzhi','ginseng','aconit']);add(S.seeds,k);return`Tu reçois une graine ${ING[k][1]} ${ING[k][0]} !`}],['Refuser',()=>'Le marchand repart, déçu.']]},
  {t:'🍄 Maomao a trouvé un champignon inconnu. Ses yeux brillent dangereusement.',c:[['La laisser goûter',()=>{gain({cur:40,lien:3});if(Math.random()<.4&&!S.sick){S.sick=now();return'Elle l’a goûté… et elle est malade. Mais elle a l’air ravie.'}return'Verdict : comestible. Elle prend des notes avec un grand sourire.'}],['Le confisquer',()=>{gain({cur:-10});add(S.inv,'lingzhi');return'Maomao boude, mais tu récupères un lingzhi.'}]]},
  {t:'🏮 Les servantes murmurent des rumeurs sur le Palais Intérieur…',c:[['Écouter',()=>{gain({cur:15,lien:2});return'Maomao apprend deux ou trois choses… très utiles.'}],['Ignorer',()=>{gain({ene:10});return'Tu lui laisses un moment de calme.'}]]},
  {t:'🌾 Des mauvaises herbes envahissent le jardin.',c:[['Désherber (−10 énergie)',()=>{if(S.ene<10)return'Maomao est trop fatiguée…';gain({ene:-10});const k=pick(Object.keys(ING));add(S.inv,k);return`Sous les mauvaises herbes : ${ING[k][1]} ${ING[k][0]} !`}],['Laisser faire',()=>'Elles repousseront… plus tard.']]},
  {t:'🎎 On cherche une goûteuse pour le banquet du palais. Maomao lève un sourcil, intéressée.',c:[['Accepter',()=>{if(Math.random()<.2&&!S.sick){S.sick=now();return'Du poison ! Elle s’en sort, mais pas indemne.'}const g=rnd(15,25);S.tokens+=g;gain({lien:2});return`Aucune trace de poison. Paie : ${g} 🪙`}],['Refuser',()=>'Elle hausse les épaules. Tant pis.']]},
  {ok:()=>S.lien>=30,t:'🌸 Jinshi envoie un pot de thé précieux, « avec ses compliments ».',c:[['Accepter',()=>{gain({cur:25,lien:2,sat:5});return'Maomao le renifle longuement… puis le boit. Pas mal.'}],['Le renvoyer',()=>{gain({lien:-1});return'Jinshi est vexé… mais il a l’habitude.'}]]},
  {t:'🐱 Un chat errant se faufile dans le pavillon.',c:[['Le caresser',()=>{gain({cur:10,lien:1});return'Maomao le caresse du bout des doigts. Presque un sourire.'}],['Le chasser',()=>'Le chat disparaît dans la nuit.']]}
];
let curEv=null;
function showEvent(ev){curEv=ev;openModal('Au Palais Intérieur',`<p>${ev.t}</p>`+ev.c.map((c,i)=>`<button class="btn big" style="margin-bottom:8px" data-a="evc" data-arg="${i}">${c[0]}</button>`).join(''))}
function evc(i){const r=curEv.c[+i][1]();save();render();openModal('Au Palais Intérieur',`<p>${r}</p><button class="btn gold big" data-a="closeM">OK</button>`)}
function maybeEvent(){
  if(S.dead||busy||sleeping||isOpen()||now()-S.lastEvent<2*HOUR)return;
  const ev=pick(EV.filter(e=>!e.ok||e.ok()));S.lastEvent=now();save();showEvent(ev);
}

/* --- Mort, réglages, aide --- */
function memorial(){
  const m=S.memorial||{gen:S.gen,lien:0,days:0,reward:0};
  openModal('🕯 Maomao s’est éteinte',`<div class="big-e">🕯</div><p class="center">Génération ${m.gen} · ${m.days} jour(s) vécu(s) · lien ${m.lien}/100.</p><p class="center"><b>+${m.reward} 🪙</b> récoltés pour la suite.</p><p class="hint center">Ton jardin, tes recettes, tes graines et toutes tes tenues restent au pavillon. Une nouvelle Maomao t’attend — elle gardera un peu du lien passé.</p><button class="btn gold big" data-a="rebirth">Accueillir la génération ${S.gen+1}</button>`);
}
function showHelp(){
  openModal('Bienvenue au Palais Intérieur',`<p>Prends soin de <b>Maomao</b> : <b>nourris-la</b>, <b>lave-la</b>, laisse-la <b>dormir</b> et nourris sa <b>curiosité</b> avec des mini-jeux.</p>
<p>❤ Plus votre lien grandit, plus elle s’ouvre… et quelqu’un finira par se montrer.</p>
<p>⏳ <b>Reviens au moins une fois par jour.</b> Après 24 h d’absence Maomao tombe malade ; sans remède, elle s’éteint 24 h plus tard.</p>
<p>🪙 À sa mort, tu gagnes des jetons selon le lien et les jours vécus. Tes tenues, ton jardin et tes recettes restent : à chaque vie, tu vas plus loin.</p>
<p>🌱 Cultive des herbes → 🍳 cuisine → 💊 prépare des remèdes. Et attention aux poisons…</p><button class="btn gold big" data-a="closeM">C’est parti !</button>`);
}
function saveCode(){return btoa(unescape(encodeURIComponent(JSON.stringify(S))))}
function showSettings(){
  openModal('Réglages',`<button class="btn big" data-a="help" style="margin-bottom:8px">📖 Règles du jeu</button>${S.page?'<button class="btn big" data-a="page" style="margin-bottom:8px">📜 Page arrachée</button>':''}${S.letter?'<button class="btn big" data-a="letter" style="margin-bottom:8px">💌 Lettre de Noël</button>':''}${DEBUG?'<button class="btn big" data-a="dbg" style="margin-bottom:8px">🔧 Test : lien au niveau secret</button><button class="btn big" data-a="dbgGift" style="margin-bottom:8px">🔧 Test : faire apparaître le cadeau</button><button class="btn big" data-a="dbgGiftReset" style="margin-bottom:8px">🔧 Remettre le cadeau à zéro</button>':''}
<h3>Sauvegarde</h3><p class="hint">La partie est enregistrée dans ce navigateur. Utilise toujours le même navigateur pour scanner le tag. Pour changer de téléphone, copie ce code :</p>
<textarea id="code" readonly>${saveCode()}</textarea><button class="btn" data-a="copy">Copier</button>
<p class="hint" style="margin-top:10px">Importer un code :</p><textarea id="imp" placeholder="Colle ton code ici"></textarea><button class="btn" data-a="imp">Importer</button>
<h3>Zone rouge</h3><button class="btn" data-a="reset" style="background:#5a2a2a">Tout effacer</button>
${DEBUG?`<h3>Debug (temps)</h3><div class="grid2">${[1,6,25,49].map(h=>`<button class="btn" data-a="tt" data-arg="${h}">+${h} h</button>`).join('')}</div>`:''}`);
}
function tt(h){const d=+h*HOUR;['last','born','jGift','lastEvent'].forEach(k=>{S[k]-=d});if(S.sick)S.sick-=d;S.plots.forEach(p=>{if(p.t)p.t-=d});advance();save();closeModal();render();if(S.dead)memorial()}

/* ---------- ACTIONS DES BOUTONS ---------- */
const H={
  openFeed:showFeed,wash,sleep,openPlay:showPlay,garden:showGarden,kitchen:showKitchen,shop:showShop,wardrobe:showWardrobe,heal,
  settings:showSettings,help:showHelp,tapM,tapJ,tapI,tapG,letter(){showLetter(false)},closeLetter,page:showPage,buyBg,useBg,
  dbg(){S.lien=Math.max(S.lien,SECRET_LIEN);save();closeModal();render()},
  dbgGift(){giftForce=true;giftAnn=false;closeModal();render()},
  dbgGiftReset(){giftForce=false;giftAnn=false;S.letter=0;save();closeModal();render()},
  feed,plant,sow,water,harvest,cook,buySeed,buyPlot,buyRemedy,buyOut,wear,
  startMem,startCatch,startQuiz,flip,ans,evc,tt,rebirth,memorial,closeM:closeModal,
  copy(){const c=$('#code');c.select();try{navigator.clipboard.writeText(c.value);toast('Code copié !')}catch(e){document.execCommand('copy');toast('Code copié !')}},
  imp(){try{const j=JSON.parse(decodeURIComponent(escape(atob($('#imp').value.trim()))));if(!j||j.v!==1)throw 0;S=Object.assign(fresh(),j);save();closeModal();render();toast('Sauvegarde importée !')}catch(e){toast('Code invalide')}},
  reset(){if(confirm('Effacer toute la partie ? C’est définitif.')){S=fresh();save();closeModal();render();showHelp()}}
};
document.addEventListener('click',e=>{
  const t=e.target;if(t.id==='modal'||t.id==='mclose'){closeModal();return}
  const b=t.closest('[data-a]');if(!b||b.disabled)return;if(RESET_ACT.includes(b.dataset.a))seqReset();const f=H[b.dataset.a];if(f)f(b.dataset.arg,b.dataset.b);
});

/* =====================================================================
   ⚠️ TEMP_ISIS — BOUTON TEMPORAIRE POUR VOIR ISIS — À SUPPRIMER
   Supprime tout ce bloc (de cette ligne jusqu'à « FIN TEMP_ISIS »).
   Il ne débloque rien : c'est un simple aperçu, rien n'est sauvegardé.
   ===================================================================== */
var TEMP_ISIS={on:false,pose:'sit'};
(function(){
  const b=document.createElement('button');
  b.type='button';b.textContent='🐾 TEST Isis';
  b.style.cssText='position:fixed;right:10px;bottom:10px;z-index:50;background:#e08a2e;color:#1a0f12;font-weight:700;border:2px dashed #fff;border-radius:99px;padding:8px 12px;font-size:.8rem';
  const modes=[
    {on:false,pose:'sit',t:'🐾 TEST Isis'},
    {on:true,pose:'sit',t:'🐾 Isis assise (suivant ▸)'},
    {on:true,pose:'sleep',t:'🐾 Isis endormie (suivant ▸)'}
  ];
  let i=0;
  b.addEventListener('click',function(e){
    e.stopPropagation();
    i=(i+1)%modes.length;
    TEMP_ISIS.on=modes[i].on;TEMP_ISIS.pose=modes[i].pose;
    b.textContent=modes[i].t;
    render();
  });
  document.body.appendChild(b);
})();
/* ===== FIN TEMP_ISIS ===== */

/* ---------- DÉMARRAGE ---------- */
function tick(){advance();if(isOpen())refreshView();else maybeEvent();save();render()}
function boot(){
  buildUI();
  giftAnn=giftReady();   // si le paquet est déjà là au lancement, il est signalé par la bulle d'accueil ci-dessous
  const away=(now()-S.last)/HOUR;
  advance();save();render();
  if(S.dead){memorial();return}
  if(!S.intro){S.intro=1;save();showHelp()}
  else if(giftReady())say('maomao','…Un paquet est arrivé devant la porte. Il y a ton nom dessus.',6500);
  else if(S.sick&&away>=24)say('maomao','…Tu as mis trop de temps. Je me sens vraiment mal. Un remède, vite.',6000);
  else if(away>=8)say('maomao','Te voilà enfin. J’ai failli parler aux plantes.',5000);
  else say('maomao',pick(['…Oh. C’est toi.','Bienvenue au pavillon.','Je suis en plein travail. Mais bon.']));
  setTimeout(maybeEvent,1800);
}
setInterval(tick,30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){const was=S.dead;tick();if(!was&&S.dead)memorial()}});
boot();
