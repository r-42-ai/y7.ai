process.env.TZ = 'Europe/Zurich'; // must be set before the first Date is created

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DAY, newCard, review, isDue, dayKey } from '../srs.js';

const local = (y, m, d, h = 0, min = 0) => new Date(y, m - 1, d, h, min, 0, 0).getTime();
const MIN = 60000;

test('the test runs in Europe/Zurich', () => {
  assert.equal(new Date(Date.UTC(2026, 0, 15, 12)).getHours(), 13);
  assert.equal(new Date(Date.UTC(2026, 6, 15, 12)).getHours(), 14);
});

test('DAY and newCard', () => {
  assert.equal(DAY, 86400000);
  const now = local(2026, 1, 15, 10);
  assert.deepEqual(newCard(now), { due: now, interval: 0, ease: 2.5, reps: 0, lapses: 0, last: null });
  assert.equal(isDue(newCard(now), now), true);
});

test('isDue compares with now, not with the end of the day', () => {
  const now = local(2026, 1, 15, 10);
  assert.equal(isDue({ due: now }, now), true);
  assert.equal(isDue({ due: now - 1 }, now), true);
  assert.equal(isDue({ due: now + 1 }, now), false);
  assert.equal(isDue({ due: local(2026, 1, 15, 23) }, now), false);
  assert.equal(isDue(undefined, now), false);
  assert.equal(isDue(null, now), false);
});

test('review does not mutate and returns a new object', () => {
  const now = local(2026, 1, 15, 10);
  const card = Object.freeze(newCard(now));
  const copy = { ...card };
  const good = review(card, true, now);
  const bad = review(card, false, now);
  assert.notEqual(good, card);
  assert.notEqual(bad, card);
  assert.deepEqual(card, copy);
});

test('success schedule: 1 day, 3 days, then interval * ease, capped at 180', () => {
  let now = local(2026, 1, 15, 10);
  let c = newCard(now);
  const seen = [];
  for (let i = 0; i < 9; i++) {
    c = review(c, true, now);
    seen.push([c.interval, c.ease]);
    assert.equal(c.reps, i + 1);
    assert.equal(c.lapses, 0);
    assert.equal(c.last, now);
    assert.equal(new Date(c.due).getHours(), 4);
    assert.equal(new Date(c.due).getMinutes(), 0);
    now = c.due + 6 * 3600000; // review at 10:00 on the due day
  }
  assert.deepEqual(seen, [
    [1, 2.55],
    [3, 2.6],
    [8, 2.65], // round(3 * 2.6)
    [21, 2.7], // round(8 * 2.65)
    [57, 2.75], // round(21 * 2.7)
    [157, 2.8], // round(57 * 2.75)
    [180, 2.8], // capped
    [180, 2.8],
    [180, 2.8],
  ]);
});

test('due is 04:00 local time of the due day', () => {
  const now = local(2026, 1, 15, 22, 30);
  const c1 = review(newCard(now), true, now);
  assert.equal(c1.due, local(2026, 1, 16, 4));
  const c2 = review(c1, true, local(2026, 1, 16, 9));
  assert.equal(c2.due, local(2026, 1, 19, 4));
  assert.equal(isDue(c2, local(2026, 1, 19, 3, 59)), false);
  assert.equal(isDue(c2, local(2026, 1, 19, 4)), true);
});

test('a review after midnight but before 04:00 still belongs to the previous day', () => {
  const now = local(2026, 1, 16, 1, 30);
  const c = review(newCard(now), true, now);
  assert.equal(c.due, local(2026, 1, 16, 4)); // "tomorrow" of the training day 15 January
  const late = review(newCard(now), true, local(2026, 1, 16, 4, 0));
  assert.equal(late.due, local(2026, 1, 17, 4));
});

test('month and year ends', () => {
  const now = local(2025, 12, 31, 12);
  assert.equal(review(newCard(now), true, now).due, local(2026, 1, 1, 4));
  const feb = local(2028, 2, 28, 12); // leap year
  assert.equal(review(newCard(feb), true, feb).due, local(2028, 2, 29, 4));
});

