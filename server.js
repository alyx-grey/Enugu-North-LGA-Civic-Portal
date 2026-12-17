// Run with: node server.js   (Node 18+, no installs needed)
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const DATA_FILE = path.join(ROOT, "data.json");
const BLOCKED = ["server.js", "data.json"];
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png"
};

// Starter data. Written to data.json on first run. Delete data.json to reset it.
const SEED = {
  tickets: [
    { id: "EN-501", ward: "Independence Layout", priority: "Normal", phone: "", details: "Streetlight fault near Bisalla Road", status: "Dispatched" }
  ],
  comments: {
    n1: [
      { name: "Ada N.", text: "Is the diversion open to okada riders too?", date: "13 Dec" },
      { name: "Emeka I.", text: "Thank you for the early notice. Our street is on the route.", date: "13 Dec" }
    ],
    n2: [{ name: "Ngozi E.", text: "Will the town hall have an Igbo interpreter?", date: "14 Dec" }],
    n3: [{ name: "Musa D.", text: "Does the surcharge waiver cover shops that renewed late last year?", date: "11 Dec" }],
    "ev-2026-12-19": [{ name: "Chika N.", text: "I'll bring the list of broken streetlights on our street.", date: "14 Dec" }],
    "ev-2027-01-16": [{ name: "Adaeze U.", text: "Do we need to bring the card or a birth certificate too?", date: "12 Dec" }]
  }
};

function load() {
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, JSON.stringify(SEED, null, 2));
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

function save(db) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
}

const clean = (value, max) => String(value ?? "").trim().slice(0, max);

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
      if (data.length > 20000) { req.destroy(); reject(new Error("Too large")); }
    });
    req.on("end", () => {
      try { resolve(data ? JSON.parse(data) : {}); }
      catch { reject(new Error("Bad JSON")); }
    });
  });
}

function send(res, code, body) {
  res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

async function handleApi(req, res, url) {
  const db = load();
  const parts = url.pathname.split("/"); // "/api/tickets/EN-501" -> ["", "api", "tickets", "EN-501"]
  const kind = parts[2];
  const id = parts[3];

  if (kind === "tickets" && req.method === "GET" && !id) return send(res, 200, db.tickets);

  if (kind === "tickets" && req.method === "GET") {
    const ref = decodeURIComponent(id).toUpperCase();
    return send(res, 200, db.tickets.find((t) => t.id === ref) || null);
  }

  if (kind === "tickets" && req.method === "POST") {
    const b = await readBody(req);
    const ticket = {
      id: clean(b.id, 20).toUpperCase(),
      name: clean(b.name, 80),
      ward: clean(b.ward, 80),
      priority: b.priority === "Urgent" ? "Urgent" : "Normal",
      phone: clean(b.phone, 20),
      details: clean(b.details, 1000),
      status: "Logged"
    };
    if (!ticket.id || !ticket.name || !ticket.details) return send(res, 400, { error: "Missing fields" });
    if (db.tickets.some((t) => t.id === ticket.id)) return send(res, 409, { error: "Duplicate reference" });
    db.tickets.unshift(ticket);
    save(db);
    return send(res, 201, ticket);
  }

  if (kind === "comments" && req.method === "GET") return send(res, 200, db.comments);

  if (kind === "comments" && req.method === "POST") {
    const b = await readBody(req);
    const nid = clean(b.nid, 60);
    const name = clean(b.name, 60);
    const text = clean(b.text, 500);
    if (!nid || !name || !text) return send(res, 400, { error: "Missing fields" });
    const comment = {
      name,
      text,
      date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" })
    };
    db.comments[nid] = [...(db.comments[nid] || []), comment];
    save(db);
    return send(res, 201, comment);
  }

  return send(res, 404, { error: "Not found" });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname.startsWith("/api/")) return await handleApi(req, res, url);

    const rel = url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname).slice(1);
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT + path.sep) || BLOCKED.includes(path.basename(file))) {
      return send(res, 403, { error: "Forbidden" });
    }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); return res.end("Not found"); }
      res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
      res.end(data);
    });
  } catch (err) {
    const code = err.message === "Bad JSON" || err.message === "Too large" ? 400 : 500;
    send(res, code, { error: err.message });
  }
});

server.listen(PORT, () => console.log(`Enugu North portal: http://localhost:${PORT}`));