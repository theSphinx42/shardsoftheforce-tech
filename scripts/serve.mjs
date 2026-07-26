import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const projectDirectory = resolve(scriptDirectory, "..");
const publicDirectory = join(projectDirectory, "dist");
const requestedPortIndex = process.argv.indexOf("--port");
const port = Number(requestedPortIndex >= 0 ? process.argv[requestedPortIndex + 1] : process.env.PORT || 4173);

const mimeTypes = {
  ".avif": "image/avif",
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".webp": "image/webp",
  ".xml": "application/xml; charset=utf-8"
};

if (!existsSync(publicDirectory)) {
  process.stderr.write("Preview directory is missing. Run npm run build first.\n");
  process.exit(1);
}

function resolveRequestPath(urlValue) {
  const pathname = decodeURIComponent(new URL(urlValue, "http://localhost").pathname);
  const cleanPath = normalize(pathname).replace(/^(\.\.[/\\])+/, "");
  let candidate = resolve(publicDirectory, `.${cleanPath}`);
  if (!candidate.startsWith(`${publicDirectory}/`) && candidate !== publicDirectory) return null;
  if (existsSync(candidate) && statSync(candidate).isDirectory()) candidate = join(candidate, "index.html");
  if (!extname(candidate) && existsSync(`${candidate}.html`)) candidate = `${candidate}.html`;
  if (!existsSync(candidate) || !statSync(candidate).isFile()) candidate = join(publicDirectory, "404.html");
  return candidate;
}

const server = createServer((request, response) => {
  const filePath = resolveRequestPath(request.url || "/");
  if (!filePath) {
    response.writeHead(400);
    response.end("Bad request");
    return;
  }

  const isNotFound = filePath.endsWith("/404.html");
  const extension = extname(filePath);
  const isContentAddressedMedia = filePath.startsWith(`${join(publicDirectory, "media")}/`);
  response.writeHead(isNotFound ? 404 : 200, {
    "Content-Type": mimeTypes[extension] || "application/octet-stream",
    "Cache-Control": isContentAddressedMedia
      ? "public, max-age=31536000, immutable"
      : "no-store",
    "Content-Security-Policy": "default-src 'self'; img-src 'self' data:; script-src 'self'; style-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Content-Type-Options": "nosniff"
  });
  createReadStream(filePath).pipe(response);
});

server.listen(port, "127.0.0.1", () => {
  process.stdout.write(`Shards preview: http://127.0.0.1:${port}\n`);
});
