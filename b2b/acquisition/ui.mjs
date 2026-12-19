import {calculate} from "./calcul.mjs";
const form=document.querySelector("#calc"),result=document.querySelector("#result"),err=document.querySelector("#error"),download=document.querySelector("#download");
const eur=n=>n.toLocaleString("fr-FR",{style:"currency",currency:"EUR"});
let last=null;
const el=(tag,text)=>{const x=document.createElement(tag);x.textContent=text;return x;};
function reset(){result.hidden=true;download.hidden=true;err.textContent="";last=null;}
form.addEventListener("input",reset);
form.addEventListener("submit",e=>{
  e.preventDefault();reset();
  try{
    const calc=calculate(Object.fromEntries(new FormData(form)));
    result.replaceChildren(el("h2","Résultat de votre comparaison"));result.hidden=false;
    if(!calc.eligible){result.append(el("p",calc.reason));return;}
    const totals=document.createElement("div");totals.className="totals";
    for(const [label,value,unit] of [["Fournisseur local / UE",calc.localTotal,calc.localUnit],["Fournisseur international",calc.importTotal,calc.importUnit]]){
      const col=document.createElement("div");col.append(el("span",label),el("strong",eur(value)),el("span",eur(unit)+" / unité"));totals.append(col);
    }
    const conclusion=calc.difference>0?"L'import est moins cher de "+eur(calc.difference):calc.difference<0?"Le fournisseur local est moins cher de "+eur(-calc.difference):"Coût identique.";
    result.append(totals,el("h3",conclusion),el("p",calc.caveat));
    last=calc;download.hidden=false;
  }catch(e){err.textContent=e.message;}
});
download.addEventListener("click",()=>{
  if(!last)return;
  const url=URL.createObjectURL(new Blob([JSON.stringify({mode:"estimation_locale_non_envoyee",...last},null,2)],{type:"application/json"}));
  const a=document.createElement("a");a.href=url;a.download="sellia-comparatif.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),500);
});
