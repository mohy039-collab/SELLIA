export const names = [
  "Opportunités",
  "Partenaires",
  "Acquisition",
  "Commercial",
  "Finance",
  "Supervision",
];
export const topics = {
  react: "Interfaces web",
  three: "Création 3D",
  leaflet: "Cartographie",
  "chart.js": "Visualisation de données",
};
export const endpoint = (p) =>
  "https://api.npmjs.org/downloads/range/last-month/" + p;
const demo = [
  ["Audio", "Casque studio", "Atelier Son", 12900, 8, 90, 3, 150],
  ["Audio", "Casque compact", "Onde", 8900, 6, 75, 2, 150],
  ["Mobilité", "Sacoche vélo", "Piste", 6900, 12, 65, 2, 80],
  ["Formation", "Cours de dessin", "Studio Ligne", 9900, 15, 80, 4, 120],
];
export function initial(mode = "Observation") {
  if (!["Observation", "Simulation"].includes(mode))
    throw Error("Production verrouillée");
  return {
    mode,
    status: "Arrêté",
    queue: [],
    results: [],
    log: [],
    reports: [],
    due: 0,
    tries: 0,
    cost: 0,
  };
}
function record(s, msg, now) {
  s.log = [{ msg, now }, ...s.log].slice(0, 150);
}
export function command(s, action, now = Date.now()) {
  if (!["Démarrer", "Pause", "Arrêter"].includes(action))
    throw Error("Action interdite");
  if (action === "Arrêter") {
    s.queue = [];
    s.tries = 0;
    s.due = 0;
    s.work = [];
  }
  if (action === "Démarrer" && s.status === "Erreur") {
    s.tries = 0;
    s.due = 0;
  }
  s.status =
    action === "Démarrer"
      ? "Actif"
      : action === "Pause"
        ? "En pause"
        : "Arrêté";
  record(s, action, now);
}
export function trend(r) {
  let d = r.downloads.slice(-28);
  if (
    !Object.hasOwn(topics, r.package) ||
    d.length !== 28 ||
    r.end !== d.at(-1).day ||
    d.some(
      (x, i) =>
        !Number.isSafeInteger(x.downloads) ||
        x.downloads < 0 ||
        x.day !==
          new Date(Date.parse(r.end) - (27 - i) * 86400000)
            .toISOString()
            .slice(0, 10),
    )
  )
    throw Error("Série invalide");
  let total = (a) => a.reduce((n, x) => n + x.downloads, 0),
    before = total(d.slice(-14, -7)),
    after = total(d.slice(-7));
  // Régression linéaire par moindres carrés sur quatre semaines complètes.
  const weeks = [0, 7, 14, 21].map((i) => total(d.slice(i, i + 7)));
  const slope = weeks.reduce((a, y, i) => a + (i - 1.5) * y, 0) / 5;
  const estimate = Math.max(
    0,
    Math.round(weeks.reduce((a, y) => a + y, 0) / 4 + 2.5 * slope),
  );
  if (!before) throw Error("Base de comparaison nulle");
  let score = Math.round((after / before - 1) * 1000) / 10;
  return {
    title: topics[r.package],
    score,
    estimate,
    detail:
      r.package +
      " · " +
      score +
      " % sur 7 jours · " +
      after.toLocaleString("fr-FR") +
      " téléchargements contre " +
      before.toLocaleString("fr-FR") +
      " la semaine précédente. Du " +
      d[14].day +
      " au " +
      r.end +
      ". Usage technique, intention d’achat inconnue. Projection expérimentale à 7 jours par régression sur 4 semaines : " +
      estimate.toLocaleString("fr-FR") +
      " téléchargements. Fiabilité non établie.",
    source: endpoint(r.package).replace("last-month", d[0].day + ":" + r.end),
  };
}
const row = (title, detail) => ({
  title,
  detail,
  source: "Scénario fictif intégré",
});
export function rank(data) {
  if (
    data.length !== 4 ||
    new Set(data.map((x) => x.package)).size !== 4 ||
    new Set(data.map((x) => x.end)).size !== 1
  )
    throw Error("Sources incohérentes");
  return data.map(trend).sort((a, b) => b.score - a.score);
}
function run(i, s, data) {
  let sim = s.mode === "Simulation",
    w = s.work;
  switch (i) {
    case 0:
      return sim
        ? demo
            .map(
              ([
                category,
                title,
                seller,
                price,
                rate,
                confidence,
                competition,
                budget,
              ]) => {
                let cents = Math.round((price * rate) / 100);
                return {
                  ...row(
                    title,
                    category +
                      " · " +
                      price / 100 +
                      " € · commission " +
                      rate +
                      " % · fiabilité " +
                      confidence +
                      " % · concurrence " +
                      competition +
                      "/5",
                  ),
                  category,
                  seller,
                  price,
                  rate,
                  cents,
                  budget,
                  score: (cents * confidence) / competition,
                };
              },
            )
            .sort((a, b) => b.score - a.score)
        : rank(data);
    case 1:
      return sim
        ? w[0].map((x) =>
            row(
              x.seller,
              "Brouillon pour " +
                x.title +
                " — Pourrions-nous convenir de " +
                x.rate +
                " % par vente validée ? Préciser le délai d’attribution et les retours. Envoi interdit.",
            ),
          )
        : [];
    case 2:
      return sim
        ? [...new Set(w[0].map((x) => x.category))].map((c) =>
            row(
              c,
              "Besoin simulé · budget " +
                w[0].find((x) => x.category === c).budget +
                " € · préparer un comparatif gratuit des critères de choix.",
            ),
          )
        : w[0].map((x) => ({
            title: "Guide · " + x.title,
            detail:
              "Brouillon privé — Comment choisir un outil pour ce besoin ? Comparer compatibilité, licence et maintenance. Aucun acheteur identifié.",
            source: x.source,
          }));
    case 3:
      return w[2].flatMap((b) => {
        let options = w[0]
          .filter((x) => x.category === b.title && x.price <= 100 * x.budget)
          .sort((a, b) => a.price - b.price);
        return options.length
          ? [
              {
                ...row(
                  options[0].title,
                  "Prix le plus bas sous budget parmi " +
                    options.length +
                    " offre(s) · " +
                    options[0].price / 100 +
                    " €. SELLIA pourrait percevoir une commission de " +
                    options[0].cents / 100 +
                    " €.",
                ),
                cents: options[0].cents,
              },
            ]
          : [];
      });
    case 4:
      return w[3].map((x) => ({
        ...row(
          x.title,
          x.cents / 100 +
            " € si une vente est attribuée. Aucune vente enregistrée.",
        ),
        cents: x.cents,
      }));
    case 5:
      if (
        w[4].length !== w[3].length ||
        w[4].some((x, j) => x.cents !== w[3][j].cents)
      )
        throw Error("Écart financier");
      return [
        {
          title: "Contrôle terminé",
          detail:
            w[0].length +
            " pistes · " +
            w[1].length +
            " partenaires · " +
            w[3].length +
            " recommandations. Priorité à examiner : " +
            w[0][0].title +
            ". Aucun envoi ni achat.",
          source: "Journal du cycle",
        },
      ];
  }
}
export function tick(s, data, now = Date.now()) {
  if (s.cost !== 0 || !["Observation", "Simulation"].includes(s.mode))
    throw Error("Exécution interdite");
  if (s.status !== "Actif" || now < s.due) return false;
  if (!s.queue.length) {
    s.queue = names.map((_, i) => i);
    s.work = [];
  }
  let i = s.queue[0];
  try {
    s.work[i] = run(i, s, data);
    s.queue.shift();
    s.tries = 0;
    s.due = now + 800;
    record(s, names[i] + " · " + s.work[i].length + " résultat(s)", now);
    if (!s.queue.length) {
      s.results = s.work;
      s.last = now;
      s.due = now + 86400000;
      const date = new Date(now).toISOString().slice(0, 10);
      s.reports = [
        { date, ...s.results[5][0] },
        ...s.reports.filter((x) => x.date !== date),
      ].slice(0, 90);
    }
  } catch (e) {
    s.due = now + 5000 * 2 ** s.tries;
    if (++s.tries >= 3) s.status = "Erreur";
    record(s, names[i] + " · échec " + s.tries + " · " + e.message, now);
  }
  return true;
}
