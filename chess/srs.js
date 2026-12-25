// Spaced repetition. Pure: no DOM, no storage, nothing is mutated.
//
// Card: { due: epochMs, interval: days (0 while learning), ease: number,
//         reps: number, lapses: number, last: epochMs|null }
// reps counts every review (right or wrong), so reps === 0 and last === null
// both mean "never reviewed".

export const DAY = 86400000;

const START_EASE = 2.5;
const MIN_EASE = 1.3;
const MAX_EASE = 2.8;
const EASE_UP = 0.05;
const EASE_DOWN = 0.2;
const MAX_INTERVAL = 180;
const RELEARN_MS = 10 * 60 * 1000;
const DAY_START_HOUR = 4; // the training day changes at 04:00 local time

const num = (v, fallback) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const round2 = (v) => Math.round(v * 100) / 100;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function newCard(now) {
  return { due: num(now, Date.now()), interval: 0, ease: START_EASE, reps: 0, lapses: 0, last: null };
}

// Local calendar date of the training day that contains `now`.
// Built with local date parts (not by subtracting hours) so that
// daylight-saving changes cannot shift the day.
function trainingDay(now) {
  const d = new Date(num(now, Date.now()));
  const back = d.getHours() < DAY_START_HOUR ? 1 : 0;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - back);
}

// 04:00 local time, `days` training days after the training day of `now`.
function dayStartAfter(now, days) {
  const d = trainingDay(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, DAY_START_HOUR, 0, 0, 0).getTime();
}

export function review(card, ok, now) {
  const t = num(now, Date.now());
  const src = card && typeof card === 'object' ? card : {};
  const interval = Math.max(0, Math.round(num(src.interval, 0))); // whole days only
  const ease = clamp(num(src.ease, START_EASE), MIN_EASE, MAX_EASE);
  const reps = Math.max(0, num(src.reps, 0));
  const lapses = Math.max(0, num(src.lapses, 0));

  if (!ok) {
    return {
      ...src,
      due: t + RELEARN_MS,
      interval: 0,
      ease: round2(Math.max(MIN_EASE, ease - EASE_DOWN)),
      reps: reps + 1,
      lapses: lapses + 1,
      last: t,
    };
  }

  let next;
  if (interval < 1) next = 1; // first success, or first success after a miss
  else if (interval < 3) next = 3;
  else next = Math.max(interval + 1, Math.round(interval * ease));
  next = Math.min(MAX_INTERVAL, next);

  return {
    ...src,
    due: dayStartAfter(t, next),
    interval: next,
    ease: round2(Math.min(MAX_EASE, ease + EASE_UP)),
    reps: reps + 1,
    lapses,
    last: t,
  };
}

// A missing card is not due (it is new, which is a different thing).
export function isDue(card, now) {
  return !!card && typeof card === 'object' && num(card.due, 0) <= num(now, Date.now());
}

export function dayKey(now) {
  const d = trainingDay(now);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}
