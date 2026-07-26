import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const projectDirectory = resolve(scriptDirectory, "..");
const outputDirectory = join(projectDirectory, "dist");
const failures = [];
const warnings = [];

function fail(message) {
  failures.push(message);
}

function warn(message) {
  warnings.push(message);
}

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

function outputPathForUrl(urlPath) {
  const clean = urlPath.split(/[?#]/)[0];
  if (clean === "/") return join(outputDirectory, "index.html");
  const direct = join(outputDirectory, clean.slice(1));
  if (existsSync(direct) && statSync(direct).isFile()) return direct;
  if (existsSync(direct) && statSync(direct).isDirectory()) return join(direct, "index.html");
  if (extname(direct)) return direct;
  return join(direct, "index.html");
}

if (!existsSync(outputDirectory)) {
  process.stderr.write("Audit failed: dist is missing. Run npm run build first.\n");
  process.exit(1);
}

const expectedRoutes = [
  "/",
  "/story/",
  "/characters/",
  "/characters/tessa-vess/",
  "/characters/zigg/",
  "/characters/vero-kaan/",
  "/characters/zae-bhen/",
  "/worlds/",
  "/archive/",
  "/gallery/",
  "/transmissions/",
  "/about/"
];

for (const route of expectedRoutes) {
  const routePath = outputPathForUrl(route);
  if (!existsSync(routePath)) fail(`Missing route: ${route}`);
}

const allFiles = walk(outputDirectory);
const htmlFiles = allFiles.filter((file) => extname(file) === ".html");
const textFiles = allFiles.filter((file) => [".html", ".js", ".css", ".json", ".xml", ".txt", ".webmanifest", ".svg"].includes(extname(file)));
const deployText = textFiles.map((file) => readFileSync(file, "utf8")).join("\n");

const forbiddenTerms = [
  /\bstar wars\b/i,
  /\bjedi\b/i,
  /\bsith\b/i,
  /\bmandalorian\b/i,
  /\blucasfilm\b/i,
  /\bdisney\b/i,
  /\bdarksaber\b/i,
  /\bmidichlorian/i,
  /\bsarlacc\b/i,
  /\brancor\b/i
];

for (const pattern of forbiddenTerms) {
  if (pattern.test(deployText)) fail(`Protected-franchise terminology found: ${pattern}`);
}

const disallowedContent = [
  /lorem ipsum/i,
  /principal photography/i,
  /cast announcement/i,
  /meet\s*&\s*greet/i,
  /newsletter/i,
  /subscribe/i,
  /powered by character/i,
  /fan art spotlight/i,
  /community highlights/i
];

for (const pattern of disallowedContent) {
  if (pattern.test(deployText)) fail(`Placeholder or fabricated content found: ${pattern}`);
}

const localPathPatterns = [
  /\/home\/jeffreysphinxwalker/i,
  /\/media\/jeffreysphinxwalker/i,
  /3078-8C9E/i,
  /Extra Promo SPOILERS/i
];

for (const pattern of localPathPatterns) {
  if (pattern.test(deployText)) fail(`Machine-local or forbidden source path leaked: ${pattern}`);
}

if (/\binnerHTML\b/.test(deployText)) fail("Unsafe innerHTML usage found in deployment output");

for (const htmlFile of htmlFiles) {
  const relative = htmlFile.slice(outputDirectory.length);
  const html = readFileSync(htmlFile, "utf8");
  for (const required of ['<html lang="en">', "<header", "<main", "<footer", "<title>", 'name="description"', 'rel="canonical"']) {
    if (!html.includes(required)) fail(`${relative}: missing ${required}`);
  }
  if (/\sstyle="/.test(html)) fail(`${relative}: inline style conflicts with the deployed CSP`);

  const images = html.match(/<img\b[\s\S]*?>/g) || [];
  for (const image of images) {
    if (!/\balt="[^"]*"/.test(image)) fail(`${relative}: image without alt attribute`);
    if (!/\bwidth="\d+"/.test(image) || !/\bheight="\d+"/.test(image)) {
      fail(`${relative}: image missing intrinsic dimensions`);
    }
  }

  const ratioAwareFrames = (html.match(/<figure\b[\s\S]*?>/g) || [])
    .filter((frame) => frame.includes("media-frame--ratio-aware"));
  for (const frame of ratioAwareFrames) {
    for (const attribute of ["data-media-aspect", "data-media-fit", "data-media-position", "data-media-presentation"]) {
      if (!frame.includes(`${attribute}="`)) fail(`${relative}: ratio-aware media missing ${attribute}`);
    }
  }

  const anchors = [...html.matchAll(/\bhref="([^"]+)"/g)].map((match) => match[1]);
  for (const href of anchors) {
    if (/^(https?:|mailto:|tel:|#)/.test(href)) continue;
    const target = outputPathForUrl(href);
    if (!existsSync(target)) fail(`${relative}: broken internal link ${href}`);
  }

  const mediaReferences = [
    ...[...html.matchAll(/\bsrc="(\/(?:assets|media)\/[^"]+)"/g)].map((match) => match[1]),
    ...[...html.matchAll(/(?:^|,\s*)(\/media\/[^\s,"]+)\s+\d+w/g)].map((match) => match[1])
  ];
  for (const reference of mediaReferences) {
    const cleanReference = reference.split(/[?#]/)[0];
    const target = join(outputDirectory, cleanReference.slice(1));
    if (!existsSync(target)) fail(`${relative}: missing referenced asset ${reference}`);
  }

  const structuredBlocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  for (const block of structuredBlocks) {
    try {
      JSON.parse(block[1]);
    } catch {
      fail(`${relative}: invalid JSON-LD`);
    }
  }
}

const pngDelivery = allFiles.filter((file) => file.includes("/media/") && extname(file) === ".png");
if (pngDelivery.length) fail(`Routine media delivery includes ${pngDelivery.length} PNG originals`);

const imageFiles = allFiles.filter((file) => [".avif", ".webp", ".jpg", ".png", ".svg"].includes(extname(file)));
const totalImageBytes = imageFiles.reduce((sum, file) => sum + statSync(file).size, 0);
if (totalImageBytes > 80 * 1024 * 1024) warn(`Image payload is ${(totalImageBytes / 1024 / 1024).toFixed(1)} MB in aggregate`);

for (const warning of warnings) process.stdout.write(`WARN: ${warning}\n`);

if (failures.length) {
  for (const failure of failures) process.stderr.write(`FAIL: ${failure}\n`);
  process.stderr.write(`Site audit failed with ${failures.length} issue(s).\n`);
  process.exit(1);
}

process.stdout.write(`Site audit passed: ${htmlFiles.length} HTML files, ${allFiles.length} deployed files, ${(totalImageBytes / 1024 / 1024).toFixed(1)} MB images.\n`);
