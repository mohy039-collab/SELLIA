import {
  names,
  initial,
  command,
  tick,
  topics,
  endpoint,
  rank,
} from "./engine.mjs";
const $ = (q) => document.querySelector(q),
  remote = location.origin === "http://127.0.0.1:8787";
let data = remote
  ? null
  : await fetch("sources.json")
      .then((r) => r.json())
      .catch(() => []);
if (!remote) {
  try {
    const saved = JSON.parse(localStorage.getItem("sellia.npm"));
    if (saved) {
      rank(saved);
      if (!data.length || saved[0].end >= data[0].end) data = saved;
    }
  } catch {}
}
$("#refresh button").onclick = async () => {
  const b = $("#refresh button"),
    msg = $("#refresh p");
  b.disabled = true;
  msg.textContent = "Lecture en cours…";
  try {
    const next = await Promise.all(
      Object.keys(topics).map(async (p) => {
        const response = await fetch(endpoint(p), {
          credentials: "omit",
          referrerPolicy: "no-referrer",
          redirect: "error",
          signal: AbortSignal.timeout(12000),
        });
        if (!response.ok) throw Error();
        const r = await response.json();
        if (r.package !== p) throw Error();
        return r;
      }),
    );
    rank(next);
    if (data.length && next[0].end < data[0].end) throw Error();
    localStorage.setItem("sellia.npm", JSON.stringify(next));
    data = next;
    msg.textContent =
      "Séries vérifiées au " +
      data[0].end +
      ". Démarrez un cycle pour les analyser.";
    render();
  } catch {
    msg.textContent =
      "Actualisation impossible. Instantané précédent conservé.";
  } finally {
    b.disabled = false;
  }
};
const mode = () => $("select").value;
let page = 0,
  state,
  previous = "";
