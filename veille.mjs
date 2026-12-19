const $ = (q) => document.querySelector(q);
const raw =
  "https://raw.githubusercontent.com/mohy039-collab/SELLIA/bulletin/feed.json";
const e = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const day = (x) =>
  new Date(x).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" });
const link = (url, label) =>
  url.startsWith("https://")
    ? '<a rel="noreferrer" target="_blank" href="' +
      e(url) +
      '">' +
      e(label) +
      " ↗</a>"
    : "";
async function read(url) {
  const r = await fetch(url, {
    cache: "no-store",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(12000),
  });
  if (!r.ok) throw Error();
  return r.json();
}
let page = 0,
  base,
  notes,
  feed,
  live;
const open = (r) => Date.parse(r.end) > Date.now();
const conditions = {
  HubSpot:
    "Le programme rémunère le contenu destiné à une audience. HubSpot indique qu’il ne couvre pas l’apport direct de clients.",
  Brevo:
    "Brevo exige un site avec trafic et une adresse professionnelle du domaine. L’éligibilité de SELLIA reste à établir.",
  Hostinger:
    "Le taux dépend du volume. Vérifier le produit, la durée de souscription et les exclusions avant tout calcul.",
};
const rate = (f, o) =>
  o.program && f.verified[o.program]
    ? e(o.rate) + " · " + e(conditions[o.name] || "")
    : "Non vérifiée";
function offer(f, m) {
  const o = f.offers[m.offer];
  return (
    "<h3>" +
    e(o.name) +
    " · " +
    e(o.product) +
    "</h3><p>Commission du programme · " +
    rate(f, o) +
    "</p><p><b>Obstacle</b> · " +
    e(o.gap) +
    "</p><p><b>Acquisition envisagée</b> · " +
    e(o.method) +
    ". Brouillon uniquement, destiné à une audience indépendante.</p><p><b>Suite</b> · " +
    e(o.action) +
    "</p><p>" +
    link(o.url, "Offre") +
    " " +
    (o.program ? link(o.program, "Programme") : "") +
    " · contrôle du " +
    day(f.time) +
    " · similarité " +
    e(m.score) +
    "/100</p>"
  );
}
function card(f, r) {
  const n = notes[r.id],
    o = f.offers[r.matches[0].offer];
  return (
    "<details><summary><small>" +
    e(n?.[0] || "Signal automatique") +
    " · " +
    e(r.id) +
    "</small><h2>" +
    e(n?.[1] || o.product) +
    "</h2><p>" +
    r.matches.map((m) => e(f.offers[m.offer].name)).join(" ou ") +
    " · " +
    (open(r) ? "échéance " : "clos le ") +
    day(r.end) +
    "</p><b>" +
    (o.program ? rate(f, o) : "Commission non vérifiée") +
    "</b><p>Voir les preuves et la suite ↓</p></summary>" +
    (f !== feed
      ? "<p>Archive du premier relevé. Correspondance non reconfirmée dans le bulletin.</p>"
      : "") +
    "<p>" +
    link(
      "https://www.boamp.fr/pages/avis/?q=idweb:" + encodeURIComponent(r.id),
      "Avis BOAMP",
    ) +
    " · publié le " +
    day(r.date) +
    " · échéance " +
    new Date(r.end).toLocaleString("fr-FR", { timeZone: "Europe/Paris" }) +
    " (Paris)</p><p>" +
    e(
      n?.[2] ||
        "Correspondance lexicale à contrôler dans l’avis original. Le produit affiché est une hypothèse.",
    ) +
    "</p>" +
    r.matches.map((m) => offer(f, m)).join("") +
    "</details>"
  );
}
function render() {
  let active = feed.rows.filter(open);
  let entries = Object.keys(notes)
    .map((id) => {
      let f = feed.rows.some((x) => x.id === id) ? feed : base;
      return [f, f.rows.find((x) => x.id === id)];
    })
    .filter((x) => x[1]);
  $("#status").textContent = active.length + " pistes à vérifier";
  $("#info").textContent =
    feed.count + " avis analysés · " + entries.length + " dossiers relus";
  $("#notice").textContent =
    (live
      ? "Bulletin hébergé"
      : "Copie locale · bulletin distant indisponible") +
    " du " +
    new Date(feed.time).toLocaleString("fr-FR") +
    " · Prochaine recherche ciblée : " +
    feed.query +
    ".";
  const warning =
    "<p>Les barèmes concernent les ventes affiliées admissibles. Aucun droit à commission établi sur ces marchés. Gain estimable : inconnu.</p>";
  $("#content").innerHTML = [
    warning + entries.map(([f, r]) => card(f, r)).join(""),
    "<p>Correspondances automatiques encore dans les délais au chargement. Vérifier les rectificatifs et les lots avant toute conclusion.</p>" +
      active.map((r) => card(feed, r)).join(""),
    warning +
      feed.offers
        .filter((o) => o.program)
        .map(
          (o) =>
            "<section><h2>" +
            e(o.name) +
            "</h2><p>" +
            rate(feed, o) +
            "</p>" +
            link(o.program, "Conditions officielles") +
            "</section>",
        )
        .join("") +
      "<p>Prix éligible, attribution et acceptation du partenaire inconnus. Aucun montant confirmé ou encaissé.</p>",
    "<section><h2>Cycle du " +
      day(feed.time) +
      "</h2><p>BOAMP · numérique, équipement et services. Recherche complémentaire : " +
      e(feed.focus) +
      (feed.focusOK ? "" : " (échec)") +
      ".</p><p>Pages contrôlées avec les mentions attendues : " +
      Object.values(feed.verified).filter(Boolean).length +
      " sur " +
      Object.keys(feed.verified).length +
      ".</p><p>Le moteur compare les mots des avis à un catalogue présélectionné. Le score de similarité ne prédit pas une vente. Le prochain secteur combine fréquence des correspondances, priorité aux programmes documentés et exploration des secteurs moins ciblés.</p><p>Exécution prévue chaque jour à 05 h 27 UTC. Un retard ou une suspension est possible.</p>" +
      (feed.run
        ? link(
            "https://github.com/mohy039-collab/SELLIA/actions/runs/" + feed.run,
            "Exécution GitHub",
          )
        : "") +
      "</section>",
  ][page];
}
async function load() {
  $("#reload").disabled = true;
  try {
    [base, notes] = await Promise.all([
      read("feed.json"),
      read("dossiers.json"),
    ]);
    try {
      feed = await read(raw);
      live = true;
    } catch {
      feed = base;
      live = false;
    }
    render();
  } catch {
    $("#status").textContent = "Bulletin indisponible";
  } finally {
    $("#reload").disabled = false;
  }
}
$("#reload").onclick = load;
document.querySelectorAll("nav button").forEach(
  (b, i) =>
    (b.onclick = () => {
      page = i;
      $("nav .active").className = "";
      b.className = "active";
      render();
    }),
);
await load();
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
