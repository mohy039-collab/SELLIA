/** Calculateur indépendant, aucune demande commerciale envoyée. */
function number(value, name) {
  if (typeof value !== "string" && typeof value !== "number") throw Error(name+" : valeur manquante");
  const input=String(value).trim().replace(",",".");
  if (!/^\d+(?:\.\d{1,4})?$/.test(input)) throw Error(name+" : saisir un montant positif ou zéro");
  const n=Number(input);
  if (!Number.isFinite(n)||n>100000000) throw Error(name+" : valeur hors limite");
  return n;
}
const round=n=>Math.round((n+Number.EPSILON)*100)/100;
export function calculate(data) {
  const q=number(data.quantity,"Quantité"),moq=number(data.moq,"Quantité minimale");
  if (!Number.isSafeInteger(q)||!Number.isSafeInteger(moq)||q<1||moq<1||q>1000000||moq>1000000) throw Error("Quantités entières entre 1 et 1 000 000");
  const local=number(data.localUnit,"Prix unitaire local")*q+number(data.localExtras,"Frais locaux");
  const importGoods=number(data.importUnit,"Prix unitaire importé")*q;
  const importExtras=["shipping","insurance","duty","brokerage","nonRecoverableVat","other"].reduce((t,k)=>t+number(data[k],k),0);
  const imp=importGoods+importExtras;
  if (q<moq) return {quantity:q,moq,eligible:false,reason:"Quantité minimale du fournisseur non atteinte."};
  return {quantity:q,moq,eligible:true,localTotal:round(local),importTotal:round(imp),
    localUnit:round(local/q),importUnit:round(imp/q),difference:round(local-imp),
    recommendation:local>imp?"import_moins_cher":local<imp?"local_moins_cher":"equivalent",
    caveat:"Estimation d'après vos saisies ; ni devis, ni validation douanière ou fournisseur."};
}
