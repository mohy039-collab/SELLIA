import { sectors, parse, compare, createDemo } from "./parcours.mjs";
const $ = (q) => document.querySelector(q);
const area = $("textarea");
const examples = [
  ["vente", "Ouvrir une boutique multilingue pour 75 € par mois"],
  ["voyage", "Visiter Paris à deux avec 60 € en tout"],
  ["seo", "Comparer mon SEO à celui de mes concurrents"],
  ["web", "Héberger un site WordPress avec maintenance"],
];
const privateDemo = location.pathname.startsWith("/essai/");
const id = crypto.randomUUID();
let current = {},
  sequence = Promise.resolve();
function record(stage, fields = {}) {
  if (!privateDemo) return;
  sequence = sequence.then(async () => {
    const r = await fetch("/simulation", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Sellia": "simulation" },
      body: JSON.stringify({ id, stage, ...fields }),
    });
    if (!r.ok) throw Error("Échec de mesure simulée");
  });
}
record("visite");
function button(text, action, parent) {
  const b = document.createElement("button");
  b.textContent = text;
  b.onclick = action;
  parent.append(b);
  return b;
}
for (const [k, q] of examples) {
  const b = button(
    q,
    () => {
      area.value = q;
      submit();
    },
    $(".grid"),
  );
  const label = document.createElement("span");
  label.textContent = sectors[k] + " ↗";
  b.prepend(label);
}
function submit() {
  const text = area.value.trim();
  if (!text) return area.focus();
  current = parse(text, current);
  area.value = "";
  render();
}
$("form").onsubmit = (e) => {
  e.preventDefault();
  submit();
};
area.onkeydown = (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    submit();
  }
};
$("#reset").onclick = () => location.reload();
function render() {
  const s = current;
  $("#examples").hidden = true;
  $("#reset").hidden = false;
  const box = $("#questions"),
    result = $("#answers");
  box.replaceChildren();
  result.replaceChildren();
  const questions = {
    specific:
      "Je ne peux pas vérifier les conditions d’accueil pour cette demande. Aucune recommandation.",
    sector: "Je couvre quatre domaines. Lequel correspond à votre projet ?",
    place: "Dans quelle ville ? Je couvre uniquement Paris pour cet essai.",
    outside:
      "Cette destination est hors périmètre. Je couvre Paris uniquement.",
    people: "Combien de personnes participeront ? (1 à 99)",
    budget:
      s.sector === "voyage"
        ? "Quel est votre budget total en euros ?"
        : "Quel est votre budget mensuel en euros ?",
  };
  const chips = [
    sectors[s.sector],
    s.place === "Paris" ? "Paris" : null,
    s.sector === "voyage" && s.people ? s.people + " pers." : null,
    s.budget != null ? s.budget + " €" + (s.each ? " par personne" : "") : null,
  ];
  $("#dialogue").textContent = chips.filter(Boolean).join(" · ");
  $("form").hidden = !s.ask || ["outside", "specific"].includes(s.ask);
  if (s.ask) {
    if (["outside", "specific"].includes(s.ask))
      box.textContent = questions[s.ask];
    else {
      const question = document.createElement("h2");
      question.textContent = questions[s.ask];
      box.append(question);
      area.placeholder = questions[s.ask];
      $("form button").textContent = "Répondre →";
      if (s.ask === "sector")
        for (const [k, label] of Object.entries(sectors))
          button(
            label,
            () => {
              current = parse("", { ...current, sector: k });
              render();
            },
            box,
          );
      if (s.ask === "people")
        for (const n of [1, 2, 3, 4])
          button(
            String(n),
            () => {
              area.value = String(n);
              submit();
            },
            box,
          );
      if (s.ask === "place")
        button(
          "Paris",
          () => {
            area.value = "Paris";
            submit();
          },
          box,
        );
      area.focus();
    }
    return;
  }
  const list = compare(s),
    best = list.find((x) => x.eligible);
  record("besoin", { sector: s.sector });
  result.innerHTML =
    "<h2>" +
    (best ? "Mon conseil · " + best.name : "Aucune offre compatible") +
    "</h2><p>" +
    (best
      ? "Le prix le plus bas qui respecte vos critères. La commission ne modifie pas le classement."
      : "Vérifiez votre budget ou modifiez vos critères. Aucun transfert au vendeur.") +
    '</p><div class="grid"></div>';
  if (best) record("conseil", { offer: best.id });
  for (const x of list) {
    const card = document.createElement("article");
    card.className = x === best ? "best" : "";
    card.innerHTML =
      '<small class="' +
      (x.eligible ? "" : "status") +
      '">' +
      (x === best ? "RECOMMANDÉ" : x.reason.toUpperCase()) +
      "</small><h3>" +
      x.name +
      '</h3><div class="price">' +
      x.total +
      " € " +
      (s.sector === "voyage" ? "au total" : "par mois") +
      "</div><p>" +
      x.note +
      "</p>";
    if (x.eligible) {
      const qty = s.sector === "voyage" ? s.people : 1;
      const info = document.createElement("p");
      info.textContent =
        "Commission fictive possible pour SELLIA : " + x.fee * qty + " €.";
      card.append(info);
      button(
        "Essayer chez le vendeur →",
        async () => {
          const d = createDemo(x.id, qty, id);
          record("clic", { offer: x.id, qty });
          try {
            await sequence;
          } catch {
            card.append(" Mesure indisponible. Recommencez.");
            return;
          }
          sessionStorage.setItem("vente.demo", JSON.stringify(d));
          location.assign("vendeur.html");
        },
        card,
      );
    }
    result.querySelector(".grid").append(card);
  }
  result.scrollIntoView({ block: "start" });
}
