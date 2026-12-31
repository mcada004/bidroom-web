import { createHash, randomBytes, randomInt } from "node:crypto";
import { getCache } from '@vercel/functions';
export const preferredRegion = 'iad1';

export const runtime = "nodejs";

const polls = [0, 12], rounds = [7, 8, 9];
const moves = ["chase", "sit"];
const hostActions = ['set', 'reveal', 'story', 'end', 'awards', 'talk', 'pledge', 'film', 'clock'];
const clipsByStep = {0:[0], 5:[1,2], 6:[3], 10:[4], 11:[5,6], 12:[7], 13:[8]};
const screenTimeout = 15;
const riderActions = ['join', 'vote', 'name', 'nominate', 'elect'];
const byRider = q => riderActions.includes(q.action) || (q.action === 'sync' && !q.host);
const validId = id => Number.isInteger(id) && id >= 1 && id <= seats;
const fallback = id => 'Rider ' + String(id).padStart(2, '0');
const publicRider = ({id, name, team}) => ({id, name: name || fallback(id), team});
const dealFor = room => room.deal || {phase: room.results[9] ? 'vote' : 'elect'};
const needsRoster = room => (room.step === 3 && !room.awards) || (room.step === 9 && dealFor(room).phase === 'elect');
const canName = room => !room.story && room.step <= 9 && dealFor(room).phase === 'elect' && !(room.step === 3 && room.awards);
const asName = name => name.normalize('NFKC').trim().replace(/ +/g, ' ');
const canonical = name => asName(name).toUpperCase();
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
  const scale = step === 9 ? 2 : 1;
  if (A === 'sit' && B === 'sit') return {A, B, a: 0, b: 0, p: 4 * scale};
  const aWins = A === B ? flip(2) === 1 : A === 'sit';
  return {A, B, a: (aWins ? 3 : 1) * scale, b: (aWins ? 1 : 3) * scale, p: 0};
}

// Each field gets a separate draw from the room’s private random seed.
// Repeated reveals of the same election cannot reroll a tie.
function winner(room, field, team) {
  const candidates = Object.values(room.players).filter(p => !team || p.team === team);
  const totals = new Map();
  for (const voter of candidates) {
    const id = team ? voter.director : voter.picks?.[field];
    if (id) totals.set(id, (totals.get(id) || 0) + 1);
  }
  const top = Math.max(0, ...totals.values());
  const leaders = candidates.filter(p => totals.get(p.id) === top).sort((a,b)=>a.id-b.id);
  if (!leaders.length) return null;
  const draw = parseInt(digest(room.flips + '/' + (team || field)).slice(0,8),16);
  return publicRider(leaders[draw % leaders.length]);
}

function snapshot(room, voter, display = false) {
  const {code, step, players, results, revision} = room;
  const all = Object.values(players);
  const out = {
    code, step, revision, n: all.length, mine: voter?.[step] ?? null,
    counts: {A: 0, B: 0}, polls: {0: {white: 0, blue: 0}, 12: {white: 0, blue: 0}},
    switched: 0, paired: 0, results, scores: {A: 0, B: 0, P: 0}
  };
  if (voter) {
    out.team = voter.team;
    out.me = publicRider(voter);
    out.canName = canName(room);
  } else {
    out.teamSizes = {A:0,B:0};
    for (const p of all) out.teamSizes[p.team]++;
    out.now = Date.now();
    if (room.clock != null) out.clock = room.clock;
    if (room.film) out.film = room.film;
    if (display) delete out.mine;
  }
  if (!room.story || !voter) {
    if (!display && needsRoster(room)) out.roster = all.map(publicRider);
    if (step === 3) {
      if (room.awards) out.awards = room.awards;
      if (voter) out.myPicks = voter.picks || null;
      else out.nominationCount = all.filter(p => p.picks?.some(Boolean)).length;
    }
    if (step === 9) {
      out.deal = dealFor(room);
      if (out.deal.phase === 'talk') out.now = Date.now();
      if (voter) out.myDirector = voter.director || null;
      else {
        out.directorCounts = {A: 0, B: 0};
        for (const p of all) if (p.director) out.directorCounts[p.team]++;
      }
    }
  }
  // The host controls the interlude. Leave the race and each ballot in place.
  if (room.story) out.story = room.story;
  for (const p of (voter ? [voter] : all)) {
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
    out.scores.P += result.p || 0;
  }
  return out;
}

