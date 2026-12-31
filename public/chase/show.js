import { clips, titles, notes, sources, roles, gameWinner } from './stories.js';
import { qr } from './qr.js';
import { playClip } from './film.js';

const app=document.getElementById('app'), $=id=>document.getElementById(id);
const bike=`<svg viewBox="0 0 72 40" fill="none" stroke="currentColor" stroke-width="3.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><circle cx="17" cy="25" r="12"/><circle cx="55" cy="25" r="12"/><path d="m17 25 13-13 5 13H17M27 6h-5m5 0 3 6h18L35 25m20 0L46 4h9q6 3 0 7"/></svg>`;
const shapes={tv:'M2 3h20v14H2z M8 21h8M12 17v4', group:'M15 20v-2a6 6 0 0 0-12 0v2 M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M17 4a4 4 0 0 1 0 7 M21 20v-2a6 6 0 0 0-4-5',full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6', qr:'M3 3h6v6H3z M15 3h6v6h-6z M3 15h6v6H3z M15 15h2v2h-2z M21 15v2M21 21h-3M14 21h-1',list:'M8 5h13M8 12h13M8 19h13M3 5h.3M3 12h.3M3 19h.3',x:'M5 5l14 14M19 5 5 19',notes:'M4 3h16v14l-4 4H4zM8 8h8M8 12h8M8 16h4', play:'M6 4 20 12 6 20Z',home:'M3 9 12 2 21 9v12H3zM10 21v-8h4v8',clock:'M3 13a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 13V8M10 1h4'};
const icon=k=>`<svg viewBox="0 0 24 24" fill="${k==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${shapes[k]}"/></svg>`;
const emblem=`<b class="brand">${bike} THE CHASE</b>`;
const btn=(label,action,cl='',title='')=>`<button type="button" class="${cl}" data-act="${action}" ${title?`title="${title}" aria-label="${title}"`:''}>${label}</button>`;
const svgbtn=(k,a,l)=>btn(icon(k),a,'tool',l);
const key='bidroom.chase.host.1';
const storage=(v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(key));if(v===null)localStorage.removeItem(key);else localStorage.setItem(key,JSON.stringify(v))}catch{}};
const zero=()=>({n:0,step:0,counts:{A:0,B:0},polls:{0:{white:0,blue:0},12:{white:0,blue:0}},paired:0,switched:0,results:{},scores:{A:0,B:0,P:0}});
let state=zero(), token='', live=false, atHome=true, busy=false,syncing=false,down=false,lastT=0,manual={},timer=0,alarm=0,offlineReady=false;
let isRemote=false,watching=false,remoteStage,displayStory;
const save=()=>{if(!atHome&&!watching)storage({state,token,live,isRemote,stamp:Date.now(),draft:phase()==='talk'?manual.promises:null})};
const act=(id)=>app.querySelector(`[data-act="${id}"]`);
const minutes=v=>`${Math.floor(v/60)}:${String(v%60).padStart(2,'0')}`;
const onRound=()=>state.step>=7&&state.step<=9;
const needResult=()=>onRound()&&!state.results[state.step];
const rejoin=()=>`${location.origin}/chase#join=${state.code}`;
const message=(str)=>{if(!$('toast'))return;$('toast').textContent=str;clearTimeout(alarm);alarm=setTimeout(()=>{if($('toast'))$('toast').textContent=''},5200)};
const overlay=(html,cls='')=>{
 const el=document.createElement('dialog');el.className='sheet '+cls;el.innerHTML=`<div class="sheetbody">${btn(icon('x'),'close','x','Close')}${html}</div>`;
 document.body.append(el);el.addEventListener('close',()=>el.remove(),{once:true});el.showModal();el.addEventListener('click',e=>{if(e.target===el)el.close()});return el;
};
const connected=()=>state.screenOnline?'Main screen connected':'Waiting for main screen';
const teamLine=()=>state.teamSizes?'Gold '+state.teamSizes.A+' · Blue '+state.teamSizes.B:state.n+' joined';
const panelQR=()=>`<div class="qr">${qr(rejoin())}</div><h2 class="code">${state.code}</h2><p>Share the link below, scan the QR code or enter this code at<br><strong>${location.host}/chase#join</strong></p><p id="joined">${state.n} joined</p>`;
const help=()=>overlay(`<span class="eyebrow">Host guide · 12–15 min</span><h2>Race night</h2>
<p><b>Host with phone</b> gives you private notes and the controls. On a computer, choose <b>Main screen</b> and enter the same room code. Players join separately. Neither screen takes a team spot.</p>
<p><b>Host a room</b> on your phone or laptop without a separate display. Send the join link to up to 24 people. Everyone follows the slides and votes from their phone. Guests can add a nickname for the room. Tap the room code to share it again.</p>
<p><b>Cast your friends.</b> Everyone nominates riders on stage 4. Reveal the four winners together. These awards don’t affect the score.</p>
<p><b>Gold, Blue and Pogi</b> all play to win. Round three starts with an election. Send the two directors away for 30 seconds, record their promises, then let everyone vote in secret.</p>
<p><b>One screen</b> works without phones. Count hands for the two finish predictions. For team rounds, captains write their choices, show them together, then you enter the moves.</p>
<p><b>Clips</b> play on the main screen when you host with your phone. Other modes play clips on the host device. Guests get the race story in words and pictures. Close each player to return. If a video won’t load, use the story in the player. Load the show in advance for the offline version. Video always needs internet.</p>
<p><b>Shortcuts</b> &nbsp; Space or Right for next, Left for back, N for notes, M for stages, F for fullscreen. Esc closes a panel. Your notes appear on this screen.</p>
<p class="hint">${offlineReady?'The slides and local game are saved on this device.':'Keep this tab open for one-screen play.'}</p>
<details><summary>Race footage and sources</summary>${sources.map(([l,u])=>`<a href="${u}" target="_blank" rel="noopener">${l}</a>`).join('')}<p>Illustrations are stylized. Footage plays through the official YouTube players.</p></details>`);
const tabPref=()=>{try{return localStorage.getItem('chase.video')==='tabs'}catch{return false}};
const videoCheck=()=>overlay(`<span class="eyebrow">Before you start</span><h2>Video check</h2>
<p>On the computer that will play the clips, <a class="ytlogin" href="https://www.youtube.com/" target="_blank" rel="noopener">open YouTube</a> and check that your Premium account is signed in. Use that same browser for Bidroom.</p>
<p>Test both race players below. These short previews won’t give away the winners.</p>
<div class="actions">${btn(icon('play')+' Zürich','previewCH','black')}${btn(icon('play')+' San Remo','previewIT','black')}</div>
<label class="tabchoice"><input type="checkbox" id="tabs" ${tabPref()?'checked':''}>Open show clips on YouTube instead</label>
<p class="hint">If you see ads in the embedded player, try the YouTube option. You’ll need to pause at the time shown and switch back to this tab. Bidroom never needs your password.</p>
<p class="hint">${offlineReady?'Slides and one-screen game saved on this device.':'Keep this page open if the connection drops.'} Videos need internet.</p>`,'vidcheck');
function home(){
 atHome=true;isRemote=false;stopClock();clearInterval(dealClock);const old=storage(), resume=old?.stamp>Date.now()-8*3600000;
 app.innerHTML=`<div class="splash">
 <div class="heroimage" role="img" aria-label="Two riders sprint along the Italian Riviera"></div>
 <header class="mast"><span class="mark">${bike} BIDROOM <i></i> RACE NIGHT</span>${btn(icon('qr')+' Join with a code','join','join')}</header>
 <section class="hero"><div class="edition"><i class="checks"></i> NEW YEAR’S EVE &nbsp; 2026 / 27</div>
 <h1>The <br>Chase</h1>
 <p>A cycling game about teamwork,<br class="wide"> timing and trust.</p>
 <div class="launch">${resume?btn('Resume '+(old.live?'room '+old.state.code:'show'),'resume','black'):btn('Host with phone','remote','black')}${btn(icon('tv')+' Main screen','screen','line')}</div>
 <div class="modes">${resume?((old.live&&!old.isRemote?btn('Host with phone','resumeRemote','guide'):'')+btn('Start fresh','fresh','guide')):btn('Host a room','host','guide')+btn('One screen','local','guide')}</div>
 <div class="meta"><span>${icon('clock')} 12–15 min</span><span>${icon('group')} 2 teams</span>${btn('How to play','help','guide')}${btn('Video check','test','guide')}</div>
 </section><div class="stamp">MILANO <i></i> SANREMO</div></div><div role="status" id="toast"></div>`;
}
function showQR(){
 if(isRemote)return overlay(`<span class="eyebrow">Phone host · Private</span><h2 class="code">${state.code}</h2>
 <p id="screen-pair">${connected()}</p>
 <p><b>On your computer</b> open <strong>${location.host}/chase</strong>, select <b>Main screen</b> and enter the code above. Keep that tab visible.</p>
 <p><b>Players</b> scan the QR on the computer or use your join link. You’re the host and don’t need to join.</p>
 <div class="remote-tally"><b id="joined">${state.n} joined</b><span id="pair-teams">${teamLine()}</span></div>
 <div class="actions">${btn('Copy join link','copy','line')}${btn('Host view','close','black')}</div>`,'joinpanel remote-pair');
 if(live) overlay(`<span class="eyebrow">The Chase · Live room</span>${panelQR()}${btn('Copy join link','copy','black')}`,'joinpanel');
}
function runningFooter(){
 let i=state.step;
 return `<footer class="controls">
 ${svgbtn('home','home','Return to start')}${svgbtn('list','menu','All stages (M)')}
 ${btn(icon('notes')+'<span>Notes</span>','notes','tool notetool','Speaker notes (N)')}
 <div class="track" aria-hidden="true"><i style="width:${100*(i+1)/15}%"></i></div><b class="counter">${String(i+1).padStart(2,'0')} / 15</b>
 ${svgbtn('full','fullscreen','Fullscreen (F)')}${i>0?btn('Back','prev','back'):''}
 ${btn(nextLabel(),'next','gold go')}</footer>`;
}
function header(){
 return `<header class="showhead">${emblem}<span>${['SAN REMO  /  2026','RACE NIGHT','CYCLING 101','CYCLING 101','SLOVENIA','ZÜRICH  /  2024','ZÜRICH  /  2024','STRATEGY GAME','STRATEGY GAME','STRATEGY GAME','ZÜRICH  /  2024','SAN REMO  /  2026','SAN REMO  /  2026','SAN REMO  /  2026','RACE RESULTS'][state.step]}</span>
 ${live?btn(`${icon('qr')} <strong>${state.code}</strong> <span id="present">${state.n} joined</span>`,'qr','room','Show room QR code'):btn(`${icon('tv')} One screen`,'help','room')} </header>`;
}
function film(n,label){
 if(watching)return '';
 let c=clips[n];return btn(`${icon('play')}<span>${label||c.title}</span><small>${minutes(c.end-c.start)}</small>`,'clip'+n,'clip');
}
function split(label,title,content,pic='finish',look=''){
 return `<div class="split ${look}"><div class="textpane"><div class="flag">${label}</div><h1>${title}</h1>${content}</div><div class="pic ${pic}"></div></div>`;
}
function poll(i){
 const p=state.polls[i],again=i===12;
 return `<div class="ballot ${again?'again':''}"><div class="question"><div class="flag">${again?'FINAL PICK':'FIRST INSTINCT'} &nbsp; / &nbsp; FINAL KILOMETER</div>
 <h1>${again?'Switch sides?':'Who wins?'}</h1>
 ${film(again?7:0,again?'The final climb':'Watch the bend')}
 <p>${live?'Vote on your phone.': 'Show of hands. Count each side.'} ${again?'Last chance to change your pick.':'White leads. Blue follows.'}</p>
 <div class="choices">${['white','blue'].map(c=>`<div class="jersey ${c}"><div>${again?(c==='white'?'Pogačar':'Pidcock'):c} <b id="count${c}">${p[c]}</b></div>${live?'':`<span>${btn('−','minus'+c,'','Remove one '+c+' vote')}${btn('+','plus'+c,'','Add one '+c+' vote')}</span>`}</div>`).join('')}</div>
 ${live?`<div class="qrinvite"><button data-act="qr" aria-label="Enlarge QR code">${qr(rejoin())}</button><div>Scan to vote <strong>${state.code}</strong><small>${location.host}/chase</small></div></div>`:`<small class="leg">${again?'Blue is tucked behind white.':'We’ll come back to this finish.'}</small>`}
 </div><div class="pic finish"></div></div>`;
}
function clockText(){
 return lastT?Math.max(0,Math.ceil((lastT-Date.now())/1000))+'s':'Start 30s';
}
function stopClock(){clearInterval(timer);lastT=0;}
function startClock(ms){
 lastT=Date.now()+ms;
 $('secs').textContent=clockText();
 timer=setInterval(()=>{
  if(!$('secs'))return stopClock();
  if(Date.now()>=lastT){stopClock();$('secs').textContent='Time!'}
  else $('secs').textContent=clockText();
 },250);
}
// The two teams cast ballots. Pogi scores whenever both teams let him ride away.
const teamIds=['A','B'];
const teamName=t=>t==='A'?'Gold':'Blue';
const moveLabel=move=>move==='chase'?'Chase':move==='sit'?'Sit back':'No promise';
const escapeText=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const phase=()=>state.step!==9||state.results[9]?'':state.deal?.phase||'elect';
const castOpen=()=>state.step===3&&!state.awards;
function nextLabel(){
 if(castOpen())return 'Reveal roles';
 if(phase()==='elect')return 'Start 30s';
 if(phase()==='talk')return 'Open vote';
 if(needResult())return 'Reveal moves';
 return ({0:'Lock picks',12:'Lock votes',14:'Finish show'})[state.step]||'Next';
}
function scoreStrip(){
 const s=state.scores;
 return `<div class="score" aria-label="Standings">
  <div class="team goldteam">Gold <b>${s.A}</b></div>
  <div class="team blueteam">Blue <b>${s.B}</b></div>
  <div class="team pogiteam">Pogi <b>${s.P||0}</b></div>
 </div>`;
}
function castStage(){
 const revealed=!!state.awards;
 const tiles=roles.map(([role,copy],i)=>{
  const name=state.awards?.[i]?.name;
  const value=revealed?`<strong class="award-name">${name?escapeText(name):'No nomination'}</strong>`:
   live?'':`<input type="text" maxlength="18" autocomplete="off" id="role${i}" aria-label="${role} winner" placeholder="Winner’s nickname">`;
  return `<div><b>${role}</b><span>${copy}</span>${value}</div>`;
 }).join('');
 const help=revealed?'The room has spoken. Each team picks its own director in the final round.':
   live?`<strong id="nominees">${nominationText()}</strong> · Vote on your phone. Ties go to a draw.`:'Vote by show of hands and enter the winners below.';
 return `<div class="roles casting${revealed?' awarded':''}"><div class="flag">RIDER PERSONALITIES</div><h1>${revealed?'Meet the team':'Cast your friends'}</h1>
 <div class="castinfo"><p>${help}</p>${revealed||watching?'':btn('Skip','skipCast','textlink')}</div>
 <div class="cast">${tiles}</div></div>`;
}
function nominationText(){return (state.nominationCount||0)+' of '+state.n+' ballots in'}
function directorText(t){
 const number=state.directorCounts?.[t]||0;
 const total=state.teamSizes?.[t]??(state.roster?.filter(r=>r.team===t).length||0);
 return total?number+' of '+total+' votes':'Choose in person';
}
function directorName(t){
 const name=state.deal?.directors?.[t]?.name;
 return name?escapeText(name):teamName(t)+' director';
}
function roundBar(i){
 return `<div class="roundtop"><div class="flag">ROUND ${i-6} / 3 ${i===9?'&nbsp; · &nbsp; 2× POINTS':''}</div>${scoreStrip()}</div>`;
}
function teamBlocks(draw){
 return `<section class="teamstage">${teamIds.map(t=>`<div class="block ${t==='A'?'goldteam':'blueteam'}"><span class="teamname">${teamName(t)}</span>${draw(t)}</div>`).join('')}</section>`;
}
function election(){
 const method=live?'Vote on your phone for one teammate to represent you. If a team skips the vote, pick a volunteer.':'Elect one director per team by show of hands. Enter their names below.';
 return `<div class="round negotiation">${roundBar(9)}
 <h1>Elect your directors</h1><p>${method}</p>
 ${teamBlocks(t=>live?`<div class="move" id="elect${t}">${directorText(t)}</div>`:
  `<input type="text" id="director${t}" maxlength="18" autocomplete="off" aria-label="${teamName(t)} director" placeholder="Director’s nickname">`)}
 <div class="endline"><p>The two directors get 30 seconds in private. If both teams sit back, Pogi gets 8.</p>${btn('Rules','rules','textlink')}</div></div>`;
}
function promiseButtons(t){
 return ['chase','sit','none'].map(move=>{
  const picked=manual.promises?.[t]===move;
  return `<button type="button" data-act="promise${t}${move}" aria-pressed="${picked}" class="${picked?'picked':''}">${moveLabel(move)}</button>`;
 }).join('');
}
let serverOffset=0;
function talkSeconds(){
 return Math.max(0,Math.min(30,Math.ceil(((state.deal?.until||0)-Date.now()-(live?serverOffset:0))/1000)));
}
function talkTime(){
 const n=talkSeconds();
 return n?n+'s':'Time!';
}
function negotiation(){
 return `<div class="round negotiation">${roundBar(9)}
 <div class="deal-heading"><h1>The backroom deal</h1><b id="deal-time" role="timer">${talkTime()}</b></div>
 <p id="deal-prompt">${talkSeconds()?'Directors, step away and negotiate. Everyone else, stay put.':'Directors, report back. What did you agree to?'}</p>
 ${teamBlocks(t=>`<strong class="director">${directorName(t)}</strong>${watching?'':'<div role="group" aria-label="'+teamName(t)+' promise" id="promises'+t+'" class="picks promises">'+promiseButtons(t)+'</div>'}`)}
 <div class="endline"><p>${watching?'Everyone gets a secret vote, including the directors.':'Record each team’s promise, then open the secret vote.'} No one has to keep their word.</p></div></div>`;
}
let dealClock=0;
function checkDealClock(){
 if(phase()!=='talk'||atHome||!$('deal-time')){clearInterval(dealClock);return}
 if(questActive||state.story)return;
 $('deal-time').textContent=talkTime();
 if(!talkSeconds()){
  $('deal-prompt').textContent=isRemote?'Directors, report back.':'Directors, report back. What did you agree to?';
  clearInterval(dealClock);
 }
}
function promiseSummary(t,result){
 const promise=state.deal?.promises?.[t];
 if(!promise)return '';
 const said=promise==='none'?'No promise':'Promised to '+moveLabel(promise).toLowerCase();
 const kept=result&&promise!=='none'?result[t]===promise?'Kept':'Broken':'';
 return `<div class="pledge"><strong>${directorName(t)}</strong><span>${said}${kept?' · <b>'+kept+'</b>':''}</span></div>`;
}
function round(i){
 if(phase()==='elect')return election();
 if(phase()==='talk')return negotiation();
 const r=state.results[i];
 const roundName=!r?'':r.a===r.b?'Pogi gets away!':teamName(r.a>r.b?'A':'B')+' wins the round!';
 const head=r?(i===9?gameWinner(state.scores):roundName):i===9?'Keep the deal?':titles[i];
 const desc=r?(r.A===r.B?(r.A==='sit'?'Both teams sat back. Pogi rode away'+(r.p?' with '+r.p+' points.':'.'):'Both teams chased. A coin flip decided the sprint.'):
  teamName(r.A==='chase'?'A':'B')+' took the wind. '+teamName(r.A==='sit'?'A':'B')+' won the sprint.'):
  ['No talking. Pick your move in secret.','You have 30 seconds to persuade the other team to chase.',live?'Everyone votes privately, directors included. Will you honor the deal?':'Collect secret votes from everyone, including the directors.'][i-7];
 const nudge=live?'Your team’s majority decides. Tied votes go to a coin flip.':'Captains, count your team’s votes. Write down both moves before entering them.';
 const blocks=teamBlocks(t=>(i===9?promiseSummary(t,r):'')+(r?
   `<div class="move">${moveLabel(r[t])} <b>+${t==='A'?r.a:r.b}</b></div>`:`<div id="moves${t}">${movepad(t)}</div>`));
 return `<div class="round game-round">${roundBar(i)}
 <h1>${head}</h1><p>${desc}</p>${blocks}
 <div class="endline"><p>${r?(i===9?'That’s the game. Now see how the real chase ended.':'Score locked. On to the next round.'):nudge}</p>${!r?`${i===8?btn(icon('clock')+`<span id="secs">${clockText()}</span>`,'timer','clock'):''}${btn('Rules','rules','textlink')}`:''}</div></div>`;
}
function movepad(t){
 if(live&&(!manual.enabled||state.counts[t]))return `<div class="move">${state.counts[t]||0} ${state.counts[t]===1?'vote':'votes'}</div>`;
 return `<div class="picks">${['chase','sit'].map(k=>btn(moveLabel(k),'move'+t+k,manual[t]===k?'picked':'')).join('')}</div>`;
}
const rules=`<div class="rules"><div><b>Both chase</b><span>Coin flip. Winner gets 3, runner-up gets 1.</span></div><div><b>One chases</b><span>Chaser gets 1. The rider behind gets 3.</span></div><div><b>Both sit back</b><span>Pogi takes 4. Both teams get 0.</span></div></div>`;

