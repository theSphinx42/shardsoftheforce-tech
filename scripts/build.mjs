import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync
} from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const projectDirectory = resolve(scriptDirectory, "..");
const outputDirectory = join(projectDirectory, "dist");
const canonicalOrigin = "https://shardsoftheforce-tech.vercel.app";

const assets = JSON.parse(readFileSync(join(projectDirectory, "src/data/generated-assets.json"), "utf8"));
const transmissions = JSON.parse(readFileSync(join(projectDirectory, "src/data/transmissions.json"), "utf8"));
const heroConfig = JSON.parse(readFileSync(join(projectDirectory, "src/data/hero-config.json"), "utf8"));
const assetsById = new Map(assets.map((asset) => [asset.id, asset]));
const assetVersion = createHash("sha256")
  .update(readFileSync(join(projectDirectory, "src/assets/styles.css")))
  .update(readFileSync(join(projectDirectory, "src/assets/app.js")))
  .update(JSON.stringify(heroConfig))
  .digest("hex")
  .slice(0, 12);
const allowedMediaAspects = new Set(["landscape", "portrait", "square"]);
const allowedMediaFits = new Set(["cover", "contain"]);
const allowedMediaPositions = new Set(["center", "top"]);

for (const item of assets) {
  if (!allowedMediaAspects.has(item.aspect)) throw new Error(`Invalid media aspect for ${item.id}`);
  if (!allowedMediaFits.has(item.fit)) throw new Error(`Invalid media fit for ${item.id}`);
  if (!allowedMediaPositions.has(item.position)) throw new Error(`Invalid media position for ${item.id}`);
  if (!item.presentation) throw new Error(`Missing media presentation for ${item.id}`);
}

