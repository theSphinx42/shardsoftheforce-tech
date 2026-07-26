# Shards of the Force — Asset Audit

Audit date: 2026-07-25

## Authority

The public curation follows:

1. `01 Shards Character Canon/Shards Character Canon.md`
2. `09 Old Shards Images/02b Shards Static Images/SOTF Animation Preproduction/SOTF_RESUME_AFTER_CRASH.md`
3. `02a Shards Static Images HiDef/SOTF_HD_COVERAGE_MATRIX.tsv`
4. `02a Shards Static Images HiDef/SOTF_HD_RENAME_MANIFEST.tsv`
5. `02a Shards Static Images HiDef/HD_gens_named/SOTF_HIDEF_FILE_INDEX.tsv`
6. the current 5.1 screenplay and current storyboard bible

The production still is the visual authority. A filename description is an editorial lookup aid, not permission to add or describe something absent from the image.

## Promo inventory

The promo directory contains 21 PNG files:

- 14 files in the normal promo folder
- 7 files in `Extra Promo SPOILERS`
- orientations: 11 portrait, 3 square, 7 landscape

### Normal promo folder

| Source file | Internal classification | Public decision |
| --- | --- | --- |
| `A03_S24_10_Zigg_Leaps_Onto_Tessa_ShoulderPROMO.png` | late-action ensemble; misleading filename/content match | reject from normal pages |
| `ChatGPT Image Jul 25, 2026, 04_32_02 PM (2).png` | Tessa campaign poster | selected |
| `ChatGPT Image Jul 25, 2026, 04_32_08 PM (8).png` | Arkenbane key art | selected |
| `ChatGPT Image Jul 25, 2026, 04_32_09 PM (9).png` | verified Tessa quote card | selected |
| `ChatGPT Image Jul 25, 2026, 04_43_15 PM (1).png` | Tessa character poster | selected |
| `ChatGPT Image Jul 25, 2026, 04_43_16 PM (2).png` | Zae’Bhen character poster | selected |
| `ChatGPT Image Jul 25, 2026, 04_43_17 PM (3).png` | Zigg character poster | selected |
| `ChatGPT Image Jul 25, 2026, 04_43_18 PM (4).png` | Vero Kaan character poster | selected |
| `ChatGPT Image Jul 25, 2026, 04_43_19 PM (5).png` | Arkenbane landscape signal art | selected |
| `ChatGPT Image Jul 25, 2026, 04_43_19 PM (6).png` | dual-character relationship poster | hold; too revealing for normal marketing |
| `ChatGPT Image Jul 25, 2026, 04_43_20 PM (7).png` | ensemble/endgame-coded campaign art | reject from normal pages |
| `ChatGPT Image Jul 25, 2026, 04_43_21 PM (8).png` | Tessa choice campaign poster | selected |
| `ChatGPT Image Jul 25, 2026, 04_43_21 PM (9).png` | eclipse / unseen-presence poster | selected |
| `ChatGPT Image Jul 25, 2026, 04_43_22 PM (10).png` | Vero/Tessa relic campaign card | selected |

### Forbidden spoiler folder

Every file below is tagged `forbidden`, has no public filename, and is excluded by the asset processor:

- `Extra Promo SPOILERS/ChatGPT Image Jul 25, 2026, 04_32_00 PM (1).png`
- `Extra Promo SPOILERS/ChatGPT Image Jul 25, 2026, 04_32_03 PM (3).png`
- `Extra Promo SPOILERS/ChatGPT Image Jul 25, 2026, 04_32_04 PM (4).png`
- `Extra Promo SPOILERS/ChatGPT Image Jul 25, 2026, 04_32_05 PM (5).png`
- `Extra Promo SPOILERS/ChatGPT Image Jul 25, 2026, 04_32_06 PM (6).png`
- `Extra Promo SPOILERS/ChatGPT Image Jul 25, 2026, 04_32_07 PM (7).png`
- `Extra Promo SPOILERS/ChatGPT Image Jul 25, 2026, 04_32_10 PM (10).png`

These include explicit late-state Korrak, the Armorer, Zae’Bhen allegiance framing, Vorrak’Rul presentation, and final-conflict material.

## HiDef still-library inventory

The HiDef library occupies approximately 2.70 GB including its emergency backup archive.

Physical holdings:

- 574 renamed production PNGs at 1672×941 in `HD_gens_named`
- 484 canonical primary stills
- 78 accepted EX/EXTENDED optional B-roll stills
- 6 exact duplicate holdings
- 2 rejected-composition holdings
- 4 HOLD continuity-drift alternates
- 26 PNG and 3 JPEG character-reference images
- 1 unsorted PNG
- 3 authoritative TSV indexes/manifests
- 1 emergency backup ZIP

The current coverage matrix reports 484/484 primary story shots as `LOCKED_HD`.

Public-candidate rules:

- `PRIMARY`: eligible after scene-level spoiler review
- `EX*`: eligible as optional B-roll after scene-level spoiler review
- `DUP*`: never selected
- `REJECT*`: never selected
- `HOLD`: never selected
- late-film primary or EX material: never selected for normal public pages

## Curated HiDef selection

The build-only manifest selects a restrained set from early story coverage:

- deep-space pursuit and descent
- Kyber Wards ruins, crash site, streets, and market detail
- Rose Quartz exterior and interior
- the failed disguise and Tessa reveal
- Tessa’s escape corridor
- stolen-ship EX B-roll
- black reflective water and fractured-shadow imagery
- the completed partial helmet on a workbench
- courier-ship exterior
- Zae’Bhen as a distant gantry silhouette and controlled character reveal
- Vero at the relic negotiation

The public gallery does not mirror the film chronologically and does not expose source filenames or story IDs.

## Processing policy

- Original source files are read-only.
- The processor accepts explicit source roots on the command line.
- `source_path` values in the build manifest are relative to named roots.
- Every selected asset declares `aspect`, `fit`, `position`, and `presentation`; the processor rejects missing or invalid presentation metadata.
- Deterministic public slugs include a short source-content hash, making immutable media caching safe when artwork changes.
- Selected images receive AVIF and WebP variants plus a JPEG fallback.
- Responsive widths are generated without upscaling.
- Portrait and landscape thumbnails are derived from the same selected master.
- No high-resolution PNG is delivered to routine pages.
- Forbidden, HOLD, DUP, REJECT, and unselected items are rejected before conversion.
