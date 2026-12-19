import { DatabaseSync } from "node:sqlite";
import { createServer } from "node:http";
import { readFileSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { initial, command, tick, endpoint, topics, rank } from "./engine.mjs";
process.umask(0o077);
const dir = homedir() + "/.sellia";
mkdirSync(dir, { recursive: true });
const db = new DatabaseSync(dir + "/state.db");
db.exec("CREATE TABLE IF NOT EXISTS state (mode TEXT PRIMARY KEY, body TEXT)");
const states = {};
function save(s) {
  db.prepare("INSERT OR REPLACE INTO state VALUES (?,?)").run(
    s.mode,
    JSON.stringify(s),
  );
}
async function refresh() {
  return Promise.all(
    Object.keys(topics).map(async (p) => {
      const { stdout } = await promisify(execFile)(
        "curl",
        ["-fsS", "--max-time", "15", endpoint(p)],
        { maxBuffer: 65536 },
      );
      const r = JSON.parse(stdout);
      if (r.package !== p) throw Error();
      return r;
    }),
  );
}
for (const mode of ["Simulation", "Observation"]) {
  let s = (states[mode] =
    JSON.parse(
      db.prepare("SELECT body FROM state WHERE mode=?").get(mode)?.body ||
        "null",
    ) || initial(mode));
  let busy = false;
  setInterval(async () => {
    if (busy || s.status !== "Actif" || Date.now() < s.due) return;
    busy = true;
    try {
      let data;
      const token = s.revision;
      if (mode === "Observation" && !s.queue[0]) {
        try {
          data = await refresh();
          rank(data);
        } catch {
          data = [];
        }
      }
      if (token === s.revision && tick(s, data)) save(s);
    } finally {
      busy = false;
    }
  }, 500);
}
const host = "127.0.0.1:8787";
createServer((req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Frame-Options", "DENY");
  try {
    if (req.headers.host !== host) throw Error();
    const url = new URL(req.url, "http://" + host);
    if (url.pathname === "/api") {
      let mode = url.searchParams.get("mode");
      if (!Object.hasOwn(states, mode)) throw Error();
      let s = states[mode];
      if (req.method === "POST") {
        if (
          req.headers.origin !== "http://" + host ||
          req.headers["x-sellia"] !== "1"
        )
          throw Error();
        const action = url.searchParams.get("action");
        for (let x of action === "Arrêter" ? Object.values(states) : [s]) {
          command(x, action);
          x.revision = (x.revision || 0) + 1;
          save(x);
        }
      } else if (req.method !== "GET") throw Error();
      res.setHeader("Content-Type", "application/json");
      return res.end(JSON.stringify(s));
    }
    let path = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    if (
      ![
        "index.html",
        "acheteur.css",
        "acheteur.mjs",
        "parcours.mjs",
        "vendeur.html",
        "vendeur.mjs",
        "simulation.html",
        "veille.mjs",
        "strategie.mjs",
        "preuves.json",
        "programmes.json",
        "formation.json",
        "memoire.json",
        "feed.json",
        "dossiers.json",
        "app.mjs",
        "engine.mjs",
        "style.css",
        "sources.json",
      ].includes(path)
    )
      throw Error();
    res.setHeader(
      "Content-Type",
      path.endsWith("mjs")
        ? "text/javascript"
        : path.endsWith("css")
          ? "text/css"
          : path.endsWith("json")
            ? "application/json"
            : "text/html",
    );
    res.end(readFileSync(new URL(path, import.meta.url)));
  } catch {
    res.writeHead(403);
    res.end();
  }
}).listen(8787, "127.0.0.1");
