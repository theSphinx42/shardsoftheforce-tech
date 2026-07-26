# Shards of the Force — Site Rebuild Plan

## Outcome

Replace the unreproducible client-rendered bundle with a cinematic, spoiler-safe, data-driven static film site that builds from a clean checkout and deploys to Vercel without a database.

## Architecture

- dependency-free Node build scripts
- generated static routes
- shared semantic page shell and route-specific metadata
- progressive navigation, gallery, lightbox, motion, and hero rotation
- curated build-only asset manifest
- responsive AVIF/WebP/JPEG media
- JSON transmissions and manual hero override
- immutable caching for generated media

## Route plan

- `/` — hero, story introduction, characters, world, relic, quote, gallery preview, production status
- `/story/` — spoiler-safe synopsis and themes
- `/characters/` — safe character index
- `/characters/tessa-vess/`
- `/characters/zigg/`
- `/characters/vero-kaan/`
- `/characters/zae-bhen/`
- `/worlds/` — Kyber Wards, Rose Quartz, ruined outer worlds, ship interiors, Kath’Hadd shipyard
- `/archive/` — relics, signals, omens
- `/gallery/` — manifest-driven accessible gallery and lightbox
- `/transmissions/` — verified production updates only
- `/about/` — verified project positioning and credit

## Visual system

- near-black blue/charcoal foundation
- deep crimson interface accents
- violet restricted to reflections and unseen influence
- tarnished-silver title treatment
- editorial serif display typography with readable system sans-serif body copy
- asymmetrical section grids and large negative space
- thorn/shard rules, rain, grain, smoke, and restrained ember motion
- square corners and clipped image masks in place of repeated rounded cards

## Motion policy

- deterministic weekly hero image
- optional pinned hero ID in `src/data/hero-config.json`
- slow hero scale drift
- restrained rain and ember layers
- tiny shard rotations and occasional light sweep
- intersection-based reveals
- no scroll hijacking
- reduced-motion and small-screen simplification

## Validation gates

1. process only explicitly selected, nonspoiler assets
2. build all routes from a clean source tree
3. run internal route/file/link audit
4. scan deployment output for protected terminology, local paths, placeholders, and forbidden source names
5. start a local production server
6. exercise every route over HTTP
7. capture desktop and mobile screenshots with a headless browser
8. inspect layout, navigation, focus handling, gallery, and responsive behavior
9. report all remaining editorial decisions before any push or deployment
