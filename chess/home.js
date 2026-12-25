// Home view: what is waiting today, streak, activity, chapter progress, vision bests.
import { summarize, buildIndex } from './model.js';
import { dayKey, DAY } from './srs.js';
import { icon } from './icons.js';

const DRILLS = [
  { id: 'find', name: 'Find the square' },
  { id: 'name', name: 'Name the square' },
  { id: 'color', name: 'Light or dark' },
  { id: 'knight', name: 'Knight distance' },
];
const WEEKS = 6;
const CHAPTERS_SHOWN = 6;      // more than CHAPTERS_SHOWN + 2 chapters: the rest folds away
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
  'September', 'October', 'November', 'December'];

// ---- pure helpers (no DOM) ----------------------------------------------------

const plural = (n, one, many) => (n === 1 ? one : many);

export function dateOfKey(key) {
  const [y, m, d] = String(key).split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function keyOfDate(d) {
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function shiftKey(key, days) {
  const d = dateOfKey(key);
  return keyOfDate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + days));
}

const reviewsOn = (days, key) => {
  const n = days && days[key] ? Number(days[key].reviews) : 0;
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export function greeting(now) {
  const hour = new Date(now).getHours();
  if (hour >= 4 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 18) return 'Good afternoon';
  return 'Good evening';
}

// Consecutive days with at least one review, ending today, or yesterday when
// today has none yet (the streak is still alive until the day is over).
export function streakOf(days, now) {
  const today = dayKey(now);
  let key = reviewsOn(days, today) > 0 ? today : shiftKey(today, -1);
  let n = 0;
  while (reviewsOn(days, key) > 0) {
    n++;
    key = shiftKey(key, -1);
  }
  return n;
}

// Six calendar weeks, Monday first, the last one being the current week.
export function activityOf(days, now) {
  const todayKey = dayKey(now);
  const today = dateOfKey(todayKey);
  const weekday = (today.getDay() + 6) % 7;
  const cells = [];
  let reviews = 0, correct = 0, active = 0;
  for (let i = 0; i < WEEKS * 7; i++) {
    const offset = i - (WEEKS - 1) * 7 - weekday;
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
    const key = keyOfDate(date);
    const n = offset > 0 ? 0 : reviewsOn(days, key);
    if (n > 0) {
      active++;
      reviews += n;
      const c = Number(days[key].correct);
      correct += Number.isFinite(c) && c > 0 ? Math.min(c, n) : 0;
    }
    cells.push({ key, date, reviews: n, future: offset > 0, today: offset === 0 });
  }
  return { cells, reviews, correct, active };
}

export function levelOf(reviews) {
  if (reviews <= 0) return 0;
  if (reviews < 10) return 1;
  if (reviews < 25) return 2;
  if (reviews < 50) return 3;
  return 4;
}

// The earliest future due time among the cards of the enabled chapters,
// and how many cards fall due on that same training day.
export function nextReviewOf(state, now) {
  const seen = new Set();
  const dues = [];
  let first = Infinity;
  for (const ch of state.chapters || []) {
    if (ch.enabled === false) continue;
    for (const key of buildIndex(ch).cards.keys()) {
      if (seen.has(key)) continue;
      seen.add(key);
      const card = state.cards ? state.cards[key] : null;
      if (!card || !(card.due > now)) continue;
      dues.push(card.due);
      if (card.due < first) first = card.due;
    }
  }
  if (!dues.length) return null;
  const key = dayKey(first);
  return { at: first, key, count: dues.filter((d) => dayKey(d) === key).length };
}

const longDate = (d) => `${WEEKDAYS[(d.getDay() + 6) % 7]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;

export function whenText(next, now) {
  const todayKey = dayKey(now);
  if (next.key === todayKey) {
    const mins = Math.max(1, Math.ceil((next.at - now) / 60000));
    return mins < 60 ? `in ${mins} ${plural(mins, 'minute', 'minutes')}` : 'later today';
  }
  const days = Math.round((dateOfKey(next.key) - dateOfKey(todayKey)) / DAY);
  if (days <= 1) return 'tomorrow';
  return `in ${days} days, on ${longDate(dateOfKey(next.key))}`;
}

// Everything the screen shows, computed from state alone.
export function homeModel(state, now) {
  const sum = summarize(state, now);
  const days = state.days || {};
  const today = days[dayKey(now)];
  const learnedToday = today && Number.isFinite(Number(today.learned)) ? Math.max(0, Number(today.learned)) : 0;
  const perDay = state.settings && Number.isFinite(state.settings.newPerDay) ? state.settings.newPerDay : 15;
  const newToday = Math.min(sum.fresh, Math.max(0, perDay - learnedToday));
  const hasChapters = (state.chapters || []).length > 0;

  let mode;
  if (!hasChapters) mode = 'empty';
  else if (sum.total === 0) mode = 'blank';       // chapters without moves, or all switched off
  else if (sum.due > 0 || newToday > 0) mode = 'train';
  else mode = 'done';

  return {
    mode, sum, newToday, perDay, learnedToday,
    streak: streakOf(days, now),
    activity: activityOf(days, now),
    next: mode === 'done' ? nextReviewOf(state, now) : null,
    hasHistory: Object.keys(days).some((k) => reviewsOn(days, k) > 0),
  };
}

// ---- DOM ----------------------------------------------------------------------

function h(tag, props, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    node.append(kid);
  }
  return node;
}

function ico(name, size = 20) {
  try { return icon(name, { size }); } catch { return null; }
}

const num = (n) => h('b', { text: String(n) });

function leadLine(m) {
  const { sum, newToday } = m;
  if (m.mode === 'empty') return ['Your opening repertoire, drilled a little every day.'];
  if (m.mode === 'blank') return ['There is nothing to train yet.'];
  if (m.mode === 'done') return [m.next && m.next.key === dayKey(m.now) ? 'All done for now.' : 'All done for today.'];
  if (sum.due > 0 && newToday > 0) {
    return [num(sum.due), ` ${plural(sum.due, 'move', 'moves')} to review, `, num(newToday),
      ` new ${plural(newToday, 'one', 'ones')} ready.`];
  }
  if (sum.due > 0) return [num(sum.due), ` ${plural(sum.due, 'move', 'moves')} to review.`];
  return [num(newToday), ` new ${plural(newToday, 'move', 'moves')} ready to learn.`];
}

function doneNotes(m) {
  const notes = [];
  if (m.next) {
    notes.push(`Next review ${whenText(m.next, m.now)}: ${m.next.count} ${plural(m.next.count, 'move', 'moves')}.`);
  }
  if (m.sum.fresh > 0) {
    notes.push(m.perDay <= 0
      ? `${m.sum.fresh} new ${plural(m.sum.fresh, 'move is', 'moves are')} waiting, but new moves are set to 0 per day in Settings.`
      : `You have reached today's limit of ${m.perDay} new ${plural(m.perDay, 'move', 'moves')}; ${m.sum.fresh} more ${plural(m.sum.fresh, 'is', 'are')} waiting.`);
  } else if (!m.next) {
    notes.push('Nothing is scheduled.');
  }
  return notes;
}