function body(i){
 switch(i){
 case 0:case 12:return poll(i);
 case 1:return split('THE CHASE  /  NEW YEAR’S EVE','Would you<br>help a rival?',`<p>One rider is getting away. The only people who can help you catch him also want to beat you.</p>`,'alps','intro');
 case 2:return `<div class="lesson"><div class="flag">DRAFTING</div><h1>Who’s doing the work?</h1><div class="wind">
 <div class="cutAir"><strong>Front rider</strong>${bike}<b>Takes the wind</b></div><div class="shelter"><strong>Second rider</strong>${bike}<b>Saves energy</b></div></div><p>Take turns at the front and you both get a break. But only one of you can win.</p></div>`;
 case 3:return castStage();
 case 4:return split('THE RIDER TO CATCH  /  ZÜRICH 2024','Tadej<br>Pogačar','<p>He’s already won the Giro d’Italia and the Tour de France this season.</p><div class="medals">Now you’re racing him for the world title. How much of a head start would you give him?</div>','pogi','yellow');
 case 5:return split('ZÜRICH  /  170 MILES','When would<br>you attack?','<p>With 1, 5, 15 or 62 miles left?</p><p class="small">Watch the rider in green.</p><div class="films">'+film(1,'First move')+film(2,'Solo move')+'</div>','alps','attack');
 case 6:return `<div class="brief"><div class="flag">16 KM LEFT &nbsp; / &nbsp; ABOUT 40 SECONDS BACK</div><h1>Seven against one</h1><div class="briefrow"><div><p>Gold and Blue are chasing Pogi. Let him get away and he can beat both teams.</p>${film(3,'See the chase')}</div><div>${rules}<small>Most points wins. All points double in round three.</small></div></div></div>`;
 case 7:case 8:case 9:return round(i);
 case 10:return split('THE REAL RACE  /  ZÜRICH','Did they<br>catch him?',`<p>Four kilometers later, the gap was still about 40 seconds.</p>${film(4)}`,'alps','ch');
 case 11:return split('MILAN–SAN REMO  /  MARCH 2026','32 km to go','<p>The world champion hits the deck. What would you do?</p><p class="small">Quit, catch up and rest, or attack?</p><div class="films">'+film(5)+film(6)+'</div>','pogi','crash');
 case 13:return `<div class="sprint"><div class="flag">MILAN–SAN REMO  /  PICKS LOCKED</div><h1>One last sprint.<br>Two riders.</h1>${film(8,'Play the finish')}</div>`;
 case 14:{const p=state.polls;return split('MILAN–SAN REMO  /  WHITE WINS','Pogačar!','<p>'+(state.paired?`${state.switched} of ${state.paired} voters switched sides.`:'Who changed their mind?')+'</p><div class="stats"><div>First pick <b>'+p[0].white+' white · '+p[0].blue+' blue</b></div><div>Final pick <b>'+p[12].white+' white · '+p[12].blue+' blue</b></div></div>'+scoreStrip()+`<div class="outro">${gameWinner(state.scores)} Happy New Year!</div>`,'pogi','final')}
 }
}
function remoteTime(){
 if(!state.clock||state.step!==8||state.results[8]||state.story)return 0;
 return Math.max(0,state.clock-Date.now()-serverOffset);
}
function matchClock(){
 if((!watching&&!isRemote)||!$('secs'))return;
 const left=remoteTime();
 if(left>0&&(!lastT||Math.abs(lastT-Date.now()-left)>1200))startClock(left);
 else if(!left){
  stopClock();
  $('secs').textContent=state.clock?'Time!':watching?'30 seconds':'Start 30s';
 }
}
function audience(i){
 const topic=['San Remo','Race night','Cycling 101','Cycling 101','Slovenia','Zürich','Zürich','Strategy game','Strategy game','Strategy game','Zürich','San Remo','San Remo','San Remo','Race results'][i];
 return `<div class="screen audience">
 <header class="showhead">${emblem}<span>${topic}</span><div class="watch-count">${state.code} <span id="present">${state.n} joined</span></div></header>
 <section class="stage stage${i}">${body(i)}</section>
 <footer class="controls"><b id="team-count">${teamLine()}</b><div class="track"><i style="width:${100*(i+1)/15}%"></i></div><span class="counter">${i+1} / 15</span>
 <button type="button" class="tool" id="watch-full" aria-label="Fullscreen">${icon('full')}</button><a class="watch-exit" href="/chase">Exit</a></footer></div>`;
}
function render(){
 clearInterval(dealClock);
 const i=state.step;
 if(watching){
  document.querySelector('dialog.joinpanel[open]')?.close();
  app.innerHTML=audience(i);
  const large=app.querySelector('.qrinvite button');
  if(large)large.onclick=()=>{
   const qrSheet=overlay(panelQR(),'joinpanel');
   qrSheet.querySelector('.x').onclick=()=>qrSheet.close();
  };
  const displayTimer=app.querySelector('button.clock');
  if(displayTimer)displayTimer.disabled=true;
  $('watch-full').onclick=()=>{const action=document.fullscreenElement?document.exitFullscreen?.():document.documentElement.requestFullscreen?.();action?.catch(()=>{})};
 }else if(isRemote){
  app.innerHTML=remoteStage({state,btn,icon,clips,titles,notes,teamLine,connected,phase:phase(),directorText,directorName,promiseButtons,scoreStrip,movepad,nominationText,nextLabel,talkTime,talkSeconds,gameWinner,escapeText,moveLabel,promiseSummary,clockText,down});
 }else app.innerHTML=`<div class="screen"><div id="outage" ${down?'':'hidden'}>Reconnecting to phones… ${btn('Use one screen','switch')}</div>${header()}<section class="stage stage${i}">${body(i)}</section>${runningFooter()}</div><div id="toast" role="status"></div>`;
 if(phase()==='talk')dealClock=setInterval(checkDealClock,250);
 matchClock();
 window.scrollTo?.(0,0);
}
// The audience never boots the presenter or receives its credentials.
async function drawScreen(data){
 if(watching&&state.code===data.code&&state.revision>data.revision)return;
 const redraw=!watching||atHome||!document.querySelector('.audience')||state.code!==data.code||state.step!==data.step
  ||!!state.results[data.step]!==!!data.results[data.step]||!!state.awards!==!!data.awards||state.deal?.phase!==data.deal?.phase;
 watching=true;isRemote=false;live=true;atHome=false;state=data;manual={};
 if(Number.isFinite(data.now))serverOffset=data.now-Date.now();
 if(redraw){stopClock();render()}else patch();
 if(data.story){
  document.querySelector('dialog.joinpanel[open]')?.close();
  if(displayStory?.open)displayStory.track(data.story);
  else {
   const {openDonner}=await import('./donner.js');
   if(state===data)displayStory=openDonner({icon,initial:data.story,passive:true});
  }
 }else if(displayStory){displayStory.close();displayStory=null}
}
function patch(){
 if(atHome)return;
 const txt=(id,s)=>{let el=$(id);if(el)el.textContent=s};
 txt('present',state.n+' joined');txt('joined',state.n+' joined');
 txt('team-count',teamLine());txt('pair-teams',teamLine());
 if(isRemote){
  txt('screen-pair',connected());txt('connection',connected());
  if($('pair-hint'))$('pair-hint').hidden=!!state.screenOnline;
  const count=state.polls[state.step];
  if(count)txt('poll-total',count.white+count.blue+' of '+state.n+' picks');
  if($('connection'))$('connection').className=state.screenOnline?'online':'';
 }
 matchClock();
 if(state.polls[state.step])for(const c of ['blue','white'])txt('count'+c,state.polls[state.step][c]);
 if(castOpen())txt('nominees',nominationText());
 if(phase()==='elect')for(const t of teamIds)txt('elect'+t,directorText(t));
 if(needResult()&&(!phase()||phase()==='vote'))for(const t of teamIds){
 let m=$('moves'+t);if(m&&(!manual.enabled||state.counts[t]))m.innerHTML=movepad(t)}
 if($('outage'))$('outage').hidden=!down;
}
async function request(action,args={},ms=9500){
 const res=await fetch('/api/chase',{method:'POST',signal:AbortSignal.timeout(ms),headers:{'Content-Type':'application/json'},body:JSON.stringify({action,code:state.code,host:token,...args})});
 let data=await res.json();
 if(!res.ok)throw Object.assign(new Error(data.error||'Room unavailable.'),{status:res.status});
 if(Number.isFinite(data.now))serverOffset=data.now-Date.now();
 return data;
}
async function sync(){
 if(!live||atHome||busy||syncing||document.hidden)return;
 if(pendingPage)return sendPages();
 syncing=true;
 try{const data=await request('sync',{},8000);
 if(live&&!atHome&&state.code===data.code&&!busy&&!pendingPage&&data.revision>=state.revision){
  const redraw=state.step!==data.step||!!state.results[data.step]!==!!data.results[data.step]
    ||!!state.awards!==!!data.awards||state.deal?.phase!==data.deal?.phase||isRemote&&state.film?.seq!==data.film?.seq;
  down=false;state=data;save();pageStatus();if(redraw){manual={};stopClock();render()}else patch()
 }}catch{if(live&&!atHome){down=true;patch();pageStatus()}}finally{syncing=false}
}
async function start(mode){
 let old=storage();
 const upgrade=mode==='resumeRemote';if(upgrade)mode='resume';
 if(mode==='resume'&&old){
  ({state,token,live}=old);isRemote=!!old.isRemote||!!(upgrade&&live);
  if(live){
   try{state=await request('sync')}
   catch(err){if(err.status)throw err} // Keep the saved view available offline.
  }
 }
 else { state=zero();token='';isRemote=mode==='remote';live=mode==='host'||isRemote;
 if(live){const d=await request('create');token=d.host;delete d.host;state=d}
 }
 if(isRemote)({remoteStage}=await import('./remote.js'));
 manual=mode==='resume'&&old?.draft&&phase()==='talk'?{promises:old.draft}:{};
 atHome=false;down=false;save();render();if(mode==='host'||mode==='remote'||(upgrade&&!state.story))showQR();if(mode==='resume'&&live&&state.story)await donnerQuest(false,state.story);
}
function menu(){
 overlay(`<span class="eyebrow">The Chase</span><h2>Stages</h2><div class="index">${titles.map((s,i)=>btn(`<em>${i+1}</em> ${s}`,'go'+i,state.step===i?'here':'')).join('')}</div><div class="actions">${btn('Host guide','help','line')}${btn('Video check','test','line')}${live?btn('Use one screen','switch','line'):''}${btn('End show','end','black')}</div>`);
}
function readRider(id){
 const name=$(id)?.value?.trim().slice(0,18);
 return name?{name}:null;
}
async function sealRoles(){
 if(live){
  if(!state.nominationCount){
   state=await request('sync');
   patch();
   if(!state.nominationCount)return message('Waiting for nominations. You can also skip this vote.');
  }
  state=await request('awards');
 }else{
  const winners=roles.map((_,i)=>readRider('role'+i));
  if(!winners.some(Boolean))return message('Enter at least one nickname or skip this vote.');
  state.awards=winners;
 }
 down=false;save();render();
}
async function startDeal(){
 if(live)state=await request('talk');
 else state.deal={phase:'talk',directors:{A:readRider('directorA'),B:readRider('directorB')},until:Date.now()+30000};
 manual={};down=false;save();render();
}
async function openVote(){
 const promises=manual.promises;
 if(!promises?.A||!promises.B)return message('Pick a promise for each team. Choose “No promise” if they made no deal.');
 if(live)state=await request('pledge',{promises});
 else state.deal={...state.deal,phase:'vote',promises};
 manual={};down=false;save();render();
}
function nextStep(){
 if(castOpen())return sealRoles();
 if(phase()==='elect')return startDeal();
 if(phase()==='talk')return openVote();
 if(needResult())return reveal();
 if(state.step===14)return endPrompt();
 return go(state.step+1);
}
async function go(i){
 if(i<0||i>14)return;
 if(live){const d=await request('set',{step:i});if(d.revision>=state.revision)state=d;down=false}
 else state.step=i;
 manual={};stopClock();save();render();
}
function coin(){return crypto.getRandomValues(new Uint8Array(1))[0]%2}
async function reveal(){
 let i=state.step;
 if(!needResult()||i===9&&phase()!=='vote')return;
 if(['A','B'].some(t=>!(live&&state.counts[t])&&!manual[t])){
  if(live){
   state=await request('sync');patch();
   if(teamIds.every(t=>state.counts[t]||manual[t]))return reveal();
  }
  manual.enabled=true;render();message(live?'Wait for each team to vote, or enter missing moves here.':'Choose a move for both teams.');return
 }
 if(live){state=await request('reveal',{step:i,manual:{A:manual.A,B:manual.B}});down=false}
 else{
 const {A,B}=manual;const k=i===9?2:1, goldWin=A===B?coin():A==='sit', zero=A==='sit'&&B==='sit';
 const a=zero?0:k*(goldWin?3:1), b=zero?0:k*(goldWin?1:3);
 const p=zero?4*k:0;
 state.scores.A+=a;state.scores.B+=b;state.scores.P=(state.scores.P||0)+p;state.results[i]={A,B,a,b,p};
 }
 manual={};stopClock();save();render();
}
function endPrompt(){overlay(`<h2>End this show?</h2><p>This clears the scoreboard${live?' and closes voting for everyone':''}.</p><div class="actions">${btn('Keep playing','close','line')}${btn('End show','clear','black')}</div>`)}
function restoreTV(){
 pendingPage=null;
 const last=state.step;
 if(live)request('end',{},3500).catch(()=>{});
 if(phase()==='talk')state.deal.until-=serverOffset;
 token='';live=false;isRemote=false;down=false;manual={};state.code='';state.n=0;state.counts={A:0,B:0};state.step=last;state.paired=state.switched=0;
 stopClock();save();render();
}
async function handle(a){
 let d=document.querySelector('dialog.sheet[open]');
 if(d&&a!=='copy')d.close();
 if(a==='join')return location.assign('/chase#join');
 if(a==='screen')return location.assign('/chase#screen');
 if(a==='resume'||a==='resumeRemote'||a==='host'||a==='remote'||a==='local')return start(a);
 if(a==='fresh'||a==='end')return endPrompt();
 if(a==='clear'){
 const old=storage();if(atHome&&old)({state,token,live}=old);
 if(live)await request('end',{},5500).catch(()=>{});
 pendingPage=null;token='';state=zero();live=false;storage(null);home();return;
 }
 if(a==='home'){save();home();return}
 if(a==='help')return help();
 if(a==='test')return videoCheck();
 if(a==='previewCH'||a==='previewIT'){
   let preview=a==='previewCH'?clips[1]:clips[0];
   return playClip({...preview,title:a==='previewCH'?'Zürich test':'San Remo test',end:preview.start+(a==='previewCH'?7:4)},videoCheck)
 }
 if(a==='notes'){
  const line='“Actually, this raises another interesting question about group decision-making.”';
  const cue=phase()==='talk'?`<div class="cue"><b>After the directors report back</b>${live?'<span>Say this, then tap the line.</span>'+btn(line,'cutaway'):'<p>'+line+'</p>'}</div>`:'';
  return overlay(`<span class="eyebrow">Speaker notes &nbsp; / &nbsp; ${state.step+1} of 15</span><h2>${titles[state.step]}</h2><p>${notes[state.step]}</p>${cue}${btn('Back to show','close','black')}`);
 }
 if(a==='cutaway'&&live&&(isRemote||phase()==='talk'))return donnerQuest(false,null,true);
 if(a==='switch')return overlay(`<h2>Switch to one screen?</h2><p>Keep the current score and finish by hand. Phones will no longer vote in this show.</p><div class="actions">${btn('Cancel','close','line')}${btn('Use one screen','tvonly','black')}</div>`);
 if(a==='tvonly')return restoreTV();
 if(a==='menu')return menu();
 if(a==='rules')return overlay(`<h2>Chase or sit back?</h2>${rules}<p>Majority rules. A tie within a team goes to a coin flip. All points double in round three.</p>`);
 if(a==='qr')return showQR();
 if(a==='copy'){try{await navigator.clipboard.writeText(rejoin());d.querySelector('[data-act=copy]').textContent='Copied!'}catch{d.querySelector('[data-act=copy]').textContent=rejoin()}return}
 if(a==='fullscreen'){if(document.fullscreenElement)return document.exitFullscreen();if(document.documentElement.requestFullscreen)return document.documentElement.requestFullscreen();return message('Use the browser’s full screen control.')}
 if(a==='prev')return go(state.step-1);
 if(a==='next')return nextStep();
 if(a==='skipCast'&&castOpen())return go(4);
 if(a.startsWith('promise')&&phase()==='talk'){
  const t=a[7], move=a.slice(8);
  if(!teamIds.includes(t)||!['chase','sit','none'].includes(move))return;
  manual.promises={...manual.promises,[t]:move};
  save();
  $('promises'+t).innerHTML=promiseButtons(t);
  return;
 }
 if(a.startsWith('go'))return go(Number(a.slice(2)));
 if(isRemote&&(a.startsWith('clip')||['pauseFilm','resumeFilm','captionFilm','stopFilm','replayFilm'].includes(a))){
  const index=a.startsWith('clip')?Number(a.slice(4)):a==='stopFilm'?null:state.film?.index;
  if(index===undefined)return;
  const mode=({pauseFilm:'pause',resumeFilm:'resume',captionFilm:'caption'})[a]||'play';
  state=await request('film',{index,mode,step:state.step});down=false;save();render();return;
 }
 if(a.startsWith('clip')){let c=clips[Number(a.slice(4))];
 if(tabPref()){
 const href='https://www.youtube.com/watch?v='+c.id+'&t='+c.start+'s';
 return overlay(`<span class="eyebrow">YouTube playback</span><h2>Pause at ${minutes(c.end)}</h2><p>${c.title} · ${minutes(c.start)} to ${minutes(c.end)}. Pause manually, then return to this tab.</p><a class="watch" target="_blank" href="${href}" rel="noopener">Play on YouTube</a><details><summary>Tell the story</summary><p>${c.caption}</p></details>${btn('Return to show','close','black')}`);
 }
 return playClip(c,()=>act(a)?.focus({preventScroll:true}))}
 if(a.startsWith('move')&&needResult()&&(!phase()||phase()==='vote')){manual[a[4]]=a.slice(5);$('moves'+a[4]).innerHTML=movepad(a[4]);return}
 if(a.startsWith('plus')||a.startsWith('minus')){
 const c=a.endsWith('white')?'white':'blue',p=state.polls[state.step];p[c]=Math.max(0,p[c]+(a.startsWith('plus')?1:-1));patch();save();return;
 }
 if(a==='timer'){
 if(isRemote){state=await request('clock',{start:!remoteTime()});down=false;save();matchClock();return}
 if(lastT>Date.now()){stopClock();$('secs').textContent=clockText();return}
 startClock(30000);
 }
}
async function run(a){
 if(questActive)return;
 if(busy)return;busy=true;
 const startBtn=act(a);
 if((a==='host'||a==='remote')&&startBtn){startBtn.disabled=true;startBtn.textContent='Opening room…'}
 try{
  // A fast Next or Reveal immediately after closing must follow the room reset.
  if(pendingPage&&(isRemote||['prev','next','home','clear','skipCast'].includes(a)||a.startsWith('go'))){
   await sendPages();
   if(pendingPage&&a!=='clear')return message('Reconnecting to phones. Try again in a moment.');
  }
  await handle(a)
 }catch(err){
 console.warn('Show action failed',err.message);
 if(atHome){home();message('Live room unavailable. Try again or use One screen.')}
 else {if(live&&!err.status){down=true;patch()}message(err.status?err.message:'Couldn’t complete that action. Try again or use one screen.')}
 }finally{busy=false}
}
// Keep this host shortcut out of the visible presentation and menus.
let questActive=false, pendingPage=null, posting=null;
function pageStatus(){
 const label=$('dq-live');
 if(label)label.textContent=down?'Reconnecting…':pendingPage?'Updating…':state.n+' joined';
}
// Keep only the most recent frame while a request is in flight. This also
// orders a quick exit after an advance on slower connections.
function sendPages(){
 if(posting)return posting;
 posting=(async()=>{
  while(pendingPage&&live&&!atHome){
   const page=pendingPage;
   if(page.code!==state.code){pendingPage=null;return}
   try{
    const data=await request('story',page,5500);
    if(!live||atHome||state.code!==data.code)return;
    if(data.revision>=state.revision){state=data;save()}
    if(page===pendingPage)pendingPage=null;
    down=false;
    if(isRemote&&page.slide===null&&!pendingPage)render();else patch();
    pageStatus();
   }catch{
    if(live&&!atHome&&state.code===page.code){down=true;patch();pageStatus()}
    return; // The regular sync loop retries the newest frame.
   }
  }
 })().finally(()=>{posting=null});
 return posting;
}
function sharePage(slide,route=null){
 if(!live||atHome)return;
 if(!pendingPage && (state.story?.slide??null)===slide && (state.story?.route??null)===route)return;
 pendingPage={code:state.code,slide,route};
 pageStatus();
 sendPages();
}
async function donnerQuest(readAll=false,initial=null,fromNotes=false){
 if(questActive||(busy&&!initial&&!fromNotes))return;
 const media=document.querySelector('dialog.film[open]');
 const sheet=document.querySelector('dialog.sheet[open]');
 if(sheet)sheet.close();
 questActive=true;
 const sharing=live&&!atHome;
 const dealLeft=!sharing&&phase()==='talk'?Math.max(0,state.deal.until-Date.now()):0;
 const left=Math.max(0,lastT-Date.now());
 const roundStep=state.step;
 if(left)stopClock();
 let restoreMedia;
 const onExit=()=>{
  if(!questActive)return;
  questActive=false;
  if(sharing)sharePage(null);
  if(dealLeft&&phase()==='talk'){state.deal.until=Date.now()+dealLeft;save()}
  if(left&&state.step===roundStep&&needResult()&&$('secs')){
   startClock(left);
  }
  if(/^#donner(-notes)?$/.test(location.hash)){
   try{history.replaceState(null,'',location.pathname+location.search)}catch{}
  }
  restoreMedia?.();
 };
 try{
  restoreMedia=media?.pauseForQuest?.();
  const {openDonner}=await import('./donner.js');
  openDonner({icon,onExit,readAll,initial,scripted:isRemote,onSlide:sharing?sharePage:null});
  if(sharing)pageStatus();
  if(!sharing&&!location.hash){
   try{history.replaceState(null,'',location.pathname+location.search+(readAll?'#donner-notes':'#donner'))}catch{}
  }
 }catch(e){
  document.querySelector('dialog.donner')?.remove();
  onExit();console.warn('Side quest unavailable',e.message);
  message('Couldn’t open that view. Check your connection and reload The Chase.');
 }
}
function listenForDonner(){
 // A deliberate hold on the host wordmark works without a keyboard.
 const logo='.showhead .brand';
 let hold;
 const cancel=()=>{if(hold)clearTimeout(hold.timer);hold=null};
 document.addEventListener('pointerdown',e=>{
  cancel();
  if(e.button!==0||e.isPrimary===false||atHome||questActive||!e.target.closest(logo))return;
  const {clientX:x,clientY:y,pointerId:id}=e;
  hold={x,y,id,timer:setTimeout(()=>{
   cancel();
   if(!document.hidden&&!atHome&&!busy&&!questActive)donnerQuest();
  },900)};
 });
 document.addEventListener('pointermove',e=>{
  if(hold&&hold.id===e.pointerId&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>12)cancel();
 });
 for(const event of ['pointerup','pointercancel','visibilitychange'])document.addEventListener(event,cancel);
 window.addEventListener('blur',cancel);
 document.addEventListener('contextmenu',e=>{if(e.target.closest(logo))e.preventDefault()});
 const visit=()=>{if(/^#donner(-notes)?$/.test(location.hash))donnerQuest(location.hash==='#donner-notes')};
 window.addEventListener('hashchange',visit);
 document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.repeat||questActive)return;
  if(e.key!=='d'&&e.key!=='D'&&e.code!=='KeyD')return;
  if(e.target?.isContentEditable||e.target?.closest?.('input,textarea,select,[role="textbox"]'))return;
  e.preventDefault();e.stopPropagation();cancel();donnerQuest();
 },true);
 visit();
}

