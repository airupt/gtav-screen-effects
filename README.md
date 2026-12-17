# GTA V Screen Effects

Browse every GTA V AnimPostFX screen effect and timecycle modifier with all its parameters.

Site: https://gtav-screen-effects.airupt.dev

![Screen effects](docs/screenshot.png)

## Features

- 252 AnimPostFX screen effects. Each one shows its layers on a timeline (delay, ease in, hold, ease out), the animation and loop mode of every layer, and the layer blend.
- 1,087 timecycle modifiers with every parameter grouped by prefix (`light`, `postfx`, `sky`, …), a colour swatch for colour parameters, and the source pack.
- Links both ways: from an effect layer to its modifier, and from a modifier to every effect that uses it.
- Search by name. The tab, search and selection are kept in the URL.

## Data

The data is exported from a local GTA V install with [CodeWalker.Core](https://github.com/dexyfex/CodeWalker):

- screen effects from `animpostfx.ymt`
- timecycle modifiers from every `timecycle_mods_*.xml`, with later packs overriding earlier ones

The game stores effect names only as hashes. They are recovered by hashing the strings in the game scripts. Effects whose name is not used in any script show as a hash.

## Run

```sh
npm install
cp .env.example .env.local
npm run dev
```

`VITE_DATA_URL` points at the published data folder.

## Export and publish the data

Requires Windows, the .NET 11 SDK, [CodeWalker](https://github.com/dexyfex/CodeWalker) cloned next to this repo (`../CodeWalker`) and GTA V installed. Set `GTAV_DIR` if the game is not in the default Rockstar Launcher folder.

```sh
npm run export
node publish.mjs data stage gtav/screen-effects/v1/
node publish.mjs data stage gtav/screen-effects/v1/ go
```

`publish.mjs` writes every data file under a content-hashed name, plus an `index.json` that maps each name to its file. Without `go` it only reports what is new. With `go` it uploads the new files with a one-year immutable cache, then `index.json` last with a five-minute cache. R2 credentials come from `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` and `R2_BUCKET`.

## Deploy

```sh
npm run deploy
```

Builds the site and deploys it as a Cloudflare Worker with static assets.

## License

MIT