test('a miss: back to learning, due in 10 minutes, ease down, then 1 day and 3 days again', () => {
  let now = local(2026, 1, 15, 10);
  let c = newCard(now);
  c = review(c, true, now);
  c = review(c, true, (now = c.due + MIN));
  c = review(c, true, (now = c.due + MIN));
  assert.equal(c.interval, 8);
  assert.equal(c.ease, 2.65);

  now = c.due + MIN;
  const missed = review(c, false, now);
  assert.equal(missed.interval, 0);
  assert.equal(missed.due, now + 10 * MIN);
  assert.equal(missed.lapses, 1);
  assert.equal(missed.ease, 2.45);
  assert.equal(missed.reps, 4);
  assert.equal(missed.last, now);
  assert.equal(isDue(missed, now), false);
  assert.equal(isDue(missed, now + 10 * MIN), true);

  const again = review(missed, true, now + 10 * MIN);
  assert.equal(again.interval, 1);
  assert.equal(again.ease, 2.5);
  assert.equal(again.lapses, 1);
  assert.equal(new Date(again.due).getHours(), 4);
  const third = review(again, true, again.due + MIN);
  assert.equal(third.interval, 3);
});

test('ease never goes below 1.3 or above 2.8', () => {
  let now = local(2026, 1, 15, 10);
  let c = newCard(now);
  for (let i = 0; i < 12; i++) {
    c = review(c, false, now);
    now += 11 * MIN;
    assert.ok(c.ease >= 1.3);
  }
  assert.equal(c.ease, 1.3);
  assert.equal(c.lapses, 12);
  assert.equal(c.interval, 0);
  for (let i = 0; i < 40; i++) {
    c = review(c, true, now);
    now = c.due + MIN;
    assert.ok(c.ease <= 2.8);
    assert.ok(c.interval <= 180);
  }
  assert.equal(c.ease, 2.8);
  assert.equal(c.interval, 180);
});

test('intervals always grow at minimum ease', () => {
  const now = local(2026, 1, 15, 10);
  const c = review({ due: now, interval: 3, ease: 1.3, reps: 5, lapses: 4, last: now - DAY }, true, now);
  assert.equal(c.interval, 4); // round(3.9)
  assert.equal(c.ease, 1.35);
});

test('review copes with a missing or incomplete card', () => {
  const now = local(2026, 1, 15, 10);
  const a = review(undefined, true, now);
  assert.deepEqual(a, { due: local(2026, 1, 16, 4), interval: 1, ease: 2.55, reps: 1, lapses: 0, last: now });
  const b = review({ due: now }, false, now);
  assert.deepEqual(b, { due: now + 10 * MIN, interval: 0, ease: 2.3, reps: 1, lapses: 1, last: now });
});

test('dayKey changes at 04:00 local time', () => {
  assert.equal(dayKey(local(2026, 1, 15, 3, 59)), '2026-01-14');
  assert.equal(dayKey(local(2026, 1, 15, 4, 0)), '2026-01-15');
  assert.equal(dayKey(local(2026, 1, 15, 23, 59)), '2026-01-15');
  assert.equal(dayKey(local(2026, 1, 16, 0, 0)), '2026-01-15');
  assert.equal(dayKey(local(2026, 1, 1, 3, 0)), '2025-12-31');
  assert.equal(dayKey(local(2026, 3, 1, 2, 0)), '2026-02-28');
  assert.equal(dayKey(local(2026, 7, 9, 12, 0)), '2026-07-09');
});

test('dayKey is local, not UTC', () => {
  // 23:30 UTC on 14 July is 01:30 on 15 July in Zurich, still training day 14 July
  assert.equal(dayKey(Date.UTC(2026, 6, 14, 23, 30)), '2026-07-14');
  // 02:30 UTC on 15 July is 04:30 in Zurich
  assert.equal(dayKey(Date.UTC(2026, 6, 15, 2, 30)), '2026-07-15');
});

