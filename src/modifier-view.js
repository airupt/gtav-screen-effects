import { el, fmt } from './dom.js';

function group(name) {
  const i = name.indexOf('_');
  return i > 0 ? name.slice(0, i) : name;
}

function colorOf(vars, base) {
  const r = vars[`${base}_r`]?.[0];
  const g = vars[`${base}_g`]?.[0];
  const b = vars[`${base}_b`]?.[0];
  if (r === undefined || g === undefined || b === undefined) return null;
  const c = (v) => Math.round(Math.min(1, Math.max(0, v)) * 255);
  return `rgb(${c(r)}, ${c(g)}, ${c(b)})`;
}

export function modifierView(mod, open) {
  const groups = new Map();
  for (const [name, values] of Object.entries(mod.vars)) {
    const key = group(name);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push([name, values]);
  }
  return [
    el('h1', {}, mod.name, el('span', { class: 'badge mod' }, 'Timecycle modifier')),
    el('p', { class: 'muted' }, `${Object.keys(mod.vars).length} parameters · flags ${mod.flags} · ${mod.source}`),
    mod.usedBy.length ? el('p', { class: 'used' }, 'Used by ', mod.usedBy.map((n, i) => [i ? ', ' : '', el('a', { href: '#', onclick: (e) => { e.preventDefault(); open('postfx', n); } }, n)])) : null,
    [...groups].map(([key, rows]) => el('div', { class: 'group' },
      el('h2', {}, key),
      el('table', {}, el('thead', {}, el('tr', {}, el('th', {}, 'Parameter'), el('th', { class: 'num' }, 'Value 1'), el('th', { class: 'num' }, 'Value 2'))), el('tbody', {}, rows.map(([name, values]) => {
        const m = name.match(/^(.*)_[rgb]$/);
        const swatch = m ? colorOf(mod.vars, m[1]) : null;
        return el('tr', {},
          el('td', { class: 'param' }, swatch ? el('span', { class: 'swatch', style: `background:${swatch}` }) : null, name),
          values.map((v) => el('td', { class: 'num' }, fmt(v))),
        );
      }))),
    )),
  ];
}
