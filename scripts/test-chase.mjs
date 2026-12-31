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
const [b]=persons.flatMap((p,i)=>p.team==='B'?[i]:[]);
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
    assert.deepEqual(p.scores,{A:0,B:0});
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
assert.deepEqual(r1b,r1);
assert.deepEqual(r1.results[7],{A:'chase',B:'sit',a:1,b:3});
await g('vote',a,{step:7,choice:'sit'},409);
await h('set',{step:8});
await h('reveal',{step:7},409);
const r2=await h('reveal',{step:8,manual:{A:'sit',B:'sit'}});
assert.deepEqual(r2.results[8],{A:'sit',B:'sit',a:0,b:0});
await h('set',{step:9});
await Promise.all([a,a2,b].map(i=>g('vote',i,{step:9,choice:'chase'})));
const r3=await h('reveal',{step:9});
assert.equal(r3.results[9].a+r3.results[9].b,8);
assert.equal(r3.scores.A+r3.scores.B,12);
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
const another = await req({action:'create'});
const oldNow=Date.now;
Date.now=()=>oldNow()+1000*3600*9;
await req({...another,action:'sync'},410);

console.log('PASS. Access checks, 12 concurrent joins, live story and return, race-safe reveal, hidden votes, aggregates, scoring, deletion, expiry.');

