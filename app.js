import {plan} from './plan.js';
import {stepsFor} from './training.js';
import {icon as ic} from './icons.js';

const $ = s=>document.querySelector(s);
const head=$('#head'), main=$('#main'), modal=$('#modal');
const weeks=plan.weeks, beginning = new Date(plan.start+'T12:00:00');
const weekdays=['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'];
const pad=n=>String(n).padStart(2,'0');
const dateOf=i=>new Date(beginning.getFullYear(),beginning.getMonth(),beginning.getDate()+i,12);
const webDate=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
const dayNumber=d=>Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate(),12)-beginning)/86400000);
const today=()=>dayNumber(new Date());
const fmt=(n,opts)=>dateOf(n).toLocaleDateString('fr-FR',opts);
const fullDate=n=>fmt(n,{weekday:'long',day:'numeric',month:'long'});
const smallDate=n=>fmt(n,{day:'numeric',month:'short'});
const weekRange=i=>(dateOf(i*7).getMonth()===dateOf(i*7+6).getMonth()?dateOf(i*7).getDate():smallDate(i*7))+' – '+smallDate(i*7+6);
const duration=n=>n<60?n+' min':Math.floor(n/60)+' h'+(n%60?' '+pad(n%60):'');
const esc=str=>String(str??'').replace(/[<>"&']/g,c=>'&#'+c.charCodeAt(0)+';');
const picture=(art)=>`<img src="./assets/moves/${art}.svg" alt="" width="160" height="120">`;
const key='relais24.le-mans.2027';
let persistent=true;
function readData(){
  try{return JSON.parse(localStorage.getItem(key))||{done:{},progress:{},rides:[]}}
  catch{persistent=false;return {done:{},progress:{},rides:[]}}
}
let db=readData();
function save(){
  try{localStorage.setItem(key,JSON.stringify(db));persistent=true}
  catch{persistent=false;toast('Stockage indisponible. Suivi temporaire.')}
}
function toast(text){
  const node=$('#toast');node.textContent=text;node.className='shown';
  clearTimeout(toast.t);toast.t=setTimeout(()=>node.className='',3200);
}
const currentDay=()=>Math.min(104,Math.max(0,today()));
let selected=currentDay(), page='planning', listMobile=false, exerciseFilter='Tout', installPrompt=null;
let wi,week,session,steps,active=-1;

function sInfo(s,i){
  if(!s){
    if(i>=101&&i<=104)return ['flag',i<103?'Essais et préparation':'24 Heures Motos',i<103?'Échauffement et récupération':'Relais selon la rotation du team'];
    return ['rest','Repos','Récupération'];
  }
  switch(s.name){
    case 'Renfo A':return ['gym','Renforcement A','Appuis et freinage'];
    case 'Renfo B':return ['gym','Renforcement B','Hanches et haut du corps'];
    case 'Circuit C':return ['circuit','Circuit spécifique','Endurance musculaire'];
    case 'Mobilité douce':return ['rest','Mobilité douce','Hanches et épaules'];
    case 'Deux sorties E':return ['run','Deux footings','Reprise après la pause'];
    case 'Footing facultatif':return ['run',s.name,'Course très facile'];
    case 'Cardio':
      if(s.detail.includes('×'))return ['run',s.detail.includes('min T')?'Course tempo':'Intervalles',s.detail.split(' + ')[1].split(',')[0].replace(' T',' soutenues').replace(' I',' rapides')];
      return ['run','Footing facile','Allure de conversation'];
    case 'Endurance':return ['run','Sortie longue','Endurance fondamentale'];
    default:return ['run','Footing facile','Endurance fondamentale'];
  }
}
function target(s,w){
  if(s.name==='Renfo A')return 'Renforce tes appuis sur le réservoir pour soulager les bras au freinage.';
  if(s.name==='Renfo B')return 'Travaille l’intérieur des cuisses et les épaules pour changer d’appui sans te crisper.';
  if(s.name==='Circuit C')return `Garde des gestes précis sur ${w.circuit} tours de 6 ateliers. Alterne 30 s de travail et 30 s de transition.`;
  if(s.name==='Deux sorties E') return 'Teste la récupération entre deux efforts. Prévois 2 à 3 h de pause entre les footings.';
  if(s.name==='Mobilité douce')return 'Délie les hanches et les épaules avant les essais. Repose-toi si tu roules.';
  if(s.detail.includes('min I'))return 'Répète des efforts soutenus et retrouve ton souffle en trottinant entre les blocs.';
  if(s.detail.includes('min T'))return 'Tiens une allure régulière en parlant par phrases courtes. Lève le pied si tu dépasses 6/10.';
  if(s.detail.toLowerCase().includes('repos'))return 'Séance facultative. Privilégie le repos en cas de fatigue ou de déplacement.';
  return 'Entretiens ton endurance pour mieux récupérer entre les relais. Tu dois pouvoir parler sans couper tes phrases.';
}
const marker=(type,done=false)=>`<span class="marker ${done?'done':type}">${ic(done?'check':type,22)}</span>`;
const logo=`<button data-a="home" class="brand" aria-label="Relais 24, accueil"><svg viewBox="0 0 42 32" width="39" height="32" fill="currentColor" aria-hidden="true"><path d="M12 2H21L9 30H0zM24 2h11c7 0 8 6 5 11-2 3-4 5-8 6l5 11H27l-6-15h6c5 0 7-5 3-5h-2l-9 20h-8z"/></svg>RELAIS<span>24</span></button>`;
const btn=(a,html,cl='',lbl='',attrs='')=>`<button type="button" class="${cl}" data-a="${a}" ${lbl?`aria-label="${esc(lbl)}"`:''} ${attrs}>${html}</button>`;
const circle=(action,icon,label,disabled=false)=>btn(action,ic(icon),'round',label,disabled?'disabled':'');
function nav(){
  head.innerHTML=`<div class="top wrap">${logo}
    <nav aria-label="Navigation principale">${[['planning','calendar','Planning'],['exercices','books','Exercices'],['suivi','stats','Suivi']].map(([a,i,t])=>btn('page:'+a,ic(i)+t,page===a?'on':'','',page===a?'aria-current="page"':'')).join('')}</nav>
    <div class="actions">${btn('install',ic('install',20)+'<span>Installer</span>','install','Installer l’application')}
      ${circle('options','more','Options et conseils')}</div></div>`;
}
function hero(){
  let current=wi+1;
  return `<section class="hero">
    <div class="motion" aria-hidden="true"><span></span></div>
    <img class="bike" src="./assets/bike.svg" alt="">
    <div class="heroText">
      <div class="race">${ic('flag',17)} 24 Heures Motos <b>·</b> 10 avr. 2027</div>
      <h1>Objectif Le Mans</h1>
      <div class="phase"><strong>Semaine ${current}<span> / 15</span></strong><i></i>${week.phase}</div>
      <div class="track" aria-hidden="true">${weeks.map((_,j)=>`<b class="${j<current?'filled':''}"></b>`).join('')}</div>
    </div></section>`;
}
function selector(){
  return `<div class="navweek">${circle('prev','prev','Semaine précédente',wi===0)}
    ${btn('weeks',weekRange(wi)+ic('down',15),'pick','Choisir une semaine, '+weekRange(wi))}
    ${circle('next','next','Semaine suivante',wi===14)}</div>`;
}
const isToday=i=>i===today();
function row(d){
  let i=wi*7+d,s=week.sessions.find(s=>s.day===d);
  let [type,name,sub]=sInfo(s,i);let done=db.done[i];
  return btn('day:'+i,`
    <span class="daydate"><span>${weekdays[d]}</span><b>${dateOf(i).getDate()}</b></span>
    ${marker(type,done)}<span class="rowtext"><strong>${name}</strong><small>${done?'Terminée':db.progress[i]!=null?'En cours':sub}</small></span>
    <span class="rowmins">${s?(done?done.minutes:s.minutes)+' min':''}</span>${ic('next',16)}`,
    'dayrow '+(selected===i?'selected ':'')+(s?'':'off ')+(isToday(i)?'today ':'')+(done?'complete':''),fullDate(i)+' '+name+(s?' '+s.minutes+' minutes':'')+(done?' terminée':''),`aria-pressed="${selected===i}"`);
}
function agenda(){
  return `<div class="agenda ${listMobile?'asList':''}">
   <div class="line weekTitle"><h2>${wi===Math.floor(today()/7)?'Cette semaine':'Ma semaine'}</h2>${selector()}
      ${btn('togglelist',ic(listMobile?'grid':'list',19),'phoneToggle round',listMobile?'Vue compacte':'Voir la semaine en liste')}</div>
   <div class="weekDays">${weekdays.map((_,d)=>row(d)).join('')}</div>
   ${wi!==Math.floor(currentDay()/7)&&today()<=104?btn('home',today()<0?'Début du plan':'Revenir à aujourd’hui','textBtn'):''}</div>`;
}
function cardStep(st,j){
  return btn('peek:'+j,`<span class="thumb">${picture(st.art)}</span><span class="rowtext"><strong>${st.title}</strong><small>${st.dose}</small></span>${ic('next',17)}`,'stepRow');
}
function detail(){
  const [type,title,sub]=sInfo(session,selected),done=db.done[selected],progress=db.progress[selected];
  const label=(isToday(selected)?'Aujourd’hui · ':'')+fullDate(selected);
  if(!session){
    let track=type==='flag', next=Array.from({length:104-selected},(_,k)=>selected+k+1).find(n=>weeks[Math.floor(n/7)].sessions.some(s=>s.day===n%7));
    return `<section class="card focus restFocus"><div class="eyebrow">${label}</div><h2>${title}</h2>
      <img src="./assets/${track?'bike.svg':'moves/rest.svg'}" class="restArt" alt="">
      <p>${track?'Suis les horaires du team. Avant de partir, vérifie ta vigilance, tes appuis et la précision de tes mains.':selected>=98?'Laisse la priorité au sommeil, au trajet et à la récupération. Aucun renforcement à rattraper.':'Pas de séance prévue. Laisse les cuisses et les épaules récupérer. Une marche tranquille suffit si tu veux bouger.'}</p>
      ${next!==undefined?btn('day:'+next,'Prochaine séance · '+smallDate(next)+ic('arrow'),'primary'):btn('rideguide','Routine du pilote '+ic('arrow'),'primary')}
      ${btn('ride:new','Ajouter un relais en piste','textBtn')}</section>`;
  }
  const short=type==='gym'||type==='circuit';
  return `<section class="card focus">
    <div class="line"><div class="eyebrow">${label}</div>${done?'<span class="ok">Terminée</span>':''}</div>
    <h2>${title}</h2>
    <div class="meta">${ic('clock',17)} ${session.minutes} min <i></i>${ic('steps',17)} ${steps.length} étapes</div>
    <p>${target(session,week)}</p>
    ${done?`<div class="finished">${ic('check')} ${done.minutes} min réalisées · Effort ${done.rpe}/10</div>`:''}
    <div class="goBar">${btn('start',(progress!=null?'Reprendre la séance':done?'Refaire la séance':'Démarrer la séance')+ic('play',18),'primary')}
      ${btn('log',ic(done?'edit':'check',21),'quick',done?'Modifier le bilan':'Enregistrer sans le guide','title="'+(done?'Modifier le bilan':'Déjà fait ? Enregistrer')+'"')}</div>
    <div class="line stepTitle"><h3>${short?'Déroulé de la séance':'Étapes de la sortie'}</h3>${btn(short?'equipment':'pace',ic('info',16)+(short?'Matériel':'Allures'),'link')}</div>
    <div class="stepList">${steps.map(cardStep).join('')}</div>
    ${btn('log',done?'Modifier mon bilan':'Séance déjà faite ? Enregistrer','textBtn')}
    </section>`;
}
function render(){
  wi=Math.floor(selected/7);week=weeks[wi];session=week.sessions.find(s=>s.day===selected%7);
  steps=session?stepsFor(week,session):[];
  if(active!==-1)return guided();
  nav();head.hidden=false;main.className='wrap';
  main.innerHTML=(!persistent?'<p role="alert">Stockage indisponible. Les entrées sont temporaires.</p>':'')+(page==='planning'?
    `${hero()}<div class="split">${agenda()}${detail()}</div>`:page==='exercices'?library():stats());
}
function changePage(next,day=selected){
  selected=day;page=next;listMobile=false;active=-1;render();window.scrollTo(0,0);
}
function dialog(title,html,wide=false){
  modal.className=wide?'wide':'';
  modal.innerHTML=`<div class="dialogHead line"><h2 id="modal-title">${title}</h2>${circle('close','close','Fermer')}</div><div class="dialogInner">${html}</div>`;
  if(!modal.open)modal.showModal();modal.scrollTop=0;
}
modal.addEventListener('click',e=>{if(e.target===modal&&e.clientX>=0){let a=modal.getBoundingClientRect();if(e.clientX<a.left||e.clientX>a.right||e.clientY<a.top||e.clientY>a.bottom)modal.close()}});
function showWeeks(){
  dialog('Les 15 semaines',weeks.map((w,j)=>btn('jump:'+j,`<strong>S${pad(j+1)}</strong><span>${w.phase}</span><small>${weekRange(j)}</small>${j===wi?ic('check',16):''}`,'weekOption '+(j===wi?'chosen':''))).join(''));
}
function how(st){
  return `<div class="example">${picture(st.art)}</div><div class="dose">${st.dose}</div>
  <p>${st.how}</p><p class="tiny">${st.tip}</p>
  <div class="why"><b>Pourquoi à moto ?</b>${st.why}</div>`;
}
function peek(st,from){
  dialog(st.title,how(st)+(from==null?'':btn('begin:'+from,'Commencer ici '+ic('arrow'),'primary')));
}
function librarySteps(){
  const base={...weeks[0],test:false},items=[...stepsFor(base,base.sessions[0]),...stepsFor(base,base.sessions[3])];
  const arts=['squat','split','add','squeeze','hold','side','bridge','lateral','push','row','neck','wrist','fingers','grip'];
  return arts.map((art,i)=>({...items.find(s=>s.art===art&&s.title!=='Répétition des gestes'),group:i<8?'Appuis et tronc':i<11?'Haut du corps':'Mains'}));
}
function library(){
  return `<div class="sectionHead"><h1>Exercices</h1><p>Doses de départ. Pour les séries du jour, suis ton planning.</p></div>
    <div class="filters">${['Tout','Appuis et tronc','Haut du corps','Mains'].map(x=>btn('filter:'+x,x,exerciseFilter===x?'active':'')).join('')}</div>
    <div class="catalog">${librarySteps().map((st,i)=>exerciseFilter!=='Tout'&&st.group!==exerciseFilter?'':btn('show:'+i,`<span>${picture(st.art)}</span><strong>${st.title}${ic('next',16)}</strong>`,'card')).join('')}</div>`;
}

let tickId,deadline=0,left=0,lock=null,context,shortCircuit=false,auto=false;
function stopClock(){
  clearInterval(tickId);deadline=0;
  if(lock){lock.release().catch(()=>{});lock=null}
}
function tone(){
  if(!context||context.state!=='running')return;
  const osc=context.createOscillator(),gain=context.createGain(),now=context.currentTime;
  osc.frequency.value=690;gain.gain.setValueAtTime(.14,now);gain.gain.exponentialRampToValueAtTime(.001,now+.22);
  osc.connect(gain);gain.connect(context.destination);osc.start(now);osc.stop(now+.23);
}
function circuitStation(st){return session.name==='Circuit C'&&st.seconds===60}
function updateTimer(){
  let st=steps[active];if(!st||!$('#time'))return;
  $('#time').textContent=pad(Math.floor(left/60))+':'+pad(left%60);
  $('#play').innerHTML=ic(deadline?'pause':'play',19)+(deadline?'Pause':left===0?'Refaire':left===st.seconds?'Lancer':'Reprendre');
  const elapsed=st.seconds-left;
  const work=shortCircuit?20:30;
  let msg='Minuteur';
  if(!left)msg='Temps écoulé';
  else if(circuitStation(st)){
    msg=elapsed>=work?'Transition':st.art==='split'?(elapsed>=work/2?'Autre jambe':'Première jambe'):st.art==='squeeze'?(elapsed%10<5?'Serre':'Relâche'):'Travail';
  } else if(st.art==='grip')msg=elapsed>=5?'Main ouverte':'Presse doucement';
  else if(st.art==='neck')msg='Une pression';
  else if(['side','add'].includes(st.art))msg='Un côté';
  else if(['hold','squeeze'].includes(st.art))msg='Une série';
  if($('#tLabel').textContent!==msg&&deadline&&elapsed>0)tone();
  $('#tLabel').textContent=msg;
}
function tick(){
  if(!deadline)return;
  left=Math.max(0,Math.ceil((deadline-Date.now())/1000));
  if(!left){
    const was=steps[active],next=steps[active+1];
    const chain=auto&&next&&((was.art==='run'&&next.art==='run')||
      ((circuitStation(was)||was.title==='Repos entre les tours')&&(circuitStation(next)||next.art==='rest')));
    stopClock();tone();
    if(chain&&!document.hidden&&!modal.open){setActive(active+1);toggleClock();return}
  }
  updateTimer();
}
function toggleClock(){
  if(deadline){stopClock();updateTimer();return}
  if(!left)left=steps[active].seconds;
  try{context||=new (window.AudioContext||window.webkitAudioContext)();context.resume().catch(()=>{})}catch{}
  deadline=Date.now()+left*1000;tickId=setInterval(tick,180);updateTimer();
  navigator.wakeLock?.request('screen').then(handle=>{if(deadline)lock=handle;else handle.release()}).catch(()=>{});
}
function setActive(n){
  stopClock();active=n;
  if(n>=0){db.progress[selected]=n;save();left=steps[n].seconds}
  else {shortCircuit=false;auto=false}
  render();window.scrollTo(0,0);
}
function guided(){
  head.hidden=true;main.className='guide wrap';
  const st=steps[active],last=active===steps.length-1,station=circuitStation(st);
  const canAuto=station||st.title==='Repos entre les tours'||(st.art==='run'&&steps[active+1]?.art==='run');
  main.innerHTML=`<div class="guideTop line">${circle('exit','close','Quitter et conserver ma progression')}
    <div>${sInfo(session,selected)[1]}</div><span>${active+1} / ${steps.length}</span></div>
    <div class="guideProgress"><div style="width:${100*(active+1)/steps.length}%"></div></div>
    <section class="card guided">
      <div class="exerciseView">${picture(st.art)}</div>
      <div class="instruction">
      <h1>${st.title}</h1>
      <div class="dose">${station&&shortCircuit?st.dose.replace('30 s + 30 s','20 s + 40 s'):st.dose}</div>
      <p>${st.how}</p>
      ${st.seconds?`<div class="timer"><div><small id="tLabel"></small><b id="time"></b></div>${btn('time','','timerBtn','', 'id="play"')}${circle('reset','reset','Remettre le minuteur à zéro')}</div>`:''}
      ${station?`<label class="choice"><input type="checkbox" id="shortCircuit" ${shortCircuit?'checked':''}> Variante légère 20 s / 40 s</label>`:''}
      ${canAuto?`<label class="choice"><input type="checkbox" id="auto" ${auto?'checked':''}> Enchaîner automatiquement, écran ouvert</label>`:''}
      <p class="tiny">${station&&shortCircuit?st.tip.replace('Après 30 s','Après 20 s').replace('prends 30 s','prends 40 s') : st.tip}</p>
      <details class="why"><summary>Pourquoi à moto ?</summary>${st.why}</details>
      </div>
    </section>
    <div class="guideNav line">${circle('stepback','prev','Étape précédente',active===0)}
      ${btn(last?'log':'forward',(last?'Finir et enregistrer':'Étape suivante')+ic(last?'check':'arrow'),'primary')}</div>
    ${!last?btn('log','Terminer plus tôt','textBtn'):''}`;
  updateTimer();
}
function stats(){
  const done=week.sessions.map(s=>({i:wi*7+s.day,s,entry:db.done[wi*7+s.day]})).filter(d=>d.entry);
  const rides=db.rides.filter(r=>Math.floor(r.i/7)===wi);
  const all=[...done.map(d=>({...d.entry,i:d.i})),...rides];
  const sum=all.reduce((a,r)=>a+r.minutes,0);
  const average=all.length?(all.reduce((a,r)=>a+r.rpe,0)/all.length).toLocaleString('fr-FR',{maximumFractionDigits:1})+'/10':'—';
  const planned=week.sessions.reduce((a,s)=>a+s.minutes,0);
  const values=weekdays.map((_,j)=>all.filter(r=>r.i===wi*7+j).reduce((a,r)=>a+r.minutes,0));
  const history=all.sort((a,b)=>a.i-b.i).map(r=>{
    const s=week.sessions.find(s=>s.day===r.i%7),ride=!!r.id;
    let [kind,name]=ride?['flag','Relais en piste']:sInfo(s,r.i);
    const extra=[r.legs!=null?'Adducteurs '+r.legs+'/10':'',r.arms!=null?'Haut du corps '+r.arms+'/10':'',r.note].filter(Boolean).map(esc).join(' · ');
    return btn(ride?'ride:'+r.id:'edit:'+r.i,`${marker(kind)}<span class="rowtext"><strong>${name}</strong><small>${smallDate(r.i)} · ${r.minutes} min · Effort ${r.rpe}/10</small>${extra?`<small>${extra}</small>`:''}</span>${ic('edit',17)}`,'history');
  }).join('');
  return `<div class="sectionHead line statsHead"><h1>Mon suivi</h1>${selector()}</div>
    <div class="statCols">
    <article class="card inset"><h2>Semaine ${wi+1}</h2>
      <div class="numbers">${[[done.length+' / '+week.sessions.length,'Séances faites'],[duration(sum),'Temps total'],[average,'Effort moyen']].map(([n,k])=>`<div><b>${n}</b><span>${k}</span></div>`).join('')}</div>
      <h3>Minutes par jour</h3>
      <div class="bars">${values.map((v,j)=>`<div><b>${v||''}</b><div style="height:${Math.max(3,110*v/Math.max(30,...values))}px" class="${v?'filled':''}"></div>${weekdays[j]}</div>`).join('')}</div>
      <p class="tiny">${duration(planned)} prévues hors piste. Le temps total et l’effort moyen incluent les relais.</p>
      <div class="why"><b>Objectif de la semaine</b>${week.goal}</div>
    </article>
    <article class="card inset"><h2>Carnet de bord</h2>${history||'<p>Après ta première séance, tu retrouveras ici tes durées, tes efforts et tes notes.</p>'}
      ${btn('chooseLog',ic('plus')+' Enregistrer une séance','primary')}
      ${btn('ride:new','Ajouter un relais en piste','outline')}
      <p class="tiny">Le suivi reste sur ce navigateur. Pense à sauvegarder tes données avant de changer de téléphone.</p>
      ${btn('backup',ic('file',16)+' Sauvegarder mon suivi','link')}
    </article></div>`;
}
let editing=null;
function logForm(idx,rideId=null){
  stopClock();if(active>=0)updateTimer();
  let ride=rideId!==null,stored=ride?db.rides.find(r=>r.id===rideId):db.done[idx];
  let d=stored&&ride?stored.i:idx,day=weeks[Math.floor(d/7)].sessions.find(s=>s.day===d%7);
  const itemName=ride?'Relais en piste':sInfo(day,d)[1];
  editing={d,ride,rideId,stored};
  const meters=(field,label,lo,hi)=>`<label>${label}<input name="${field}" type="number" inputmode="numeric" min="${lo}" max="${hi}" value="${stored?.[field]??''}" placeholder="–"></label>`;
  dialog(ride?'Relais en piste':stored?'Modifier le bilan':'Bilan de séance',`<form id="logForm">
    ${ride?`<label>Date du relais<input type="date" name="date" required min="${plan.start}" max="${webDate(dateOf(104))}" value="${webDate(dateOf(d))}"></label>`:`<p>${itemName} · ${smallDate(d)}</p>`}
    <label>Durée réelle en minutes<input type="number" inputmode="numeric" name="minutes" min="1" max="1440" required value="${stored?.minutes??(ride?60:day.minutes)}"></label>
    <fieldset><legend>Effort ressenti sur 10</legend>
      <div class="effort">${Array.from({length:10},(_,i)=>`<label><input type="radio" name="rpe" value="${i+1}" ${stored?.rpe===i+1?'checked':''} required><span>${i+1}</span></label>`).join('')}</div>
      <div class="line tiny"><span>Très facile</span><span>Maximal</span></div>
    </fieldset>
    <details ${ride||stored?.legs!=null||stored?.arms!=null||stored?.note?'open':''}><summary>Ressenti et notes (facultatif)</summary>
      <div class="fields">${meters('legs','Adducteurs /10',0,10)}${meters('arms','Haut du corps /10',0,10)}</div>
      <label>Notes<textarea name="note" rows="2" maxlength="500" placeholder="${ride?'Minute de fatigue, précision au freinage…':'Charge du sac, appuis, bilan du jour…'}">${esc(stored?.note)}</textarea></label>
    </details>
    <button class="primary" type="submit">Enregistrer ${ic('check')}</button>
    ${stored?btn('delete','Supprimer cette entrée','textBtn danger'):''}
    </form>`);
}
function saveRecord(e){
  e.preventDefault();
  const data=new FormData(e.target),{ride,d,rideId,stored}=editing;
  const entry={minutes:+data.get('minutes'),rpe:+data.get('rpe'),note:data.get('note').trim()};
  for(const k of ['legs','arms'])if(data.get(k)!=='')entry[k]=+data.get(k);
  if(ride){
    entry.i=dayNumber(new Date(data.get('date')+'T12:00:00'));
    if(entry.i<0||entry.i>104)return;
    entry.id=stored?rideId:String(Date.now());
    if(stored)db.rides[db.rides.indexOf(stored)]=entry;else db.rides.push(entry);
    selected=entry.i;
  }else{db.done[d]=entry;delete db.progress[d]}
  save();modal.close();
  if(active>=0){stopClock();active=-1;shortCircuit=false;auto=false}
  changePage(ride?'suivi':page);
  toast(persistent?'Bilan enregistré sur cet appareil':'Bilan temporaire, stockage indisponible');
}
document.addEventListener('submit',e=>{if(e.target.id==='logForm')saveRecord(e)});
function removeEntry(){
  const {ride,d,stored}=editing;
  if(ride)db.rides=db.rides.filter(x=>x!==stored);else delete db.done[d];
  save();modal.close();render();toast('Entrée supprimée');
}
function backup(){
  const file=URL.createObjectURL(new Blob([JSON.stringify({version:1,done:db.done,rides:db.rides})],{type:'application/json'}));
  const a=document.createElement('a');a.href=file;a.download='relais24-'+webDate(new Date())+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(file),2000);
}
function validate(entry){
  const n=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
  return n(entry.minutes,1,1440)&&n(entry.rpe,1,10)&&typeof entry.note==='string'&&entry.note.length<=500&&['arms','legs'].every(k=>entry[k]==null||n(entry[k],0,10));
}
let incoming;
async function restore(file){
  if(!file)return;
  try{
    if(file.size>5e6)throw Error();
    const data=JSON.parse(await file.text());
    if(data.version!==1||!data.done||!Array.isArray(data.rides)||typeof data.done!=='object'||Array.isArray(data.done))throw Error();
    for(const [k,v] of Object.entries(data.done)){
      if(!/^(0|[1-9]\d{0,2})$/.test(k)||!weeks[Math.floor(k/7)]?.sessions.some(s=>s.day===k%7)||!validate(v))throw Error();
    }
    for(const r of data.rides){
      if(!Number.isInteger(r.i)||r.i<0||r.i>104||!validate(r)||!/^\d+$/.test(r.id)||typeof r.id!=='string')throw Error();
    }
    incoming={done:data.done,rides:data.rides,progress:{}};
    dialog('Restaurer le suivi',`<p>La sauvegarde contient ${Object.keys(data.done).length} séances et ${data.rides.length} relais. Elle remplacera le suivi sur cet appareil.</p>${btn('confirmRestore','Remplacer le suivi','primary')}${btn('close','Annuler','textBtn')}`);
  }catch{dialog('Fichier invalide','<p>Choisis un fichier JSON sauvegardé depuis Relais 24.</p>')}
}

window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e});
window.addEventListener('appinstalled',()=>{installPrompt=null;modal.close();toast('Application installée')});
function options(){
  dialog('Relais 24',`<p>15 semaines du 28 décembre 2026 à la course du 10 avril 2027. Le calendrier suit la date de ton téléphone.</p>
    <div class="menu">${[['goals','Paliers et progression'],['rideguide','Quand je roule sur piste'],['pace','Mes allures de course'],['equipment','Matériel et sécurité'],['install','Installer l’application'],['backup','Sauvegarder mon suivi'],['restore','Restaurer mon suivi']].map(([a,t])=>btn(a,t+ic('next',16))).join('')}</div>
    <p class="tiny">Tes résultats sont enregistrés dans ce navigateur uniquement. Aucun compte ni synchronisation. Si tu effaces les données du site, le suivi sera perdu sans sauvegarde.</p>`);
}
function help(action){
  const sheets={
    pace:['Allures à pied',`<p>Pour une VMA de 15 km/h. Ralentis si nécessaire. Sur la moto, ces allures ne s’appliquent pas.</p><h3>E · Facile</h3><p>6′40 à 5′43/km · 2 à 3/10. Tu parles en phrases complètes. Tu développes ton endurance.</p><h3>T · Tempo</h3><p>5′20 à 5′00/km · 5 à 6/10. Tu parles par phrases courtes et tiens un rythme soutenu.</p><h3>I · Intervalles</h3><p>5′00 à 4′42/km · 6 à 7/10. Quelques mots à la fois. Termine avec de la marge.</p>`],
    equipment:['Avant de commencer',`<p>Une chaise calée contre un mur, un plan de travail fixe, un sac fermé avec des bouteilles, une serviette et un coussin ferme.</p><h3>Choisir la charge</h3><p>Garde 3 à 4 répétitions en réserve au début, puis 2 à 3. Augmente une seule chose à la fois. Pour le cou, pression très légère à la main, sans charge.</p><h3>En cas de douleur</h3><p>Arrête si tu ressens une douleur à l’aine, un vertige, des fourmillements ou une perte de force. Fais valider la charge par le médecin du sport et ton équipe. Un malaise, une douleur intense ou une faiblesse persistante appellent une prise en charge urgente.</p>`],
    goals:['Mes paliers',`<p>En semaines 1, 4, 8 et 12, note ton effort sur les 8 premières pompes, après 15 s de pression sur coussin et de demi-squat et sur 20 min à la même allure facile. Reprends les mêmes supports et le même parcours.</p><h3>Semaines 3 et 4</h3><p>2 × 9 pompes et 2 × 20 s de pression. Marche normale sans douleur le lendemain.</p><h3>Semaines 7 et 8</h3><p>3 × 8 fentes et 2 × 25 s d’adduction par côté, sans élan ni gêne.</p><h3>Semaines 11 et 12</h3><p>3 tours du circuit à 7/10 maximum et une amplitude stable. Si les gestes se dégradent, reste à 2 tours.</p><h3>Semaines 13 à 15</h3><p>Garde les semaines allégées aux dates prévues. Ne rattrape pas de séance. Si la récupération dépasse 48 h, retire une série et remplace le fractionné par une sortie facile ou du repos.</p>`],
    rideguide:['Quand je roule sur piste',`<p>Le roulage remplace le circuit, la séance rapide et la sortie longue. Garde au moins 48 h sans renforcement fatigant avant de rouler. Prévois une journée de récupération ensuite.</p><h3>Avant le relais</h3><p>Avec l’équipe, choisis une durée maîtrisée. Approche progressivement les 60 min si la technique tient. Prévois 2 min de marche, 2 min de transferts et demi-squats, 2 min pour mobiliser épaules et mains, puis 2 min pour les consignes.</p><h3>Au retour</h3><p>Note la minute où tes appuis changent et la précision au freinage. Mets-toi au frais, bois par petites prises selon tes pertes et prends une collation déjà testée. Protège ton sommeil.</p><div class="why"><b>Sécurité</b>En cas de somnolence, douleur, trouble de la vue ou perte de précision des mains, mets-toi en sécurité selon le protocole du circuit. Alerte l’équipe et fais-toi examiner avant tout nouveau départ.</div>${btn('ride:new','Noter un relais','primary')}`],
    install:['Installer Relais 24',`${installPrompt?btn('native','Installer sur cet appareil','primary'):''}<h3>iPhone ou iPad</h3><p>Ouvre le lien dans Safari. Touche Partager, puis « Sur l’écran d’accueil » et « Ajouter ».</p><h3>Android</h3><p>Dans Chrome, ouvre le menu ⋮ et choisis « Ajouter à l’écran d’accueil » puis « Installer ».</p><h3>Ordinateur</h3><p>Dans Chrome ou Edge, utilise l’icône d’installation dans la barre d’adresse si elle est proposée.</p><div class="why"><b>Avant ta première séance</b>Ouvre l’app installée une fois en ligne. Enregistre le suivi depuis cette icône pour le retrouver au même endroit.</div>`]
  };
  if(sheets[action])dialog(...sheets[action]);
}
document.addEventListener('change',e=>{
  if(e.target.id==='shortCircuit'){shortCircuit=e.target.checked;stopClock();left=60;guided()}
  if(e.target.id==='auto')auto=e.target.checked;
});
document.addEventListener('click',async e=>{
  const button=e.target.closest('button[data-a]');
  if(!button||button.disabled)return;
  const [a,v]=button.dataset.a.split(':');
  switch(a){
    case 'page':changePage(v);break;
    case 'home':changePage('planning');break;
    case 'day':selected=+v;listMobile=false;render();if(window.innerWidth<=760&&$('.weekTitle').getBoundingClientRect().top<0)$('.weekTitle').scrollIntoView();break;
    case 'togglelist':listMobile=!listMobile;render();break;
    case 'prev':case 'next':selected+=a==='prev'?-7:7;render();break;
    case 'weeks':showWeeks();break;
    case 'jump':modal.close();selected=+v*7+(+v===Math.floor(today()/7)?today()%7:0);render();break;
    case 'filter':exerciseFilter=v;render();break;
    case 'show':peek(librarySteps()[+v],null);break;
    case 'peek':peek(steps[+v],+v);break;
    case 'options':options();break;
    case 'close':modal.close();break;
    case 'native':if(installPrompt){await installPrompt.prompt();installPrompt=null;modal.close()}break;
    case 'start':if(db.done[selected]&&db.progress[selected]==null)dialog('Refaire la séance ?', '<p>Ton bilan précédent sera conservé jusqu’à ce que tu enregistres le nouveau.</p>'+btn('begin:0','Refaire la séance','primary')+btn('close','Annuler','textBtn'));else setActive(db.progress[selected]??0);break;
    case 'begin':modal.close();setActive(+v);break;
    case 'stepback':setActive(active-1);break;
    case 'forward':setActive(active+1);break;
    case 'exit':setActive(-1);break;
    case 'time':toggleClock();break;
    case 'reset':stopClock();left=steps[active].seconds;updateTimer();break;
    case 'log':logForm(selected);break;
    case 'ride':logForm(selected,v);break;
    case 'chooseLog':dialog('Choisir la séance',week.sessions.map(s=>btn('edit:'+(wi*7+s.day),smallDate(wi*7+s.day)+' · '+sInfo(s,wi*7+s.day)[1]+ic(db.done[wi*7+s.day]?'edit':'next',17),'weekOption')).join(''));break;
    case 'edit':logForm(+v);break;
    case 'delete':dialog('Supprimer ce bilan ?',btn('yesdelete','Supprimer le bilan','primary')+btn('close','Annuler','textBtn'));break;
    case 'yesdelete':removeEntry();break;
    case 'backup':backup();break;
    case 'restore':{const input=document.createElement('input');input.type='file';input.accept='application/json,.json';input.onchange=()=>restore(input.files[0]);input.click();break}
    case 'confirmRestore':db=incoming;incoming=null;save();modal.close();changePage('suivi',selected);toast('Suivi restauré');break;
    default:help(a);
  }
});
let lastToday=today();
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden){
    if(deadline)tick();
    if(today()!==lastToday&&active===-1&&!modal.open){
      if(selected===Math.max(0,lastToday)&&page==='planning')changePage('planning');
      lastToday=today();
    }
  }
});
render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>toast('Hors connexion indisponible pour le moment.'));