function hero(m) {
  const text = h('div', { class: 'home-hero-text' },
    h('h1', { class: 'home-greeting', text: greeting(m.now) }),
    h('p', { class: 'home-lead' }, leadLine(m)));

  const actions = h('div', { class: 'home-actions' });
  if (m.mode === 'train') {
    actions.append(h('a', { class: 'btn primary home-cta', href: '#/train' }, ico('play'), 'Train now'));
  } else if (m.mode === 'done') {
    const note = h('p', { class: 'home-note', id: 'home-done-note', text: doneNotes(m).join(' ') });
    text.append(note);
    actions.append(
      h('button', { class: 'btn primary home-cta', type: 'button', disabled: true, 'aria-describedby': 'home-done-note' },
        ico('check'), 'Train now'),
      h('a', { class: 'btn home-cta', href: '#/vision' }, ico('eye'), 'Vision drills'));
  } else if (m.mode === 'blank') {
    text.append(h('p', { class: 'home-note',
      text: 'Your chapters have no moves yet, or they are all switched off. Add moves or switch a chapter on.' }));
    actions.append(h('a', { class: 'btn primary home-cta', href: '#/repertoire' }, ico('book'), 'Open repertoire'));
  }
  if (actions.childNodes.length) text.append(actions);

  return h('header', { class: 'home-hero home-hero-' + m.mode },
    h('img', { class: 'home-hero-img', src: 'art/hero.svg', alt: '', width: '1200', height: '480', decoding: 'async' }),
    text);
}

function emptyCard() {
  return h('section', { class: 'card home-empty' },
    h('div', { class: 'empty' },
      h('img', { src: 'art/empty.svg', alt: '', width: '480', height: '320' }),
      h('h2', { text: 'No repertoire yet' }),
      h('p', { text: 'Pick ready-made starter lines, import a PGN or build your lines on the board. '
        + 'The trainer plays your opponent\u2019s moves and asks for yours: a few new ones each day, the old ones just before you would forget them.' }),
      h('a', { class: 'btn primary home-cta', href: '#/repertoire' }, ico('plus'), 'Set up your repertoire')));
}

