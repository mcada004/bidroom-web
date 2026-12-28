import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const code = readFileSync(new URL('../app/api/chase/route.js', import.meta.url), 'utf8')
  .replace(/import .* from "@\/src\/server\/firestoreServiceAccount";/, 'const getFirestoreProjectId=()=>"mock-project", getFirestoreServiceAccessToken=async()=>"mock";');
const {POST}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));

const db = new Map();
let clock=0,conflicts=0;
globalThis.fetch = async (input, options)=>{
  assert.equal(options.headers.Authorization,'Bearer mock');
  assert.equal(options.cache, 'no-store');
  assert.match(input,/^https:\/\/firestore.googleapis.com\/v1\/projects\/mock-project\/databases\/\(default\)\/documents\/chaseRooms\/[A-Z]{6}/);
  await new Promise(resolve=>setTimeout(resolve, 2));
  const url=new URL(input), key=url.pathname.split('/').at(-1), doc=db.get(key);
  if (options.method==='GET') return doc ? Response.json(doc) : Response.json({}, {status:404});
  if (url.searchParams.get('currentDocument.exists')==='false') {
    if (doc) return Response.json({}, {status:409});
  } else if (!doc || url.searchParams.get('currentDocument.updateTime')!==doc.updateTime) {
    conflicts++;
    return Response.json({error:{status:'FAILED_PRECONDITION'}}, {status:400});
  }
  if (options.method==='DELETE') db.delete(key);
  else {
    assert.equal(options.method, 'PATCH');
    const d = JSON.parse(options.body);
    db.set(key,{...d,updateTime:new Date(++clock).toISOString()});
  }
  return Response.json({});
};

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
const persons=await Promise.all(Array.from({length:12},(_,i)=>g('join',i)));
assert.equal(persons.filter(p=>p.team==='A').length,6);
assert.equal(persons.filter(p=>p.team==='B').length,6);
const [a,a2]=persons.flatMap((p,i)=>p.team==='A'?[i]:[]);
const [b]=persons.flatMap((p,i)=>p.team==='B'?[i]:[]);
assert.equal((await g('join',a)).n,12);
assert.ok(conflicts>0);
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
const peek=await g('sync',b);
assert.deepEqual(peek.counts,{A:1,B:0});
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
assert.equal(db.size,0);
const another = await req({action:'create'});
const oldNow=Date.now;
Date.now=()=>oldNow()+1000*3600*9;
await req({...another,action:'sync'},410);
assert.equal(db.size,0);
console.log('PASS. Access checks, 12 concurrent joins, race-safe reveal, hidden votes, aggregates, scoring, deletion, expiry. Simulated Firestore conflicts:',conflicts);
