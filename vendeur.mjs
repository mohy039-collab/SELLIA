import { createDemo, advance, offers } from "./parcours.mjs";
const box = document.querySelector("section");
const saved = JSON.parse(sessionStorage.getItem("vente.demo") || "null");
if (saved && saved.mode === "simulation") {
  const { id, selection, qty } = saved;
  let d = createDemo(selection, qty, id);
  const product = offers.find((o) => o.id === selection);
  const stages = ["clic", "attribuée", "confirmée", "encaissée"];
  const titles = [
    "Clic associé",
    "Vente attribuée",
    "Commission confirmée",
    "Commission encaissée",
  ];
  const actions = [
    "Simuler la vente",
    "Confirmer la commission",
    "Simuler l’encaissement",
  ];
  if (saved.step === "annulée") d = advance(d, "annulée", id);
  else
    for (let i = 1; i <= stages.indexOf(saved.step); i++)
      d = advance(d, stages[i], id);
  function draw() {
    const index = stages.indexOf(d.step);
    box.innerHTML =
      "<small>" +
      product.name +
      " · " +
      product.price * qty +
      " €</small><h2>" +
      (titles[index] || "Annulation") +
      " · simulation</h2><p>Prévision initiale active : " +
      d.estimated +
      " €<br>Dont confirmé : " +
      d.confirmed +
      " €<br>Dont encaissé : " +
      d.received +
      " €</p>";
    if (!actions[index]) return;
    for (const [label, next] of [
      [actions[index], stages[index + 1]],
      ["Annuler", "annulée"],
    ]) {
      const b = document.createElement("button");
      b.textContent = label;
      b.className = next === "annulée" ? "secondary" : "";
      b.onclick = async () => {
        for (const node of box.querySelectorAll("button")) node.disabled = true;
        const update = advance(d, next, id);
        if (location.pathname.startsWith("/essai/")) {
          const r = await fetch("/simulation", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Sellia": "simulation",
            },
            body: JSON.stringify({ id, stage: next }),
          });
          if (!r.ok) {
            box.textContent = "Événement refusé ou déjà enregistré.";
            return;
          }
        }
        d = update;
        sessionStorage.setItem("vente.demo", JSON.stringify(d));
        draw();
      };
      box.append(b);
    }
  }
  draw();
}
