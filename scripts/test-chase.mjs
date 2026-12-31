import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const code = readFileSync(new URL('../app/api/chase/route.js', import.meta.url), 'utf8')
  .replace("import { getCache } from '@vercel/functions';","const getCache=()=>globalThis.chaseTestCache;");
const db=new Map();
globalThis.chaseTestCache={
  async get(k){return db.get(k)??null},
  async set(k,v){db.set(k,v)},
  async delete(k){db.delete(k)}
};
const {POST}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
async function req(q, status=200){
  const resp=await POST(new Request('https://example.com/api/chase',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(q)}));
  const body=await resp.json();
  assert.equal(resp.headers.get('Cache-Control'),'no-store');
  assert.equal(resp.status,status,JSON.stringify({q,body}));
  if(status!==200)assert.equal(typeof body.error,'string');
  return body;
}
await req({},400);
await req({action:'create', dummy:'a'.repeat(2200)},413);
const initial=await req({action:'create'});
const {host}=initial;
const room=initial.code;
assert.match(room,/^[A-HJ-NP-Z]{6}$/);assert.equal(initial.n,0);assert.equal(initial.step,0);
const player=i=>i.toString(16).padStart(32,'0');
const h=(action,extra={},status)=>req({host,code:room,action,...extra},status);
const g=(action,i,extra={},status)=>req({player:player(i),code:room,action,...extra},status);
await req({action:'join',code:'../../bad',player:player(0)},400);
await req({action:'sync',code:'OOOOOO',player:player(0)},404);
await g('sync',9,{},403);
await g('set',1,{step:1},403);
await h('set',{step:1,host:'a'.repeat(64)},403);
await h('set',{step:-1},400);
await h('reveal',{step:1},409);
await h('end',{host:''},403);
await Promise.all(Array.from({length:12},(_,i)=>g('join',i)));
const persons=await Promise.all(Array.from({length:12},(_,i)=>g('sync',i)));
assert.equal(persons.filter(p=>p.team==='A').length,6);
assert.equal(persons.filter(p=>p.team==='B').length,6);
const [a,a2]=persons.flatMap((p,i)=>p.team==='A'?[i]:[]);
const [b,b2]=persons.flatMap((p,i)=>p.team==='B'?[i]:[]);
await g('join',a);
assert.equal((await h('sync')).n,12);
assert.ok(!JSON.stringify(db.get(room)).includes(host));
assert.ok(!JSON.stringify(db.get(room)).includes(player(a)));
const first=await g('vote',a,{step:0,choice:'blue'});
assert.equal(first.mine,'blue');
assert.equal(first.polls[0].blue,0);
assert.equal((await h('sync')).polls[0].blue,1);
assert.equal((await g('vote',a,{step:0,choice:'white'})).mine,'white');
assert.equal((await g('vote',b,{step:0,choice:'blue'})).mine,'blue');
assert.deepEqual((await h('sync')).polls[0],{white:1,blue:1});
// Nicknames are optional, normalized and unique to this temporary room.
const aid = persons[a].me.id, bid = persons[b].me.id, aid2 = persons[a2].me.id, bid2 = persons[b2].me.id;
assert.equal(new Set(persons.map(p=>p.me.id)).size,12);
for(const p of persons){
  assert.deepEqual(p.me,{id:p.me.id,name:'Rider '+String(p.me.id).padStart(2,'0'),team:p.team});
  assert.equal(p.canName,true);
  assert.ok(!p.roster);
}
assert.equal((await g('join',a)).me.id,aid);
for (const name of ['','   ','\tbad','ok\n','x'.repeat(19),'RIDER 02','rider12','Rider ００','\u202e',null,42]) await g('name',a,{name},400);
assert.equal((await g('name',a,{name:'  Gold   Cat  '})).me.name,'Gold Cat');
assert.equal((await g('name',b,{name:'Blue Fox'})).me.name,'Blue Fox');
await g('name',b,{name:'GOLD cat'},409);
assert.equal((await g('sync',b)).me.name,'Blue Fox');
const [low,high]=[a2,b2].sort((i,j)=>persons[i].me.id-persons[j].me.id);
await Promise.all([g('name',low,{name:'Roadie'}),g('name',high,{name:'roadie'},409)]);
assert.equal((await g('sync',low)).me.name,'Roadie');
assert.equal((await g('sync',high)).me.name,persons[high].me.name);
assert.equal((await g('sync',a)).mine,'white');
for (const action of ['awards','talk','pledge']) {
  await g(action,a,{},403);
  await h(action,{host:'c'.repeat(64),promises:{A:'none',B:'none'}},403);
}
await g('nominate',a,{picks:[aid,null,null,null]},409);
await g('elect',b,{id:bid},409);
await h('awards',{},409);
await h('talk',{},409);
const roles=await h('set',{step:3});
assert.equal(roles.nominationCount,0);
assert.equal(roles.roster.length,12);
assert.equal(roles.roster.find(p=>p.id===aid).name,'Gold Cat');
for (const candidate of roles.roster) assert.deepEqual(Object.keys(candidate).sort(),['id','name','team']);
assert.equal((await g('sync',a)).myPicks,null);
const absent=Array.from({length:24},(_,i)=>i+1).find(id=>!roles.roster.some(p=>p.id===id));
for (const picks of [null,[],[aid],[null,null,null,0],[aid,bid,aid,'7'],[aid,aid,absent,bid],[1,2,3,25]]) await g('nominate',a,{picks},400);
const picks=[aid,bid,aid2,null];
await g('nominate',a,{picks:[bid,null,null,null]});
assert.deepEqual((await g('nominate',a,{picks})).myPicks,picks);
await g('nominate',b,{picks:[aid,bid,bid2,null]});
const waiting=await h('sync');
assert.equal(waiting.nominationCount,2);
assert.ok(!waiting.awards && !waiting.myPicks);
const blindPicks=await g('sync',a2);
assert.deepEqual(blindPicks.roster,roles.roster);
assert.equal(blindPicks.myPicks,null);
assert.ok(!blindPicks.awards && !blindPicks.nominationCount);
await h('story',{slide:0});
assert.equal((await g('sync',a)).canName,false);
await g('name',a,{name:'Rename'},409);
await g('nominate',b,{picks},409);
await h('awards',{},409);
await h('story',{slide:null});
const [win1,win2]=await Promise.all([h('awards'),h('awards')]);
assert.deepEqual(win1.awards,win2.awards);
assert.deepEqual(win1.awards.slice(0,2).map(p=>p.name),['Gold Cat','Blue Fox']);
assert.ok([aid2,bid2].includes(win1.awards[2].id)); // tied nominees
assert.equal(win1.awards[3],null);
assert.deepEqual((await g('sync',a)).awards,win1.awards);
assert.equal((await g('sync',a)).canName,false);
await g('nominate',a,{picks},409);
await h('set',{step:4});
assert.ok(!('roster' in (await g('sync',b))));
assert.deepEqual((await h('set',{step:3})).awards,win1.awards);
await h('set',{step:7});
await g('vote',a,{step:0,choice:'white'},409);
await g('vote',b,{step:7,choice:'white'},400);
await g('vote',a,{step:7,choice:'chase'});
await h('reveal',{step:7},409);
// Only the host can interrupt the race. The interruption never counts as a vote.
assert.ok(!('story' in (await g('sync',a))));
await g('story',a,{slide:0},403);
await h('story',{host:'a'.repeat(64),slide:0},403);
for (const slide of [-1,13,2.5,'0',undefined]) await h('story',{slide},400);
await h('story',{slide:3,route:'C'},400);
const open=await h('story',{slide:0});
assert.deepEqual(open.story,{slide:0,route:null});
assert.equal((await h('story',{slide:0})).revision,open.revision);
await g('vote',a,{step:7,choice:'sit'},409);
await h('reveal',{step:7,manual:{B:'sit'}},409);
await h('set',{step:8},409);
for (const slide of [1,2,3,2,3,4,5,6,7,8,9,10,11,12]) {
  const route=slide===3?'A':null;
  await h('story',{slide,route});
  for(const p of [await g('sync',a),await g('join',b)]){
    assert.deepEqual(p.story,{slide,route});
    assert.equal(p.step,7);
    assert.deepEqual(p.scores,{A:0,B:0,P:0});
    assert.ok(!p.host);
  }
}
await h('story',{slide:null});
const returned=await g('sync',a);
assert.ok(!('story' in returned));
assert.equal(returned.mine,'chase');
assert.equal(returned.step,7);
const peek=await g('sync',b);
assert.deepEqual(peek.counts,{A:0,B:0});
assert.ok(!JSON.stringify(peek).includes('chase'));
assert.ok(!JSON.stringify(peek).includes(player(a)));
assert.ok(!JSON.stringify(peek).includes(host));
await g('vote',b,{step:7,choice:'sit'});
const [r1,r1b]=await Promise.all([h('reveal',{step:7,manual:{A:'sit'}}),h('reveal',{step:7})]);
assert.deepEqual({...r1b,now:r1.now},r1); // server time may tick between responses
assert.deepEqual(r1.results[7],{A:'chase',B:'sit',a:1,b:3,p:0});
await g('vote',a,{step:7,choice:'sit'},409);
await h('set',{step:8});
await h('reveal',{step:7},409);
const r2=await h('reveal',{step:8,manual:{A:'sit',B:'sit'}});
assert.deepEqual(r2.results[8],{A:'sit',B:'sit',a:0,b:0,p:4});
assert.deepEqual(r2.scores,{A:1,B:3,P:4});
const start=await h('set',{step:9});
assert.equal(start.deal.phase,'elect');
assert.deepEqual(start.directorCounts,{A:0,B:0});
const promises={A:'chase',B:'sit'};
await h('pledge',{promises},409);
await h('reveal',{step:9,manual:promises},409);
await g('vote',a,{step:9,choice:'chase'},409);
await g('elect',a,{id:bid},400);
await g('elect',a,{id:absent},400);
await g('elect',a,{id:'1'},400);
assert.equal((await g('elect',a,{id:aid})).myDirector,aid);
await g('elect',a,{id:aid2});
await g('elect',a2,{id:aid2});
await g('elect',b,{id:bid});
await g('elect',b2,{id:bid2});
assert.equal((await g('sync',a)).myDirector,aid2);
assert.deepEqual((await h('sync')).directorCounts,{A:2,B:2});
assert.ok(!('myDirector' in (await h('sync'))));
assert.ok(!('directorCounts' in (await g('sync',b))));
assert.ok(!('directors' in (await g('sync',a)).deal));
await h('story',{slide:4});
await g('elect',a,{id:aid},409);
await h('talk',{},409);
await h('story',{slide:null});
const realNow=Date.now;
let now=realNow();
Date.now=()=>now;
const talk=await h('talk');
assert.equal(talk.deal.phase,'talk');
assert.equal(talk.deal.until,now+30000);
assert.equal(talk.now,now);
assert.equal(talk.deal.directors.A.id,aid2);
assert.ok([bid,bid2].includes(talk.deal.directors.B.id));
now+=3000;
assert.deepEqual((await h('talk')).deal,talk.deal);
assert.deepEqual((await g('sync',a)).deal,talk.deal);
await g('elect',a,{id:aid},409);
await g('name',b,{name:'Rename'},409);
await g('vote',a,{step:9,choice:'sit'},409);
await h('reveal',{step:9,manual:promises},409);
await h('story',{slide:0});
now+=15000;
await h('story',{slide:2});
assert.ok(!('deal' in (await g('sync',a))));
await h('pledge',{promises},409);
now+=45000;
const paused=await h('story',{slide:null});
assert.equal(paused.deal.until,now+27000);
now+=32000;
assert.equal((await g('sync',a)).deal.phase,'talk');
Date.now=realNow;
for(const value of [null,{}, {A:'sit'},{A:0,B:'sit'},{A:'chase',B:'invalid'}]) await h('pledge',{promises:value},400);
const vote=await h('pledge',{promises:{...promises,extra:'ignore'}});
assert.equal(vote.deal.phase,'vote');
assert.deepEqual(vote.deal.promises,promises);
assert.deepEqual((await g('sync',a)).deal,vote.deal);
await h('talk',{},409);
await h('pledge',{promises},409);
await g('elect',b,{id:bid},409);

