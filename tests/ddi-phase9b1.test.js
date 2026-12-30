'use strict';
const {CE,loadKB,assert,assertEqual,reset,summary}=require('./helpers');
const {interactionView}=require('../report-contract');
const {createHash}=require('crypto');
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const inducers=['rifampicin','rifapentine','carbamazepine','oxcarbazepine','phenytoin','phenobarbital'];
const es={rilpivirine:'rilpivirina',rifampicin:'rifampicina',rifapentine:'rifapentina',carbamazepine:'carbamazepina',oxcarbazepine:'oxcarbazepina',phenytoin:'fenitoína',phenobarbital:'fenobarbital',dofetilide:'dofetilida'};
function run(){
 reset();console.log('== ddi-phase9b1.test.js ==');
 const kb=loadKB('prod'),r=kb.ddiWatchlist.interactions;
 assertEqual('unchanged legacy rules (including merged)',hash(require('./ddi-phase9b3-legacy').legacyRules(r).filter(x=>!['DDI047','DDI062','DDI063','DDI064'].includes(x.id))),'24f49366500e6816cc099eeeb9cc804d60a867ad8c19bd4d1a4e207f75186cdb');
 assertEqual('unchanged DTG guidance',hash(r.find(x=>x.id==='DDI047').pair_guidance.find(g=>g.a==='dolutegravir')),'b1dda40003fa1021ce632aee3437c68ffafa3d5c848bbd108338c30e27ffffa8');
 assertEqual('unchanged dictionary entries',hash(require('./ddi-phase9b3-legacy').legacyDictionary(kb.drugDictionary.entries).filter(x=>!['rifapentine','oxcarbazepine'].includes(x.canonical))),'7301257ab3cb90912d7dbc0e045587dcc355f5610bd4221c34219715627ddaea');
 assertEqual('dictionary version',kb.drugDictionary.version,'1.6.0');
 assertEqual('dictionary size',kb.drugDictionary.entries.length,323);
 assertEqual('prod/dev identical',kb.ddiWatchlist,loadKB('dev').ddiWatchlist);
 const pairs=['cabotegravir','rilpivirine'].flatMap(a=>inducers.map(b=>[a,b,'DDI062'])).concat([['bictegravir','dofetilide','DDI047']]);
 assertEqual('new rule participants',r.find(x=>x.id==='DDI062').participants_b,inducers);
 assertEqual('new rule participants A',r.find(x=>x.id==='DDI062').participants_a,['cabotegravir','rilpivirine']);
 assertEqual('expanded BIC rule',r.find(x=>x.id==='DDI047').participants_a,['dolutegravir','bictegravir']);
 for(const id of ['DDI062','DDI047']){
  const rule=r.find(x=>x.id===id);assertEqual(id+' review gate',rule.review_status,'pending_independent_clinical_validation');
  assertEqual(id+' audit link',rule.review_proposal,'https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/95');
 }
 function check(note,l,expectedActive,expectedInactive,ids,pairset){
  const m=CE.buildCaseModel(note,kb,{lang:l}),a=m.activeMedications.map(x=>x.normalized_name),i=m.inactiveOrNegatedMedications.map(x=>x.normalized_name),hits=m.currentInteractions;
  assertEqual(note+' active',a.slice().sort(),expectedActive.slice().sort());
  assertEqual(note+' inactive/history',i.slice().sort(),expectedInactive.slice().sort());
  assert(note+' inactive timeline not used for clinical reasoning',m.inactiveOrNegatedMedications.every(x=>x.active_for_clinical_reasoning===false));
  assertEqual(note+' exact IDs',hits.map(x=>x.id).sort(),ids.slice().sort());
  assertEqual(note+' active unique',new Set(a).size,a.length);
  for(const x of hits){
   if(!['DDI047','DDI062'].includes(x.id))continue;
   assertEqual(note+' classification',[x.severity,x.alert_priority,x.regulatory_statuses],['CONTRAINDICATED','MAXIMUM',['contraindicated']]);
   const actual=x.active_pair_guidance.flatMap(g=>g.b.map(b=>g.a+'|'+b));
   assertEqual(note+' evidence only active pair(s)',actual.sort(),pairset.slice().sort());
   const v=interactionView(x,l);
   assertEqual(note+' export pairs',v.active_pair_guidance.flatMap(g=>g.b.map(b=>g.a+'|'+b)).sort(),pairset.slice().sort());
   for(const g of v.active_pair_guidance){
    assert(note+' sourced guidance',g.sources.length>0&&g.mechanism&&g.consequence);
    if(g.a==='bictegravir')assert(note+' FDA jurisdiction explicit',/FDA/.test(v.management)&&/AEMPS/.test(v.management));
   }
  }
 }
 for(const [a,b,id] of pairs)for(const l of ['es','en']){
  const A=l==='es'?(es[a]||a):a,B=l==='es'?(es[b]||b):b;
  const cases=l==='es'?[
   [`Toma ${A}. Toma ${B}.`,[a,b],[],true],
   [`Toma ${A}. Suspendió ${B}.`,[a],[b],false],
   [`Suspendió ${A}. Toma ${B}.`,[b],[a],false],
   [`Toma ${A}. No toma ${B}.`,[a],[b],false],
   [`No toma ${A}. Toma ${B}.`,[b],[a],false],
   [`Toma ${A}. No se suspendió ${B}.`,[a,b],[],true],
   [`No se suspendió ${A}. Toma ${B}.`,[a,b],[],true],
   [`Toma ${A}. Suspendió ${B}; reinició ${B}.`,[a,b],[b],true],
   [`Suspendió ${A}; reinició ${A}. Toma ${B}.`,[a,b],[a],true],
   [`Toma ${A}. Toma ${B}. ${A}. ${B}.`,[a,b],[],true],
   [`Toma ${A}. Se plantea suspender ${B}, que sigue tomando.`,[a,b],[],true],
   [`Toma ${A}. Toma ${B}. Se suspendió ${B}.`,[a],[b,b],false]
  ]:[
   [`Taking ${A}. Taking ${B}.`,[a,b],[],true],
   [`Taking ${A}. Stopped ${B}.`,[a],[b],false],
   [`Stopped ${A}. Taking ${B}.`,[b],[a],false],
   [`Taking ${A}. No ${B}.`,[a],[b],false],
   [`No ${A}. Taking ${B}.`,[b],[a],false],
   [`Taking ${A}. ${B} was not discontinued.`,[a,b],[],true],
   [`${A} was not discontinued. Taking ${B}.`,[a,b],[],true],
   [`Taking ${A}. Stopped ${B}; restarted ${B}.`,[a,b],[b],true],
   [`Stopped ${A}; restarted ${A}. Taking ${B}.`,[a,b],[a],true],
   [`Taking ${A}. Taking ${B}. ${A}. ${B}.`,[a,b],[],true],
   [`Taking ${A}. Plans to stop ${B}, still taking ${B}.`,[a,b],[],true],
   [`Taking ${A}. Taking ${B}. Stopped ${B}.`,[a],[b,b],false]
  ];
  for(const [n,act,inact,on] of cases)check(n,l,act,inact,on?[id]:[],on?[a+'|'+b]:[]);
 }
 for(const l of ['es','en']){
  check('Cabenuva. Cabotegravir. Rilpivirine. Rifampin. Oxcarbazepine.',l,['cabotegravir','rilpivirine','rifampicin','oxcarbazepine'],[],['DDI062'],['cabotegravir|rifampicin','cabotegravir|oxcarbazepine','rilpivirine|rifampicin','rilpivirine|oxcarbazepine']);
  check(l==='es'?'Suspendió Cabenuva. Toma rifapentina.':'Stopped Cabenuva. Taking rifapentine.',l,['rifapentine'],['cabotegravir','rilpivirine'],[],[]);
  check('Biktarvy. Bictegravir. Dofetilide.',l,['bictegravir','emtricitabine','tenofovir alafenamide','dofetilide'],[],['DDI047'],['bictegravir|dofetilide']);
  for(const product of ['Vocabria','Apretude','Edurant','Rekambys','Cabenuva']){
   const a=product==='Cabenuva'?['cabotegravir','rilpivirine']:['Vocabria','Apretude'].includes(product)?['cabotegravir']:['rilpivirine'];
   for(const b of ['rifabutin','dexamethasone'])check(product+'. '+b+'.',l,a.concat(b),[],b==='rifabutin'?['DDI063']:a.includes('rilpivirine')?['DDI064']:[],[]);
   for(const b of inducers)check(product+'. '+(l==='es'?(es[b]||b):b)+'.',l,a.concat(b),[],['DDI062'],a.map(x=>x+'|'+b));
  }
  for(const a of ['efavirenz','dolutegravir','bictegravir','ritonavir','cobicistat'])for(const b of ['rifapentine','oxcarbazepine'])check(a+'. '+b+'.',l,[a,b],[],[],[]);
 }
 const result=summary();console.log('  -> '+result.pass+' passed, '+result.fail+' failed');return result.fail===0;
}
module.exports={run};if(require.main===module)process.exit(run()?0:1);