function asset(id) {
  const value = assetsById.get(id);
  if (!value) throw new Error(`Unknown asset ID: ${id}`);
  return value;
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function srcset(items) {
  return items.map((item) => `${item.src} ${item.width}w`).join(", ");
}

function picture(assetValue, {
  className = "",
  loading = "lazy",
  sizes = "100vw",
  fetchpriority = "auto",
  caption = "",
  figureClass = ""
} = {}) {
  return `
    <figure
      class="media-frame ${escapeHtml(figureClass)}"
      data-media-aspect="${escapeHtml(assetValue.aspect)}"
      data-media-fit="${escapeHtml(assetValue.fit)}"
      data-media-position="${escapeHtml(assetValue.position)}"
      data-media-presentation="${escapeHtml(assetValue.presentation)}"
    >
      <picture>
        <source type="image/avif" srcset="${escapeHtml(srcset(assetValue.variants.avif))}" sizes="${escapeHtml(sizes)}">
        <source type="image/webp" srcset="${escapeHtml(srcset(assetValue.variants.webp))}" sizes="${escapeHtml(sizes)}">
        <img
          class="${escapeHtml(className)}"
          src="${escapeHtml(assetValue.fallback.src)}"
          width="${assetValue.width}"
          height="${assetValue.height}"
          alt="${escapeHtml(assetValue.alt_text)}"
          loading="${escapeHtml(loading)}"
          decoding="async"
          fetchpriority="${escapeHtml(fetchpriority)}"
        >
      </picture>
      ${caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : ""}
    </figure>`;
}

function mark() {
  return `
    <svg class="shard-mark" viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 5 44 22 38 57 32 49 26 57 20 22Z"></path>
      <path d="M32 15v34M20 31h24"></path>
      <circle cx="32" cy="31" r="5"></circle>
    </svg>`;
}

const navigation = [
  ["Story", "/story/"],
  ["Characters", "/characters/"],
  ["Worlds", "/worlds/"],
  ["Archive", "/archive/"],
  ["Gallery", "/gallery/"],
  ["Transmissions", "/transmissions/"],
  ["About", "/about/"]
];

function activeNavigation(pathname) {
  if (pathname.startsWith("/characters/")) return "/characters/";
  return pathname;
}

function navigationMarkup(pathname) {
  const active = activeNavigation(pathname);
  return navigation.map(([label, href]) => `
    <a href="${href}" ${active === href ? 'aria-current="page"' : ""}>${label}</a>`).join("");
}

function header(pathname) {
  return `
    <a class="skip-link" href="#main">Skip to the transmission</a>
    <header class="site-header" data-site-header>
      <a class="brand" href="/" aria-label="Shards of the Force, home">
        <span class="brand__shards">Shards</span>
        <span class="brand__of">of the</span>
        <span class="brand__force">Force</span>
      </a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="primary-navigation">
        <span class="nav-toggle__line"></span>
        <span class="nav-toggle__line"></span>
        <span class="nav-toggle__label">Menu</span>
      </button>
      <nav class="primary-nav" id="primary-navigation" aria-label="Primary">
        ${navigationMarkup(pathname)}
      </nav>
    </header>`;
}

function footer() {
  return `
    <footer class="site-footer">
      <div class="footer-ghost" aria-hidden="true"><i></i><i></i></div>
      <div class="footer-grid">
        <div>
          <p class="eyebrow">Independent production</p>
          <p class="footer-title">Shards of the Force</p>
          <p class="footer-copy">An original dark science-fantasy film by the Saphira Collective.</p>
        </div>
        <nav aria-label="Footer">
          <p class="footer-label">Archive index</p>
          <a href="/story/">Story</a>
          <a href="/characters/">Characters</a>
          <a href="/gallery/">Gallery</a>
        </nav>
        <div>
          <p class="footer-label">Verified channel</p>
          <a class="text-link" href="https://www.youtube.com/@theSphinx42" target="_blank" rel="noopener noreferrer">
            theSphinx42 on YouTube <span aria-hidden="true">↗</span>
          </a>
          <p class="footer-note">No release date has been announced.</p>
        </div>
      </div>
      <div class="footer-base">
        <span>Signal remains open.</span>
        <a href="#top">Return to top <span aria-hidden="true">↑</span></a>
      </div>
    </footer>`;
}

function pageIntro(kicker, title, copy, code) {
  return `
    <section class="page-intro" data-reveal>
      <div class="page-intro__code" aria-hidden="true">${escapeHtml(code)}</div>
      <p class="eyebrow">${escapeHtml(kicker)}</p>
      <h1>${escapeHtml(title)}</h1>
      <p class="page-intro__copy">${escapeHtml(copy)}</p>
      <div class="thorn-rule" aria-hidden="true"><i></i><span>◆</span><i></i></div>
    </section>`;
}

function sectionHeading(kicker, title, copy = "") {
  return `
    <div class="section-heading" data-reveal>
      <p class="eyebrow">${escapeHtml(kicker)}</p>
      <h2>${escapeHtml(title)}</h2>
      ${copy ? `<p>${escapeHtml(copy)}</p>` : ""}
    </div>`;
}

function buttonLink(label, href, kind = "primary") {
  return `<a class="button button--${kind}" href="${href}"><span>${escapeHtml(label)}</span><b aria-hidden="true">↗</b></a>`;
}

const characters = [
  {
    slug: "tessa-vess",
    name: "Tessa Vess",
    role: "Fugitive performer · hidden weapon",
    eyebrow: "Identity / inconclusive",
    description: "A practiced disguise fails in the worst possible room, exposing a woman whose reflexes remember a purpose she never chose.",
    long: [
      "Tessa Vess survives by controlling what the world is allowed to see. In the Rose Quartz, that control breaks. Beneath the projection is a fighter she does not recognize and a history she cannot yet name.",
      "Her public story is not the secret of what made her. It is the decision that follows: whether an assigned purpose has any claim over the person forced to carry it."
    ],
    quote: "I’m done running.",
    motif: "Rose · thorn · broken mirror",
    poster: "tessa-character-poster",
    secondary: "failed-disguise"
  },
  {
    slug: "zigg",
    name: "Zigg",
    role: "Young Nyxoth · quiet guardian",
    eyebrow: "Signal / living shadow",
    description: "A small midnight-blue predator with luminous bones, a crimson core, and the unnerving patience to see danger first.",
    long: [
      "Zigg is young, but never harmless. He watches from above the room, moves without warning, and chooses his loyalties without asking permission.",
      "His affection is quiet. His vigilance is not. The crimson light inside his ribcage makes him visible only when the dark decides to give him back."
    ],
    quote: "The quiet guardian sees first.",
    motif: "Crimson core · high places · silence",
    poster: "zigg-character-poster",
    secondary: "crystal-market"
  },
  {
    slug: "vero-kaan",
    name: "Vero Kaan",
    role: "Disciplined seeker · dangerous idealist",
    eyebrow: "Archive / the first seeker",
    description: "Composed, severe, and certain that purpose can impose order on a violent world, Vero enters the Wards looking for forbidden power.",
    long: [
      "Vero Kaan arrives with the bearing of the story’s central figure: an older warrior-mystic, controlled in every gesture, carrying the confidence of someone who believes meaning can still be recovered.",
      "The Kyber Wards do not reward confidence. They make relics of certainty and wait to see who notices."
    ],
    quote: "I’m not here for games. I was told you know the Kyber Wards.",
    motif: "Medallion · symmetry · false center",
    poster: "vero-character-poster",
    secondary: "vero-at-relic"
  },
  {
    slug: "zae-bhen",
    name: "Zae’Bhen",
    role: "Relentless hunter · disciplined threat",
    eyebrow: "Warning / closing distance",
    description: "Black-haired, red-skinned, and precise enough to make violence look inevitable. She follows the same disturbance Tessa is trying to escape.",
    long: [
      "Zae’Bhen is blade where Tessa is rose: severe mechanical armor, restrained crimson light, and no wasted movement.",
      "She arrives as recognition without explanation—dangerous, disciplined, and far too certain that the hunt belongs to her."
    ],
    quote: "I am your warning.",
    motif: "Blade · black rain · controlled fire",
    poster: "zaebhen-character-poster",
    secondary: "zaebhen-gantry"
  }
];

function characterCard(character) {
  const poster = asset(character.poster);
  return `
    <article class="character-card" data-reveal>
      <a class="character-card__image" href="/characters/${character.slug}/" aria-label="Open ${escapeHtml(character.name)} profile">
        ${picture(poster, {
          sizes: "(max-width: 720px) 86vw, (max-width: 1100px) 44vw, 24vw",
          figureClass: "media-frame--portrait"
        })}
      </a>
      <div class="character-card__body">
        <p class="archive-label">${escapeHtml(character.eyebrow)}</p>
        <h3><a href="/characters/${character.slug}/">${escapeHtml(character.name)}</a></h3>
        <p>${escapeHtml(character.description)}</p>
        <a class="line-link" href="/characters/${character.slug}/">Open dossier <span aria-hidden="true">→</span></a>
      </div>
    </article>`;
}

function galleryCategory(assetValue) {
  if (assetValue.category === "character") return "characters";
  if (["environment", "vehicle", "extended-broll"].includes(assetValue.category)) return "worlds";
  if (["relic", "signal"].includes(assetValue.category)) return "relics";
  if (assetValue.category === "omen") return "omens";
  if (assetValue.category.includes("poster") || assetValue.category.includes("card") || assetValue.category === "quote-card") return "posters";
  return "stills";
}

function galleryItem(assetValue, index) {
  const category = galleryCategory(assetValue);
  return `
    <figure
      class="gallery-item gallery-item--${escapeHtml(assetValue.aspect)}"
      data-gallery-item
      data-category="${escapeHtml(category)}"
      data-media-aspect="${escapeHtml(assetValue.aspect)}"
      data-media-fit="${escapeHtml(assetValue.fit)}"
      data-media-presentation="${escapeHtml(assetValue.presentation)}"
      data-reveal
    >
      <button
        type="button"
        class="gallery-item__button"
        data-lightbox-open
        data-gallery-index="${index}"
        data-image="${escapeHtml(assetValue.fallback.src)}"
        data-alt="${escapeHtml(assetValue.alt_text)}"
        data-title="${escapeHtml(assetValue.title)}"
        data-width="${assetValue.width}"
        data-height="${assetValue.height}"
        aria-label="Open ${escapeHtml(assetValue.title)} in image viewer"
      >
        ${picture(assetValue, {
          sizes: "(max-width: 620px) 92vw, (max-width: 1000px) 47vw, 31vw",
          figureClass: "media-frame--ratio-aware"
        })}
        <span class="gallery-item__wash"></span>
        <span class="gallery-item__meta">
          <small>${escapeHtml(category)}${assetValue.EX_or_extended ? " · extended" : ""}</small>
          <strong>${escapeHtml(assetValue.title)}</strong>
        </span>
      </button>
    </figure>`;
}

function lightbox() {
  return `
    <dialog class="lightbox" id="gallery-lightbox" aria-labelledby="lightbox-title">
      <div class="lightbox__bar">
        <p><span class="archive-label">Archive viewer</span><strong id="lightbox-title"></strong></p>
        <button class="icon-button" type="button" data-lightbox-close aria-label="Close image viewer">×</button>
      </div>
      <div class="lightbox__stage">
        <button class="lightbox__nav lightbox__nav--prev" type="button" data-lightbox-prev aria-label="Previous image">←</button>
        <img src="" alt="" width="1600" height="900" data-lightbox-image>
        <button class="lightbox__nav lightbox__nav--next" type="button" data-lightbox-next aria-label="Next image">→</button>
      </div>
      <p class="lightbox__caption" data-lightbox-caption></p>
    </dialog>`;
}

function homePage() {
  const blackMirror = asset("black-mirror-water");
  const wards = asset("kyber-wards-overlook");
  const relic = asset("arkenbane-awakening");
  const quote = asset("tessa-choice-quote");
  const previewIds = [
    "tessa-defiance-poster",
    "rose-quartz-interior",
    "zigg-character-poster",
    "courier-ship",
    "eclipse-omen",
    "zaebhen-gantry"
  ];

  return `
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero__media" id="weekly-hero" aria-hidden="true"></div>
      <noscript>${picture(asset("wards-descent"), { loading: "eager", sizes: "100vw", figureClass: "hero__noscript" })}</noscript>
      <div class="hero__rain" aria-hidden="true"></div>
      <div class="hero__embers" aria-hidden="true"></div>
      <div class="hero__scrim" aria-hidden="true"></div>
      <div class="hero__content">
        <p class="eyebrow">An original dark science-fantasy film</p>
        <h1 id="hero-title"><span>Shards</span><small>of the</small><span>Force</span></h1>
        <p class="hero__line">“I decide what I become.”</p>
        <div class="hero__actions">
          ${buttonLink("Enter the Kyber Wards", "/worlds/#kyber-wards")}
          ${buttonLink("Meet the characters", "/characters/", "quiet")}
          ${buttonLink("View the gallery", "/gallery/", "quiet")}
        </div>
      </div>
      <div class="hero__index">
        <span>Weekly archive image</span>
        <strong data-hero-label>Signal loading</strong>
      </div>
      <a class="hero__scroll" href="#story-signal"><span>Descend</span><i aria-hidden="true"></i></a>
    </section>

    <section class="editorial-split section" id="story-signal">
      <div class="editorial-split__copy" data-reveal>
        <p class="eyebrow">Transmission 01 / Identity</p>
        <h2>A disguise fails.<br>A purpose wakes.</h2>
        <p class="lede">In the rain-soaked Kyber Wards, Tessa Vess survives behind a projected identity. When that projection tears apart, the room sees a stranger—and Tessa discovers that her body remembers a violence her mind does not.</p>
        <p>The search for a relic has drawn seekers, hunters, and a distant darkness toward the same point. What they find there is not an answer. It is a choice.</p>
        ${buttonLink("Read the spoiler-safe story", "/story/", "text")}
      </div>
      <div class="editorial-split__media" data-reveal>
        ${picture(blackMirror, {
          sizes: "(max-width: 860px) 100vw, 58vw",
          figureClass: "media-frame--cinematic"
        })}
        <span class="vertical-note" aria-hidden="true">REFLECTION / NO SOURCE</span>
      </div>
    </section>

    <section class="section section--characters">
      ${sectionHeading("Archive 02 / Persons of interest", "Four signals. No clean answers.", "The public record contains only what can be known before the final door opens.")}
      <div class="character-grid">
        ${characters.map(characterCard).join("")}
      </div>
      <div class="section-action" data-reveal>${buttonLink("Open all character files", "/characters/", "quiet")}</div>
    </section>

    <section class="world-feature section section--edge" id="kyber-wards">
      <div class="world-feature__image" data-reveal>
        ${picture(wards, { sizes: "100vw", figureClass: "media-frame--bleed" })}
      </div>
      <div class="world-feature__copy" data-reveal>
        <p class="eyebrow">World file / Kyber Wards</p>
        <h2>A city that learned to live after the lights went wrong.</h2>
        <p>Ruined towers, scavenged crystal infrastructure, flooded alleys, and markets built inside the remains of older failures. The Wards do not welcome visitors. They absorb them.</p>
        <dl class="signal-stats">
          <div><dt>Condition</dt><dd>Unstable</dd></div>
          <div><dt>Weather</dt><dd>Rain / ash</dd></div>
          <div><dt>Signal</dt><dd>Listening</dd></div>
        </dl>
        ${buttonLink("Explore the worlds", "/worlds/", "text")}
      </div>
    </section>

    <section class="relic-feature section">
      <div class="relic-feature__copy" data-reveal>
        <p class="eyebrow">Relic / origin unknown</p>
        <h2>The Arkenbane</h2>
        <p class="lede">A massive asymmetrical polearm built around a fractured crimson core. Ancient. Unstable. Less manufactured than imprisoned.</p>
        <p>The public record does not explain why so many paths bend toward it—only that every person who seeks it enters the same dangerous question.</p>
        ${buttonLink("Open relic archive", "/archive/", "quiet")}
      </div>
      <div class="relic-feature__image" data-reveal>
        ${picture(relic, {
          sizes: "(max-width: 760px) 92vw, 45vw",
          figureClass: "media-frame--relic"
        })}
        <div class="scan-lines" aria-hidden="true"></div>
      </div>
    </section>

    <section class="quote-feature section">
      <div class="quote-feature__image" data-reveal>
        ${picture(quote, {
          sizes: "(max-width: 780px) 90vw, 46vw",
          figureClass: "media-frame--square"
        })}
      </div>
      <blockquote data-reveal>
        ${mark()}
        <p>“You are who you choose.”</p>
        <footer>— The Armorer</footer>
      </blockquote>
    </section>

    <section class="section gallery-preview">
      ${sectionHeading("Selected images / no spoilers", "Fragments from the archive")}
      <div class="gallery-preview__grid">
        ${previewIds.map((id, index) => {
          const item = asset(id);
          return `<a class="preview-tile preview-tile--${item.orientation}" href="/gallery/" data-reveal data-reveal-step="${index}">
            ${picture(item, {
              sizes: "(max-width: 680px) 88vw, (max-width: 1100px) 46vw, 30vw",
              figureClass: `media-frame--${item.orientation}`
            })}
            <span>${escapeHtml(item.title)}</span>
          </a>`;
        }).join("")}
      </div>
      <div class="section-action" data-reveal>${buttonLink("Enter the full gallery", "/gallery/")}</div>
    </section>

    <section class="status-band">
      <div data-reveal>
        <p class="eyebrow">Current production signal</p>
        <h2>Visual coverage locked.</h2>
      </div>
      <p data-reveal>All 484 primary storyboard shots now have chronological high-definition still coverage. The 78 accepted extended lanes remain catalogued as optional B-roll.</p>
      <a href="/transmissions/">Read transmission <span aria-hidden="true">→</span></a>
    </section>`;
}

function storyPage() {
  return `
    ${pageIntro("Story / public transmission", "What survives when purpose is manufactured?", "A spoiler-safe introduction to Tessa Vess, the Kyber Wards, and the forces converging around an ancient relic.", "STORY_01")}
    <section class="story-opening section">
      <div data-reveal>
        ${picture(asset("failed-disguise"), {
          loading: "eager",
          fetchpriority: "high",
          sizes: "(max-width: 850px) 100vw, 58vw",
          figureClass: "media-frame--cinematic"
        })}
      </div>
      <div class="story-opening__copy" data-reveal>
        <p class="eyebrow">The false skin</p>
        <h2>The world meets Tessa at the moment she can no longer hide.</h2>
        <p class="lede">A projected identity lets Tessa move through the Rose Quartz unseen. Then a violent deal collapses, the projection fails, and unfamiliar instincts take over.</p>
        <p>She escapes the Wards carrying questions she never asked for. A relic is calling. A disciplined seeker has already arrived. A hunter is closing the distance. Somewhere beyond the mirror, a presence has begun to notice her.</p>
      </div>
    </section>

    <section class="themes section">
      ${sectionHeading("Thematic archive", "The wound is not the identity")}
      <div class="theme-list">
        <article data-reveal><span>01</span><h3>Identity</h3><p>What remains when the disguise fails—and when every surviving record insists you belong to someone else?</p></article>
        <article data-reveal><span>02</span><h3>Choice</h3><p>Being built for a purpose does not make that purpose a destiny.</p></article>
        <article data-reveal><span>03</span><h3>Memory</h3><p>The body remembers. Mirrors lie. Archives can be weapons.</p></article>
        <article data-reveal><span>04</span><h3>Power</h3><p>Power is never neutral, but neither is the hand that tries to name it.</p></article>
        <article data-reveal><span>05</span><h3>Survival</h3><p>Escape is not freedom. It is the distance required to make the next decision.</p></article>
      </div>
    </section>

    <section class="mirror-spread section section--edge">
      <div class="mirror-spread__copy" data-reveal>
        <p class="eyebrow">Signal / impossible reflection</p>
        <h2>Something is wrong with the dark.</h2>
        <p>A black eclipse. Floating glass. Architecture leaning toward an absence. No face. No name in the public record. Only the sense that the world has begun to think back.</p>
      </div>
      <div data-reveal>${picture(asset("fractured-shadow"), { sizes: "100vw", figureClass: "media-frame--bleed" })}</div>
    </section>

    <section class="quote-line section">
      <p class="eyebrow">Verified line / Act III</p>
      <blockquote>“You are who you choose.”</blockquote>
      <p>The story’s central question is not what Tessa was made to be. It is what she decides to become.</p>
      ${buttonLink("Meet Tessa Vess", "/characters/tessa-vess/", "quiet")}
    </section>`;
}

function charactersPage() {
  return `
    ${pageIntro("Persons of interest", "Everyone entered the Wards looking for something.", "Four spoiler-safe dossiers. No conventional villain index. No endgame biographies.", "ARCHIVE_02")}
    <section class="section">
      <div class="character-grid character-grid--index">
        ${characters.map(characterCard).join("")}
      </div>
    </section>
    <section class="redacted-note section">
      <p class="archive-label">Public file boundary</p>
      <h2>Some names remain redacted.</h2>
      <p>The archive records a distant pursuer only as a red reflection, a damaged crest, and the shape left when someone should have stayed down. No biography is available.</p>
    </section>`;
}

function characterPage(character) {
  const poster = asset(character.poster);
  const secondary = asset(character.secondary);
  return `
    <section class="character-hero">
      <div class="character-hero__poster">
        ${picture(poster, {
          loading: "eager",
          fetchpriority: "high",
          sizes: "(max-width: 780px) 100vw, 47vw",
          figureClass: "media-frame--portrait"
        })}
      </div>
      <div class="character-hero__copy" data-reveal>
        <p class="eyebrow">${escapeHtml(character.eyebrow)}</p>
        <h1>${escapeHtml(character.name)}</h1>
        <p class="character-role">${escapeHtml(character.role)}</p>
        <p class="lede">${escapeHtml(character.description)}</p>
        <blockquote>“${escapeHtml(character.quote)}”</blockquote>
        <dl class="dossier-meta">
          <div><dt>Status</dt><dd>Signal active</dd></div>
          <div><dt>Motif</dt><dd>${escapeHtml(character.motif)}</dd></div>
          <div><dt>Disclosure</dt><dd>Spoiler-safe</dd></div>
        </dl>
      </div>
    </section>
    <section class="profile-body section">
      <div class="profile-body__copy">
        ${character.long.map((paragraph) => `<p data-reveal>${escapeHtml(paragraph)}</p>`).join("")}
        ${buttonLink("Return to all characters", "/characters/", "text")}
      </div>
      <div data-reveal>
        ${picture(secondary, {
          sizes: "(max-width: 860px) 100vw, 46vw",
          figureClass: `media-frame--${secondary.orientation}`
        })}
        <p class="image-notation">${escapeHtml(secondary.title)} / public archive</p>
      </div>
    </section>`;
}

const worlds = [
  {
    id: "kyber-wards",
    code: "WORLD_01",
    title: "Kyber Wards",
    assetId: "kyber-wards-overlook",
    copy: "A rain-black industrial sprawl running on repurposed crystal infrastructure. Markets glow inside ruined towers. Water turns every light into a broken reflection. The city does not sleep; it listens.",
    details: ["Ruined towers", "Flooded alleys", "Unstable grid"]
  },
  {
    id: "rose-quartz",
    code: "LOCATION_02",
    title: "Rose Quartz",
    assetId: "rose-quartz-interior",
    copy: "Once opulent, now cracked but defiant: an underworld cantina of red glass, smoke, suspended light, and deals engineered to become traps.",
    details: ["Cantina", "Performance floor", "Restricted exits"]
  },
  {
    id: "crash-zone",
    code: "LOCATION_03",
    title: "The crash zone",
    assetId: "ship-wreck",
    copy: "Beyond the densest streets, the Wards give way to black mud, broken ground, and distant towers. A damaged ship rests here just long enough to change owners.",
    details: ["Outer district", "Storm exposure", "Hull unstable"]
  },
  {
    id: "ship-interiors",
    code: "VESSEL_04",
    title: "The stolen ship",
    assetId: "tessa-corridor",
    copy: "Low corridors, mismatched repairs, cold utility light, and a workbench crowded with salvaged parts. Nothing matches. Everything still works—barely.",
    details: ["Battered interior", "Repair bays", "Unknown archives"]
  },
  {
    id: "kath-hadd",
    code: "LOCATION_05",
    title: "Kath’Hadd shipyard",
    assetId: "courier-ship",
    copy: "A polluted salvage moon built upward in cranes, suspended platforms, furnaces, rain, and predatory commerce. A sleek courier ship waits under crimson light.",
    details: ["Industrial chasm", "Courier berth", "Signal loss"]
  }
];

function worldsPage() {
  return `
    ${pageIntro("World files / early signal", "The places remember what happened to them.", "Confirmed early-film locations presented as atmospheric dossiers, without late-purpose disclosure.", "WORLDS_03")}
    <section class="world-dossiers section">
      ${worlds.map((world, index) => {
        const worldAsset = asset(world.assetId);
        return `<article class="world-dossier ${index % 2 ? "world-dossier--reverse" : ""}" id="${world.id}">
          <div class="world-dossier__image" data-reveal>
            ${picture(worldAsset, {
              loading: index === 0 ? "eager" : "lazy",
              fetchpriority: index === 0 ? "high" : "auto",
              sizes: "(max-width: 900px) 100vw, 61vw",
              figureClass: "media-frame--cinematic"
            })}
          </div>
          <div class="world-dossier__copy" data-reveal>
            <p class="eyebrow">${escapeHtml(world.code)}</p>
            <h2>${escapeHtml(world.title)}</h2>
            <p>${escapeHtml(world.copy)}</p>
            <ul>${world.details.map((detail) => `<li>${escapeHtml(detail)}</li>`).join("")}</ul>
          </div>
        </article>`;
      }).join("")}
    </section>`;
}

const archiveEntries = [
  {
    label: "Relic / origin unknown",
    title: "Arkenbane",
    assetId: "arkenbane-signal",
    copy: "An ancient fractured soulforge built around a crimson crystal core. Heavy, asymmetrical, and visibly unstable. It is never just a weapon."
  },
  {
    label: "Archive / living core",
    title: "Zigg’s crimson light",
    assetId: "zigg-character-poster",
    copy: "A bright crystalline core rests inside the young Nyxoth’s luminous rib structure. Its origin is not part of the public record."
  },
  {
    label: "Archive / attribution pending",
    title: "The seeker’s medallion",
    assetId: "vero-character-poster",
    copy: "Visible in approved Vero campaign art. Its function and provenance are not yet confirmed for public release."
  },
  {
    label: "Omen / no source",
    title: "The black eclipse",
    assetId: "eclipse-omen",
    copy: "Incorrect reflections. Floating glass. Violet fractures. The sense of architecture leaning toward a thought too large to enter the frame."
  },
  {
    label: "Signal / identity inconclusive",
    title: "Failed disguise projector",
    assetId: "failed-disguise",
    copy: "A wrist-linked projection once hid Tessa in plain sight. When the image fails, it exposes more than her face."
  },
  {
    label: "Vessel / courier class",
    title: "Courier ship",
    assetId: "courier-ship",
    copy: "A sleek black craft with crimson underlighting and a predatory profile, encountered at the Kath’Hadd shipyard."
  },
  {
    label: "Archive / voice field-unit",
    title: "Partial helmet",
    assetId: "partial-helmet",
    copy: "A battered shell, an internal display, crude side controls, and deliberate space for two enormous ears. User identity withheld."
  }
];

function archivePage() {
  return `
    ${pageIntro("Relics / signals / omens", "Objects keep better secrets than people.", "An editorial archive of confirmed artifacts, damaged signals, and things that should not appear in reflections.", "ARCHIVE_04")}
    <section class="archive-grid section" id="archive-media">
      ${archiveEntries.map((entry, index) => {
        const itemAsset = asset(entry.assetId);
        return `<article
          class="archive-card archive-card--${escapeHtml(itemAsset.aspect)}"
          data-media-aspect="${escapeHtml(itemAsset.aspect)}"
          data-media-presentation="${escapeHtml(itemAsset.presentation)}"
          data-reveal
          data-reveal-step="${index}"
        >
          ${picture(itemAsset, {
            sizes: "(max-width: 700px) 90vw, (max-width: 1100px) 46vw, 31vw",
            figureClass: "media-frame--ratio-aware"
          })}
          <div class="archive-card__body">
            <p class="archive-label">${escapeHtml(entry.label)}</p>
            <h2>${escapeHtml(entry.title)}</h2>
            <p>${escapeHtml(entry.copy)}</p>
          </div>
        </article>`;
      }).join("")}
    </section>`;
}

function galleryPage() {
  const galleryAssets = assets.filter((item) => item.gallery_candidate);
  const filters = ["all", "characters", "worlds", "relics", "omens", "posters", "stills"];
  return `
    ${pageIntro("Gallery / public fragments", "Thirty images. No forbidden doors.", "Promo posters, character art, environments, relics, early-film stills, and accepted extended B-roll.", "GALLERY_05")}
    <section class="gallery-shell section">
      <div class="gallery-filters" role="group" aria-label="Filter gallery">
        ${filters.map((filter, index) => `<button type="button" data-gallery-filter="${filter}" aria-pressed="${index === 0 ? "true" : "false"}">${filter}</button>`).join("")}
      </div>
      <p class="gallery-status" role="status" aria-live="polite"><span data-gallery-count>${galleryAssets.length}</span> fragments visible</p>
      <div class="gallery-grid" id="gallery-media">
        ${galleryAssets.map(galleryItem).join("")}
      </div>
    </section>
    ${lightbox()}`;
}

function transmissionsPage() {
  return `
    ${pageIntro("Transmissions / verified only", "One real update is worth more than a wall of invented news.", "Production notes appear here only when the current authority set supports them.", "SIGNAL_06")}
    <section class="transmission-list section">
      ${transmissions.map((entry) => {
        const entryAsset = asset(entry.assetId);
        return `<article class="transmission" id="${escapeHtml(entry.slug)}">
          <div class="transmission__image" data-reveal>${picture(entryAsset, {
            loading: "eager",
            fetchpriority: "high",
            sizes: "(max-width: 850px) 100vw, 54vw",
            figureClass: "media-frame--cinematic"
          })}</div>
          <div class="transmission__body" data-reveal>
            <p class="eyebrow">${escapeHtml(entry.category)} / ${escapeHtml(entry.displayDate)}</p>
            <h2>${escapeHtml(entry.title)}</h2>
            <p class="lede">${escapeHtml(entry.summary)}</p>
            <p>${escapeHtml(entry.body)}</p>
            <dl class="signal-stats">
              <div><dt>Primary stills</dt><dd>484 locked</dd></div>
              <div><dt>Extended lanes</dt><dd>78 accepted</dd></div>
              <div><dt>Release date</dt><dd>Not announced</dd></div>
            </dl>
          </div>
        </article>`;
      }).join("")}
    </section>
    <section class="empty-signal section" data-reveal>
      <p class="archive-label">End of verified feed</p>
      <h2>No filler transmissions.</h2>
      <p>Future promo drops, image releases, trailer announcements, and music news will appear only when they are real.</p>
    </section>`;
}

function aboutPage() {
  return `
    ${pageIntro("About / production", "An original world, built independently.", "The verified production record—without fake credits, release promises, or technology spectacle.", "ABOUT_07")}
    <section class="about-lead section">
      <div class="about-lead__copy" data-reveal>
        <p class="eyebrow">A film by the Saphira Collective</p>
        <h2>Shards of the Force is an original independent cinematic work.</h2>
        <p class="lede">Its story follows Tessa Vess through a dark science-fantasy world of damaged identities, living relics, industrial ruins, and choices that refuse the purpose assigned to them.</p>
        <p>The production is built from an original feature screenplay, a complete 30-sheet visual storyboard, locked character canon, and a chronological high-definition still package now moving through animation preparation.</p>
      </div>
      <div data-reveal>${picture(asset("arkenbane-signal"), {
        loading: "eager",
        fetchpriority: "high",
        sizes: "(max-width: 860px) 100vw, 52vw",
        figureClass: "media-frame--cinematic"
      })}</div>
    </section>
    <section class="production-principles section">
      ${sectionHeading("Production principles", "Originality first. Mystery intact.")}
      <div class="principle-grid">
        <article data-reveal><span>01</span><h3>Original screenplay</h3><p>The current 5.1 screenplay is the narrative authority, with Character Canon overriding visual conflicts.</p></article>
        <article data-reveal><span>02</span><h3>Independent production</h3><p>No invented studio, cast, award, review, or release claim is part of the public record.</p></article>
        <article data-reveal><span>03</span><h3>Visual development</h3><p>Character, environment, relic, and vehicle continuity are tracked across a complete storyboard skeleton.</p></article>
        <article data-reveal><span>04</span><h3>Animation in preparation</h3><p>The HiDef still rebuild is complete. Animation testing is paused for the next controlled validation pass.</p></article>
      </div>
    </section>
    <section class="credit-line section">
      ${mark()}
      <p class="eyebrow">Verified production credit</p>
      <h2>Saphira Collective</h2>
      <p>Additional public credits will be added only when the current production documents support them.</p>
      <a class="text-link" href="https://www.youtube.com/@theSphinx42" target="_blank" rel="noopener noreferrer">Visit the verified creator channel <span aria-hidden="true">↗</span></a>
    </section>`;
}

function pageShell({
  pathname,
  title,
  description,
  body,
  ogAssetId = "arkenbane-signal",
  bodyClass = ""
}) {
  const canonicalUrl = `${canonicalOrigin}${pathname}`;
  const ogAsset = asset(ogAssetId);
  const fullTitle = title === "Shards of the Force" ? title : `${title} — Shards of the Force`;
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Movie",
    name: "Shards of the Force",
    description: "An original dark science-fantasy film about identity, choice, memory, and survival.",
    genre: ["Science fantasy", "Dark fantasy"],
    creator: {
      "@type": "Organization",
      name: "Saphira Collective"
    },
    url: canonicalOrigin
  };
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#05070b">
    <meta name="color-scheme" content="dark">
    <title>${escapeHtml(fullTitle)}</title>
    <meta name="description" content="${escapeHtml(description)}">
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
    <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
    <link rel="apple-touch-icon" href="/assets/icon-192.png">
    <link rel="manifest" href="/site.webmanifest">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Shards of the Force">
    <meta property="og:title" content="${escapeHtml(fullTitle)}">
    <meta property="og:description" content="${escapeHtml(description)}">
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}">
    <meta property="og:image" content="${canonicalOrigin}${escapeHtml(ogAsset.fallback.src)}">
    <meta property="og:image:alt" content="${escapeHtml(ogAsset.alt_text)}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${escapeHtml(fullTitle)}">
    <meta name="twitter:description" content="${escapeHtml(description)}">
    <meta name="twitter:image" content="${canonicalOrigin}${escapeHtml(ogAsset.fallback.src)}">
    <link rel="stylesheet" href="/assets/styles.css?v=${assetVersion}">
    ${pathname === "/" ? `<script src="/assets/hero-loader.js?v=${assetVersion}"></script>` : ""}
    <script type="application/ld+json">${JSON.stringify(structuredData).replaceAll("<", "\\u003c")}</script>
    <script src="/assets/app.js?v=${assetVersion}" defer></script>
  </head>
  <body class="${escapeHtml(bodyClass)}" id="top">
    ${header(pathname)}
    <main id="main">${body}</main>
    ${footer()}
  </body>