function stat(value, label, iconName, cls, extra) {
  return h('div', { class: 'stat home-stat' + (cls ? ' ' + cls : '') },
    h('span', { class: 'home-stat-icon', 'aria-hidden': 'true' }, ico(iconName, 18)),
    h('b', { text: String(value) }),
    h('span', { class: 'home-stat-label' }, label, extra ? h('span', { class: 'home-stat-extra', text: ' ' + extra }) : null));
}

function statsRow(m) {
  return h('div', { class: 'stats home-stats' },
    stat(m.sum.due, 'Due now', 'clock', m.sum.due > 0 ? 'accent' : ''),
    stat(m.streak, 'Day streak', 'flame', m.streak > 0 ? 'home-stat-hot' : ''),
    stat(m.sum.learned, 'Learned', 'check', '', `of ${m.sum.total}`));
}

function activityCard(m) {
  const a = m.activity;
  const grid = h('div', { class: 'home-cal', role: 'group', 'aria-label': 'Reviews per day in the last 6 weeks' });
  for (const d of WEEKDAYS) grid.append(h('span', { class: 'home-cal-head', 'aria-hidden': 'true', text: d[0] }));
  for (const c of a.cells) {
    if (c.future) {
      grid.append(h('span', { class: 'home-day home-day-future', 'aria-hidden': 'true' }));
      continue;
    }
    const what = c.reviews > 0 ? `${c.reviews} ${plural(c.reviews, 'review', 'reviews')}` : 'no reviews';
    const label = `${c.today ? 'Today, ' : ''}${longDate(c.date)}: ${what}`;
    grid.append(h('span', {
      class: `home-day home-day-${levelOf(c.reviews)}${c.today ? ' home-day-today' : ''}`,
      role: 'img', 'aria-label': label, title: label,
    }));
  }

  const fig = (value, label) => h('div', { class: 'home-fig' }, h('b', { text: String(value) }), h('span', { text: label }));
  const legend = h('div', { class: 'home-legend', 'aria-hidden': 'true' }, h('span', { text: 'Less' }));
  for (let l = 0; l <= 4; l++) legend.append(h('i', { class: 'home-day home-day-' + l }));
  legend.append(h('span', { text: 'More' }));

  const side = h('div', { class: 'home-figs' },
    fig(a.reviews, plural(a.reviews, 'review', 'reviews')),
    fig(a.active, plural(a.active, 'active day', 'active days')),
    fig(a.reviews > 0 ? Math.round((a.correct / a.reviews) * 100) + '%' : '\u2013', 'right first try'));

  return h('section', { class: 'card home-activity', 'aria-labelledby': 'home-activity-h' },
    h('div', { class: 'home-card-head' },
      h('h2', { id: 'home-activity-h', text: 'Activity' }),
      h('span', { class: 'muted small', text: 'Last 6 weeks' })),
    h('div', { class: 'home-cal-wrap' }, h('div', { class: 'home-cal-col' }, grid, legend), side));
}

function chapterRow(c) {
  const pct = c.total > 0 ? Math.round((c.learned / c.total) * 100) : 0;
  const side = c.color === 'b' ? 'Black' : 'White';
  let badge = null;
  if (!c.enabled) badge = h('span', { class: 'pill', text: 'Off' });
  else if (c.due > 0) badge = h('span', { class: 'pill accent', text: `${c.due} due` });
  else if (c.total > 0 && c.learned === c.total) badge = h('span', { class: 'pill good' }, ico('check', 14), 'Learned');
  else if (c.fresh > 0) badge = h('span', { class: 'pill', text: `${c.fresh} new` });

  const meta = c.total > 0 ? `${c.learned} of ${c.total} learned` : 'No moves yet';
  const name = h('span', { class: 'home-chapter-name', text: String(c.name || 'Untitled chapter') });
  name.title = name.textContent;

  return h('li', null,
    h('a', { class: 'home-chapter' + (c.enabled ? '' : ' home-chapter-off'),
      href: '#/train?chapter=' + encodeURIComponent(c.id) },
      h('span', { class: 'home-side home-side-' + (c.color === 'b' ? 'b' : 'w'), 'aria-hidden': 'true' },
        h('img', { src: `pieces/${c.color === 'b' ? 'b' : 'w'}K.svg`, alt: '', width: '28', height: '28' })),
      h('span', { class: 'home-chapter-body' },
        h('span', { class: 'home-chapter-top' }, name, badge),
        h('span', { class: 'progress', 'aria-hidden': 'true' }, h('i', { style: `width:${pct}%` })),
        h('span', { class: 'home-chapter-meta' },
          h('span', { text: meta }),
          h('span', { text: side }))),
      h('span', { class: 'home-chevron', 'aria-hidden': 'true' }, ico('next', 18))));
}

