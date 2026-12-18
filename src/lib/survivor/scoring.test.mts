import { test } from 'node:test';
import assert from 'node:assert/strict';
import cast from './cast.json' with { type: 'json' };
import { contestantPoints, emptyResults, validateResults } from './scoring.ts';

test('elimination order and cumulative bonuses', () => {
  const results = validateResults({ ...emptyResults(), checkedAt: new Date().toISOString(), bootOrder: ['alexis-levine','ana-sani'], jurors:['ana-sani'] });
  assert.equal(contestantPoints('alexis-levine',results),1);
  assert.equal(contestantPoints('ana-sani',results),7);
  const finalists = ['brady-booker','carter-krull','cristian-chavez'];
  const others = cast.map(c => c.id).filter(id => !finalists.includes(id) && !results.bootOrder.includes(id));
  const final = validateResults({ ...results, bootOrder: [...results.bootOrder, ...others], finalists, winner:'cristian-chavez' },results);
  assert.equal(contestantPoints('brady-booker',final),33);
  assert.equal(contestantPoints('carter-krull',final),34);
  assert.equal(contestantPoints('cristian-chavez',final),55);
  assert.throws(() => validateResults({ ...final, bootOrder: final.bootOrder.slice(0, 16) }), /final vote/);
  assert.throws(() => validateResults({ ...final, winner: finalists[0] }), /final vote/);
  assert.throws(() => validateResults({ ...final, finalists: [finalists[1], finalists[0], finalists[2]] }, final), /already scored/);
  assert.throws(() => validateResults({ ...results, bootOrder:['ana-sani','alexis-levine'] },results));
});

test('the legacy correction cannot reorder, drop, or insert other scored departures', () => {
  const previous = { ...emptyResults(), checkedAt: '2026-10-09T03:58:12.000Z', bootOrder: ['ana-sani', 'patt-cannaday'] };
  const corrected = { ...previous, bootOrder: ['ana-sani', 'rob-antonson', 'patt-cannaday'] };
  for (const bootOrder of [
    ['rob-antonson', 'ana-sani', 'patt-cannaday'],
    ['ana-sani', 'alexis-levine', 'patt-cannaday'],
    ['ana-sani', 'rob-antonson'],
    ['patt-cannaday', 'rob-antonson', 'ana-sani'],
  ]) assert.throws(() => validateResults({ ...previous, bootOrder }, previous), /already scored elimination/);
  assert.throws(() => validateResults(previous, corrected), /already scored elimination/);
  assert.throws(() => validateResults({ ...corrected, bootOrder: ['ana-sani', 'rob-antonson', 'jenna-doore', 'patt-cannaday'] }, corrected), /already scored elimination/);
  assert.throws(() => validateResults(corrected, { ...previous, bootOrder: [...previous.bootOrder, 'jenna-doore'] }), /already scored elimination/);
  assert.throws(() => validateResults(corrected, { ...previous, jurors: ['patt-cannaday'] }), /already scored bonus/);
  assert.throws(() => validateResults({ ...corrected, bootOrder: [...corrected.bootOrder, 'rob-antonson'] }, previous), /repeated castaway/);
});

test('a late stale feed or database response cannot replace verified standings', async () => {
  const { advanceResults } = await import('./scoring.ts');
  const last = { ...emptyResults(), bootOrder:['ana-sani'], checkedAt:'2026-11-13T00:00:00Z' };
  const next = { ...last, bootOrder:[...last.bootOrder,'rob-antonson'], checkedAt:'2026-11-20T00:00:00Z' };
  assert.deepEqual(advanceResults(last, next), next);
  assert.deepEqual(advanceResults(next, {...last, checkedAt:'2026-11-21T00:00:00Z'}), next);
  assert.deepEqual(advanceResults(next, {...next, checkedAt:last.checkedAt}), next);
  assert.deepEqual(advanceResults(next, {...next, bootOrder:['rob-antonson','ana-sani']}), next);
});
