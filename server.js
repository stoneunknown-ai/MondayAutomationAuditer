// Stone Unknown · Automation Control Room server.
// Serves index.html and forwards read-only GraphQL queries to monday.com.
// The monday API token lives only in the MONDAY_API_TOKEN environment variable, never in the browser.
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const TOKEN = process.env.MONDAY_API_TOKEN || "";
const PASSWORD = process.env.APP_PASSWORD || "";
const MONDAY = process.env.MONDAY_API_URL || "https://api.monday.com/v2"; // override only for tests
const ROOT = __dirname;
const TYPES = { ".html": "text/html; charset=utf-8", ".json": "application/json; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png" };

function send(res, code, body, type) {
  res.writeHead(code, { "Content-Type": type || "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(body);
}

function authorised(req, res) {
  if (!PASSWORD) return true;
  const h = req.headers.authorization || "";
  const got = h.startsWith("Basic ") ? Buffer.from(h.slice(6), "base64").toString() : "";
  const pass = got.includes(":") ? got.slice(got.indexOf(":") + 1) : got;
  if (pass === PASSWORD) return true;
  res.writeHead(401, { "WWW-Authenticate": 'Basic realm="Stone Unknown"' });
  res.end("Password needed");
  return false;
}

function readBody(req) {
  return new Promise((ok, bad) => {
    let s = "";
    req.on("data", c => { s += c; if (s.length > 200000) { bad(new Error("Body too large")); req.destroy(); } });
    req.on("end", () => ok(s));
    req.on("error", bad);
  });
}

async function mondayQuery(req, res) {
  if (!TOKEN) return send(res, 503, JSON.stringify({ error_message: "MONDAY_API_TOKEN is not set on the server" }));
  let body;
  try { body = JSON.parse(await readBody(req) || "{}"); } catch (e) { return send(res, 400, JSON.stringify({ error_message: "Bad JSON" })); }
  const query = String(body.query || "");
  if (!query.trim() || /^\s*mutation\b/i.test(query) || /\bmutation\s*[{(]/i.test(query)) {
    return send(res, 400, JSON.stringify({ error_message: "Read-only: mutations are blocked" }));
  }
  try {
    const r = await fetch(MONDAY, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: TOKEN, "API-Version": "2024-10" },
      body: JSON.stringify({ query, variables: body.variables || {} })
    });
    const text = await r.text();
    send(res, r.ok ? 200 : r.status, text || JSON.stringify({ error_message: "Empty reply from monday (HTTP " + r.status + ")" }));
  } catch (e) {
    send(res, 502, JSON.stringify({ error_message: "Could not reach monday.com: " + e.message }));
  }
}

function serveFile(req, res) {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p === "/") p = "/index.html";
  const file = path.normalize(path.join(ROOT, p));
  const ok = file.startsWith(ROOT) && (/^\/(index\.html|data\/|versions\/)/.test(p));
  if (!ok || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return send(res, 404, "Not found", "text/plain");
  send(res, 200, fs.readFileSync(file), TYPES[path.extname(file)] || "application/octet-stream");
}

http.createServer((req, res) => {
  if (!authorised(req, res)) return;
  if (req.url === "/api/health") return send(res, 200, JSON.stringify({ ok: true, token: !!TOKEN }));
  if (req.url === "/api/monday" && req.method === "POST") return mondayQuery(req, res);
  if (req.method !== "GET") return send(res, 405, "Method not allowed", "text/plain");
  serveFile(req, res);
}).listen(PORT, () => console.log("Automation Control Room on port " + PORT + (TOKEN ? "" : " (no MONDAY_API_TOKEN set)")));
