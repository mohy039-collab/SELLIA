const $ = (q) => document.querySelector(q);
const raw =
  "https://raw.githubusercontent.com/mohy039-collab/SELLIA/bulletin/memoire.json";
const e = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const date = (n) => new Date(n * 1000).toLocaleString("fr-FR");
const money = (c) =>
  (c / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
const gross = (c) => Math.floor((8 * c + 50) / 100);
const link = (url, label) =>
  /^https:\/\/(?:[a-z0-9-]+\.)+[a-z]+\//i.test(url)
    ? '<a rel="noreferrer" target="_blank" href="' +
      e(url) +
      '">' +
      e(label) +
      " ↗</a>"
    : "";
const field = (key, value) =>
  "<p><b>" +
  key +
  "</b> · " +
  (value === "?" ? "Non établi sur les sources consultées" : e(value)) +
  "</p>";
const refs = (p) =>
  p.sources
    .map((url, i) => link(url, i ? "Conditions" : "Programme officiel"))
    .join("　");
const box = (tag, title, brief, body) =>
  "<details><summary><small>" +
  e(tag) +
  "</small><h2>" +
  e(title) +
  "</h2>" +
  brief +
  "<p>Voir le détail ↓</p></summary>" +
  body +
  "</details>";
const actions = {
  comparatif: "Comparer deux solutions et leurs exclusions",
  simulation: "Préparer un calculateur de coût complet",
  guide: "Concevoir un guide de choix pas à pas",
};
async function read(url) {
  const r = await fetch(url, {
    cache: "no-store",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(10000),
  });
  if (!r.ok) throw Error();
  return r.json();
}
let page = 0,
  programs,
  cases,
  training,
  state,
  live;
const program = (name) => programs.find((p) => p.name === name);
function opportunity(x) {
  const estimate = money(gross(x.cents));
  return box(
    x.recent ? "Réservations récentes au relevé" : "Demande historique",
    x.title,
    "<b>" +
      estimate +
      " par activité réalisée</b><p>" +
      e(x.signal) +
      " · " +
      e(x.supplier) +
      "</p>",
    field("Client visé", x.target) +
      field(
        "Preuve",
        x.reviews.toLocaleString("fr-FR") +
          " avis Viator et Tripadvisor. Réservation en moyenne " +
          x.lead +
          " jours avant la visite. Ce délai précède la prestation, pas le clic.",
      ) +
      field(
        "Hypothèse",
        money(x.cents) +
          " par personne au tarif de départ × 8 % = " +
          estimate +
          " brut si le prix entier est éligible. Annulation ou absence d’attribution : 0 €.",
      ) +
      field(
        "Acquisition gratuite après accord",
        "Guide original pour la recherche « " + x.query + " ». " + x.plan + ".",
      ) +
      field(
        "Attribution",
        "Déclaration de l’affiliation, lien individuel dans le guide, réservation sous 30 jours après clic et activité effectuée. Vérifier le suivi, les exclusions et la base nette.",
      ) +
      field(
        "Prochaine vérification",
        "Relever les options incluses et la disponibilité avant de préparer le comparatif. Aucune publication autorisée.",
      ) +
      link(x.source, "Offre et demande") +
      "　" +
      refs(program(x.program)),
  );
}
function control(c) {
  return c
    ? field(
        "Contrôle partiel du " + date(c.time),
        c.name +
          " · " +
          c.result +
          " · repères recherchés : " +
          c.markers.join(", "),
      ) + link(c.url, "Page contrôlée")
    : "";
}
function partner(p) {
  return box(
    p.sector,
    p.name,
    "<b>" +
      e(p.rate) +
      "</b><p>" +
      e(
        p.block === "Dossier"
          ? "Offres documentées, admission à vérifier"
          : p.block,
      ) +
      "</p>",
    control(state.checks?.[p.name]) +
      field("Client", p.client) +
      field("Admission", p.entry) +
      field("Attribution", p.tracking) +
      field("Canal envisagé", p.channel) +
      field("Paiement", p.payment) +
      field("Géographie", p.region) +
      field("Statut professionnel", p.status) +
      field("Lecture des sources", p.checked) +
      refs(p),
  );
}
function event(x) {
  const run = x.run
    ? link(
        "https://github.com/mohy039-collab/SELLIA/actions/runs/" + x.run,
        "Cycle GitHub",
      )
    : "Essai local";
  if (x.idle)
    return (
      "<section>" +
      e(date(x.time)) +
      " · Aucune recherche arrivée à échéance. " +
      control(x.control) +
      run +
      "</section>"
    );
  const selected = x.options.find((y) => y.id === x.dossier);
  return (
    "<section><small>" +
    e(x.ai ? "QWEN · CPU" : "REPLI SANS IA") +
    " · " +
    e(date(x.time)) +
    "</small><h2>" +
    e(selected?.programme) +
    " · " +
    e(x.topic) +
    "</h2>" +
    control(x.control) +
    field("Recherche", selected?.sujet) +
    field(
      "Signal",
      x.error ||
        x.total +
          " question(s) avec ce terme dans le titre sur 365 jours. Aucune vente déduite.",
    ) +
    field(
      "Suggestion à évaluer",
      actions[x.angle] + ". Frein possible : " + x.frein + ".",
    ) +
    field(
      "Autres choix étudiés",
      x.options
        .filter((y) => y.id !== x.dossier)
        .map((y) => y.sujet)
        .join(", ") || "Aucun",
    ) +
    link(x.url, "Comptage public") +
    "　" +
    run +
    "</section>"
  );
}
function render() {
  const count = cases.filter((x) => x.recent).length;
  const last = state.events[0];
  $("#status").textContent = cases.length + " offres documentées";
  $("#info").textContent =
    count + " avec réservations récentes au relevé · 0 partenaire activé";
  $("#notice").textContent =
    (live
      ? "Mémoire hébergée"
      : "Copie embarquée · mémoire distante indisponible") +
    " du " +
    date(last.time) +
    " · " +
    (last.idle
      ? "En attente"
      : last.error || "Dernière recherche : " + last.topic) +
    ".";
  const root = $("#content");
  if (page === 0) {
    root.innerHTML =
      "<section><h2>Viator · 8 % sous conditions</h2><p>Relevé du 19 décembre 2026. Le tarif et les réservations affichées ne sont pas actualisés en direct. Les commissions par personne supposent un compte accepté et une vente attribuée. Aucun revenu prévisible sans trafic mesuré.</p>" +
      refs(program("Viator")) +
      "</section><h2>Priorité aux réservations observées</h2>" +
      cases.map(opportunity).join("");
  } else if (page === 1) {
    root.innerHTML =
      "<p>" +
      programs.length +
      ' programmes étudiés · aucun accord signé. Tout champ inconnu bloque l’exploitation.</p><select aria-label="Secteur" id="sector"><option>Tous les secteurs</option>' +
      [...new Set(programs.map((p) => p.sector))]
        .sort()
        .map((t) => "<option>" + e(t) + "</option>")
        .join("") +
      '</select><div id="partners"></div>';
    const filter = () =>
      ($("#partners").innerHTML = programs
        .filter(
          (p) => !$("#sector").selectedIndex || p.sector === $("#sector").value,
        )
        .map(partner)
        .join(""));
    $("#sector").onchange = filter;
    filter();
  } else if (page === 2) {
    root.innerHTML =
      "<h2>Pistes non validées</h2>" +
      box(
        "E-commerce · 150 USD sous conditions",
        "Shopify Basic en France",
        "<p>Un marchand éligible au plein tarif. Acquisition française non prouvée.</p>",
        field(
          "Signal",
          "230 M USD de revenus mensuels récurrents mondiaux au 30 septembre 2026, tous abonnements confondus. Aucun volume Basic France déductible.",
        ) +
          field(
            "Scénario",
            "Guide du coût de lancement d’une boutique. Un marchand français souscrivant au plein tarif au moins un mois après clic suivi pourrait générer 150 USD. Site établi et acceptation Impact à vérifier.",
          ) +
          link(
            "https://www.shopify.com/news/shopify-q3-2026-financial-results",
            "Résultats",
          ) +
          "　" +
          link("https://www.shopify.com/fr/tarifs", "Prix France") +
          "　" +
          refs(program("Shopify")),
      ) +
      training
        .map((t) =>
          box(
            "Formation · taux à confirmer",
            "DataCamp · " + t.title,
            "<p>" +
              t.reviews.toLocaleString("fr-FR") +
              " avis, sans preuve de souscription payante.</p>",
            field(
              "Hypothèse",
              "Guide débutant avec exercice original. Si le forfait individuel à 300 USD est intégralement éligible, 7,5 à 25 % donneraient 22,50 à 75 USD. Le barème marketing diffère. Vérifier le taux individuel et le prix après remises.",
            ) +
              link(t.source, "Cours") +
              "　" +
              refs(program("DataCamp")),
          ),
        )
        .join("") +
      "<h2>Autres limites à lever</h2>" +
      programs
        .filter((p) =>
          [
            "Semrush",
            "Kinsta",
            "Auto Europe",
            "Razer",
            "Printful",
            "Omio",
          ].includes(p.name),
        )
        .map(partner)
        .join("");
  } else {
    root.innerHTML =
      "<p>Deux passages prévus à 05 h 27 et 17 h 27 UTC. Les comptages Stack Exchange mesurent des questions publiques, sans coordonnées ni prise de contact.</p>" +
      field(
        "Prochaines options",
        state.next.map((x) => x.sujet).join(" · ") ||
          "En attente du renouvellement des recherches",
      ) +
      state.events.map(event).join("");
  }
}
async function load() {
  $("#reload").disabled = true;
  try {
    [programs, cases, training] = await Promise.all(
      ["programmes.json", "preuves.json", "formation.json"].map(read),
    );
    cases.sort(
      (a, b) => Number(b.recent) - Number(a.recent) || b.cents - a.cents,
    );
    try {
      state = await read(raw);
      if (!state.events?.length) throw Error();
      live = true;
    } catch {
      state = await read("memoire.json");
      live = false;
    }
    render();
  } catch {
    $("#status").textContent = "Données indisponibles";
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
      if (state) render();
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
