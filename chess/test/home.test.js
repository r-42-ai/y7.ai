// Home view: the pure helpers behind the numbers on the screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drillBest, streakOf, activityOf, homeModel } from '../home.js';
import { dayKey, DAY } from '../srs.js';

const at = (y, m, d, h = 10, min = 0) => new Date(y, m - 1, d, h, min).getTime();
const day = (reviews) => ({ reviews, correct: reviews, learned: 0 });

test('drillBest shows the best of the run length in use, else the other one', () => {
  const vision = { best: { find: 14, find60: 31, name60: 7 }, plays: { find: 3, find60: 2, name60: 1, color: 2 }, seconds: 30 };
  assert.deepEqual(drillBest(vision, 'find'), { score: 14, seconds: 30, played: true });
  assert.deepEqual(drillBest({ ...vision, seconds: 60 }, 'find'), { score: 31, seconds: 60, played: true });
  assert.deepEqual(drillBest(vision, 'name'), { score: 7, seconds: 60, played: true });
  assert.deepEqual(drillBest(vision, 'color'), { score: 0, seconds: 30, played: true });
  assert.deepEqual(drillBest(vision, 'knight'), { score: 0, seconds: 30, played: false });
  assert.deepEqual(drillBest(undefined, 'find'), { score: 0, seconds: 30, played: false });
  assert.deepEqual(drillBest({ best: { find: 'x' }, plays: null }, 'find'), { score: 0, seconds: 30, played: false });
});

test('streak runs across a month boundary and follows the 04:00 training day', () => {
  const days = {};
  for (const d of [27, 28, 29, 30]) days[`2026-11-${d}`] = day(5);
  days['2026-12-01'] = day(5);
  assert.equal(streakOf(days, at(2026, 12, 1, 23)), 5);
  assert.equal(streakOf(days, at(2026, 12, 2, 3, 30)), 5);   // still the training day of 1 December
  assert.equal(streakOf(days, at(2026, 12, 2, 10)), 5);      // alive until the day is over
  assert.equal(streakOf(days, at(2026, 12, 3, 3, 59)), 5);
  assert.equal(streakOf(days, at(2026, 12, 3, 4, 1)), 0);
  assert.equal(streakOf({}, at(2026, 12, 3)), 0);
  assert.equal(streakOf({ '2026-12-03': { reviews: 0 } }, at(2026, 12, 3)), 0);
});

test('activity covers six whole weeks ending in the current one', () => {
  const now = at(2026, 12, 2);
  const a = activityOf({ [dayKey(now)]: { reviews: 4, correct: 9 }, [dayKey(now - DAY)]: day(6) }, now);
  assert.equal(a.cells.length, 42);
  assert.equal(a.cells.filter((c) => c.today).length, 1);
  assert.equal(a.reviews, 10);
  assert.equal(a.correct, 10);      // correct is never counted above the reviews of a day
  assert.equal(a.active, 2);
  assert.ok(a.cells.every((c) => !c.future || c.reviews === 0));
});

test('homeModel: empty state and broken input do not throw', () => {
  const now = at(2026, 12, 2);
  assert.equal(homeModel({ chapters: [], cards: {}, days: {}, vision: {}, settings: {} }, now).mode, 'empty');
  const blank = homeModel({ chapters: [{ id: 'a', name: 'A', color: 'w', pgn: '', enabled: true }], cards: {}, days: {}, settings: { newPerDay: 15 } }, now);
  assert.equal(blank.mode, 'blank');
  assert.equal(blank.newToday, 0);
});
