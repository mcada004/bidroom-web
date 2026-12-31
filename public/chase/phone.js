// Each phone carries one anonymous ballot per room. The server owns each reveal.
import {story, art, images} from './donner.js';

const teams = { A: 'Gold', B: 'Blue' };
const moves = { chase: 'Chase', sit: 'Sit back', white: 'White', blue: 'Blue' };
const validCode = /^[A-HJ-NP-Z]{6}$/;
const race = {
  1: ['New Year’s Eve', 'The Chase', 'One rider is getting away. Can you catch him without handing the win to your friends?', 'alps'],
  2: ['Drafting', 'Who’s doing the work?', 'The rider in front takes the wind. The one tucked in behind saves energy for the sprint. You could take turns, but only one of you can win.', 'finish'],
  3: ['Cast your friends', 'The group project', 'Who in this room gets each job?'],
  4: ['The rider to catch · Slovenia, 2024', 'Tadej Pogačar', 'He’s already won the Giro d’Italia and the Tour de France this season. Now you’re racing him for the world title in Zürich. How much of a head start would you give him?', 'pogi'],
  5: ['Zürich 2024 · 170 miles', 'Too soon?', 'You’re riding for a world title. When would you make your move? With 1, 5, 15 or 62 miles left?', 'alps'],
  6: ['Zürich 2024 · 16 km left', 'Seven against one', 'Pogačar attacked with 62 miles left and went solo with 32 to go. Now seven riders trail him by 40 seconds. Do you chase or let the other team take the wind?'],
  10: ['Zürich 2024', 'Did they catch him?', 'Four kilometers later, the gap is still 40 seconds. The chasers are watching each other. Who’s willing to take the next turn?', 'alps'],
  11: ['Milan–San Remo 2026', '32 km to go', 'Pogačar won the world title in Zürich by 34 seconds. Now he’s crashed in Italy. His teammates help him catch up. Would you rest or attack?', 'pogi'],
  13: ['Milan–San Remo · Picks locked', 'The final sprint', 'White opens the sprint. Blue pulls alongside. For a second, they look dead even.', 'finish'],
};
const details = {
  3: [['Leader','Gets the glory.'],['Domestique','Brings the bottles and takes the wind.'],['Sprinter','Shows up for the last 15 seconds.'],['Team director','Yells advice from a car.']],
  6: [['Both chase','A coin flip decides who gets 3 points and who gets 1.'],['One chases','The chaser gets 1. The rider behind gets 3.'],['Both sit back','Pogačar escapes. Both teams get 0.']]
};
const poster = {
  alps:'A lone rider leads the chase through the mountains.',
  pogi:'Tadej Pogačar in his rainbow jersey.',
  finish:'Blue follows closely behind White on the Italian coast.'
};
const picture = name => `<img class="ph-poster ph-${name}" src="/chase/${name}.webp" alt="${poster[name]}">`;
const rounds = [
  ['Radio silence', 'No talking. Decide who should do the work.'],
  ['Make a deal', 'Talk it over with your rivals. Promises are optional.'],
  ['Double points', 'Send a negotiator. You still get the last word on your phone.'],
];

const bike = '<svg viewBox="0 0 72 40" fill="none" stroke="currentColor" stroke-width="3.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><circle cx="17" cy="25" r="12"/><circle cx="55" cy="25" r="12"/><path d="m17 25 13-13 5 13H17M27 6h-5m5 0 3 6h18L35 25m20 0L46 4h9q6 3 0 7"/></svg>';
const jersey = '<svg viewBox="0 0 64 60" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" d="M22 5 9 10 2 26l12 5 3-6v30h30V25l3 6 12-5-7-16-13-5q-10 13-20 0Z"/><path stroke="currentColor" stroke-width="2" d="M32 12v18m-16 8h32m-32 5h32"/></svg>';
const check = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5L20 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>';
const field = (v) => String(v).replace(/[&<>"']/g, s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[s]);
const count = n => Number.isSafeInteger(n) ? n : 0;

function riderKey(code) {
  const key = 'chase.ballot.' + code;
  try {
    const existing = localStorage.getItem(key);
    if (/^[a-f0-9]{32}$/.test(existing)) return existing;
  } catch { /* Private browsing can disable storage. */ }
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), n=>n.toString(16).padStart(2,'0')).join('');
  try { localStorage.setItem(key,id); } catch { /* This session still works. */ }
  return id;
}

