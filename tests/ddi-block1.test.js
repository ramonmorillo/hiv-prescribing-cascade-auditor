'use strict';
const {CE,loadKB,assert,assertEqual,reset,summary}=require('./helpers');
const RC=require('../report-contract.js');
const PAIRS=[
['010','Darunavir/ritonavir','Fluticasona','Darunavir/ritonavir','Fluticasone','fluticasone','ritonavir'],
['010','Kaletra','Budesonida','Kaletra','Budesonide','budesonide','ritonavir'],
['020','Symtuza','Amiodarona','Symtuza','Amiodarone','amiodarone','cobicistat'],
['020','Evotaz','Dronedarona','Evotaz','Dronedarone','dronedarone','cobicistat'],
['014','Biktarvy','Sulfato ferroso','Biktarvy','Ferrous sulfate','ferrous sulfate','bictegravir'],
['014','Tivicay','Sulfato ferroso','Tivicay','Ferrous sulfate','ferrous sulfate','dolutegravir'],
['014','Isentress','Sulfato ferroso','Isentress','Ferrous sulfate','ferrous sulfate','raltegravir'],
['034','Intelence','Clopidogrel','Intelence','Clopidogrel','clopidogrel','etravirine']];
function run(){
 reset(); console.log('== ddi-block1.test.js ==');
 const kb=loadKB('prod'), dev=loadKB('dev');
 assertEqual('prod/dev synchronized',kb.ddiWatchlist,dev.ddiWatchlist);
 assertEqual('version',kb.ddiWatchlist.version,'1.12.0');
 const rules=kb.ddiWatchlist.interactions.filter(x=>x.status!=='merged');
 assertEqual('active count',rules.length,59);
 const expected={DDI010:'MAJOR',DDI020:'CONTRAINDICATED',DDI014:'MAJOR',DDI034:'MODERATE'};
 for(const [id,severity] of Object.entries(expected)){
  let rule=rules.find(x=>x.id===id);assertEqual(id+' severity unchanged',rule.severity,severity);
  assertEqual(id+' independent validation pending',rule.review_status,'pending_independent_clinical_validation');
 }
 // All 112 originally documented scenarios, no replacement of prior oracles.
 for(const [id,aes,bes,aen,ben,bkey,akey] of PAIRS)for(const [lang,a,b] of [['es',aes,bes],['en',aen,ben]]){
 const scenarios=lang==='es'?[['active',`Toma ${a}. Toma ${b}.`,true],['stop',`Toma ${a}. Suspendió ${b}.`,false],['negation',`Toma ${a}. No toma ${b}.`,false],['negated-stop',`Toma ${a}. No se suspendió ${b}.`,true],['restart',`Toma ${a}. Suspendió ${b}; reinició ${b}.`,true],['duplicate',`Toma ${a}. Toma ${b}. ${b}.`,true],['future',`Toma ${a}. Se plantea suspender ${b}, que sigue tomando.`,true]]:[['active',`Taking ${a}. Taking ${b}.`,true],['stop',`Taking ${a}. Stopped ${b}.`,false],['negation',`Taking ${a}. No ${b}.`,false],['negated-stop',`Taking ${a}. ${b} was not discontinued.`,true],['restart',`Taking ${a}. Stopped ${b}; restarted ${b}.`,true],['duplicate',`Taking ${a}. Taking ${b}. ${b}.`,true],['future',`Taking ${a}. Plans to stop ${b}, still taking ${b}.`,true]];
 for(const [scenario,note,on] of scenarios){
   const label=[id,akey,bkey,lang,scenario].join(':');
   const m=CE.buildCaseModel(note,kb,{lang}), active=m.activeMedications.map(x=>x.normalized_name), inactive=m.inactiveOrNegatedMedications.map(x=>x.normalized_name),ids=m.currentInteractions.map(x=>x.id);
   assert(label+' active A',active.includes(akey));
   assert(label+' B state',on?active.includes(bkey):!active.includes(bkey)&&inactive.includes(bkey));
   assertEqual(label+' exact alert',ids,on?['DDI'+id]:[]);
   assertEqual(label+' no duplicates',new Set(active).size,active.length);
 }
 }
 const model=(n,l='es')=>CE.buildCaseModel(n,kb,{lang:l});
 const find=(n,id,l='es')=>model(n,l).currentInteractions.find(x=>x.id===id);
 const cation=n=>find(n,'DDI014');
 // True oral exposure/uncertainty vs explicit generic lab or IV only.
 for(const [l,n] of [['es','Biktarvy. Hierro sérico 50 µg/dL.'],['en','Biktarvy. Serum iron 50 ug/dL.'],['es','Biktarvy. Hierro bajo.'],['en','Biktarvy. Iron deficiency.'],['es','Biktarvy. Hierro intravenoso.'],['en','Biktarvy. IV iron.'],['en','Biktarvy. Iron 50 ug/dL.']]){
  const m=model(n,l);assert(n+' no oral interaction',!m.currentInteractions.some(x=>x.id==='DDI014'));
  assert(n+' trace',m.interactionApplicabilityExclusions.some(x=>x.rule_id==='DDI014'&&x.evidence_spans.length&&x.evidence_reasons.length));
  assert(n+' reconciliation visible',m.missingInformation.some(x=>x.type==='ddi014_iron_reconciliation'));
 }
 for(const n of ['Biktarvy. Sulfato ferroso.','Biktarvy. Hierro.','Biktarvy. Hierro sérico 50 µg/dL. Toma sulfato ferroso.','Biktarvy. IV iron. Taking ferrous sulfate.','Biktarvy. Iron IV or oral.','Biktarvy. Hierro oral o IV.','Biktarvy. Toma hierro. Hierro sérico 50 µg/dL.','Biktarvy. Toma hierro oral.']){
  assert(n+' retain possible oral interaction',!!cation(n));
 }
 let reviewedRaw=model('Biktarvy. Serum iron 50 ug/dL.','en');
 const reviewed=CE.buildCaseModel('Biktarvy. Serum iron 50 ug/dL.',kb,{lang:'en',reviewedInput:{medications:reviewedRaw.activeMedications}});
 assert('explicit professional confirmation retains iron exposure',reviewed.currentInteractions.some(i=>i.id==='DDI014'));
 assertEqual('excluded Fe not listed when calcium present',cation('Biktarvy. Serum iron 50 ug/dL. Calcium carbonate.').active_participants_b,['calcium carbonate']);
 // Context is not inferred: conditional guidance even when note asserts a schedule.
 for(const n of ['Isentress 400 mg dos veces al día. Carbonato cálcico.','Isentress 1200 mg una vez al día. Carbonato cálcico.','Isentress. Carbonato cálcico.']){
   let x=cation(n);assert(n+' both RAL conditional scenarios',x.management_es.includes('400 mg')&&x.management_es.includes('1200 mg')&&x.applicability_note_es.includes('no contraindicación'));
 }
 for(const n of ['Biktarvy. Calcium carbonate.','Biktarvy. Embarazo. Carbonato cálcico.']){
   let x=cation(n);assert(n+' pregnancy not assumed',x.management_es.includes('embarazo')&&x.management_en.includes('pregnancy'));
 }
 for(const n of ['Tivicay. Sulfato ferroso con comida.','Tivicay. Sulfato ferroso en ayunas.']){
  let x=cation(n);assert(n+' food conditional',x.management_es.includes('comida')&&x.management_es.includes('ayunas'));
 }
 let x=cation('Biktarvy. Tivicay. Calcium carbonate. Ferrous sulfate.');
 assertEqual('4 actual pairs (no unrelated RAL)',x.active_pair_guidance.length,4);
 assert('no unobserved Mg/Al',x.active_pair_guidance.every(g=>g.b.every(b=>['calcium carbonate','ferrous sulfate'].includes(b))));
 assert('source per pair',x.active_pair_guidance.every(g=>g.sources.length>0));
 for(const lang of ['es','en']){
  let v=RC.interactionView(x,lang);assertEqual('reported version '+lang,v.ddi_kb_version,'1.12.0');
  assertEqual('reported guidance '+lang,v.active_pair_guidance.length,4);
  assertEqual('reported management '+lang,v.management,x['management_'+lang]);
  assert('reported sources '+lang,v.active_pair_guidance.every(g=>g.sources.length&&g.guidance));
 }
 for(const [note,id] of [['Genvoya. Fluticasona.','DDI010'],['Norvir. Amiodarona.','DDI020'],['Norvir. Dronedarona.','DDI020'],['Efavirenz. Clopidogrel.','DDI034'],['Rezolsta. Dronedarona.','DDI020'],['Genvoya. Amiodarona.','DDI020'],['Genvoya. Dronedarona.','DDI020'],['Tybost. Dronedarona.','DDI020']])assert(note+' expected',!!find(note,id));
 for(const [note,id] of [['Doravirina. Clopidogrel.','DDI034'],['Genvoya. Digoxina.','DDI020'],['Norvir. Beclometasona.','DDI010'],['Suspendió Symtuza. Amiodarona.','DDI020'],['Stopped Biktarvy. Ferrous sulfate.','DDI014']])assert(note+' no target',!find(note,id));
 assert('EFV text direction corrected',find('Efavirenz. Clopidogrel.','DDI034').consequence_es.includes('disminución del efecto antiagregante'));
 assert('ETR clinical uncertainty explicit',find('Intelence. Clopidogrel.','DDI034').consequence_en.includes('not established'));
 // All 21 scoped pair guidance entries are unique, no unsupported input.
 const r=rules.find(x=>x.id==='DDI014'), flat=r.pair_guidance.flatMap(g=>g.b.map(b=>g.a+'|'+b));
 assertEqual('guidance covers all DDI014 pairs',flat.length,21);
 assertEqual('no duplicate guidance pairs',new Set(flat).size,flat.length);
 const result=summary(); console.log('  -> '+result.pass+' passed, '+result.fail+' failed');return result.fail===0;
}
module.exports={run};
if(require.main===module)process.exit(run()?0:1);
