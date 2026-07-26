# Shards of the Force — Site Audit

Audit date: 2026-07-25

## Executive finding

The deployed site is a generated React single-page application without its source project in the working repository. The repository contains one 385 KB minified JavaScript bundle, one 26 KB stylesheet, a 612-byte HTML shell, a favicon, and a catch-all Vercel rewrite. The checked-in site cannot be reproduced or safely maintained from a clean checkout.

A source-level rebuild is required. The replacement uses a small, dependency-free Node static generator, checked-in optimized media, semantic multi-page HTML, and progressive JavaScript. This keeps Vercel/GitHub compatibility without inheriting the old bundle or introducing a large framework.

## Repository and deployment

- Repository: `https://github.com/theSphinx42/shardsoftheforce-tech.git`
- Branch at audit: `master`
- Starting commit: `1d79aa95080480f4f6cc7a8350a36f6205aade47`
- Local safety checkpoint: `checkpoint/pre-cinematic-rebuild-20260725`
- Working tree was clean before the rebuild.
- Live URL returned the same 612-byte HTML shell as the checkout.
- Existing Vercel behavior rewrites every path to `index.html`.
- There was no `package.json`, source directory, lockfile, or reproducible build in the working repository.

## Recovered implementation profile

Inspection of the compiled bundle and the older archived source project identified:

- React 18
- React Router
- Framer Motion
- Radix UI primitives
- Tailwind-style utility output
- A Vite-era build
- dormant Supabase/auth/admin/media-management code in the archived source tree

The deployed bundle also referenced externally hosted stock images, generated audio placeholders, video embeds, and third-party asset-hosting URLs. These are removed from the rebuild.

## Existing routes

- `/`
- `/story`
- `/characters`
- `/media`
- `/updates`

All routes were client-rendered from the same shell and depended on the old catch-all rewrite.

## Unsupported, obsolete, or unsafe public content

The following material was present in the HTML or compiled application and is removed:

- protected-franchise positioning and terminology
- a false “new chapter” franchise claim
- fabricated character biographies and relationships
- a conventional public Korrak profile
- an oversized, mascot-like Gozhi presentation
- fake character chat responses
- fake production dates and episode completion percentages
- invented cast announcements
- invented events, premieres, meet-and-greets, and reveals
- fake community posts, authors, like counts, and theories
- a nonfunctional mailing-list form
- placeholder social icons pointing to `#`
- unverified generated music files and track metadata
- stock Unsplash imagery
- obsolete character spellings and identities
- endgame spoilers presented as ordinary character copy

## Link audit

- `https://www.youtube.com/@theSphinx42` resolves to a real channel titled `theSphinx42` and may be preserved.
- The old TikTok URL was present in the bundle but could not be independently confirmed because the service returned an access-denied response. It remains omitted pending explicit approval or verification.
- Old footer social icons were dead `#` links and are removed.
- No trailer link is supported by the current authority set, so no trailer call-to-action is published.

## Accessibility findings

The old app included some keyboard-capable component primitives, but the delivered experience still had material issues:

- route content depended entirely on JavaScript
- navigation hash links did not match the routed pages
- social icon links had no meaningful destinations
- image meaning was frequently supplied by remote background art
- fake chat and newsletter controls suggested functionality that did not exist
- visual hierarchy relied heavily on repeated centered cards
- no coherent reduced-motion strategy could be confirmed from the minified delivery

## Performance findings

- A large application bundle was shipped for static promotional content.
- Multiple dormant component systems and third-party libraries were included.
- Remote images and audio placeholders prevented deterministic optimization and caching.
- Route-level metadata, canonical URLs, and static HTML were absent.
- The hero was not tied to a spoiler-reviewed manifest.

## Rebuild decision

The replacement architecture is:

- static HTML generated at build time
- one shared CSS file
- one small progressive-enhancement JavaScript file
- one early hero-loader script for deterministic weekly hero selection and preloading
- JSON data for transmissions and hero configuration
- a build-only curated asset manifest
- AVIF and WebP responsive images with JPEG fallbacks
- no database
- no client framework
- no third-party runtime dependency

This is a clean rewrite because the deployed repository has no source build to preserve. The valid Git remote, canonical URL, verified YouTube channel, favicon concept, and Vercel target are retained.
