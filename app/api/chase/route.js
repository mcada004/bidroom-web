import { createHash, randomBytes, randomInt } from "node:crypto";
import { getFirestoreProjectId, getFirestoreServiceAccessToken } from "@/src/server/firestoreServiceAccount";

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
  function decide(team) {
    const ballots = Object.values(players).filter(p => p.team === team && p[step]);
    if (!ballots.length) {
      if (!moves.includes(manual?.[team])) fail(409, 'Waiting for Team ' + team + '. Enter their choice or wait for a vote.');
      return manual[team];
    }
    const margin = ballots.reduce((n, p) => n + (p[step] === 'chase' ? 1 : -1), 0);
    return margin === 0 ? moves[randomInt(2)] : margin > 0 ? 'chase' : 'sit';
  }
  const A = decide('A'), B = decide('B');
  if (A === 'sit' && B === 'sit') return {A, B, a: 0, b: 0};
  const aWins = A === B ? randomInt(2) === 1 : A === 'sit';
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
  if (!['create', 'join', 'sync', 'set', 'vote', 'reveal', 'end'].includes(q?.action)) fail(400, 'Unknown action.');
  if (q.action === 'create') return;
  if (typeof q.code !== 'string' || !/^[A-Z]{6}$/.test(q.code)) fail(400, 'Enter a six-letter room code.');
  if (['set', 'reveal', 'end'].includes(q.action) || (q.action === 'sync' && q.host)) {
    if (typeof q.host !== 'string' || !/^[0-9a-f]{64}$/.test(q.host)) fail(403, 'Host access required.');
  } else if (typeof q.player !== 'string' || !/^[0-9a-f]{32}$/.test(q.player)) {
    fail(403, 'Join the room first.');
  }
  if (['set', 'vote'].includes(q.action) && !validStep(q.step)) fail(400, 'Invalid slide.');
}

// All per-room state is private. Only hashed, room-scoped player keys go into Firestore.
function change(room, q) {
  let voter;
  const {action, step, choice} = q;
  if (action === 'join' || action === 'vote' || (action === 'sync' && !q.host)) {
    const key = digest(room.code + q.player);
    voter = room.players[key];
    if (!voter && action === 'join') {
      const n = Object.keys(room.players).length;
      if (n >= 64) fail(409, 'This room is full.');
      voter = room.players[key] = {team: n % 2 ? 'B' : 'A'};
      room.revision++;
    }
    if (!voter) fail(403, 'Join the room first.');
    if (action === 'vote') {
      if (step !== room.step || room.results[step]) fail(409, 'Voting closed.');
      const options = polls.includes(step) ? ['blue','white'] : rounds.includes(step) ? moves : [];
      if (!options.includes(choice)) fail(400, 'Invalid choice.');
      if (voter[step] !== choice) {
        voter[step] = choice;
        room.revision++;
      }
    }
  } else {
    if (room.owner !== digest(q.host)) fail(403, 'Host access required.');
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

async function dispatch(q) {
  const token = await getFirestoreServiceAccessToken();
  const base = 'https://firestore.googleapis.com/v1/projects/' + getFirestoreProjectId() + '/databases/(default)/documents/chaseRooms/';
  const call = (url, method = 'GET', body) => fetch(base + url, {
    method, cache: 'no-store', signal: AbortSignal.timeout(6500),
    headers: {Authorization: 'Bearer ' + token, 'Content-Type': 'application/json'}, body
  });
  const creating = q.action === 'create';
  const host = creating ? randomBytes(32).toString('hex') : undefined;
  // Competing writers reread the latest room, rechecking phase and authorization on each attempt.
  for (let attempt = 0; attempt < 12; attempt++) {
    const code = creating ? newCode() : q.code;
    let room, out, target;
    if (creating) {
      room = {code, owner: digest(host), expires: Date.now() + 8 * 3600000, revision: 1, step: 0, players: {}, results: {}};
      out = {...snapshot(room), host};
      target = code + '?currentDocument.exists=false';
    } else {
      const res = await call(code);
      if (res.status === 404) fail(404, 'Room not found or already closed.');
      if (!res.ok) throw new Error();
      const doc = await res.json();
      room = JSON.parse(doc.fields.state.stringValue);
      target = code + '?currentDocument.updateTime=' + encodeURIComponent(doc.updateTime);
      if (room.expires <= Date.now()) {
        await call(target, 'DELETE');
        fail(410, 'This room expired.');
      }
      const revision = room.revision;
      out = change(room, q);
      if (q.action !== 'end' && revision === room.revision) return out;
    }
    const writing = q.action !== 'end';
    const saved = await call(target, writing ? 'PATCH' : 'DELETE', writing ? JSON.stringify({fields: {
      expiresAt: {timestampValue: new Date(room.expires).toISOString()},
      state: {stringValue: JSON.stringify(room)}
    }}) : undefined);
    if (saved.ok) return out;
    if (![400, 409, 412].includes(saved.status)) throw new Error();
    if (saved.status === 400 && (await saved.json()).error?.status !== 'FAILED_PRECONDITION') throw new Error();
    await new Promise(resolve => setTimeout(resolve, randomInt(20, 70 + attempt * 40)));
  }
  fail(503, 'Room is busy. Try again.');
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
    return reply({error: 'Live voting is unavailable. Try again or play on the TV.'}, 503);
  }
}
