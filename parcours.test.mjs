import test from "node:test";
import assert from "node:assert/strict";
import { parse, compare, advance, createDemo } from "./parcours.mjs";
const select = (t) => compare(parse(t)).find((x) => x.eligible)?.id;
test("budget absent", () =>
  assert.equal(parse("boutique en ligne").ask, "budget"));
test("besoin inconnu", () =>
  assert.equal(parse("besoin de pneus à 60 €").ask, "sector"));
test("privatisation", () =>
  assert.equal(
    select("Paris en visite privée pour 2 personnes 120 euros"),
    "F",
  ));
test("budget de groupe", () =>
  assert.equal(select("Paris à deux pour 39 euros"), undefined));
test("par personne", () =>
  assert.equal(select("Paris à deux pour 21 euros par personne"), "E"));
test("seuil strict", () =>
  assert.equal(select("boutique moins de 25 euros"), undefined));
test("maintenance", () =>
  assert.equal(select("Hébergement WordPress géré pour 60 €"), "H"));
test("coût prioritaire", () => assert.equal(select("boutique 200 €"), "A"));
test("multilingue", () =>
  assert.equal(select("boutique bilingue 50 €"), undefined));
test("budget incompatible", () =>
  assert.equal(parse("outil SEO 500 CHF").ask, "budget"));
test("hors zone", () =>
  assert.equal(parse("visite guidée de Lyon").ask, "outside"));
test("ambiguïté accessibilité", () =>
  assert.equal(parse("Paris en fauteuil à deux pour 100 €").ask, "specific"));
test("suite dialogue", () =>
  assert.equal(compare(parse("120", parse("SEO concurrents")))[0].id, "D"));
const demo = () => createDemo("E", 2, "ref");
test("simulation complète", () =>
  assert.equal(
    ["attribuée", "confirmée", "encaissée"].reduce(
      (d, stage) => advance(d, stage, "ref"),
      demo(),
    ).received,
    4,
  ));
test("annulation", () =>
  assert.equal(advance(demo(), "annulée", "ref").estimated, 0));
test("mauvaise référence", () =>
  assert.throws(() => advance(demo(), "attribuée", "autre")));
test("double confirmation", () =>
  assert.throws(() =>
    advance(advance(demo(), "attribuée", "ref"), "attribuée", "ref"),
  ));
test("ordre interdit", () =>
  assert.throws(() => advance(demo(), "encaissée", "ref")));
test("production interdite", () =>
  assert.throws(() =>
    advance({ ...demo(), mode: "réel" }, "attribuée", "ref"),
  ));
