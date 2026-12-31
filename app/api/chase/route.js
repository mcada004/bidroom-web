import { createHash, randomBytes, randomInt } from "node:crypto";
import { getCache } from '@vercel/functions';
export const preferredRegion = 'iad1';

export const runtime = "nodejs";

const polls = [0, 12], rounds = [7, 8, 9];
const moves = ["chase", "sit"];
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const digest = value => createHash("sha256").update(value).digest("hex");
const newCode = () => Array.from({length: 6}, () => alphabet[randomInt(alphabet.length)]).join("");
const validStep = step => Number.isInteger(step) && step >= 0 && step <= 14;
const fail = (status, message) => { throw new RoomError(status, message); };
class RoomError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// Results are computed on the server once. Tied majorities and shared chases use a coin flip.
function score(room, manual) {
  const { step, players } = room;
  // Predrawn coins also make near-simultaneous reveal requests consistent.
  const flip = index=>parseInt(room.flips[(step-7)*3+index],16)%2;
  function decide(team) {
    const ballots = Object.values(players).filter(p => p.team === team && p[step]);
    if (!ballots.length) {
      if (!moves.includes(manual?.[team])) fail(409, 'Waiting for Team ' + team + '. Enter their choice or wait for a vote.');
      return manual[team];
    }
    const margin = ballots.reduce((n, p) => n + (p[step] === 'chase' ? 1 : -1), 0);
    return margin === 0 ? moves[flip(team==='A'?0:1)] : margin > 0 ? 'chase' : 'sit';
  }
  const A = decide('A'), B = decide('B');
  if (A === 'sit' && B === 'sit') return {A, B, a: 0, b: 0};
  const aWins = A === B ? flip(2) === 1 : A === 'sit';
  const scale = step === 9 ? 2 : 1;
  return {A, B, a: (aWins ? 3 : 1) * scale, b: (aWins ? 1 : 3) * scale};
}

function snapshot(room, voter) {
  const {code, step, players, results, revision} = room;
  const all = Object.values(players);
  const out = {
    code, step, revision, n: all.length, mine: voter?.[step] ?? null,
    counts: {A: 0, B: 0}, polls: {0: {white: 0, blue: 0}, 12: {white: 0, blue: 0}},
    switched: 0, paired: 0, results, scores: {A: 0, B: 0}
  };
  if (voter) out.team = voter.team;
  // The host controls the interlude. Leave the race and each ballot in place.
  if (room.story) out.story = room.story;
  for (const p of all) {
    if (p[step]) out.counts[p.team]++;
    for (const i of polls) if (p[i] && (!voter || i < step)) out.polls[i][p[i]]++;
    if ((!voter || step > 12) && p[0] && p[12]) {
      out.paired++;
      if (p[0] !== p[12]) out.switched++;
    }
  }
  for (const result of Object.values(results)) {
    out.scores.A += result.a;
    out.scores.B += result.b;
  }
  return out;
}

function validate(q) {
  if (!['create', 'join', 'sync', 'set', 'vote', 'reveal', 'story', 'end'].includes(q?.action)) fail(400, 'Unknown action.');
  if (q.action === 'create') return;
  if (typeof q.code !== 'string' || !/^[A-Z]{6}$/.test(q.code)) fail(400, 'Enter a six-letter room code.');
  if (['set', 'reveal', 'story', 'end'].includes(q.action) || (q.action === 'sync' && q.host)) {
    if (typeof q.host !== 'string' || !/^[0-9a-f]{64}$/.test(q.host)) fail(403, 'Host access required.');
  } else if (typeof q.player !== 'string' || !/^[0-9a-f]{32}$/.test(q.player)) {
    fail(403, 'Join the room first.');
  }
  if (['set', 'vote'].includes(q.action) && !validStep(q.step)) fail(400, 'Invalid slide.');
  if (q.action === 'story') {
    if (q.slide !== null && (!Number.isInteger(q.slide) || q.slide < 0 || q.slide > 12)) fail(400, 'Invalid page.');
    if (q.route != null && !['A','B'].includes(q.route)) fail(400, 'Invalid route.');
  }
}

// All per-room state is private. Only hashed, room-scoped player keys go into temporary storage.
function change(room, q) {
  let voter;
  const {action, step, choice} = q;
  if (action === 'join' || action === 'vote' || (action === 'sync' && !q.host)) {
    const key = digest(room.code + q.player);
    voter = room.players[key];
    if (!voter) fail(403, 'Join the room first.');
    if (action === 'vote') {
      if (room.story || step !== room.step || room.results[step]) fail(409, 'Voting closed.');
      const options = polls.includes(step) ? ['blue','white'] : rounds.includes(step) ? moves : [];
      if (!options.includes(choice)) fail(400, 'Invalid choice.');
      if (voter[step] !== choice) {
        voter[step] = choice;
        room.revision++;
      }
    }
  } else {
    if (room.owner !== digest(q.host)) fail(403, 'Host access required.');
    if (action === 'story') {
      const route = q.route ?? null;
      if (q.slide === null) {
        if (room.story) { delete room.story; room.revision++; }
      } else if (room.story?.slide !== q.slide || room.story.route !== route) {
        room.story = {slide: q.slide, route};
        room.revision++;
      }
    }
    if (room.story && ['set','reveal'].includes(action)) fail(409, 'Return to the race first.');
    if (action === 'set' && step !== room.step) {
      room.step = step;
      room.revision++;
    }
    if (action === 'reveal') {
      if (!rounds.includes(room.step) || (step !== undefined && step !== room.step)) fail(409, 'Round is not open.');
      if (!room.results[room.step]) {
        room.results[room.step] = score(room, q.manual);
        room.revision++;
      }
    }
  }
  return snapshot(room, voter);
}