await Promise.all([a,a2,b].map(i=>g('vote',i,{step:9,choice:'chase'})));
assert.equal((await g('sync',b2)).mine,null);
assert.deepEqual((await h('sync')).counts,{A:2,B:1});
const r3=await h('reveal',{step:9});
assert.equal(r3.results[9].a+r3.results[9].b,8);
assert.equal(r3.scores.A+r3.scores.B,12);
assert.equal(r3.scores.P,4);
assert.equal(r3.results[9].p,0);
assert.deepEqual(r3.deal.promises,promises);
assert.deepEqual(r3.scores,(await h('reveal',{step:9})).scores);
await h('story',{slide:4,route:'B'});
assert.deepEqual((await g('sync',a)).story,{slide:4,route:'B'});
const after=await h('story',{slide:null});
assert.deepEqual(after.results,r3.results);
assert.deepEqual(after.scores,r3.scores);
await h('set',{step:12});
await g('vote',a,{step:12,choice:'blue'});
await g('vote',b,{step:12,choice:'blue'});
await g('vote',a2,{step:12,choice:'white'});
const blind=await g('sync',a);
assert.equal(blind.switched,0);
assert.equal(blind.paired,0);
assert.equal(blind.polls[12].white,0);
const final=await h('set',{step:13});
assert.equal(final.switched,1);
assert.equal(final.paired,2);
assert.equal((await g('sync',b)).paired,2);
await h('end');
await g('sync',a,{},404);
assert.equal(db.size,1);
// No nominees or phones: in-person volunteers and manual votes still work.
const solo=await req({action:'create'});
const s=(action,extra={})=>req({host:solo.host,code:solo.code,action,...extra});
await s('set',{step:3});
assert.deepEqual((await s('awards')).awards,[null,null,null,null]);
for (const step of [7,8,9]) {
  await s('set',{step});
  if (step===9) {
    assert.deepEqual((await s('talk')).deal.directors,{A:null,B:null});
    await s('pledge',{promises:{A:'none',B:'none'}});
  }
  const reveal=await s('reveal',{step,manual:{A:'sit',B:'sit'}});
  assert.equal(reveal.results[step].p,step===9?8:4);
}
assert.deepEqual((await s('sync')).scores,{A:0,B:0,P:16});
await s('end');