function validate(q) {
  if (!['create', 'sync', 'watch', ...hostActions, ...riderActions].includes(q?.action)) fail(400, 'Unknown action.');
  if (q.action === 'create') return;
  if (typeof q.code !== 'string' || !/^[A-Z]{6}$/.test(q.code)) fail(400, 'Enter a six-letter room code.');
  if (q.action === 'watch') {
    if (q.ping !== undefined && typeof q.ping !== 'boolean') fail(400, 'Invalid screen status.');
    return;
  }
  if (!byRider(q)) {
    if (typeof q.host !== 'string' || !/^[0-9a-f]{64}$/.test(q.host)) fail(403, 'Host access required.');
  } else if (typeof q.player !== 'string' || !/^[0-9a-f]{32}$/.test(q.player)) {
    fail(403, 'Join the room first.');
  }
  if (['set', 'vote'].includes(q.action) && !validStep(q.step)) fail(400, 'Invalid slide.');
  if (q.action === 'film') {
    if (!validStep(q.step)) fail(400, 'Invalid slide.');
    if (q.index !== null && (!Number.isInteger(q.index) || q.index < 0 || q.index > 8)) fail(400, 'Invalid clip.');
    if ((q.index !== null || q.mode !== undefined) && !['play','pause','resume','caption'].includes(q.mode)) fail(400, 'Invalid playback command.');
  }
  if (q.action === 'clock' && typeof q.start !== 'boolean') fail(400, 'Choose start or stop.');
  if (q.action === 'name') {
    if (typeof q.name !== 'string' || /[\p{C}\p{Zl}\p{Zp}]/u.test(q.name)) fail(400, 'Use a nickname without control characters.');
    const name = asName(q.name);
    if (!name || [...name].length > 18 || /^rider *[0-9]+$/i.test(name)) fail(400, 'Use 1–18 characters. Rider numbers are reserved.');
  }
  if (q.action === 'nominate' && (!Array.isArray(q.picks) || q.picks.length !== 4 || q.picks.some(id=>id !== null && !validId(id)))) {
    fail(400, 'Choose a rider or leave a role blank.');
  }
  if (q.action === 'elect' && !validId(q.id)) fail(400, 'Choose a rider.');
  if (q.action === 'pledge' && !['A','B'].every(t=>[...moves,'none'].includes(q.promises?.[t]))) fail(400, 'Record both teams’ promises.');
  if (q.action === 'story') {
    if (q.slide !== null && (!Number.isInteger(q.slide) || q.slide < 0 || q.slide > 12)) fail(400, 'Invalid page.');
    if (q.route != null && !['A','B'].includes(q.route)) fail(400, 'Invalid route.');
  }
}

// Never publish any rider’s ballot, credentials or internal cache keys.
function updateRider(room, q, voter) {
  const {action, step, choice} = q;
  if (action === 'join' || action === 'sync') return;
  if (room.story) fail(409, 'Voting paused.');
  const all = Object.values(room.players);
  if (action === 'name') {
    if (!canName(room)) fail(409, 'Nicknames are locked.');
    const name = asName(q.name);
    if (all.some(p => p.id !== voter.id && p.name && canonical(p.name) === canonical(name))) {
      fail(409, 'That nickname is taken. Try another.');
    }
    voter.name = name;
  } else if (action === 'nominate') {
    if (room.step !== 3 || room.awards) fail(409, 'Nominations are closed.');
    if (q.picks.some(id=>id !== null && !all.some(p=>p.id === id))) fail(400, 'Choose riders from this room.');
    voter.picks = q.picks;
  } else if (action === 'elect') {
    if (room.step !== 9 || dealFor(room).phase !== 'elect') fail(409, 'Director voting is closed.');
    if (!all.some(p=>p.id === q.id && p.team === voter.team)) fail(400, 'Choose a director from your team.');
    voter.director = q.id;
  } else if (action === 'vote') {
    if (step !== room.step || room.results[step] || (step === 9 && dealFor(room).phase !== 'vote')) fail(409, 'Voting closed.');
    const options = polls.includes(step) ? ['blue','white'] : rounds.includes(step) ? moves : [];
    if (!options.includes(choice)) fail(400, 'Invalid choice.');
    voter[step] = choice;
  }
}