</html>`;
}

function notFoundPage() {
  return `
    <section class="not-found">
      <p class="eyebrow">Signal lost / 404</p>
      <h1>This fragment does not exist.</h1>
      <p>The archive may have moved, or the reflection may be wrong.</p>
      ${buttonLink("Return to the Wards", "/")}
    </section>`;
}

const routes = [
  {
    pathname: "/",
    title: "Shards of the Force",
    description: "The official home of Shards of the Force, an original dark science-fantasy film about identity, choice, memory, and survival.",
    body: homePage(),
    ogAssetId: "arkenbane-signal",
    bodyClass: "page-home"
  },
  {
    pathname: "/story/",
    title: "Story",
    description: "A spoiler-safe introduction to Tessa Vess, the Kyber Wards, the Arkenbane, and a mystery of manufactured purpose.",
    body: storyPage(),
    ogAssetId: "black-mirror-water",
    bodyClass: "page-story"
  },
  {
    pathname: "/characters/",
    title: "Characters",
    description: "Spoiler-safe character dossiers for Tessa Vess, Zigg, Vero Kaan, and Zae’Bhen.",
    body: charactersPage(),
    ogAssetId: "tessa-character-poster",
    bodyClass: "page-characters"
  },
  {
    pathname: "/worlds/",
    title: "Worlds",
    description: "Explore the Kyber Wards, Rose Quartz, ruined outer worlds, damaged ships, and Kath’Hadd through cinematic visual dossiers.",
    body: worldsPage(),
    ogAssetId: "kyber-wards-overlook",
    bodyClass: "page-worlds"
  },
  {
    pathname: "/archive/",
    title: "Relics, Signals & Omens",
    description: "A spoiler-safe archive of the Arkenbane, failed disguise projector, courier ship, partial helmet, and impossible signals.",
    body: archivePage(),
    ogAssetId: "arkenbane-awakening",
    bodyClass: "page-archive"
  },
  {
    pathname: "/gallery/",
    title: "Gallery",
    description: "A curated spoiler-safe gallery of Shards of the Force posters, character art, environments, relics, stills, and extended B-roll.",
    body: galleryPage(),
    ogAssetId: "arkenbane-signal",
    bodyClass: "page-gallery"
  },
  {
    pathname: "/transmissions/",
    title: "Transmissions",
    description: "Verified production updates from Shards of the Force. No filler posts, invented events, or fake announcements.",
    body: transmissionsPage(),
    ogAssetId: "ship-escapes-wards-ex",
    bodyClass: "page-transmissions"
  },
  {
    pathname: "/about/",
    title: "About",
    description: "About Shards of the Force, an original independent cinematic work by the Saphira Collective.",
    body: aboutPage(),
    ogAssetId: "arkenbane-signal",
    bodyClass: "page-about"
  },
  ...characters.map((character) => ({
    pathname: `/characters/${character.slug}/`,
    title: character.name,
    description: `${character.name}: ${character.description}`,
    body: characterPage(character),
    ogAssetId: character.poster,
    bodyClass: `page-character page-character--${character.slug}`
  }))
];

function writeRoute(route) {
  const relative = route.pathname === "/" ? "index.html" : join(route.pathname.slice(1), "index.html");
  const outputPath = join(outputDirectory, relative);
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, pageShell(route));
}

function buildHeroLoader() {
  const rotation = heroConfig.rotation.map((id) => asset(id));
  const allowedIds = new Set(rotation.map((item) => item.id));
  const pinned = heroConfig.pinnedHeroId;
  if (pinned && !allowedIds.has(pinned)) {
    throw new Error(`Pinned hero "${pinned}" is not present in the safe rotation`);
  }
  if (rotation.some((item) => !item.hero_candidate || !["safe", "teaser"].includes(item.spoiler_level))) {
    throw new Error("Hero rotation contains an unapproved asset");
  }
  const publicHeroData = rotation.map((item) => ({
    id: item.id,
    title: item.title,
    alt: item.alt_text,
    width: item.width,
    height: item.height,
    avif: item.variants.avif,
    webp: item.variants.webp,
    fallback: item.fallback
  }));
  return `(() => {
  "use strict";
  const heroes = ${JSON.stringify(publicHeroData)};
  const pinned = ${JSON.stringify(pinned)};
  function isoWeekKey(now) {
    const date = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    const day = date.getUTCDay() || 7;
    date.setUTCDate(date.getUTCDate() + 4 - day);
    const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
    const week = Math.ceil((((date - yearStart) / 86400000) + 1) / 7);
    return date.getUTCFullYear() * 53 + week;
  }
  const selected = heroes.find((item) => item.id === pinned) || heroes[isoWeekKey(new Date()) % heroes.length];
  window.__SOTF_WEEKLY_HERO__ = selected;
  const preload = document.createElement("link");
  preload.rel = "preload";
  preload.as = "image";
  preload.href = selected.webp[selected.webp.length - 1].src;
  preload.imagesrcset = selected.webp.map((item) => item.src + " " + item.width + "w").join(", ");
  preload.imagesizes = "100vw";
  document.head.append(preload);
  function populate() {
    const host = document.getElementById("weekly-hero");
    if (!host) return;
    const picture = document.createElement("picture");
    const avif = document.createElement("source");
    avif.type = "image/avif";
    avif.srcset = selected.avif.map((item) => item.src + " " + item.width + "w").join(", ");
    avif.sizes = "100vw";
    const webp = document.createElement("source");
    webp.type = "image/webp";
    webp.srcset = selected.webp.map((item) => item.src + " " + item.width + "w").join(", ");
    webp.sizes = "100vw";
    const image = document.createElement("img");
    image.src = selected.fallback.src;
    image.alt = "";
    image.width = selected.width;
    image.height = selected.height;
    image.decoding = "async";
    image.fetchPriority = "high";
    picture.append(avif, webp, image);
    host.append(picture);
    const label = document.querySelector("[data-hero-label]");
    if (label) label.textContent = selected.title;
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", populate, { once: true });
  else populate();
})();\n`;
}

if (!existsSync(join(projectDirectory, "media"))) {
  throw new Error("Processed media directory is missing. Run the curated asset processor first.");
}

rmSync(outputDirectory, { recursive: true, force: true });
mkdirSync(outputDirectory, { recursive: true });

cpSync(join(projectDirectory, "media"), join(outputDirectory, "media"), { recursive: true });
cpSync(join(projectDirectory, "src/assets"), join(outputDirectory, "assets"), { recursive: true });

for (const route of routes) writeRoute(route);

writeFileSync(join(outputDirectory, "404.html"), pageShell({
  pathname: "/404/",
  title: "Signal Lost",
  description: "The requested Shards of the Force archive fragment could not be found.",
  body: notFoundPage(),
  bodyClass: "page-404"
}));

writeFileSync(join(outputDirectory, "assets/hero-loader.js"), buildHeroLoader());

const sitemapRoutes = routes.map((route) => `  <url><loc>${canonicalOrigin}${route.pathname}</loc></url>`).join("\n");
writeFileSync(join(outputDirectory, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapRoutes}
</urlset>\n`);

writeFileSync(join(outputDirectory, "robots.txt"), `User-agent: *
Allow: /
Sitemap: ${canonicalOrigin}/sitemap.xml
`);

writeFileSync(join(outputDirectory, "site.webmanifest"), `${JSON.stringify({
  name: "Shards of the Force",
  short_name: "Shards",
  description: "The official home of the original dark science-fantasy film Shards of the Force.",
  start_url: "/",
  display: "standalone",
  background_color: "#05070b",
  theme_color: "#05070b",
  icons: [
    { src: "/assets/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "/assets/icon-512.png", sizes: "512x512", type: "image/png" },
    { src: "/assets/favicon.svg", sizes: "any", type: "image/svg+xml" }
  ]
}, null, 2)}\n`);

process.stdout.write(`Built ${routes.length} routes into ${outputDirectory}\n`);
