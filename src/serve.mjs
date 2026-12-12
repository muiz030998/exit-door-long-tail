// EXIT DOOR — zero-dependency static server for the dashboard.
//   node src/serve.mjs [port]     (default 4173)
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "dashboard");
const PORT = Number(process.argv[2]) || 4173;
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png" };

createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^(\.\.[/\\])+/, "");
  const file = join(ROOT, path === "/" || path === "." ? "index.html" : path);
  if (!file.startsWith(ROOT)) return res.writeHead(403).end("nope");
  try {
    const body = await readFile(file);
    res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream", "cache-control": "no-store" }).end(body);
  } catch {
    res.writeHead(404, { "content-type": "text/plain" }).end("404 — that door does not exist");
  }
}).listen(PORT, () => console.log(`EXIT DOOR → http://localhost:${PORT}`));
