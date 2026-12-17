const DATA_URL = import.meta.env.VITE_DATA_URL ?? 'https://cdn.airupt.dev/gtav/screen-effects/v1/';

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

export async function loadEffects() {
  const index = await fetchJson(`${DATA_URL}index.json?t=${Date.now()}`);
  const data = await fetchJson(DATA_URL + index.effects);
  const modifiers = new Map(data.modifiers.map((m) => [m.name.toLowerCase(), { ...m, kind: 'modifier', usedBy: [] }]));
  const postfx = data.postfx.map((p) => ({ ...p, kind: 'postfx' }));
  for (const p of postfx) {
    for (const name of new Set(p.layers.map((l) => l.modifier))) modifiers.get(name.toLowerCase())?.usedBy.push(p.name);
  }
  return { postfx, modifiers };
}