function boot(){
 document.body.className='host';
 document.addEventListener('change',e=>{if(e.target.id==='tabs'){try{localStorage.setItem('chase.video',e.target.checked?'tabs':'embed')}catch{}}});
 home();listenForDonner();document.addEventListener('click',e=>{const b=e.target.closest('button[data-act]');if(b)run(b.dataset.act)});
 document.addEventListener('keydown',e=>{
 if(questActive||e.defaultPrevented||atHome||e.altKey||e.ctrlKey||e.metaKey||e.repeat||document.querySelector('dialog[open]'))return;
 if(e.target?.isContentEditable||e.target?.closest?.('input,textarea,select,[role="textbox"]'))return;
 if(e.key===' '&&document.activeElement?.matches('button:focus-visible'))return;
 const action=({ArrowLeft:'prev',ArrowRight:'next',' ':'next',n:'notes',m:'menu',f:'fullscreen',q:'qr'})[e.key.length===1?e.key.toLowerCase():e.key];
 if(action){e.preventDefault();run(action)}
 });
 setInterval(sync,2600);document.addEventListener('visibilitychange',sync);
 if('serviceWorker'in navigator)navigator.serviceWorker.register('/chase/sw.js',{scope:'/chase'}).then(()=>navigator.serviceWorker.ready).then(()=>offlineReady=true).catch(()=>{});
}

if(/^#screen(?:=|$)/.test(location.hash)){const {startScreen}=await import('./screen.js');startScreen({app,draw:drawScreen})}
else if(location.hash.startsWith('#join')){const {startPhone}=await import('./phone.js');startPhone()}
else {window.addEventListener('hashchange',()=>{if(/^#(join|screen)/.test(location.hash))location.reload()});boot()}