const money = (c) =>
  (c / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
const time = (t) => new Date(t).toLocaleString("fr-FR");
const labels = [
  "Pistes détectées",
  "Vendeurs",
  "Acquisition",
  "Recommandations",
  "Prévisions",
  "Supervision",
];
const html = (t) =>
  String(t)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
function rows(items, empty = "Aucun résultat pour ce cycle.") {
  return (
    items
      .map(
        (x) =>
          "<h3>" +
          html(x.title) +
          "</h3><p>" +
          html(x.detail) +
          "</p><p>Source · " +
          (x.source.startsWith("https://api.npmjs.org/downloads/range/")
            ? '<a rel="noreferrer" target="_blank" href="' +
              encodeURI(x.source).replaceAll('"', "%22") +
              '">Série npm ↗</a>'
            : html(x.source)) +
          "</p>",
      )
      .join("") || "<p>" + empty + "</p>"
  );
}
function show(i) {
  $("#detail").innerHTML =
    "<h2>" +
    names[i] +
    "</h2>" +
    rows(
      state.results[i] || [],
      i === 1 ? "Aucun contrat ni vendeur vérifié." : "Aucun résultat publié.",
    );
  $("dialog").showModal();
}
$("#close").onclick = () => $("dialog").close();
function render() {
  const s = state,
    r = s.results,
    sim = s.mode === "Simulation",
    count = (i) => r[i]?.length || 0;
  let potential = r[4]?.reduce((v, x) => v + x.cents, 0) || 0;
  $("#scope").textContent = sim
    ? "SIMULATION · DONNÉES FICTIVES"
    : "OBSERVATION · LECTURE SEULE";
  $("#status").textContent =
    s.status === "Actif" && !s.queue.length && s.last ? "En veille" : s.status;
  $("#status").className = s.status === "Actif" ? "on" : "";
  $("#info").textContent =
    s.status === "Erreur"
      ? "Échec après trois essais. Relance manuelle disponible."
      : s.status === "Actif" && s.queue.length
        ? names[s.queue[0]] + " · étape " + (6 - s.queue.length) + "/6"
        : s.last
          ? "Dernier cycle · " + time(s.last)
          : "Aucun cycle terminé";
  $("#refresh").hidden = remote || sim || s.status !== "Arrêté";
  $("#notice").textContent =
    (remote ? "Serveur local · " : "Cet onglet uniquement · ") +
    (sim
      ? "Exercice fictif sans transaction."
      : remote
        ? "Lecture des séries publiques npm."
        : "Instantané npm au " +
          (data[0]?.end || "chargement impossible") +
          " · Aucun signal d’achat vérifié.");
  document
    .querySelectorAll("#controls button")
    .forEach(
      (b, i) =>
        (b.disabled =
          i === 0
            ? s.status === "Actif"
            : i === 1
              ? s.status !== "Actif"
              : false),
    );
  document
    .querySelectorAll("nav button")
    .forEach((b, i) => (b.className = i === page ? "active" : ""));
  const cards = (a) =>
    '<div class="grid">' +
    a.map(([k, v]) => "<article>" + k + "<b>" + v + "</b></article>").join("") +
    "</div>";
  const list = (agents) =>
    names
      .map(
        (n, i) =>
          '<button class="line" data-i="' +
          i +
          '"><span><i>0' +
          (i + 1) +
          "</i>" +
          (agents ? n : labels[i]) +
          "</span><span>" +
          (agents
            ? s.queue[0] === i
              ? s.status
              : s.status === "Actif"
                ? "En attente"
                : s.status === "Erreur"
                  ? "Suspendu"
                  : s.status
            : count(i)) +
          "　›</span></button>",
      )
      .join("");
  const log = (n) =>
    s.log
      .slice(0, n)
      .map(
        (x) =>
          '<div class="line"><span>' +
          html(x.msg) +
          "</span><span>" +
          time(x.now).replace(" ", "<br>") +
          "</span></div>",
      )
      .join("") ||
    "<p>Le journal se remplira au démarrage du premier cycle.</p>";
  const panel = (name, body) =>
    "<section><h2>" + name + "</h2>" + body + "</section>";
  $("#content").innerHTML = [
    cards([
      ["Pistes détectées", count(0)],
      ["Vendeurs", count(1)],
      ["Acheteurs potentiels", sim ? count(2) : 0],
      ["Encaissements", money(0)],
    ]) +
      '<div class="split">' +
      panel("Les six agents", list(true)) +
      panel("Activité récente", log(5)) +
      "</div>",
    panel(
      "Dernier cycle terminé",
      list(false) +
        "<p>Propositions préparées · " +
        count(1) +
        " — aucune envoyée</p>",
    ),
    cards([
      ["Potentielles", money(potential)],
      ["Confirmées", money(0)],
      ["Encaissées", money(0)],
      ["Dépenses", money(s.cost)],
    ]) +
      panel(
        "Bénéfice net · " + money(0),
        "<p>Aucune vente attribuée. Encaissements et dépenses désactivés.</p>" +
          rows(r[4] || []),
      ),
    '<div class="split">' +
      panel("Décisions et opérations", log(150)) +
      panel(
        "Rapports quotidiens · UTC",
        rows(s.reports.map((x) => ({ ...x, title: x.date }))),
      ) +
      "</div>",
    panel(
      "Production verrouillée",
      "<p>Validations indispensables avant activation</p>" +
        [
          "Statut juridique et administratif",
          "Contrats et accès aux réseaux",
          "Contrôle technique et sécurité",
          "Autorisation du propriétaire",
        ]
          .map((x) => '<div class="line">' + x + "<span>Requise</span></div>")
          .join("") +
        `<p>Prospection, publication de liens, paiements et collecte de coordonnées désactivés. Aucune demande envoyée.</p><h3>Réseaux à étudier</h3><p>Pages officielles sans lien affilié. Accès et conditions non validés.</p><p><a rel="noreferrer" target="_blank" href="https://help.awin.com/developers/">Awin · documentation</a>　<a rel="noreferrer" target="_blank" href="https://affilae.com/fr/">Affilae</a>　<a rel="noreferrer" target="_blank" href="https://www.effinity.fr/">Effinity</a></p>`,
    ),
  ][page];
  document
    .querySelectorAll("[data-i]")
    .forEach((b) => (b.onclick = () => show(+b.dataset.i)));
}
document.querySelectorAll("nav button").forEach(
  (b, i) =>
    (b.onclick = () => {
      page = i;
      render();
      b.scrollIntoView({ block: "nearest", inline: "nearest" });
    }),
);
async function update(action) {
  const m = mode();
  try {
    let next;
    if (remote) {
      let res = await fetch(
        "/api?" + new URLSearchParams({ mode: m, action: action || "" }),
        action ? { method: "POST", headers: { "X-Sellia": "1" } } : {},
      );
      if (!res.ok) throw Error();
      next = await res.json();
    } else {
      await navigator.locks.request("sellia", () => {
        for (let k of ["Observation", "Simulation"]) {
          let key = "sellia.1." + k,
            s = JSON.parse(localStorage.getItem(key)) || initial(k);
          if (action === "Arrêter" || (action && m === k)) {
            command(s, action);
            localStorage.setItem(key, JSON.stringify(s));
          }
          if (k === m) {
            if (!action && tick(s, data))
              localStorage.setItem(key, JSON.stringify(s));
            next = s;
          }
        }
      });
    }
    if (m !== mode()) return;
    let json = JSON.stringify(next);
    if (json !== previous) {
      state = next;
      render();
      previous = json;
    }
  } catch {
    $("#status").textContent = "Connexion ou stockage indisponible";
    previous = "";
  }
}
let chain = Promise.resolve();
function schedule(action) {
  chain = chain.then(() => update(action));
  return chain;
}
document
  .querySelectorAll("#controls button")
  .forEach(
    (b, i) => (b.onclick = () => schedule(["Démarrer", "Pause", "Arrêter"][i])),
  );
$("select").onchange = () => {
  previous = "";
  schedule();
};
await schedule();
async function poll() {
  await schedule();
  setTimeout(poll, 500);
}
setTimeout(poll, 500);
// Sphère de points, indépendante des mesures
const ctx = $("canvas").getContext("2d");
for (let j = 0; j < 42; j++) {
  const lat = Math.PI * (j / 41 - 0.5);
  for (let i = 0; i < 94; i++) {
    let a = (i * Math.PI) / 47 + 0.35 * Math.sin(5 * lat),
      x = Math.cos(a) * Math.cos(lat),
      y = Math.sin(lat),
      z = Math.sin(a) * Math.cos(lat);
    ctx.fillStyle = "rgba(78,232,210," + (0.36 + 0.32 * z) + ")";
    ctx.beginPath();
    ctx.arc(
      435 + 184 * (x * 0.91 + y * 0.41),
      174 + 184 * (y * 0.91 - x * 0.41),
      1.75 + z,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
}
