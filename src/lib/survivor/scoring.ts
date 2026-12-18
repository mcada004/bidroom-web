import cast from './cast.json' with { type: 'json' };

export const SCORE_ROOM = 'survivor-51-2026';
export const SCORE_SOURCE = 'https://en.wikipedia.org/wiki/Survivor_51';
export const SCORING_RULES = {
  castaways: cast.length,
  finalists: 3,
  juryBonus: 5,
  finalTribalBonus: 10,
  winnerBonus: 20,
} as const;
export type SeasonResults = {
  bootOrder: string[];
  jurors: string[];
  finalists: string[];
  winner: string | null;
  checkedAt: string;
  sourceUrl: string;
};
export const emptyResults = (): SeasonResults => ({ bootOrder: [], jurors: [], finalists: [], winner: null, checkedAt: '', sourceUrl: SCORE_SOURCE });
const ids = new Set(cast.map(c => c.id));

export function validateResults(next: SeasonResults, previous: SeasonResults = emptyResults()): SeasonResults {
  if (next.sourceUrl !== SCORE_SOURCE || Number.isNaN(Date.parse(next.checkedAt))) throw new Error('Invalid scoring source.');
  for (const list of [next.bootOrder, next.jurors, next.finalists]) {
    if (!Array.isArray(list) || new Set(list).size !== list.length || list.some(id => !ids.has(id))) throw new Error('Unrecognized or repeated castaway in results.');
  }
  const departuresBeforeFinal = SCORING_RULES.castaways - SCORING_RULES.finalists;
  if (next.bootOrder.length > departuresBeforeFinal) throw new Error('Invalid season finish.');
  if (next.finalists.length || next.winner !== null) {
    if (next.bootOrder.length !== departuresBeforeFinal || next.finalists.length !== SCORING_RULES.finalists ||
        next.winner !== next.finalists.at(-1)) throw new Error('Incomplete or inconsistent final vote.');
  }
  if (next.finalists.some(id => next.bootOrder.includes(id)) || next.jurors.some(id => !next.bootOrder.includes(id) && !next.finalists.includes(id))) throw new Error('Inconsistent jury or final result.');
  // The original vote-only scorer saved Ana, Patt and omitted Rob's quit.
  // Permit only that known correction; all other history remains append-only.
  const correctsLegacyRobOmission = previous.bootOrder.length === 2 &&
    previous.bootOrder[0] === 'ana-sani' && previous.bootOrder[1] === 'patt-cannaday' &&
    next.bootOrder[0] === 'ana-sani' && next.bootOrder[1] === 'rob-antonson' && next.bootOrder[2] === 'patt-cannaday';
  if (!correctsLegacyRobOmission && (next.bootOrder.length < previous.bootOrder.length || previous.bootOrder.some((id, i) => next.bootOrder[i] !== id))) throw new Error('Source changed an already scored elimination.');
  if (previous.jurors.some(id => !next.jurors.includes(id)) || previous.finalists.some((id, i) => next.finalists[i] !== id) || (previous.winner && previous.winner !== next.winner)) throw new Error('Source changed an already scored bonus.');
  return next;
}

// Independent sources can arrive in either order. Ignore a stale snapshot
// even when its request completed more recently.
export function advanceResults(previous: SeasonResults, candidate: SeasonResults): SeasonResults {
  try {
    const next = validateResults(candidate, previous);
    if (Date.parse(next.checkedAt) < Date.parse(previous.checkedAt) &&
        next.bootOrder.length === previous.bootOrder.length && next.jurors.length === previous.jurors.length &&
        next.finalists.length === previous.finalists.length && next.winner === previous.winner) return previous;
    return next;
  } catch { return previous; }
}

export function contestantPoints(id: string, results: SeasonResults) {
  const boot = results.bootOrder.indexOf(id);
  const final = results.finalists.indexOf(id);
  const placement = boot >= 0 ? boot + 1 : final >= 0 && results.finalists.length === SCORING_RULES.finalists ? SCORING_RULES.castaways - SCORING_RULES.finalists + 1 + final : 0;
  return placement + (results.jurors.includes(id) || final >= 0 ? SCORING_RULES.juryBonus : 0) + (final >= 0 ? SCORING_RULES.finalTribalBonus : 0) + (results.winner === id ? SCORING_RULES.winnerBonus : 0);
}
