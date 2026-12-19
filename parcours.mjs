// Exemples inventés. Le classement utilise le coût et les contraintes de l'acheteur.
export const sectors = {
  vente: "Boutique en ligne",
  seo: "Référencement",
  voyage: "Visite de Paris",
  web: "Hébergement WordPress",
};
export const offers = [
  [
    "A",
    "vente",
    "Atelier Simple",
    25,
    "Catalogue et gestion des ventes dans une langue",
    10,
  ],
  [
    "B",
    "vente",
    "Atelier Monde",
    60,
    "Catalogue multilingue et gestion des ventes",
    22,
  ],
  [
    "C",
    "seo",
    "Balise Essentiel",
    45,
    "Audit technique de votre propre site",
    16,
  ],
  [
    "D",
    "seo",
    "Balise Plus",
    100,
    "Audit et comparaison avec les concurrents",
    35,
  ],
  ["E", "voyage", "Paris à pied", 20, "Balade guidée en groupe à Paris", 2],
  ["F", "voyage", "Paris à la carte", 50, "Visite privée à pied dans Paris", 4],
  [
    "G",
    "web",
    "Horizon Start",
    15,
    "Hébergement WordPress simple, maintenance à votre charge",
    30,
  ],
  [
    "H",
    "web",
    "Horizon Sérénité",
    49,
    "Hébergement WordPress géré avec maintenance et sauvegardes",
    55,
  ],
].map(([id, sector, name, price, note, fee]) => ({
  id,
  sector,
  name,
  price,
  note,
  fee,
}));
const samples = {
  vente: [
    "ouvrir boutique en ligne vendre sur internet créer ecommerce produits",
    "je cherche une boutique multilingue pour vendre mes créations",
    "lancer un site marchand vente de vêtements en ligne shopify panier",
  ],
  seo: [
    "référencement naturel SEO audit visibilité sur google site",
    "je veux analyser mes concurrents mots clés positionnement moteur de recherche",
    "mieux apparaître dans les moteurs de recherche trafic organique",
  ],
  voyage: [
    "voyage visite paris privée à pied ou groupe excursion musée",
    "visiter paris balade touristique guidée en famille vacances",
    "sortie à paris avec un guide découvrir la capitale française",
  ],
  web: [
    "hébergement wordpress serveur hébergeur pour mon site",
    "je veux héberger mon blog wordpress avec maintenance infogéré",
    "migration wordpress sauvegarde hébergement web géré",
  ],
};
export const norm = (t) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/e[- ]commerce/g, "ecommerce")
    .replace(/[’']/g, " ");
const words = (t) => [
  ...new Set(
    (norm(t).match(/[a-z]{3,}/g) || [])
      .filter(
        (w) =>
          ![
            "sur",
            "pour",
            "avec",
            "dans",
            "les",
            "des",
            "cherche",
            "mon",
            "mes",
            "son",
            "une",
            "veux",
            "par",
            "site",
            "ligne",
            "plus",
            "moi",
            "comment",
            "sans",
            "quel",
            "prix",
            "aide",
            "besoin",
            "budget",
            "faire",
            "avoir",
            "creer",
            "je",
            "est",
            "que",
            "qui",
            "trouver",
            "famille",
            "propre",
            "simple",
            "groupe",
            "entre",
            "votre",
            "internet",
            "langue",
            "partir",
            "lancer",
          ].includes(w),
      )
      .map((w) => w.replace(/s$/, "")),
  ),
];
// Classifieur multinomial naïf bayésien avec rejet des requêtes hors vocabulaire.
const docs = Object.entries(samples).map(([k, lines]) => [
  k,
  lines.map(words).flat(),
]);
const vocab = new Set(docs.flatMap((d) => d[1]));
export function classify(input) {
  const tokens = words(input).filter((t) => vocab.has(t));
  if (!tokens.length) return null;
  const scores = docs.map(([k, d]) => [
    k,
    tokens.reduce(
      (s, t) =>
        s +
        Math.log(
          (1 + d.filter((v) => v === t).length) / (d.length + vocab.size),
        ),
      0,
    ),
  ]);
  scores.sort((a, b) => b[1] - a[1]);
  return scores[0][1] - scores[1][1] > 0.22 ? scores[0][0] : null;
}
const counts = {
  seul: 1,
  seule: 1,
  un: 1,
  une: 1,
  deux: 2,
  trois: 3,
  quatre: 4,
  cinq: 5,
  six: 6,
  sept: 7,
  huit: 8,
  neuf: 9,
  dix: 10,
};
export function parse(text, prior = {}) {
  const t = norm(text).replace(/(\d) (\d{3})\b/g, "$1$2");
  let sector = prior.sector || classify(t);
  const value =
    t.match(/(\d+(?:[.,]\d{1,2})?)\s*(?:€|eur(?:os?)?\b)/)?.[1] ??
    t.match(/(?:budget|maximum|limite|maxi?)\D{0,8}(\d+(?:[.,]\d+)?)/)?.[1] ??
    (prior.ask === "budget"
      ? t.match(/^\s*(\d+(?:[.,]\d+)?)\s*$/)?.[1]
      : undefined);
  let budget =
    value !== undefined ? Number(value.replace(",", ".")) : prior.budget;
  const n =
    t.match(
      /\b(\d+|une?|deux|trois|quatre|cinq|six|sept|huit|neuf|dix)\s*(?:personnes?|adultes?|voyageurs?|participants?|pers\b)/,
    )?.[1] ??
    t.match(
      /(?:nous sommes|on est|pour|a)\s+(\d+|deux|trois|quatre|cinq|six|sept|huit|neuf|dix)\b(?!\s*(?:€|eur|[.,]\d))/,
    )?.[1] ??
    t.match(/\b(seul|seule)\b/)?.[1] ??
    (prior.ask === "people"
      ? t
          .trim()
          .match(/^(\d+|deux|trois|quatre|cinq|six|sept|huit|neuf|dix)$/)?.[1]
      : undefined);
  let people = n ? (counts[n] ?? Number(n)) : prior.people;
  let advanced = prior.advanced ?? false;
  if (
    /multiling|plusieurs langues|deux langues|biling|concurrent|prive|maintenance|infoger|sauvegarde|\bgere\b/.test(
      t,
    )
  )
    advanced = true;
  if (
    /sans (?:maintenance|concurrent|guide prive)|une seule langue|en groupe|pas de (?:visite privee|maintenance)|non gere/.test(
      t,
    )
  )
    advanced = false;
  const each = /par personne|chacun|par adulte/.test(t)
    ? true
    : /en tout|au total|global/.test(t)
      ? false
      : prior.each || false;
  let place = prior.place;
  if (/\bparis\b|capitale francaise/.test(t)) place = "Paris";
  if (
    /\b(?:lyon|marseille|rome|londres|barcelone|nice|madrid|new york|bordeaux|berlin)\b/.test(
      t,
    )
  )
    place = "autre";
  const strict =
    value !== undefined
      ? /moins de|inferieur a|sous les/.test(t)
      : prior.strict;
  const state = { sector, people, budget, advanced, each, place, strict };
  if (/\$|dollars?|chf|francs?|par an\b|annuel/.test(t))
    return { ...state, budget: undefined, ask: "budget" };
  if (sector === "voyage" && /enfant|mineur|fauteuil|mobilite reduite/.test(t))
    return { ...state, ask: "specific" };
  if (!sector) return { ...state, ask: "sector" };
  if (sector === "voyage" && place === "autre")
    return { ...state, ask: "outside" };
  if (sector === "voyage" && !place) return { ...state, ask: "place" };
  if (
    sector === "voyage" &&
    (!Number.isInteger(people) || people < 1 || people > 99)
  )
    return { ...state, ask: "people" };
  if (!Number.isFinite(budget) || budget < 0 || budget > 1000000)
    return { ...state, ask: "budget" };
  return { ...state, ask: null };
}
export function compare(s) {
  if (s.ask || !Object.hasOwn(sectors, s.sector)) return [];
  const qty = s.sector === "voyage" ? s.people : 1;
  const cap = s.budget * (s.each ? qty : 1);
  return offers
    .filter((x) => x.sector === s.sector)
    .map((x) => {
      const total = x.price * qty;
      const reason =
        s.advanced && "ACEG".includes(x.id)
          ? "Option demandée absente"
          : total > cap || (s.strict && total === cap)
            ? "Dépasse le budget"
            : "Compatible";
      return { ...x, total, reason, eligible: reason === "Compatible" };
    })
    .sort(
      (a, b) => Number(b.eligible) - Number(a.eligible) || a.total - b.total,
    );
}

export function createDemo(selection, qty, id) {
  const offer = offers.find((x) => x.id === selection);
  if (
    !offer ||
    !Number.isInteger(qty) ||
    qty < 1 ||
    qty > 99 ||
    (offer.sector !== "voyage" && qty !== 1) ||
    !id
  )
    throw Error("Scénario invalide");
  return {
    mode: "simulation",
    selection,
    qty,
    id,
    step: "clic",
    estimated: offer.fee * qty,
    confirmed: 0,
    received: 0,
  };
}
export function advance(d, step, ref) {
  const next = {
    clic: ["attribuée", "annulée"],
    attribuée: ["confirmée", "annulée"],
    confirmée: ["encaissée", "annulée"],
  };
  if (d.mode !== "simulation" || ref !== d.id || !next[d.step]?.includes(step))
    throw Error("Étape interdite");
  const clean = createDemo(d.selection, d.qty, d.id);
  return {
    ...clean,
    step,
    estimated: step === "annulée" ? 0 : clean.estimated,
    confirmed: ["confirmée", "encaissée"].includes(step) ? clean.estimated : 0,
    received: step === "encaissée" ? clean.estimated : 0,
  };
}
