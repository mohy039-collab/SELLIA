import test from "node:test";
import assert from "node:assert/strict";
import { initial, tick, command, rank } from "./engine.mjs";
import data from "./sources.json" with { type: "json" };
function start(mode) {
  let s = initial(mode);
  command(s, "Démarrer", 1);
  return s;
}
function finish(s) {
  for (let i = 0; i < 6; i++) tick(s, data, 1000 + i * 1000);
  return s.results;
}
test("production", () => assert.throws(() => initial("Production")));
test("budget", () => assert.throws(() => tick({ ...start(), cost: 1 }, data)));
test("commande interdite", () =>
  assert.throws(() => command(start(), "Envoyer")));
test("sources uniques", () =>
  assert.throws(() => rank(data.map(() => data[0]))));
test("classement", () => {
  let r = rank(data);
  assert.ok(r[0].score >= r[1].score);
});
test("observation sans offre ni commission", () =>
  assert.deepEqual(
    finish(start()).map((a) => a.length),
    [4, 0, 4, 0, 0, 1],
  ));
test("simulation au centime", () =>
  assert.equal(
    finish(start("Simulation"))[4].reduce((a, b) => a + b.cents, 0),
    2847,
  ));
test("reprise", () => {
  let s = start();
  tick(s, data, 1);
  s = structuredClone(s);
  finish(s);
  assert.equal(s.results.length, 6);
  assert.equal(s.log.length, 7);
});
test("pause", () => {
  let s = start();
  command(s, "Pause");
  assert.equal(tick(s, data), false);
});
test("arrêt", () => {
  let s = start();
  tick(s, data);
  command(s, "Arrêter");
  assert.deepEqual(s.queue, []);
});
test("relances limitées", () => {
  let s = start();
  for (let t of [1, 5001, 15001]) tick(s, [], t);
  assert.equal(s.status, "Erreur");
});
test("période et dédoublonnage", () => {
  let s = start();
  finish(s);
  assert.equal(tick(s, data, 8000), false);
  assert.equal(tick(s, data, s.due), true);
  assert.equal(s.reports.length, 1);
});
test("régression linéaire hebdomadaire", () => {
  const copy = structuredClone(data);
  for (let r of copy)
    r.downloads
      .slice(-28)
      .forEach((x, i) => (x.downloads = 1 + Math.floor(i / 7)));
  assert.equal(rank(copy)[0].estimate, 35);
});
test("série trouée refusée", () => {
  const copy = structuredClone(data);
  copy[1].downloads.pop();
  assert.throws(() => rank(copy));
});