function scoreboard(s) {
  return '<div class="ph-score" aria-label="Team scores">' + ['A','B'].map(t=>
    '<div class="ph-'+t+'"><span>'+ teams[t] +(t===s.team?' (you)':'')+'</span> <strong>'+count(s.scores?.[t])+'</strong></div>'
  ).join('') + '</div>';
}
function title(label, h, p) {
  return '<div class="ph-label">'+label+'</div><h1>'+h+'</h1><p>'+p+'</p>';
}

// Use the same scenes and art as the host, with no speaker notes or local navigation.
function page({slide,route}) {
  const s=story[slide];
  const photo=s.art ? `<figure><img src="${images[s.art]}" alt="${art[s.art][0]}">${s.caption?'<figcaption>'+s.caption+'</figcaption>':''}</figure>` : '';
  let choice='';
  if (s.design==='vote') {
    choice=`<div class="ph-call">Vote by show of hands</div>
      <div class="ph-path"><b>A</b><div><strong>Follow the old trail</strong>Take the established wagon route north through Fort Hall.</div></div>
      <div class="ph-path"><b>B</b><div><strong>Take the cutoff</strong>Go south of Great Salt Lake. Hastings says it could save 300 to 400 miles.</div></div>`;
  } else if (s.design.includes('sand') && route) {
    choice=`<div class="ph-call">The room chose ${route==='A'?'the old trail.':'the cutoff, too.'}</div>`;
  }
  return `<article class="ph-page ph-${s.design.replaceAll(' ',' ph-')}">
    <div class="ph-progress">Following host<i aria-hidden="true"><span style="width:${100*(slide+1)/story.length}%"></span></i>${slide+1} / ${story.length}</div>
    <div class="ph-label">${s.when}</div><h1>${s.title}</h1>
    <div class="ph-body">${s.body}</div>${choice}${photo}
  </article>`;
}

function panel(s) {
  const step = s.step, round = step >= 7 && step <= 9, result = s.results?.[step];
  if (step === 14) {
    const a=count(s.scores?.A), b=count(s.scores?.B);
    const tally=s.polls?.[12] || {};
    const switches=count(s.paired)
      ? count(s.switched) + ' of ' + count(s.paired) + ' repeat voters switched sides.'
      : 'Thanks for riding along.';
    return title('Milan–San Remo 2026','White wins!', 'Pogačar edged out Pidcock by half a wheel. '+switches) +
      '<div class="ph-result"><div class="ph-label">Final vote</div><div class="ph-split"><b>White &nbsp;'+count(tally.white)+'</b><b>Blue &nbsp;'+count(tally.blue)+'</b></div></div>' +
      '<h2>'+(a===b?'Team game tied':'Team '+(a>b?'Gold':'Blue')+' wins the game')+'</h2>';
  }
  if (round && result) {
    const a=count(result.a), b=count(result.b);
    const headline = a===b ? 'Pogačar escapes!' : 'Team '+(a>b?'Gold':'Blue')+' wins';
    const line = result.A===result.B ? (a===0?'Both teams sat back. Nobody caught him.':'Both teams chased. A coin flip decided the sprint.') : 'The team that sat back saved its legs for the sprint.';
    return title('Round '+(step-6)+' of 3',headline,line) + '<div class="ph-result">' +
      ['A','B'].map(t=>'<div class="ph-split"><b>'+teams[t]+'</b><span>'+(moves[result[t]]||'No vote')+'</span><strong>+'+(t==='A'?a:b)+'</strong></div>').join('') + '</div>';
  }
  if (!round && step!==0 && step!==12) {
    const [label,h,p,image] = race[step] || ['The Chase','Stay tuned','Your ballot will open here.'];
    const extra=details[step]?.map(([job,line])=>`<div><b>${job}</b><span>${line}</span></div>`).join('');
    const aside=step===6?'Three rounds. Double points in the last one.':'Keep this tab open to follow the host.';
    return title(label,h,p) + (image ? picture(image) : `<div class="ph-list">${extra||''}</div>`) +
      '<p class="ph-aside">'+aside+'</p>';
  }
  const choices = round ? ['chase','sit'] : ['white','blue'];
  const intro = round
    ? title('Round '+(step-6)+' of 3', ...rounds[step-7])
    : title(step===0?'Opening vote':'Final vote',step===0?'Who wins?':'Still sure?',step===0?'White leads out of the last bend. Blue is right on his wheel. Who crosses the line first?':'Pogačar attacks right away. Only Pidcock can stay with him over the last climb. Keep your pick or switch sides.') + picture('finish');
  const descriptions = round ? ['Take the wind','Save your legs'] : (step===12?['Pogačar','Pidcock']:['','']);
  return intro + '<div class="ph-votes">' + choices.map((c,i)=>
    '<button type="button" class="ph-choice ph-'+c+'" data-vote="'+c+'" aria-pressed="'+(s.mine===c)+'">'+
      (round?'':jersey)+'<span>'+moves[c]+(descriptions[i]?'<small>'+descriptions[i]+'</small>':'')+'</span>'+
      '<i>'+check+'</i></button>'
  ).join('') + '</div><div class="ph-aside" role="status">'+
    (choices.includes(s.mine)?'<b>'+moves[s.mine]+' saved.</b> Tap either option to change your vote.':round?'Your team’s majority decides. Ties go to a coin flip.':'One pick per phone. You can change it while voting is open.')+'</div>';
}