test('daylight saving: clocks go forward on 29 March 2026', () => {
  const now = local(2026, 3, 28, 22);
  const c = review(newCard(now), true, now);
  assert.equal(c.due, Date.UTC(2026, 2, 29, 2, 0)); // 04:00 CEST
  assert.equal(new Date(c.due).getHours(), 4);
  assert.equal(c.due - local(2026, 3, 28, 4), 23 * 3600000); // a 23 hour day
  assert.equal(dayKey(c.due), '2026-03-29');
  assert.equal(dayKey(c.due - 1), '2026-03-28');
  // three days across the change
  const c3 = review({ ...c, interval: 1 }, true, local(2026, 3, 27, 12));
  assert.equal(c3.interval, 3);
  assert.equal(c3.due, Date.UTC(2026, 2, 30, 2, 0));
  // a review during the night of the change (01:30, before the jump)
  const night = review(newCard(now), true, local(2026, 3, 29, 1, 30));
  assert.equal(night.due, Date.UTC(2026, 2, 29, 2, 0));
});

test('daylight saving: clocks go back on 25 October 2026', () => {
  const now = local(2026, 10, 24, 12);
  const c = review(newCard(now), true, now);
  assert.equal(c.due, Date.UTC(2026, 9, 25, 3, 0)); // 04:00 CET
  assert.equal(new Date(c.due).getHours(), 4);
  assert.equal(c.due - local(2026, 10, 24, 4), 25 * 3600000); // a 25 hour day
  assert.equal(dayKey(c.due), '2026-10-25');
  assert.equal(dayKey(c.due - 1), '2026-10-24');
  // both 02:30s of that night belong to 24 October
  assert.equal(dayKey(Date.UTC(2026, 9, 25, 0, 30)), '2026-10-24');
  assert.equal(dayKey(Date.UTC(2026, 9, 25, 1, 30)), '2026-10-24');
});

test('a long interval across both changes still lands on 04:00', () => {
  const now = local(2026, 3, 1, 10);
  const c = review({ due: now, interval: 157, ease: 2.8, reps: 6, lapses: 0, last: now - DAY }, true, now);
  assert.equal(c.interval, 180);
  const due = new Date(c.due);
  assert.equal(due.getHours(), 4);
  assert.equal(due.getMinutes(), 0);
  assert.equal(dayKey(c.due), '2026-08-28');
});

// ---- review round ----

test('due times stay at 04:00 across both Zurich clock changes and the year end', () => {
  // 2026: clocks go forward on 29 March and back on 25 October
  const cases = [
    [local(2026, 3, 28, 10), 0, local(2026, 3, 29, 4)],
    [local(2026, 3, 28, 23, 30), 1, local(2026, 3, 31, 4)],
    [local(2026, 3, 29, 3, 30), 0, local(2026, 3, 29, 4)],
    [local(2026, 10, 24, 21), 0, local(2026, 10, 25, 4)],
    [local(2026, 10, 24, 21), 1, local(2026, 10, 27, 4)],
    [local(2026, 10, 25, 2, 30), 0, local(2026, 10, 25, 4)],
    [local(2026, 12, 30, 22), 1, local(2027, 1, 2, 4)],
    [local(2026, 12, 31, 23, 59), 0, local(2027, 1, 1, 4)],
    [local(2027, 1, 1, 2), 0, local(2027, 1, 1, 4)],
  ];
  for (const [now, interval, want] of cases) {
    const c = review({ ...newCard(now), interval, reps: interval ? 1 : 0 }, true, now);
    assert.equal(c.due, want, new Date(now).toString());
    assert.equal(new Date(c.due).getHours(), 4);
    assert.equal(new Date(c.due).getMinutes(), 0);
  }
});

