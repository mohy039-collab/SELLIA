import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { once } from "node:events";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
const HOME = mkdtempSync(tmpdir() + "/sellia-");
const origin = "http://127.0.0.1:8787";
const api = origin + "/api?mode=Simulation";
let child;
async function start() {
  child = spawn(process.execPath, ["server.mjs"], {
    env: { ...process.env, HOME },
    stdio: "inherit",
  });
  await wait(600);
  assert.equal(child.exitCode, null);
}
async function stop() {
  const exit = once(child, "exit");
  child.kill("SIGKILL");
  await exit;
}
const headers = { origin, "X-Sellia": "1" };
const post = (action, h = headers) =>
  fetch(api + "&action=" + encodeURIComponent(action), {
    method: "POST",
    headers: h,
  });
const state = async () => await (await fetch(api)).json();
try {
  await start();
  assert.equal((await post("Démarrer", {})).status, 403);
  assert.equal(
    (await post("Démarrer", { ...headers, origin: "https://example.org" }))
      .status,
    403,
  );
  assert.equal((await post("Acheter")).status, 403);
  assert.equal((await fetch(origin + "/api?mode=Production")).status, 403);
  assert.equal((await fetch(origin + "/server.mjs")).status, 403);
  console.log("5 accès refusés");
  assert.equal((await post("Démarrer")).status, 200);
  await wait(1200);
  const pending = (await state()).queue.length;
  assert(pending > 0 && pending < 6);
  await stop();
  await start();
  await wait(6000);
  const s = await state();
  assert.equal(s.results.length, 6);
  assert.equal(s.log.length, 7);
  assert.equal(s.reports.length, 1);
  console.log("Reprise vérifiée sans doublon");
} finally {
  if (child?.exitCode === null && !child.killed) await stop();
}