function change(room, q) {
  const {action, step} = q;
  if (room.story && action !== 'story' && action !== 'sync') fail(409, 'Return to the race first.');
  if (action === 'film') {
    const {index,mode}=q;
    if (room.step !== step || (index !== null && !clipsByStep[step]?.includes(index))) fail(409, 'That clip is not on the current slide.');
    if ((mode === 'pause' || mode === 'resume') && index !== null &&
        (room.film?.index !== index || room.film.mode === 'caption')) fail(409, 'Start that clip first.');
    // Use the room revision as a sequence number so replays are distinct,
    // including a stop / start pair between two screen polls.
    room.revision++;
    if (index === null) delete room.film;
    else room.film = {index, mode, seq: room.revision};
  }
  if (action === 'clock') {
    if (room.step !== 8 || room.results[8]) fail(409, 'The discussion timer is available during open radio.');
    if (q.start) room.clock = Date.now()+30000;
    else delete room.clock;
    room.revision++;
  }
  if (action === 'story') {
    const route = q.route ?? null;
    if (q.slide === null) {
      if (room.story) {
        if (room.remaining != null && room.deal?.phase === 'talk') room.deal.until = Date.now() + room.remaining;
        if (room.clockRemaining != null) room.clock = Date.now() + room.clockRemaining;
        delete room.clockRemaining;
        delete room.remaining;
        delete room.story;
        room.revision++;
      }
    } else if (room.story?.slide !== q.slide || room.story.route !== route) {
      delete room.film;
      if (!room.story && room.clock != null) {
        room.clockRemaining = Math.max(0,room.clock-Date.now());
        delete room.clock;
      }
      if (!room.story && room.step === 9 && room.deal?.phase === 'talk') {
        room.remaining = Math.max(0,room.deal.until-Date.now());
      }
      room.story = {slide: q.slide, route};
      room.revision++;
    }
  }
  if (action === 'set' && step !== room.step) {
    delete room.film;
    delete room.clock;
    room.step = step;
    room.revision++;
  }
  if (action === 'awards') {
    if (room.step !== 3) fail(409, 'Nominations are closed.');
    if (!room.awards) {
      room.awards = [0,1,2,3].map(i => winner(room, i));
      room.revision++;
    }
  }
  if (action === 'talk') {
    if (room.step !== 9 || dealFor(room).phase === 'vote') fail(409, 'Director voting is closed.');
    if (dealFor(room).phase === 'elect') {
      room.deal = {
        phase: 'talk', until: Date.now()+30000,
        directors: {A: winner(room,null,'A'), B: winner(room,null,'B')}
      };
      room.revision++;
    }
  }
  if (action === 'pledge') {
    if (room.step !== 9 || room.deal?.phase !== 'talk') fail(409, 'Start negotiations first.');
    room.deal = {
      phase: 'vote', directors: room.deal.directors,
      promises: {A:q.promises.A, B:q.promises.B}
    };
    room.revision++;
  }
  if (action === 'reveal') {
    if (!rounds.includes(room.step) || (step !== undefined && step !== room.step)) fail(409, 'Round is not open.');
    if (room.step === 9 && dealFor(room).phase !== 'vote') fail(409, 'Open the final vote first.');
    if (!room.results[room.step]) {
      room.results[room.step] = score(room, q.manual);
      delete room.clock;
      room.revision++;
    }
  }
  return snapshot(room);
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
    return {...snapshot({...room,players:{}}),host,screenOnline:false};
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
  // Public numbers come from seat slots, never from the guest credential.
  const allPlayers=rows=>Object.fromEntries(order(rows.map((p,i)=>p && {...p,id:i+1})).map((p,i)=>[p.key,{...p,team:i%2?'B':'A'}]));
  // An audience screen never enters the seating or host-mutation paths.
  // Presence lives in a separate short-lived key. A ping can never replace a
  // newer room state or overwrite an incoming player's ballot.
  const presence=meta.owner+'/screen';
  if(q.action==='watch'){
    if(q.ping) await write(presence,now,Math.min(ttl,screenTimeout));
    return snapshot({...meta,players:allPlayers(await allSeats())},null,true);
  }
  if(byRider(q)){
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
    // Most reads only need one seat. The two election screens also need the
    // public roster, and all writes recheck the current team and room phase.
    const writing = q.action !== 'join' && q.action !== 'sync';
    const full = writing || !record.team || now-record.at<7000 || (!meta.story && needsRoster(meta));
    const players = full ? allPlayers(await allSeats()) : {[key]:{...record,id:loc.i+1}};
    const voter = players[key];
    if (!voter) fail(403,'Join the room again.');
    const room={...meta, players};
    updateRider(room,q,voter);
    if (writing || voter.team !== record.team) {
      const cur=await read(code);
      if(cur?.owner!==meta.owner) fail(404,'Room closed.');
      if(writing && cur.revision!==meta.revision) fail(409,'The room changed. Please try again.');
      // A late join during a slide advance is not a rejected vote.
      if(!writing) Object.assign(room,cur,{story:cur.story});
      const {id,...ballot}=voter;
      await write(seat(loc.i),ballot,ttl);
      if (q.action==='name') {
        // Break a simultaneous claim deterministically. Do not overwrite the
        // other rider’s ballot or leave two identical names in the room.
        const rows=await allSeats();
        if(rows.some((p,i)=>i<loc.i && p?.name && canonical(p.name)===canonical(voter.name))){
          await write(seat(loc.i),record,ttl);
          fail(409,'That nickname is taken. Try another.');
        }
      }
    }
    const out=snapshot(room,voter);
    if(room.summary&&room.step>=13)Object.assign(out,room.summary);
    return out;
  }
  if(meta.owner!==digest(q.host))fail(403,'Host access required.');
  if(q.action==='end'){
    await write(code,{closed:true},60);
    const seatsNow=await allSeats();
    await cache.delete(presence);
    await Promise.allSettled(seatsNow.flatMap((p,i)=>p?[cache.delete(seat(i)),cache.delete(meta.owner+'/seat/'+p.key)]:[]));
    return {closed:true};
  }
  const [rows,seen]=await Promise.all([allSeats(),read(presence)]);
  const room={...meta,players:allPlayers(rows)};
  const out=change(room,q);
  out.screenOnline = Number.isFinite(seen) && now-seen < screenTimeout*1000;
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

