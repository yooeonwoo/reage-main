import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const config = JSON.parse(await readFile(new URL("../reference/legacy-routes.json", import.meta.url), "utf8"));
const root = resolve(fileURLToPath(new URL("../public/", import.meta.url)));
const redirects = new Map(config.redirects.map((route) => [route.source, route]));
const rewrites = new Map(config.rewrites.map((route) => [route.source, route.destination]));
rewrites.set("/products", "/products.html");
for (const path of ["/login", "/signup", "/mypage", "/professional", "/admin", "/cart", "/checkout", "/orders"]) {
  redirects.set(path, { destination: "/preview-status.html", permanent: false });
}
const contentTypes = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".png": "image/png", ".svg": "image/svg+xml", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml; charset=utf-8",
};
const port = Number(process.env.PORT || 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid preview port");

createServer(async (request, response) => {
  response.setHeader("X-Robots-Tag", "noindex, nofollow");
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }

  let url;
  try { url = new URL(request.url, "http://localhost"); }
  catch { response.writeHead(400).end(); return; }

  const path = url.pathname !== "/" && url.pathname.endsWith("/") && !redirects.has(url.pathname)
    ? url.pathname.slice(0, -1) : url.pathname;
  const redirect = redirects.get(path);
  if (redirect) {
    response.writeHead(redirect.permanent ? 308 : 307, { Location: redirect.destination + url.search }).end();
    return;
  }

  let file;
  try { file = resolve(root, "." + decodeURIComponent(rewrites.get(path) ?? path)); }
  catch { response.writeHead(400).end(); return; }
  if (!file.startsWith(root + sep)) { response.writeHead(404).end(); return; }

  try {
    const data = await readFile(file);
    response.writeHead(200, { "Content-Type": contentTypes[extname(file)] ?? "application/octet-stream", "Content-Length": data.length });
    response.end(request.method === "HEAD" ? undefined : data);
  } catch (error) {
    response.writeHead(error.code === "ENOENT" || error.code === "EISDIR" ? 404 : 500).end();
  }
}).listen(port, "localhost", () => console.log(`REAGE preview: http://localhost:${port}/`));
