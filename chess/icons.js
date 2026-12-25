// Line icons for the chess trainer: one family on a 24x24 grid, 2 px round strokes,
// stroke = currentColor. Built with createElementNS only (strict CSP, no innerHTML).

const NS = 'http://www.w3.org/2000/svg';

const ring = (cx, cy, r) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

// Gear outline: eight trapezoid teeth around the centre.
function gear() {
  const p = (r, deg) => {
    const a = (deg * Math.PI) / 180;
    return `${(12 + r * Math.sin(a)).toFixed(2)} ${(12 - r * Math.cos(a)).toFixed(2)}`;
  };
  let d = '';
  for (let i = 0; i < 8; i++) {
    const a = i * 45;
    d += `${i ? 'L' : 'M'}${p(7, a - 14)}L${p(9.6, a - 8)}L${p(9.6, a + 8)}L${p(7, a + 14)}`;
  }
  return d + 'z';
}

// Each icon is a list of path data strings. A leading '!' means "filled shape".
const ICONS = {
  home: ['M3.5 11 12 3.5 20.5 11', 'M5.5 9.5V20h13V9.5', 'M10 20v-5.5h4V20'],
  train: [ring(12, 12, 9), ring(12, 12, 5), ring(12, 12, 1)],
  book: ['M12 6.5C10 5 7 4.5 3 4.5v13c4 0 7 .5 9 2 2-1.5 5-2 9-2v-13c-4 0-7 .5-9 2z', 'M12 6.5v13'],
  eye: ['M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z', ring(12, 12, 3)],
  gear: [gear(), ring(12, 12, 2.8)],
  flip: ['M7.5 20V4', 'M3.5 8l4-4 4 4', 'M16.5 4v16', 'M12.5 16l4 4 4-4'],
  play: ['M7.5 4.5v15l12-7.5z'],
  pause: ['M8.5 5v14', 'M15.5 5v14'],
  check: ['M4.5 12.5l5 5 10-11'],
  cross: ['M6 6l12 12', 'M18 6 6 18'],
  plus: ['M12 5v14', 'M5 12h14'],
  minus: ['M5 12h14'],
  trash: ['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13.5h10L18 7', 'M10 11v5.5', 'M14 11v5.5'],
  edit: ['M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19z', 'M13.5 7l3.5 3.5'],
  download: ['M12 4v11.5', 'M7 11l5 5 5-5', 'M4.5 20h15'],
  upload: ['M12 16V4.5', 'M7 9l5-5 5 5', 'M4.5 20h15'],
  first: ['M6 5v14', 'M18 6l-7 6 7 6'],
  prev: ['M15 5.5l-7 6.5 7 6.5'],
  next: ['M9 5.5l7 6.5-7 6.5'],
  last: ['M18 5v14', 'M6 6l7 6-7 6'],
  hint: ['M9.5 18h5', 'M10.5 21h3', 'M12 3a6 6 0 0 0-4 10.5c.8.8 1.2 1.5 1.3 2.5h5.4c.1-1 .5-1.7 1.3-2.5A6 6 0 0 0 12 3z'],
  skip: ['M5 5l9.5 7L5 19z', 'M19 5v14'],
  flame: ['M12 3c.5 3.5 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2 .8-3.5 2-4.5.2 1.5.8 2.5 2 3-.8-3-.5-6 1-9z'],
  clock: [ring(12, 12, 9), 'M12 7v5l3.5 2'],
  star: ['M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z'],
  info: [ring(12, 12, 9), 'M12 11v5.5', 'M12 7.7v.01'],
  more: [ring(5, 12, 0.6), ring(12, 12, 0.6), ring(19, 12, 0.6)],
  back: ['M19 12H5', 'M11 6l-6 6 6 6'],
  knight: ['M13.5 3l4 7.5 1 10.5h-13', 'M13.5 3 7 11l1.5 3 4.5-2L9 21', 'M12.6 9.1v.01'],
  board: [
    'M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
    '!M4.5 4.5H12V12H4.5z', '!M12 12h7.5v7.5H12z',
  ],
  warning: ['M12 4 2.5 20h19z', 'M12 10v4.5', 'M12 17.3v.01'],
};

export const ICON_NAMES = Object.keys(ICONS);

export function icon(name, opts) {
  if (typeof document === 'undefined') return null; // no DOM (Node): nothing to build
  const o = opts && typeof opts === 'object' ? opts : {};
  const n = Number(o.size);
  const size = Number.isFinite(n) && n > 0 ? n : 24;
  const key = typeof name === 'string' ? name : '';
  const svg = document.createElementNS(NS, 'svg');
  const set = (el, attrs) => { for (const k in attrs) el.setAttribute(k, attrs[k]); };
  set(svg, {
    viewBox: '0 0 24 24', width: size, height: size, fill: 'none',
    stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round',
    'stroke-linejoin': 'round', focusable: 'false',
    class: 'icon' + (/^[a-z-]+$/.test(key) ? ' icon-' + key : ''),
  });
  if (o.label != null && String(o.label) !== '') {
    set(svg, { role: 'img', 'aria-label': String(o.label) });
    const title = document.createElementNS(NS, 'title');
    title.textContent = String(o.label);
    svg.appendChild(title);
  } else {
    svg.setAttribute('aria-hidden', 'true');
  }
  const shapes = Object.prototype.hasOwnProperty.call(ICONS, key) ? ICONS[key] : [];
  for (const s of shapes) {
    const path = document.createElementNS(NS, 'path');
    if (s[0] === '!') set(path, { d: s.slice(1), fill: 'currentColor', stroke: 'none' });
    else path.setAttribute('d', s);
    svg.appendChild(path);
  }
  return svg;
}