export function startPhone() {
  const app=document.getElementById('app');
  document.body.classList.add('phone');
  document.title='The Chase · Live';
  app.innerHTML='<header class="ph-head"><strong>'+bike+' The Chase</strong><span id="ph-code"></span></header>'+
    '<div id="ph-message" role="status" aria-live="polite"></div><section id="ph-screen" aria-live="polite"></section>'+
    '<footer class="ph-foot"><div id="ph-tally"></div><button type="button" id="ph-switch" hidden>Change room</button></footer>';
  const $=id=>document.getElementById('ph-'+id);
  let code='', player='', state=null, timer, busy=false, failures=0, version=0, lastView='';
  const message=t=>{ if ($('message').textContent!==t) $('message').textContent=t; };
  const locationHash=hash=>{ try {history.replaceState(null,'',hash)} catch { /* embedded view */ } };

  function joinForm(note='',prefill='') {
    clearTimeout(timer);
    version++;
    busy=false; state=null; lastView=''; code=''; failures=0;
    document.body.classList.remove('ph-reading');
    locationHash('#join');
    $('switch').hidden=true;
    $('code').textContent='';
    $('tally').innerHTML='';
    message(note);
    $('screen').innerHTML= title('Race night','Join the chase','Enter the six letters from your host. The race and votes will appear here automatically.')+
      '<form id="ph-form"><label for="ph-entry" class="ph-label">Room code</label>'+
      '<input id="ph-entry" type="text" autocorrect="off" autocapitalize="characters" spellcheck="false" maxlength="6" autocomplete="off" placeholder="ABCDEF" value="'+field(prefill)+'" required>'+
      '<button class="ph-join" type="submit">Join room</button></form>';
    $('entry').oninput=e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z]/g,'');};
    $('form').onsubmit=e=>{
      e.preventDefault();
      const next=$('entry').value.toUpperCase();
      if(!validCode.test(next)) {message('Check the six letters. Room codes never use I or O.'); $('entry').focus(); return;}
      join(next);
    };
  }
  function render(s) {
    const key=JSON.stringify(s.story ? ['story',s.story.slide,s.story.route] :
      [s.step,s.mine,s.team,s.scores,s.results?.[s.step],s.step===14?[s.paired,s.switched,s.polls]:null]);
    if (key===lastView) return;
    const changed=state?.step!==s.step || state?.story?.slide!==s.story?.slide;
    const focused=document.activeElement?.dataset.vote;
    document.body.classList.toggle('ph-reading',!!s.story);
    $('screen').innerHTML=s.story ? page(s.story) :
      '<div class="ph-team ph-'+(s.team==='A'?'A':'B')+'">Team '+(s.team==='A'?'Gold':'Blue')+'</div>'+panel(s);
    $('tally').innerHTML=!s.story && s.step>=7 ? scoreboard(s) : '';
    state=s; lastView=key;
    if(changed) { app.scrollTop=0; window.scrollTo(0,0); }
    else if(focused) Array.from($('screen').querySelectorAll('[data-vote]')).find(b=>b.dataset.vote===focused)?.focus({preventScroll:true});
  }
  function schedule(ms) {
    clearTimeout(timer);
    if (code && !document.hidden) timer=setTimeout(()=>request(state?'sync':'join'),ms);
  }
  async function request(action, choice) {
    if (!code || (busy && action!=='vote')) return;
    // Invalidate any pending background read when a ballot is sent.
    const current=++version;
    clearTimeout(timer);
    busy=true;
    if(action==='vote'){
      message('Saving your vote…');
      $('screen').querySelectorAll('[data-vote]').forEach(b=>b.disabled=true);
    }
    const abort = new AbortController();
    const guard=setTimeout(()=>abort.abort(),8500);
    let delay=2000;
    try {
      const r=await fetch('/api/chase',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action,code,player,...(choice?{step:state.step,choice}:{})}),signal:abort.signal});
      if (current!==version) return;
      if (r.status===410 || r.status===404) return joinForm(state?'That room has closed.':'Room not found. Check the code with your host.',state?'':code);
      if (r.status===403 && state) {state=null;lastView='';$('screen').textContent='Rejoining…';delay=250;return;}
      if (r.status===409 && action==='vote') {message('Voting paused. Checking the latest screen…');delay=100;return;}
      if (r.status===409 && action==='join') return joinForm('This room is full. Pair up with another player.',code);
      if (!r.ok && r.status>=400 && r.status<500 && r.status!==429) return joinForm('Unable to join. Check the room code and try again.',code);
      if (!r.ok) throw new Error();
      const s=await r.json();
      if (current!==version) return;
      if (s.code!==code || !Number.isInteger(s.step) || !['A','B'].includes(s.team)) throw new Error();
      render(s);
      failures=0;
      message('');
      delay=s.story?1000:1500;
    } catch {
      if(current!==version) return;
      failures++;
      if(action==='vote') message('Vote not confirmed. Check your pick when reconnected.');
      else if(!state||failures>1) message('Connection lost. Retrying automatically…');
      delay=Math.min(12000,1200*2**Math.min(failures,4));
    } finally {
      clearTimeout(guard);
      if(current===version) {
        busy=false;
        $('screen').querySelectorAll('[data-vote]').forEach(b=>b.disabled=false);
        schedule(delay);
      }
    }
  }
  function join(next) {
    code=next; player=riderKey(next);
    locationHash('#join='+next);
    $('code').textContent='Room '+next;
    $('switch').hidden=false;
    $('screen').innerHTML=title('Race night','Joining…','Looking for your team.');
    message('');
    request('join');
  }
  $('switch').onclick=()=>joinForm();
  $('screen').addEventListener('click',e=>{
    const b=e.target.closest('[data-vote]');
    if(b && !b.disabled && state && !state.story && b.dataset.vote!==state.mine) request('vote',b.dataset.vote);
  });
  const resume=()=>{ if(code && !document.hidden && !busy) schedule(10); };
  document.addEventListener('visibilitychange',resume);
  window.addEventListener('online',resume);
  window.addEventListener('pageshow',resume);
  const fromLink=new URLSearchParams(location.hash.slice(1)).get('join')?.trim().toUpperCase()||'';
  if(validCode.test(fromLink)) join(fromLink);
  else joinForm(fromLink?'Check the room code with your host.':'');
}
