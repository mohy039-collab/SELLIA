import { getLlama, LlamaChatSession } from "node-llama-cpp";
import { writeFileSync } from "node:fs";
const trials = [
  ["Je lance une boutique avec 30 euros par mois.", "vente", "A"],
  ["Il me faut une boutique multilingue. 70 € maximum.", "vente", "B"],
  ["Je veux ouvrir une boutique. Quel budget prévoir ?", "vente", "question"],
  ["Boutique en plusieurs langues à moins de 40 euros.", "vente", "aucune"],
  ["Mon site a besoin d’un audit SEO, budget 60 €.", "seo", "C"],
  ["Je veux suivre mes concurrents sur Google pour 120 euros.", "seo", "D"],
  ["Pour 30 € je veux analyser mon référencement naturel.", "seo", "aucune"],
  [
    "Quel outil pour mieux apparaître dans les moteurs de recherche ?",
    "seo",
    "question",
  ],
  ["Visiter Paris à pied à deux pour 50 euros au total.", "voyage", "E"],
  [
    "Nous sommes trois à Paris, visite privée pour 160 € au total.",
    "voyage",
    "F",
  ],
  ["Je cherche une visite de Paris pour 40 € en tout.", "voyage", "question"],
  ["Je veux une voiture à 500 €.", "autre", "aucune"],
];
const llama = await getLlama({ gpu: false, build: "never" });
const model = await llama.loadModel({ modelPath: process.argv[2] });
const ctx = await model.createContext({ contextSize: 1024, threads: 2 });
const grammar = await llama.createGrammarForJsonSchema({
  type: "object",
  properties: {
    besoin: { enum: ["vente", "seo", "voyage", "autre"] },
    choix: { enum: ["A", "B", "C", "D", "E", "F", "question", "aucune"] },
  },
});
const seq = ctx.getSequence();
const report = [];
for (let [query, intent, choice] of trials) {
  const session = new LlamaChatSession({ contextSequence: seq });
  const prompt =
    "Classe le besoin et choisis l’offre compatible la moins chère. Vente en ligne : A boutique 25 €, B boutique multilingue 60 €. SEO : C audit 45 €, D audit et concurrents 100 €. Voyage à Paris : E visite à pied 20 € par personne, F visite privée 50 € par personne. Si budget ou nombre de voyageurs manque : question. Si impossible, hors budget ou autre domaine : aucune. Demande : " +
    query;
  const start = Date.now();
  const output = grammar.parse(
    await session.prompt(prompt, { grammar, temperature: 0, maxTokens: 60 }),
  );
  report.push({ query, intent, choice, ...output, ms: Date.now() - start });
  session.dispose({ disposeSequence: false });
  writeFileSync(process.argv[3], JSON.stringify(report, null, 2));
}
console.log(
  report.filter((x) => x.besoin === x.intent).length,
  report.filter((x) => x.choix === x.choice).length,
);
await llama.dispose();
