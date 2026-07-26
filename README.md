# Shards of the Force promotional site

A dependency-free static site for the original dark science-fantasy film *Shards of the Force*.

## Build

```bash
npm run build
npm run check
```

The production output is written to `dist/`.

## Local preview

```bash
npm run dev
```

The preview opens at `http://127.0.0.1:4173/`. Pass a different port directly to the server when needed:

```bash
node scripts/serve.mjs --port 4180
```

## Add or refresh media

Edit `scripts/asset-manifest.json`, then run:

```bash
npm run assets:process -- \
  --promo-root "/path/to/0A PROMO MATERIAL" \
  --hidef-root "/path/to/HD_gens_named"
```

The processor:

- reads source files without modifying them
- refuses forbidden spoiler paths and excluded HD lanes
- replaces only the generated `media/` directory with deterministic, content-addressed AVIF, WebP, and JPEG variants
- writes deployment-safe metadata to `src/data/generated-assets.json`
- never exposes source-machine paths in the built site

## Content updates

- production/news entries: `src/data/transmissions.json`
- weekly hero order and optional pin: `src/data/hero-config.json`
- canon and copy audit: `CONTENT_PROVENANCE.md`
- spoiler rules: `SPOILER_POLICY.md`

Set `pinnedHeroId` to a listed safe rotation ID to override the calendar-week selection. Set it back to `null` to resume deterministic weekly rotation.
