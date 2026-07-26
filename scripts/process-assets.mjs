import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const projectDirectory = resolve(scriptDirectory, "..");

function parseArguments(argv) {
  const values = {};
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const value = argv[index + 1];
    if (!value || value.startsWith("--")) {
      values[key] = true;
      continue;
    }
    values[key] = value;
    index += 1;
  }
  return values;
}

function fail(message) {
  process.stderr.write(`Asset processing failed: ${message}\n`);
  process.exit(1);
}

function run(command, argumentsList) {
  const result = spawnSync(command, argumentsList, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"]
  });
  if (result.status !== 0) {
    fail(`${command} ${argumentsList.join(" ")}\n${result.stderr.trim()}`);
  }
  return result.stdout.trim();
}

function getDimensions(sourcePath) {
  const output = run("identify", ["-format", "%w %h", sourcePath]);
  const [width, height] = output.split(/\s+/).map(Number);
  if (!width || !height) fail(`could not read dimensions for ${sourcePath}`);
  return { width, height };
}

function hashFile(sourcePath) {
  return createHash("sha256").update(readFileSync(sourcePath)).digest("hex");
}

function widthsFor(asset, sourceWidth) {
  const requested = asset.orientation === "portrait"
    ? [480, 768, 1024]
    : asset.orientation === "square"
      ? [480, 800, 1200]
      : [640, 1024, 1600];
  const allowed = requested.filter((width) => width <= sourceWidth);
  if (allowed.length === 0) allowed.push(sourceWidth);
  if (allowed.at(-1) !== sourceWidth && sourceWidth < requested.at(-1)) {
    allowed.push(sourceWidth);
  }
  return [...new Set(allowed)].sort((a, b) => a - b);
}

function convertImage(sourcePath, outputPath, width, format) {
  const common = [
    sourcePath,
    "-auto-orient",
    "-strip",
    "-colorspace",
    "sRGB",
    "-resize",
    `${width}x>`
  ];
  const formatArguments = format === "avif"
    ? ["-define", "heic:chroma=420", "-quality", "52"]
    : format === "webp"
      ? ["-define", "webp:method=6", "-quality", "78"]
      : ["-sampling-factor", "4:2:0", "-interlace", "Plane", "-quality", "84"];
  run("convert", [...common, ...formatArguments, outputPath]);
}

const argumentsMap = parseArguments(process.argv.slice(2));
const manifestPath = resolve(argumentsMap.manifest || join(scriptDirectory, "asset-manifest.json"));
const outputDirectory = resolve(argumentsMap["out-dir"] || join(projectDirectory, "media"));
const metadataPath = resolve(argumentsMap["metadata-out"] || join(projectDirectory, "src/data/generated-assets.json"));

const roots = {
  promo: argumentsMap["promo-root"] ? resolve(argumentsMap["promo-root"]) : null,
  hidef: argumentsMap["hidef-root"] ? resolve(argumentsMap["hidef-root"]) : null
};

if (!roots.promo || !roots.hidef) {
  fail("pass both --promo-root and --hidef-root; source roots are intentionally not embedded in deployed code");
}
if (!existsSync(manifestPath)) fail(`manifest not found: ${manifestPath}`);
if (!outputDirectory.startsWith(`${projectDirectory}/`)) {
  fail("the generated media directory must remain inside the site project");
}

const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const selected = manifest.filter((asset) => asset.selected);
const allowedAspects = new Set(["landscape", "portrait", "square"]);
const allowedFits = new Set(["cover", "contain"]);
const allowedPositions = new Set(["center", "top"]);
const allowedPresentations = new Set([
  "cinematic-still",
  "environment",
  "poster",
  "quote-card",
  "relic-card",
  "wide-promo"
]);

for (const asset of selected) {
  if (!asset.public_filename) fail(`${asset.id} is selected without a public filename`);
  if (asset.spoiler_level === "forbidden" || asset.spoiler_level === "hold") {
    fail(`${asset.id} is selected but tagged ${asset.spoiler_level}`);
  }
  if (asset.source_path.includes("Extra Promo SPOILERS")) {
    fail(`${asset.id} resolves inside the forbidden spoiler folder`);
  }
  if (/(?:^|_)(?:DUP|REJECT|HOLD)(?:\d+)?(?:_|\.|$)/i.test(asset.source_path)) {
    fail(`${asset.id} resolves to an excluded HD lane`);
  }
  if (!allowedAspects.has(asset.aspect)) fail(`${asset.id} has no valid explicit aspect`);
  if (!allowedFits.has(asset.fit)) fail(`${asset.id} has no valid explicit fit`);
  if (!allowedPositions.has(asset.position)) fail(`${asset.id} has no valid explicit position`);
  if (!allowedPresentations.has(asset.presentation)) {
    fail(`${asset.id} has no valid explicit presentation`);
  }
}

rmSync(outputDirectory, { recursive: true, force: true });
mkdirSync(outputDirectory, { recursive: true });
mkdirSync(dirname(metadataPath), { recursive: true });

const publicAssets = [];

for (const [assetIndex, asset] of selected.entries()) {
  const root = roots[asset.source_root];
  if (!root) fail(`unknown or missing source root "${asset.source_root}" for ${asset.id}`);
  const sourcePath = resolve(root, asset.source_path);
  if (!sourcePath.startsWith(`${root}/`) && sourcePath !== root) {
    fail(`source path escapes its root for ${asset.id}`);
  }
  if (!existsSync(sourcePath) || !statSync(sourcePath).isFile()) {
    fail(`source file not found for ${asset.id}: ${sourcePath}`);
  }

  const dimensions = getDimensions(sourcePath);
  const sourceSha256 = hashFile(sourcePath);
  const publicStem = `${asset.public_filename}-${sourceSha256.slice(0, 10)}`;
  const widths = widthsFor(asset, dimensions.width);
  const variants = { avif: [], webp: [] };

  for (const width of widths) {
    for (const format of ["avif", "webp"]) {
      const filename = `${publicStem}-${width}w.${format}`;
      convertImage(sourcePath, join(outputDirectory, filename), width, format);
      variants[format].push({ width, src: `/media/${filename}` });
    }
  }

  const fallbackWidth = widths.at(-1);
  const fallbackFilename = `${publicStem}-${fallbackWidth}w.jpg`;
  convertImage(sourcePath, join(outputDirectory, fallbackFilename), fallbackWidth, "jpg");

  publicAssets.push({
    id: asset.id,
    public_filename: asset.public_filename,
    title: asset.title,
    character: asset.character,
    location: asset.location,
    category: asset.category,
    orientation: asset.orientation,
    aspect: asset.aspect,
    fit: asset.fit,
    position: asset.position,
    presentation: asset.presentation,
    spoiler_level: asset.spoiler_level,
    hero_candidate: asset.hero_candidate,
    gallery_candidate: asset.gallery_candidate,
    social_candidate: asset.social_candidate,
    EX_or_extended: asset.EX_or_extended,
    alt_text: asset.alt_text,
    source_shot_id: asset.source_shot_id,
    width: dimensions.width,
    height: dimensions.height,
    source_sha256: sourceSha256,
    variants,
    fallback: {
      width: fallbackWidth,
      src: `/media/${fallbackFilename}`
    }
  });

  process.stdout.write(`[${assetIndex + 1}/${selected.length}] ${asset.id}\n`);
}

writeFileSync(metadataPath, `${JSON.stringify(publicAssets, null, 2)}\n`);
process.stdout.write(`Processed ${publicAssets.length} curated assets into ${outputDirectory}\n`);
process.stdout.write(`Public metadata: ${metadataPath}\n`);
