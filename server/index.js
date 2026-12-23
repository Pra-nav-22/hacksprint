import { createServer } from "node:http";
import { access, readFile, stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import "./load-env.js";
import { handlePlantDiagnosis } from "./plant-diagnosis.js";

const distDirectory = resolve(fileURLToPath(new URL("../dist/", import.meta.url)));
const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

await access(resolve(distDirectory, "index.html"));

const server = createServer(async (request, response) => {
  const requestUrl = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
  if (requestUrl.pathname === "/api/plant-health/analyze") {
    await handlePlantDiagnosis(request, response);
    return;
  }
  if (requestUrl.pathname.startsWith("/api/")) {
    response.writeHead(404);
    response.end("Not found");
    return;
  }
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" });
    response.end();
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(requestUrl.pathname);
  } catch {
    response.writeHead(400);
    response.end("Invalid URL");
    return;
  }

  const requestedPath = pathname === "/" ? "index.html" : pathname.slice(1);
  let filePath = resolve(distDirectory, requestedPath);
  if (filePath !== distDirectory && !filePath.startsWith(`${distDirectory}${sep}`)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  try {
    if (!(await stat(filePath)).isFile()) filePath = resolve(distDirectory, "index.html");
  } catch {
    filePath = resolve(distDirectory, "index.html");
  }

  try {
    const file = await readFile(filePath);
    const cacheControl = filePath.endsWith("index.html") ? "no-cache" : "public, max-age=31536000, immutable";
    response.writeHead(200, {
      "Cache-Control": cacheControl,
      "Content-Length": file.length,
      "Content-Type": mimeTypes[extname(filePath).toLowerCase()] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
    });
    response.end(request.method === "HEAD" ? undefined : file);
  } catch (error) {
    console.error("Could not serve the built dashboard.", error);
    response.writeHead(500);
    response.end("Could not serve the dashboard");
  }
});

const port = Number(process.env.PORT || 3000);
server.listen(port, "0.0.0.0", () => {
  console.log(`AgriAI dashboard and plant-health API listening on port ${port}.`);
  if (!process.env.OPENAI_API_KEY) {
    console.warn("Photo analysis is disabled until OPENAI_API_KEY is configured on the server.");
  }
});