const lifetime = 8 * 3600;
const seats = 24;
// Rooms are ephemeral. A host writes the stage & sealed results. Each guest writes
// only their own ballot. A simultaneous vote never rewrites another guest's ballot.
async function dispatch(q) {
  const cache=getCache({namespace:'bidroom-chase-v2',keyHashFunction:digest});
  const now=Date.now();
  const read=async key=>{
    const value=await cache.get(key);
    return typeof value==='string' ? JSON.parse(value) : value;
  };
  const write=(key,doc,ttl=lifetime)=>cache.set(key,JSON.stringify(doc),{ttl});
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  if(q.action==='create'){
    const code=newCode(), host=randomBytes(32).toString('hex');
    if(await read(code)) fail(409,'Room code busy. Try again.');
    const room={code,owner:digest(host),expires:now+lifetime*1000,step:0,revision:1,results:{},flips:randomBytes(9).toString('hex')};
    await write(code,room);
    if((await read(code))?.owner!==room.owner)fail(503,'Room did not open. Try again.');
    return {...snapshot({...room,players:{}}),host};
  }
  const {code}=q;
  const meta=await read(code);
  if(!meta||meta.code!==code||meta.closed)fail(404,'Room not found or already closed.');
  if(meta.expires<=now)fail(410,'This room expired.');
  const ttl=Math.max(1,Math.ceil((meta.expires-now)/1000));
  const base=meta.owner+'/ballot/';
  const seat=(i)=>base+i;
  const allSeats=()=>Promise.all(Array.from({length:seats},(_,i)=>read(seat(i))));
  const order=rows=>rows.filter(Boolean).sort((a,b)=>a.at-b.at||a.key.localeCompare(b.key));
  const allPlayers=rows=>Object.fromEntries(order(rows).map((p,i)=>[p.key,{...p,team:i%2?'B':'A'}]));
  if(q.action==='join'||q.action==='vote'||(q.action==='sync'&&!q.host)){
    const key=digest(code+q.player), pointer=meta.owner+'/seat/'+key;
    let loc=await read(pointer), record=loc?await read(seat(loc.i)):null;
    if(record?.key!==key){
      if(q.action!=='join')fail(403,'Join the room first.');
      for(let n=0;n<6;n++){
        const rows=await allSeats();
        const existing=rows.findIndex(p=>p?.key===key);
        let i=existing;
        if(i<0){
          const available=rows.flatMap((p,j)=>p?[]:[j]);
          if(!available.length)fail(409,'Room full. Share a phone with another player.');
          i=available[randomInt(available.length)];
          // Spread concurrent scans across open seats. Re-read before claiming
          // and confirm the claim before accepting a single ballot.
          await delay(randomInt(10,120));
          if(await read(seat(i)))continue;
          await write(seat(i),{key,at:Date.now()+randomInt(1000)/1000},ttl);
          await delay(150);
        }
        record=await read(seat(i));
        if(record?.key!==key)continue;
        loc={i};await write(pointer,loc,ttl);break;
      }
      if(!loc||record?.key!==key)fail(503,'Please retry joining.');
    }
    // Alternate by arrival. During the first few seconds recheck ordering
    // for simultaneous scans, then the player's own record is sufficient.
    if(!record.team||now-record.at<7000||q.action==='vote') {
      const roster=allPlayers(await allSeats());
      const assigned=roster[key]?.team;
      if(!assigned)fail(403,'Join the room again.');
      if(assigned!==record.team){record.team=assigned;await write(seat(loc.i),record,ttl);}
    }
    const room={...meta,players:{[key]:record}};
    const revision=room.revision;
    const out=change(room,q);
    if(q.action==='vote'&&room.revision!==revision){
      const cur=await read(code);
      if(cur?.owner!==meta.owner||cur.story||cur.step!==q.step||cur.results[q.step])fail(409,'Voting closed.');
      await write(seat(loc.i),record,ttl);
    }
    if(meta.summary&&meta.step>=13)Object.assign(out,meta.summary);
    return out;
  }
  if(meta.owner!==digest(q.host))fail(403,'Host access required.');
  if(q.action==='end'){
    await write(code,{closed:true},60);
    const seatsNow=await allSeats();
    await Promise.allSettled(seatsNow.flatMap((p,i)=>p?[cache.delete(seat(i)),cache.delete(meta.owner+'/seat/'+p.key)]:[]));
    return {closed:true};
  }
  const room={...meta,players:allPlayers(await allSeats())};
  const out=change(room,q);
  if(room.revision!==meta.revision) {
    const {players,...stage}=room;
    if(room.step>=13)stage.summary={polls:out.polls,paired:out.paired,switched:out.switched};
    await write(code,stage,ttl);
  }
  return out;
}
const reply = (data, status = 200) => Response.json(data, {status, headers: {'Cache-Control': 'no-store'}});
export async function POST(request) {
  try {
    if (!/^application\/json\b/i.test(request.headers.get('content-type') || '')) fail(415, 'Expected JSON.');
    if (Number(request.headers.get('content-length')) > 2048) fail(413, 'Request too large.');
    const text = await request.text();
    if (text.length > 2048) fail(413, 'Request too large.');
    let q;
    try { q = JSON.parse(text); } catch { fail(400, 'Invalid JSON.'); }
    validate(q);
    return reply(await dispatch(q));
  } catch (error) {
    if (error instanceof RoomError) return reply({error: error.message}, error.status);
    return reply({error: 'Live voting is unavailable. Try again or use One screen.'}, 503);
  }
}

