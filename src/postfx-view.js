import { el, fmt } from './dom.js';

const MODE_LABEL = {
  ease_in_hold_ease_out: 'ease in · hold · ease out',
  in_hold_out: 'in · hold · out',
  ease_in: 'ease in',
  ease_out: 'ease out',
  ease_in_hold: 'ease in · hold',
  ease_out_hold: 'ease out · hold',
};

function timeline(layers) {
  const span = Math.max(1, ...layers.map((l) => l.delay + l.in + Math.min(l.hold, 20000) + l.out));
  const pct = (v) => `${(v / span) * 100}%`;
  return el('div', { class: 'timeline' },
    layers.map((l) => {
      const hold = Math.min(l.hold, 20000);
      return el('div', { class: `track${l.disabled ? ' off' : ''}` },
        el('span', { class: 'seg in', style: `left:${pct(l.delay)};width:${pct(l.in)}` }),
        el('span', { class: 'seg hold', style: `left:${pct(l.delay + l.in)};width:${pct(hold)}` }),
        el('span', { class: 'seg out', style: `left:${pct(l.delay + l.in + hold)};width:${pct(l.out)}` }),
      );
    }),
    el('div', { class: 'scale' }, el('span', {}, '0 ms'), el('span', {}, `${fmt(span)} ms${span >= 20000 ? '+' : ''}`)),
  );
}

export function postfxView(fx, open) {
  return [
    el('h1', {}, fx.name, el('span', { class: 'badge' }, 'AnimPostFX')),
    el('p', { class: 'muted' }, `${fx.layers.length} layers · priority ${fx.priority}`),
    fx.layers.length ? timeline(fx.layers) : null,
    el('table', {},
      el('thead', {}, el('tr', {}, ['Modifier', 'Mode', 'Delay', 'In', 'Hold', 'Out', 'Loop'].map((h) => el('th', {}, h)))),
      el('tbody', {}, fx.layers.map((l) => el('tr', { class: l.disabled ? 'off' : '' },
        el('td', {}, el('a', { href: '#', onclick: (e) => { e.preventDefault(); open('modifier', l.modifier); } }, l.modifier)),
        el('td', {}, MODE_LABEL[l.mode] ?? l.mode.replaceAll('_', ' ')),
        el('td', { class: 'num' }, fmt(l.delay)),
        el('td', { class: 'num' }, fmt(l.in)),
        el('td', { class: 'num' }, fmt(l.hold)),
        el('td', { class: 'num' }, fmt(l.out)),
        el('td', {}, l.loop.replaceAll('_', ' ')),
      ))),
    ),
    fx.blend ? el('div', { class: 'blend' },
      el('h2', {}, 'Layer blend'),
      el('p', {},
        el('a', { href: '#', onclick: (e) => { e.preventDefault(); open('modifier', fx.blend.a); } }, fx.blend.a),
        ' ↔ ',
        el('a', { href: '#', onclick: (e) => { e.preventDefault(); open('modifier', fx.blend.b); } }, fx.blend.b),
      ),
      el('p', { class: 'muted' }, `frequency ${fmt(fx.blend.frequency)} · frequency noise ${fmt(fx.blend.frequencyNoise)} · amplitude noise ${fmt(fx.blend.amplitudeNoise)} · bias ${fmt(fx.blend.bias)}${fx.blend.disabled ? ' · disabled' : ''}`),
    ) : null,
  ];
}