function chaptersCard(m) {
  const all = m.sum.chapters;
  const list = h('ul', { class: 'home-chapters' });
  const fold = all.length > CHAPTERS_SHOWN + 2;
  const rows = all.map(chapterRow);
  list.append(...(fold ? rows.slice(0, CHAPTERS_SHOWN) : rows));

  const card = h('section', { class: 'card home-chapters-card', 'aria-labelledby': 'home-chapters-h' },
    h('div', { class: 'home-card-head' },
      h('h2', { id: 'home-chapters-h', text: 'Chapters' }),
      h('a', { class: 'link small home-head-link', href: '#/repertoire', text: 'Edit repertoire' })),
    list);

  if (fold) {
    const more = h('button', { class: 'btn ghost block home-more', type: 'button', 'aria-expanded': 'false',
      text: `Show all ${all.length} chapters` });
    more.addEventListener('click', () => {
      list.append(...rows.slice(CHAPTERS_SHOWN));
      more.remove();
      const first = rows[CHAPTERS_SHOWN].querySelector('a');
      if (first) first.focus();
    });
    card.append(more);
  }
  return card;
}

// Best score per drill for the run length the user currently plays (vision.js keeps
// 30 s runs under "<id>" and 60 s runs under "<id>60"); falls back to the other length.
export function drillBest(vision, id) {
  const best = (vision && vision.best) || {};
  const plays = (vision && vision.plays) || {};
  const secs = vision && vision.seconds === 60 ? 60 : 30;
  const keyOf = (s) => (s === 60 ? id + '60' : id);
  const score = (s) => { const n = Number(best[keyOf(s)]); return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0; };
  for (const s of [secs, secs === 60 ? 30 : 60]) {
    if (score(s) > 0) return { score: score(s), seconds: s, played: true };
  }
  const played = Number(plays[keyOf(30)]) > 0 || Number(plays[keyOf(60)]) > 0;
  return { score: 0, seconds: secs, played };
}

function drillsCard(state) {
  const grid = h('ul', { class: 'home-drills' });
  for (const d of DRILLS) {
    const b = drillBest(state.vision, d.id);
    grid.append(h('li', null,
      h('a', { class: 'home-drill', href: '#/vision/' + d.id },
        h('img', { src: `art/drill-${d.id}.svg`, alt: '', width: '320', height: '200', loading: 'lazy' }),
        h('span', { class: 'home-drill-name', text: d.name }),
        b.score > 0
          ? h('span', { class: 'home-drill-best' }, ico('star', 14), 'Best ', h('b', { text: String(b.score) }),
            h('span', { class: 'home-drill-secs', text: `in ${b.seconds} s` }))
          : h('span', { class: 'home-drill-best home-drill-none', text: b.played ? 'No score yet' : 'Not played yet' }))));
  }
  return h('section', { class: 'card home-drills-card', 'aria-labelledby': 'home-drills-h' },
    h('div', { class: 'home-card-head' },
      h('h2', { id: 'home-drills-h', text: 'Board vision' }),
      h('a', { class: 'link small home-head-link', href: '#/vision', text: 'All drills' })),
    grid);
}

function build(state, now) {
  const m = homeModel(state, now);
  m.now = now;
  const page = h('div', { class: 'home' }, hero(m));
  if (m.mode === 'empty') {
    page.append(emptyCard());
    if (m.hasHistory) page.append(h('div', { class: 'home-grid home-grid-single' }, activityCard(m)));
  } else {
    page.append(h('div', { class: 'home-grid' },
      h('div', { class: 'home-col' }, statsRow(m), activityCard(m)),
      chaptersCard(m)));
  }
  page.append(drillsCard(state));
  return { page, signature: [dayKey(now), greeting(now), m.mode, m.sum.due, m.newToday].join('|') };
}

export default {
  id: 'home',
  title: 'Home',
  mount(root, ctx) {
    let signature = '';
    const render = () => {
      const built = build(ctx.state, ctx.now());
      signature = built.signature;
      root.replaceChildren(built.page);
    };
    render();

    // Coming back to an open tab (next morning, or after a relearn pause): refresh what is waiting.
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      if (build(ctx.state, ctx.now()).signature !== signature) render();
    };
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  },
};
