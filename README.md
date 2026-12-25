# Woofer Plugins

The catalog and the site for [Woofer](https://github.com/kreatzzz/woofer)
plugins. The [public catalog](https://www.usewoofer.com/catalog) and the
standalone pages use the same registry. The standalone version is plain
HTML, CSS and JavaScript.

## Shape

    index.html      the landing page: the poster, a tour of the app, two plugins, downloads
    catalog.html    the catalog, rendered from registry.json
    guide.html      getting started, lyrics, plugins — one page
    registry.json   the catalog the site renders and the app's deep links trust
    plugins/<id>/   one folder per plugin: plugin.wasm + the manifest.json it was built from
    main.js         renders the cards from registry.json and draws the wave prints
    style.css       the app's design language: record colours, wave prints, Figtree
    assets/         the icon, self-hosted fonts with their licences, and app pictures

## registry.json

The whole catalog is one JSON file: an `api` version, an `updated` date,
and one entry per plugin. The app pins the digests, so `sha256`, `wasm`,
and `size` are never edited by hand after the fact.

| Field | What it is |
| --- | --- |
| `api` | the plugin ABI version the catalog targets; the host refuses anything newer |
| `updated` | the date of the last reviewed change, shown in the catalog footer |
| `id` | the plugin's identifier; the `woofer://install?plugin=<id>` deep link uses it |
| `name` | the display name on the card |
| `publisher` | who maintains it |
| `version` | the plugin's own version |
| `category` | the registry group for the plugin |
| `description` | the card copy — what it does, honestly |
| `capabilities` | the host capabilities it answers (for example `provider:translate`) |
| `domains` | every host the plugin may ask Woofer to fetch from, enforced by the host |
| `homepage` | where the readable source lives |
| `wasm` | the absolute HTTPS address of the module |
| `size` | the wasm's size in bytes, shown as KB |
| `sha256` | the digest of the exact committed wasm; re-verified by the app at install and on every launch |

Run `bash scripts/validate-catalog.sh` before a pull request. CI runs the same
checks against every entry, manifest, module size, and digest.

## Publishing a plugin

Fork, add `plugins/<your-id>/` (wasm, manifest, README) and a
`registry.json` entry, open a pull request. CI checks the schema, the
digest, the api version, and the declared domains; a human reads your
source link and your manifest before anything is listed. The whole flow,
checks, and what a reviewer looks for: [CONTRIBUTING.md](CONTRIBUTING.md).

## Building the website

For the standalone catalog, serve the repository root as static files with
clean URLs. Open `catalog.html` to browse the registry.

For the combined website, check out this repository beside `woofer`, then
run `npm ci` and `npm run build:site` inside `woofer/docs`. Set
`WOOFER_CATALOG_DIR` to this checkout’s absolute path to use another
location. The Linux build uses Bash, jq and GNU coreutils to verify the
registry and all modules before copying them to the output. The catalog
lives at `/catalog`, the author guide at `/plugins`, and the app reads
`/registry.json`. The catalog page and stylesheet need `assets/` served
beside them. The output directory is `woofer/docs/.vitepress/dist`.

## Authoring a plugin

A plugin is one `wasm32-unknown-unknown` module built with the
[`woofer-plugin-sdk`](https://github.com/kreatzzz/woofer/tree/main/plugins/sdk)
in the main repository: two pure functions — `plan` decides what to
fetch, `fulfil` reads what came back — and a manifest declaring the
domains it needs. The SDK wires the ABI and the offline test harness;
[`plugins/README.md`](https://github.com/kreatzzz/woofer/blob/main/plugins/README.md)
in the main repository is the handbook, and
[`docs/plugins.md`](https://github.com/kreatzzz/woofer/blob/main/docs/plugins.md)
is the design.
