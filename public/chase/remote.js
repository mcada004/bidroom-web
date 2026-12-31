// Private phone presenter. This module is only loaded by a host who chooses it.
const script=[
 ['White is in front. Blue is right on his wheel. We’re about to round the last bend. Who wins?','Play the bend. Ask one person on each side to defend their pick. Save the answer for the end.'],
 ['Think of the most competitive person in this room. Would you help them catch the leader if you knew they could beat you at the finish?','Get two volunteers to stand in a line.'],
 ['You’re riding straight into the wind. The person behind you gets a break. Switch places. Now you both know why it pays to take turns. So who’s going to take the last turn before the finish?','Have the volunteers swap places.'],
 ['Who here leaves a party without saying goodbye? That’s your breakaway artist. Pick a friend for each job on your phone.','These awards are just for fun. We’ll elect the two directors separately later.'],
 ['Meet Tadej Pogačar. You can call him Pogi. Look for the lime-green jersey. He’s already won the Giro and the Tour this season. How much of a head start would you give him?','We’re going back to the 2024 world championships in Zürich.'],
 ['You’ve got one chance to win a world title. Do you go with one mile left? Five? Fifteen? How about sixty-two?','Take guesses first. He attacks with 62 miles left and goes solo with 32 to go.'],
 ['Seven riders are forty seconds behind Pogi. Gold and Blue, you’re the chase. If you chase and they sit back, you get one point and they get three. If both chase, a coin flip decides who gets three. If both wait, Pogi takes all four.','Most points wins. All points double in the last round.'],
 ['No talking. Do you chase or let the other team do the work? Vote on your phone. The majority on your team decides.','Wait for the ballots. If a team ties, the game flips a coin.'],
 ['Now you’ve got thirty seconds to convince the other team to do the chasing. You can tell the truth. You can also bluff.','Start the clock. Everyone still votes privately on their phone.'],
 ['Each team, pick one person you trust to make a deal. Elect them on your phone. Directors, you’ll get thirty seconds alone together.','Wait for both teams to vote, then start the clock.'],
 ['Back to Zürich. With sixteen kilometers left, the gap was forty seconds. Four kilometers later it was still forty. Did they catch him?','Play the finish. Pogi wins by 34 seconds.'],
 ['Now it’s Milan–San Remo. Same guy, this time in the rainbow jersey. He’s just crashed with 32 kilometers to go. If you catch back up, do you rest or attack?','Play the crash, take guesses, then play the comeback.'],
 ['Here’s that same bend from the start. White is Pogi. Blue is Tom Pidcock, who’s been saving energy behind him. Knowing all that, are you sticking with your pick?','Play the climb. Give everyone a chance to switch, then lock the vote.'],
 ['Picks are in. Let’s see who gets there first.','Play the sprint all the way through before advancing.'],
 ['White wins by half a wheel! Who switched sides? What changed your mind?','Read out the game winner and the number who switched. Happy New Year!']
];
const clipList={0:[0],5:[1,2],6:[3],10:[4],11:[5,6],12:[7],13:[8]};
const segue='Actually, this raises another interesting question about group decision-making.';
const teams=['A','B'];
const team=t=>t==='A'?'Gold':'Blue';
const teamClass=t=>t==='A'?'goldteam':'blueteam';
export function remoteStage({state:s,btn,icon,clips,titles,teamLine,connected,phase,directorText,directorName,promiseButtons,scoreStrip,movepad,nominationText,nextLabel,talkTime,talkSeconds,gameWinner,escapeText,moveLabel,promiseSummary,clockText,down}){
 const i=s.step, r=s.results[i], round=i>=7&&i<=9;
 let title=titles[i],[line,cue]=script[i],action='';
 const dual=fn=>'<div class="rc-pair">'+teams.map(t=>'<div class="'+teamClass(t)+'"><b>'+team(t)+'</b>'+fn(t)+'</div>').join('')+'</div>';
 if(s.polls[i]){
  const p=s.polls[i];
  action=`<div class="rc-row"><b id="poll-total">${p.white+p.blue} of ${s.n} picks</b><span>White <b id="countwhite">${p.white}</b> · Blue <b id="countblue">${p.blue}</b></span></div>`;
 }else if(i===3){
  if(s.awards){
   title='Meet the team';
   line='The room has spoken. These are your riders for tonight.';
   cue='Read out the winners. Let the breakaway artist explain.';
   action='<div class="rc-awards">'+s.awards.map((a,j)=>'<div class="rc-row"><span>'+['Domestique','Sprinter','Team director','Breakaway artist'][j]+'</span><b>'+escapeText(a?.name||'No nomination')+'</b></div>').join('')+'</div>';
  }else action=`<div class="rc-row"><b id="nominees">${nominationText()}</b>${btn('Skip','skipCast','textlink')}</div>`;
 }else if(phase==='elect'){
  title='Elect your directors';
  action=dual(t=>`<span id="elect${t}">${directorText(t)}</span>`);
 }else if(phase==='talk'){
  title='The backroom deal';
  line='Directors, step away together and make a deal. Come back and tell us what each team promised.';
  cue='Record both promises. For the surprise, read the line below and tap Donner Party before opening the vote.';
  action=`<div class="rc-row"><strong id="deal-prompt">${talkSeconds()?'Directors negotiating':'Directors, report back.'}</strong><b id="deal-time">${talkTime()}</b></div>`+
   teams.map(t=>`<section class="rc-promises ${teamClass(t)}"><b>${team(t)} · ${directorName(t)}</b><div class="picks promises" role="group" aria-label="${team(t)} promise" id="promises${t}">${promiseButtons(t)}</div></section>`).join('')+
   `<div class="rc-segue">“${segue}”</div>`;
 }else if(round){
  if(i===9&&!r){
   title='Keep the deal?';
   line='Back to the race. Those were the promises. Nobody has to keep them. Everyone votes in secret, directors included. If both teams sit back, Pogi gets eight.';
   cue='Wait for both teams to vote. Reveal shows who kept their word.';
  }
  if(r){
   title=i===9?gameWinner(s.scores):r.p?'Pogi gets away!':team(r.a>r.b?'A':'B')+' wins the round!';
   line=r.p?'Both teams sat back. Pogi gets all '+r.p+' points.':r.A===r.B?'Both teams chased. A coin flip decided the sprint.':team(r.A==='chase'?'A':'B')+' did the work. '+team(r.A==='sit'?'A':'B')+' saved their legs and took the sprint.';
   cue=i===9?'Read out the promises and the final standings.':'Read the standings, then move on.';
  }
  action=dual(t=>(i===9?promiseSummary(t,r):'')+(r?`<strong>${moveLabel(r[t])} +${t==='A'?r.a:r.b}</strong>`:`<div id="moves${t}">${movepad(t)}</div>`));
  if(!r)action+=`<div class="rc-row">${i===8?btn(icon('clock')+'<span id="secs">'+clockText()+'</span>','timer','line'):''}${btn('Rules','rules','textlink')}</div>`;
 }else if(i===14){
  action=`<strong>${gameWinner(s.scores)}</strong><p>${s.switched} of ${s.paired} repeat voters switched sides.</p>`;
 }
 let media='';
 if(clipList[i]){
  if(s.film){
   const f=s.film, c=clips[f.index];
   media=`<section class="rc-film"><b>Main screen · ${c.title}</b><p>${c.caption}</p>
    ${f.mode==='caption'?'':`<small>If playback stalls, tap Tell the story to show the text on the computer.</small>`}<div class="rc-actions">
    ${f.mode==='caption'?'':f.mode==='pause'?btn('Resume','resumeFilm'):btn('Pause','pauseFilm')}
    ${btn('Replay','replayFilm')}${f.mode!=='caption'?btn('Tell the story','captionFilm'):''}</div></section>`;
  }else media='<div class="rc-actions">'+clipList[i].map(j=>btn(icon('play')+clips[j].title+' · '+(clips[j].end-clips[j].start)+'s','clip'+j,'black')).join('')+'</div>';
 }
 const jump=btn('Donner Party','cutaway','rc-jump');
 return `<div class="remote">
  <header class="showhead">${btn(icon('list')+' Stages','menu','tool')}${btn(icon('qr')+'<strong>'+s.code+'</strong>','qr','room','Room code and join link')}</header>
  <div id="outage" ${down?'':'hidden'}>Reconnecting to room…</div>
  <div class="rc-status"><b id="connection" class="${s.screenOnline?'online':''}">${connected()}</b><span id="team-count">${teamLine()}</span></div>
  <section class="rc-page">
    <div class="rc-top"><span>Private · ${i+1} / 15</span>${phase!=='talk'?jump:''}</div>
    <h1>${title}</h1>
    ${round||i===14?scoreStrip():''}
    <div class="rc-script">“${line}”</div>
    <p class="rc-tip">${cue}</p>
    ${i===0?'<p class="rc-connect" id="pair-hint" '+(s.screenOnline?'hidden':'')+'>On the computer, choose <b>Main screen</b> and enter <b>'+s.code+'</b> to see the slides and clips.</p>':''}
    ${media}${action}
    ${phase==='talk'?jump:''}
  </section>
  <footer class="controls">${btn('Back','prev','back')}${btn(s.film?'Close clip':nextLabel(),s.film?'stopFilm':'next','gold go')}</footer>
 </div><div id="toast" role="status"></div>`;
}