test('a review at 03:30 at night belongs to the day before and is due again at 04:00', () => {
  const now = local(2026, 6, 10, 3, 30);
  assert.equal(dayKey(now), '2026-06-09');
  assert.equal(dayKey(local(2026, 6, 10, 3, 59)), '2026-06-09');
  assert.equal(dayKey(local(2026, 6, 10, 4, 0)), '2026-06-10');
  assert.equal(dayKey(local(2027, 1, 1, 1, 0)), '2026-12-31');
  const c = review(newCard(now), true, now);
  assert.equal(c.due, local(2026, 6, 10, 4, 0));
  assert.equal(isDue(c, local(2026, 6, 10, 3, 59)), false);
  assert.equal(isDue(c, local(2026, 6, 10, 4, 0)), true);
});

test('isDue at the exact boundary, review never mutates', () => {
  const card = Object.freeze({ due: 1000, interval: 3, ease: 2.5, reps: 2, lapses: 0, last: 5 });
  assert.equal(isDue(card, 999), false);
  assert.equal(isDue(card, 1000), true);
  assert.equal(isDue(card, 1001), true);
  const copy = { ...card };
  const now = local(2026, 5, 5, 12);
  const a = review(card, true, now);
  const b = review(card, false, now);
  assert.deepEqual(card, copy);
  assert.notEqual(a, card);
  assert.notEqual(b, card);
  assert.equal(b.due, now + 10 * MIN);
  assert.equal(b.interval, 0);
  assert.equal(b.lapses, 1);
});

test('garbage fields do not poison the schedule', () => {
  const now = local(2026, 5, 5, 12);
  const bad = [
    null, undefined, 'card', 7, {},
    { due: NaN, interval: NaN, ease: NaN, reps: NaN, lapses: NaN, last: NaN },
    { due: 'x', interval: '3', ease: '2.5', reps: null, lapses: {} },
    { interval: Infinity, ease: -Infinity, reps: -4, lapses: -1 },
    { interval: 3.7, ease: 1.3, reps: 2.5 },
    { interval: 1e9, ease: 99 },
  ];
  for (const card of bad) {
    for (const ok of [true, false]) {
      const c = review(card, ok, now);
      const label = JSON.stringify(card) + ' ' + ok;
      for (const k of ['due', 'interval', 'ease', 'reps', 'lapses', 'last']) assert.ok(Number.isFinite(c[k]), label + ' ' + k);
      assert.ok(Number.isInteger(c.interval) && c.interval >= 0 && c.interval <= 180, label);
      assert.ok(c.ease >= 1.3 && c.ease <= 2.8, label);
      assert.ok(c.due > now && c.due <= now + 181 * DAY, label);
      assert.ok(c.reps >= 1 && c.lapses >= 0, label);
      // and the next reviews carry on normally
      const d = review(review(c, true, now + DAY), true, now + 5 * DAY);
      assert.ok(Number.isInteger(d.interval) && d.interval >= 1 && d.interval <= 180, label);
    }
  }
  assert.equal(isDue({ due: NaN }, now), true, 'a card without a usable date is shown, not hidden for ever');
  assert.equal(isDue(null, now), false);
  assert.equal(isDue(undefined, now), false);
});

test('the ladder: 1, 3, then times ease, capped at 180 days, ease within 1.3 and 2.8', () => {
  let c = newCard(local(2026, 1, 5, 12));
  const seen = [];
  let now = local(2026, 1, 5, 12);
  for (let i = 0; i < 9; i++) {
    c = review(c, true, now);
    seen.push(c.interval);
    now = c.due + 6 * 3600000;
  }
  assert.deepEqual(seen, [1, 3, 8, 21, 57, 157, 180, 180, 180]);
  assert.equal(c.ease, 2.8);
  for (let i = 0; i < 12; i++) c = review(c, false, now);
  assert.equal(c.ease, 1.3);
  assert.equal(c.interval, 0);
  assert.equal(review(c, true, now).interval, 1);
});
