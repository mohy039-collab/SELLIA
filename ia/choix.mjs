// Qwen choisit des options vérifiées. Aucune sortie libre ne part sur le Web.
import {getLlama,LlamaChatSession} from 'node-llama-cpp'
import {readFileSync} from 'node:fs'
const options=JSON.parse(readFileSync(0,'utf8'))
const llama=await getLlama({gpu:false,build:"never"})
try{
const model=await llama.loadModel({modelPath:process.argv[2]})
const context=await model.createContext({contextSize:1536,threads:2})
const session=new LlamaChatSession({contextSequence:context.getSequence()})
const grammar=await llama.createGrammarForJsonSchema({
 type:"object",properties:{
 dossier:{enum:options.map(x=>x.id)},
 angle:{enum:["comparatif","guide","simulation"]},
 frein:{enum:["prix","disponibilité","conditions"]}}
})
const prompt="Tu prépares une étude de marché sans publicité. Sélectionne une piste pour vérifier la demande. Favorise une commission intéressante et les preuves de réservation récentes. Pénalise les essais répétés sans question pertinente. Choisis l'angle éditorial et le frein d'achat à étudier. Les questions ne sont pas des ventes. Voici les options : "+JSON.stringify(options)
const result=await session.prompt(prompt,{grammar,maxTokens:120,temperature:0})
console.log(JSON.stringify(grammar.parse(result)))
}finally{await llama.dispose()}
