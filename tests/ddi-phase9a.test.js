'use strict';
const fs=require('fs'),path=require('path');
const {CE,loadKB,assert,assertEqual,reset,summary}=require('./helpers');
const RC=require('../report-contract.js');
const IDS=['DDI009','DDI024','DDI027','DDI030','DDI033','DDI036','DDI038','DDI042','DDI047','DDI048','DDI050','DDI055','DDI057','DDI058','DDI059'];
function expected(id,a,b){
 let severity='MODERATE',priority='MODERATE',status='monitor';
 if(['DDI009','DDI024','DDI038','DDI042','DDI057','DDI058'].includes(id))severity=priority='MAJOR';
 if(id==='DDI009'&&((a==='saquinavir'&&!['aripiprazole','itraconazole'].includes(b))||['moxifloxacin','haloperidol','ziprasidone'].includes(b))||
    id==='DDI024'&&a==='efavirenz'||id==='DDI042'&&a==='ritonavir'&&b==='voriconazole'||id==='DDI057'&&a==='efavirenz'&&b==='nilotinib'){priority='MAXIMUM';status='conditional_contraindication';}
 if(id==='DDI036'){
  if(a==='raltegravir'){}
  else if(['dolutegravir','cabotegravir','etravirine'].includes(a)){severity=priority='MAJOR';if(a==='cabotegravir')status='not_recommended';if(a==='etravirine')priority='MAXIMUM';}
  else {severity='CONTRAINDICATED';priority='MAXIMUM';status='contraindicated';}
 }
 if(id==='DDI047'||id==='DDI050'&&a==='efavirenz'&&b!=='sertraline'){severity='CONTRAINDICATED';priority='MAXIMUM';status='contraindicated';}
 if(id==='DDI058'||id==='DDI042'&&a==='cobicistat'&&b==='voriconazole'||id==='DDI009'&&a==='lopinavir'&&b==='voriconazole')status='not_recommended';
 return [severity,priority,status];
}
function run(){
 reset();console.log('== ddi-phase9a.test.js ==');
 const kb=loadKB('prod');const rules=kb.ddiWatchlist.interactions.filter(r=>r.status!=='merged');
 assertEqual('DEV/PROD identical',loadKB('dev').ddiWatchlist,kb.ddiWatchlist);
 assertEqual('version',kb.ddiWatchlist.version,'1.15.0');assertEqual('active rules',rules.length,65);
 const allPairs=rules.flatMap(r=>r.participants_a.flatMap(a=>r.participants_b.filter(b=>a!==b&&!(r.excluded_pairs||[]).some(([x,y])=>x===a&&y===b)).map(b=>[a,b].sort().join('|'))));
 assertEqual('pair count',allPairs.length,348);assertEqual('unique pairs',new Set(allPairs).size,348);
 for(const id of IDS){
  const r=rules.find(x=>x.id===id);
  assert(id+' source and status',r.review_sources.length>0&&r.review_status==='pending_independent_clinical_validation'&&/\/9[235]$/.test(r.review_proposal));
  assertEqual(id+' all exact pairs',r.pair_guidance.flatMap(g=>g.b.map(b=>g.a+'|'+b)).sort(),r.participants_a.flatMap(a=>r.participants_b.map(b=>a+'|'+b)).sort());
  for(const g of r.pair_guidance){
   assert(id+' sourced bilingual guidance and mechanism',g.es&&g.en&&g.mechanism_es&&g.mechanism_en&&g.consequence_es&&g.consequence_en&&g.sources.length);
   for(const b of g.b) assertEqual(id+' approved severity '+g.a+' '+b,[g.severity,g.alert_priority,g.regulatory_status],expected(id,g.a,b));
  }
 }
 const model=(n,l)=>CE.buildCaseModel(n,kb,{lang:l});
 let existing=0,candidate=0,product=0,rows=0;
 for(const block of [7,8]){
  const lines=fs.readFileSync(path.join(__dirname,'../docs/validation/ddi-block'+block+'-baseline-2026-12-28.tsv'),'utf8').trimEnd().split('\n').slice(1);
  assertEqual('block '+block+' baseline count',lines.length,block===7?1218:1162);
  for(const line of lines){
   const [id,a,b,scope,l,scenario,n,on,active0,inactive0,ids0,strict,unique,actual,severity,state]=line.split('\t');rows++;
   const label=[block,id,a,b,l,scenario].join(':');const m=model(n,l),active=m.activeMedications.map(x=>x.normalized_name),inactive=m.inactiveOrNegatedMedications.map(x=>x.normalized_name),ids=m.currentInteractions.map(x=>x.id);
   const expectedActive=active0.split(';').filter(Boolean),expectedInactive=inactive0.split(';').filter(Boolean),expectedIds=ids0.split(';').filter(Boolean);
   // The only permitted baseline deltas are the two new aliases and the 13 approved pairs.
   if(scope==='product-context'&&['rifapentine','oxcarbazepine'].includes(b)){
    if(on==='True')expectedActive.push(b);
    if(on==='False'||scenario==='restart')expectedInactive.push(b);
   }
   if(on==='True'&&scope==='product-context'&&['rifampicin','rifapentine','carbamazepine','oxcarbazepine','phenytoin','phenobarbital'].includes(b))expectedIds.push('DDI062');
   if(on==='True'&&scope==='product-context'&&b==='rifabutin')expectedIds.push('DDI063');
   if(on==='True'&&scope==='product-context'&&b==='dexamethasone'&&['Cabenuva','Rekambys','Edurant'].includes(a))expectedIds.push('DDI064');
   if(on==='True'&&scope==='proposed'&&a==='bictegravir'&&b==='dofetilide')expectedIds.push('DDI047');
   // PR100 explicitly authorizes only these additional candidate pairs.
   if(scope==='proposed'&&id==='DDI030'&&['diltiazem','verapamil','nicardipine'].includes(b)){
    if(b==='nicardipine'){
     if(on==='True')expectedActive.push(b);
     if(on==='False'||scenario==='restart')expectedInactive.push(b);
    }
    if(on==='True')expectedIds.push('DDI030');
   }
   if(scope==='proposed'&&on==='True'&&['CANDIDATE-QT','CANDIDATE-BDQ','CANDIDATE-BUP'].includes(id))
    expectedIds.push({'CANDIDATE-QT':'DDI065','CANDIDATE-BDQ':'DDI066','CANDIDATE-BUP':'DDI067'}[id]);
   assertEqual(label+' exact active',active.slice().sort(),expectedActive.sort());
   assertEqual(label+' exact inactive/historical',inactive.slice().sort(),expectedInactive.sort());
   assertEqual(label+' exact alert set including approved delta',ids.slice().sort(),expectedIds.sort());
   assertEqual(label+' unique alerts',new Set(ids).size,ids.length);
   assertEqual(label+' unique active ingredients',new Set(active).size,active.length);
   if(scope==='existing'){
    existing++;
    if(scenario==='restart')assert(label+' historical mention not reasoned as active',m.inactiveOrNegatedMedications.some(x=>x.normalized_name===b&&x.temporality==='historical'&&x.active_for_clinical_reasoning===false));
    if(ids.includes(id)){
     const r=m.currentInteractions.find(x=>x.id===id);
     const [sev,pri,stat]=expected(id,a,b);
     assertEqual(label+' severity priority status',[r.severity,r.alert_priority,r.regulatory_statuses[0]],[sev,pri,stat]);
     assertEqual(label+' exact pair',r.active_pair_guidance.flatMap(g=>g.b.map(b=>g.a+'|'+b)),[a+'|'+b]);
     assert(label+' no non-active pair guidance',r.active_pair_guidance.length===1);
     const v=RC.interactionView(r,l);
     assertEqual(label+' export same pair and severity',[v.severity,v.alert_priority,v.active_pair_guidance[0].regulatory_status],[sev,pri,stat]);
     assert(label+' exported sources and mechanism',v.active_pair_guidance[0].sources.length>0&&v.active_pair_guidance[0].mechanism&&v.active_pair_guidance[0].consequence);
    }
   } else if(scope==='proposed')candidate++;else product++;
  }
 }
 assertEqual('rows',rows,2380);assertEqual('existing',existing,1568);assertEqual('candidate',candidate,182);assertEqual('product context',product,630);
 for(const l of ['es','en']){
  const find=(note,id)=>model(note,l).currentInteractions.find(x=>x.id===id);
  let r=find('Cabenuva. Hypericum.','DDI036');assertEqual(l+' CAB/RPV mixed CI',[r.severity,r.alert_priority,r.active_pair_guidance.length],['CONTRAINDICATED','MAXIMUM',2]);
  r=find('Apretude. Hypericum.','DDI036');assertEqual(l+' CAB alone not formal CI',[r.severity,r.alert_priority],['MAJOR','MAJOR']);
  r=find('Isentress. Hypericum.','DDI036');assertEqual(l+' RAL provisional contextual review',[r.severity,r.alert_priority],['MODERATE','MODERATE']);
  r=find('Isentress. Biktarvy. Hypericum.','DDI036');assertEqual(l+' strongest pair retained',[r.severity,r.alert_priority,r.active_pair_guidance.length],['CONTRAINDICATED','MAXIMUM',2]);
  r=find('Efavirenz. Sertraline. Escitalopram.','DDI050');assertEqual(l+' mixed ISRS CI',[r.severity,r.alert_priority,r.active_pair_guidance.length],['CONTRAINDICATED','MAXIMUM',2]);
  r=find('Ritonavir. Voriconazole. Itraconazole.','DDI042');assertEqual(l+' mixed azole highest priority',[r.severity,r.alert_priority,r.active_pair_guidance.length],['MAJOR','MAXIMUM',2]);
  assert(l+' voriconazole direction preserved',/disminuye|decreases/.test(r['mechanism_'+l]));
  r=find('Dolutegravir. Riluzole.','DDI055');assert(l+' unconfirmed interaction explicitly retained',/no corroborado|uncorroborated/.test(r['mechanism_'+l]));
  r=find('Dolutegravir. Sevelamer.','DDI059');assert(l+' sevelamer distinct',/no es catión|not a polyvalent cation/.test(r['mechanism_'+l]));
  assert(l+' no automatic two-hour instruction',!/2h|2 horas|2 hours/.test(r['management_'+l]));
  r=find('Saquinavir. Moxifloxacin. Aripiprazole.','DDI009');assertEqual(l+' mixed QT/PK',[r.severity,r.alert_priority,r.active_pair_guidance.length],['MAJOR','MAXIMUM',2]);
  r=find('Efavirenz. Methadone.','DDI024');assertEqual(l+' EFV methadone maximum priority',[r.severity,r.alert_priority],['MAJOR','MAXIMUM']);
  assert(l+' no fixed methadone dose',!/30.50%/.test(r['management_'+l]));
  assert(l+' new CAB induction only in approved rule',!find('Cabenuva. Rifampicin.','DDI036')&&model('Cabenuva. Rifampicin.',l).currentInteractions.map(x=>x.id).join(',')==='DDI062');
 }
 const result=summary();
 console.log('  -> '+result.pass+' passed, '+result.fail+' failed');
 return result.fail===0;
}
module.exports={run};if(require.main===module)process.exit(run()?0:1);
