import './style.css';
import { loadEffects } from './data.js';
import { el, fill } from './dom.js';
import { postfxView } from './postfx-view.js';
import { modifierView } from './modifier-view.js';

const input = document.querySelector('#q');
const tabs = document.querySelector('#tabs');
const list = document.querySelector('#list');
const detail = document.querySelector('#detail');
const params = new URLSearchParams(location.search);

let kind = params.get('t') === 'modifier' ? 'modifier' : 'postfx';
let selected = params.get('n') ?? '';
input.value = params.get('q') ?? '';

function main(db) {
  const all = { postfx: db.postfx, modifier: [...db.modifiers.values()] };

  function save() {
    const p = new URLSearchParams();
    if (input.value) p.set('q', input.value);
    if (kind !== 'postfx') p.set('t', kind);
    if (selected) p.set('n', selected);
    history.replaceState(null, '', p.size ? `?${p}` : location.pathname);
  }

  function find(k, name) {
    return k === 'postfx' ? db.postfx.find((p) => p.name.toLowerCase() === name.toLowerCase()) : db.modifiers.get(name.toLowerCase());
  }

  function open(k, name) {
    if (!find(k, name)) return;
    if (k !== kind) { kind = k; input.value = ''; }
    selected = name;
    render();
  }

  function renderTabs() {
    fill(tabs,
      ...[['postfx', 'Screen effects'], ['modifier', 'Timecycle modifiers']].map(([k, label]) =>
        el('button', { class: k === kind ? 'on' : '', onclick: () => { kind = k; selected = ''; render(); } }, `${label} ${all[k].length.toLocaleString('en-US')}`)),
    );
  }

  function renderList() {
    const q = input.value.trim().toLowerCase();
    const rows = all[kind].filter((r) => !q || r.name.toLowerCase().includes(q));
    fill(list,
      ...rows.map((r) => el('button', {
        class: `item${r.name === selected ? ' on' : ''}`,
        onclick: () => { selected = r.name; render(); },
      }, el('span', {}, r.name), el('small', {}, kind === 'postfx' ? `${r.layers.length} layers` : `${Object.keys(r.vars).length}`))),
      rows.length ? null : el('p', { class: 'empty' }, 'No matches'),
    );
    list.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
  }

  function renderDetail() {
    const item = selected && find(kind, selected);
    document.body.classList.toggle('has-detail', !!item);
    if (!item) {
      fill(detail, el('p', { class: 'empty' }, kind === 'postfx' ? 'Pick a screen effect to see its layers and timing.' : 'Pick a timecycle modifier to see its parameters.'));
      return;
    }
    fill(detail,
      el('button', { class: 'back', onclick: () => { selected = ''; render(); } }, '← Back'),
      ...(kind === 'postfx' ? postfxView(item, open) : modifierView(item, open)),
    );
    detail.scrollTop = 0;
  }

  function render() {
    renderTabs();
    renderList();
    renderDetail();
    save();
  }

  input.addEventListener('input', () => { renderList(); save(); });
  render();
  input.focus();
}

loadEffects().then(main).catch((err) => {
  fill(detail, el('p', { class: 'empty' }, `Failed to load data: ${err.message}`));
});