// A phone host plus a read-only main screen still leaves exactly six riders.
const show = await req({action:'create'});
const control = (action,extra={},status) => req({code:show.code,host:show.host,action,...extra},status);
const watch = (extra={},status) => req({code:show.code,action:'watch',...extra},status);
const ride = (idx,action,extra={}) => req({code:show.code,action,player:player(idx),...extra});
const original = db.get(show.code);
assert.equal(show.screenOnline,false);
assert.deepEqual(show.teamSizes,{A:0,B:0});
await watch({ping:'true'},400);
await watch({code:'other'},400);
const empty = await watch({ping:true,step:14,player:player(7),choice:'blue',start:true});
assert.equal(empty.n,0);
assert.equal(empty.step,0);
assert.equal(db.get(show.code),original);
assert.equal((await control('sync')).screenOnline,true);
function projectorSafe(view) {
  for (const key of ['roster','mine','me','myPicks','myDirector','screenOnline','host','owner','players','flips','remaining','clockRemaining','expires','summary']) {
    assert.ok(!(key in view),key);
  }
  const json = JSON.stringify(view);
  assert.ok(!json.includes(show.host));
  assert.ok(!json.includes(JSON.parse(original).owner));
  assert.ok(!/[a-f0-9]{32}/.test(json));
  assert.ok(Number.isFinite(view.now));
}
projectorSafe(empty);
for (const [action,params] of [['film',{step:0,index:0,mode:'play'}],['clock',{start:true}]]) {
  await req({code:show.code,action,...params},403);
  await req({code:show.code,action,...params,player:player(1)},403);
  await control(action,{...params,host:'c'.repeat(64)},403);
}
const six=Array.from({length:6},(_,i)=>i);
await Promise.all(six.map(i=>ride(i,'join')));
const riders=await Promise.all(six.map(i=>ride(i,'sync')));
for(const team of ['A','B']) assert.equal(riders.filter(r=>r.team===team).length,3);
const enrolled=await watch({ping:true});
assert.equal(enrolled.n,6);
assert.deepEqual(enrolled.teamSizes,{A:3,B:3});
assert.deepEqual((await control('sync')).teamSizes,enrolled.teamSizes);
await ride(0,'name',{name:'Rocket'});
await ride(0,'vote',{step:0,choice:'blue'});
const poll=await watch();
projectorSafe(poll);
assert.equal(poll.polls[0].blue,1);
assert.equal(poll.n,6);
assert.ok(!JSON.stringify(poll).includes('Rocket'));
const film=(step,index,mode,status)=>control('film',{step,index,mode},status);
await film(undefined,0,'play',400);
for(const bad of [undefined,-1,'1',0.1,9]) await film(0,bad,'play',400);
await film(0,0,'other',400);
await film(0,1,'play',409);
await film(0,0,'pause',409);
const firstFilm=await film(0,0,'play');
assert.equal(firstFilm.film.index,0);
assert.equal(firstFilm.film.mode,'play');
assert.deepEqual((await watch()).film,firstFilm.film);
assert.equal((await ride(1,'sync')).film,undefined);
let seq=firstFilm.film.seq;
for(const mode of ['pause','resume','play','caption']){
  const cmd=await film(0,0,mode);
  assert.ok(cmd.film.seq>seq);
  seq=cmd.film.seq;
  assert.equal(cmd.film.mode,mode);
  assert.deepEqual((await watch()).film,cmd.film);
}
await film(0,0,'resume',409);
await film(0,null);
assert.equal((await watch()).film,undefined);
assert.ok((await film(0,0,'play')).film.seq>seq);
await control('story',{slide:0});
assert.equal((await watch()).film,undefined);
await film(0,0,'play',409);
await control('clock',{start:true},409);
await control('story',{slide:null});
await control('clock',{start:true},409);
await control('set',{step:3});
await ride(1,'nominate',{picks:[riders[0].me.id,null,null,null]});
const nominations=await watch();
projectorSafe(nominations);
assert.equal(nominations.nominationCount,1);
assert.ok(!nominations.awards && !JSON.stringify(nominations).includes('Rocket'));
await control('awards');
assert.equal((await watch()).awards[0].name,'Rocket');
for(const [step,indices] of [[5,[1,2]],[6,[3]],[10,[4]],[11,[5,6]],[12,[7]],[13,[8]]]){
  await control('set',{step});
  assert.equal((await watch()).film,undefined);
  await film(0,0,'play',409);
  for(const index of indices){
    await film(step,index,'play');
    assert.equal((await watch()).film.index,index);
  }
}
await control('set',{step:8});
await control('clock',{start:1},400);
const realTime=Date.now;
let stamp=realTime();
Date.now=()=>stamp;
await watch({ping:true});
assert.equal((await control('clock',{start:true})).clock,stamp+30000);
assert.equal((await watch()).clock,stamp+30000);
assert.ok(!('clock' in (await ride(0,'sync'))));
stamp+=4000;
await control('story',{slide:2,route:'A'});
const detour=await watch();
projectorSafe(detour);
assert.deepEqual(detour.story,{slide:2,route:'A'});
assert.equal(detour.clock,undefined);
stamp+=12000;
await watch();
assert.equal((await control('sync')).screenOnline,false);
await watch({ping:true});
assert.equal((await control('sync')).screenOnline,true);
await control('story',{slide:null});
assert.equal((await watch()).clock,stamp+26000);
assert.equal((await control('clock',{start:false})).clock,undefined);
await control('clock',{start:true});
assert.equal((await control('set',{step:9})).clock,undefined);
await control('set',{step:8});
await control('clock',{start:true});
assert.equal((await control('reveal',{step:8,manual:{A:'chase',B:'sit'}})).clock,undefined);
await control('clock',{start:true},409);
Date.now=realTime;
await control('set',{step:9});
await ride(0,'elect',{id:riders[0].me.id});
const electing=await watch();
projectorSafe(electing);
assert.equal(electing.directorCounts[riders[0].team],1);
assert.ok(!JSON.stringify(electing).includes('Rocket'));
await control('talk');
assert.equal((await watch()).deal.directors[riders[0].team].name,'Rocket');
await control('pledge',{promises});
await Promise.all(six.map(i=>ride(i,'vote',{step:9,choice:'sit'})));
const sealed=await watch();
assert.deepEqual(sealed.counts,{A:3,B:3});
assert.ok(!sealed.results[9]);
assert.deepEqual(sealed.deal.promises,promises);
await control('reveal',{step:9});
assert.equal((await watch()).scores.P,8);
assert.equal((await control('sync')).n,6);
await control('end');
await watch({},404);
assert.equal(db.size,3);
console.log('PASS. Six players, two teams of three, separate host and audience display. No extra seats, ballots or credentials. Remote playback, countdown, story, live display detection and expiry.');

const another = await req({action:'create'});
const oldNow=Date.now;
Date.now=()=>oldNow()+1000*3600*9;
await req({...another,action:'sync'},410);

console.log('PASS. Access checks, 12 concurrent joins, nicknames, four roles, director election, paused negotiations, promises, Pogi scoring, live story and return, race-safe reveal, hidden votes, aggregates, scoring, deletion, expiry.');

