'use strict';
const fs=require('fs'),path=require('path');
const {CE,loadKB,assert,assertEqual,reset,summary}=require('./helpers');
const RC=require('../report-contract.js');
const {loadApp}=require('./ddi-display.test.js');
function run(){
 reset();console.log('== ddi-block4.test.js ==');
 const kb=loadKB('prod');assertEqual('DEV/PROD identical',loadKB('dev').ddiWatchlist,kb.ddiWatchlist);
 const rules=kb.ddiWatchlist.interactions.filter(r=>r.status!=='merged');
 assertEqual('version',kb.ddiWatchlist.version,'1.15.0');assertEqual('active IDs',rules.length,65);
 const expected={DDI001:'CONTRAINDICATED',DDI002:'MAJOR',DDI003:'MODERATE',DDI008:'MAJOR',DDI011:'MAJOR',DDI013:'MAJOR',DDI017:'MAJOR',DDI028:'MODERATE'};
 for(const [id,severity] of Object.entries(expected)){
  let r=rules.find(x=>x.id===id);assertEqual(id+' base severity',r.severity,severity);
  assert(id+' source trace',r.review_sources.length>0&&r.review_status==='pending_independent_clinical_validation'&&r.review_proposal.endsWith('/85'));
  if(r.pair_guidance)assertEqual(id+' pair guidance coverage',r.pair_guidance.flatMap(g=>g.b.map(b=>g.a+'|'+b)).sort(),r.participants_a.flatMap(a=>r.participants_b.map(b=>a+'|'+b)).sort());
 }
 assertEqual('DDI054 merged',kb.ddiWatchlist.interactions.find(x=>x.id==='DDI054').status,'merged');
 assertEqual('DDI003 only DTG',rules.find(x=>x.id==='DDI003').participants_a,['dolutegravir']);
 assertEqual('DDI028 only LPV DRV ATV',rules.find(x=>x.id==='DDI028').participants_a,['lopinavir','darunavir','atazanavir']);
 const model=(n,l='es')=>CE.buildCaseModel(n,kb,{lang:l});
 const find=(n,id,l='es')=>model(n,l).currentInteractions.find(x=>x.id===id);
 const lines=fs.readFileSync(path.join(__dirname,'../docs/validation/ddi-block4-baseline-2026-12-28.tsv'),'utf8').trimEnd().split('\n').slice(1);
 assertEqual('exact documented 588 scenarios',lines.length,588);
 let existing=0,expanded=0,deferred=0;
 for(const line of lines){
  const [id,a,b,c,lang,scenario,note,on,active0,inactive0,ids0,recognized,unique,actual]=line.split('\t');
  const label=[id,a,b,lang,scenario].join(':');const m=model(note,lang),active=m.activeMedications.map(x=>x.normalized_name),inactive=m.inactiveOrNegatedMedications.map(x=>x.normalized_name),ids=m.currentInteractions.map(x=>x.id);
  if(c!=='True')existing++;else if(a==='bictegravir')deferred++;else expanded++;
  assertEqual(label+' exact active',active,active0.split(';').filter(Boolean));
  assertEqual(label+' exact inactive',inactive,inactive0.split(';').filter(Boolean));
  assertEqual(label+' alert set',ids.sort(),(c==='True'&&a!=='bictegravir'&&on==='True'?[id]:ids0.split(';').filter(Boolean)).sort());
  assertEqual(label+' unique alerts',new Set(ids).size,ids.length);
  if(ids.includes(id)){
   const r=m.currentInteractions.find(x=>x.id===id);
   let want=expected[id];if(id==='DDI002'&&a==='ritonavir'&&b==='vardenafil')want='CONTRAINDICATED';
   if(id==='DDI008'&&!['gentamicin','amikacin','tobramycin'].includes(b))want='MODERATE';
   assertEqual(label+' severity',r.severity,want);
   if(id==='DDI002')assertEqual(label+' priority',r.alert_priority,b==='sildenafil'||want==='CONTRAINDICATED'?'MAXIMUM':'MAJOR');
   if(id==='DDI013')assertEqual(label+' priority',r.alert_priority,'MAXIMUM');
  }
 }
 assertEqual('existing cases',existing,546);assertEqual('expanded cases',expanded,28);assertEqual('deferred BIC cases',deferred,14);
 for(const l of ['es','en']){
  const [sil,tad,varn,ros,ator,gen,ibu,met]=l==='es'?['sildenafilo','tadalafilo','vardenafilo','rosuvastatina','atorvastatina','gentamicina','ibuprofeno','metformina']:['sildenafil','tadalafil','vardenafil','rosuvastatin','atorvastatin','gentamicin','ibuprofen','metformin'];
  for(const a of ['Norvir','Tybost','Kaletra','Evotaz','Symtuza']){
   for(const context of ['',l==='es'?'Hipertensión arterial pulmonar.':'Pulmonary arterial hypertension.','20 mg.','50 mg.']){
    const x=find(a+'. '+sil+'. '+context,'DDI002',l);
    assertEqual(l+a+context+' sildenafil major',x.severity,'MAJOR');assertEqual(l+a+context+' maximum',x.alert_priority,'MAXIMUM');assertEqual(l+a+context+' conditional',x.regulatory_statuses,['conditional_contraindication']);
   }
   const x=find(a+'. '+tad+'.','DDI002',l);assertEqual(l+a+' tadalafil major',x.severity,'MAJOR');assertEqual(l+a+' tadalafil priority',x.alert_priority,'MAJOR');
   const y=find(a+'. '+varn+'.','DDI002',l),rtv=['Norvir','Kaletra'].includes(a);
   assertEqual(l+a+' vardenafil severity',y.severity,rtv?'CONTRAINDICATED':'MAJOR');
   assert(l+a+' pair-specific message',rtv?/contraindicad|contraindicated/i.test(y['management_'+l]):!/contraindicad|contraindicated/i.test(y['management_'+l]));
  }
  const both=find('Norvir. Tybost. '+sil+'. '+varn+'.','DDI002',l);
  assertEqual(l+' mixed formal CI',both.severity,'CONTRAINDICATED');assertEqual(l+' all four pairs',both.active_pair_guidance.length,4);
  const x=find('Truvada. '+ibu+'.','DDI008',l),y=find('Truvada. '+gen+'.','DDI008',l),z=find('Truvada. '+ibu+'. '+gen+'.','DDI008',l);
  assertEqual(l+' NSAID moderate',x.severity,'MODERATE');assertEqual(l+' aminoglycoside major',y.severity,'MAJOR');assertEqual(l+' mixed major',z.severity,'MAJOR');assertEqual(l+' mixed pair detail',z.active_pair_guidance.length,2);
  assert(l+' no recent exposure inference',!find(l==='es'?'Truvada. Suspendió gentamicina ayer.':'Truvada. Stopped gentamicin yesterday.','DDI008',l));
  for(const a of ['Kaletra','Prezista. Norvir','Evotaz','Symtuza','Atazanavir'])assertEqual(l+a+' rosuvastatin',find(a+'. '+ros+'.','DDI028',l).severity,'MODERATE');
  for(const a of ['Norvir','Tybost','Genvoya','Biktarvy'])assert(l+a+' no blanket rosuvastatin',!find(a+'. '+ros+'.','DDI028',l));
  assertEqual(l+' Evotaz atorvastatin major',find('Evotaz. '+ator+'.','DDI011',l).severity,'MAJOR');
  assert(l+' BIC deferred',!find('Biktarvy. '+met+'.','DDI003',l));
  const imm=find('Norvir. tacrolimus.','DDI013',l);assertEqual(l+' immunosuppressant max',imm.alert_priority,'MAXIMUM');assertEqual(l+' immunosuppressant major',imm.severity,'MAJOR');assert(l+' no conditional CI headline',!/contraindica/i.test(imm['severity_label_'+l]));
  const view=RC.interactionView(both,l);assert(l+' formal and conditional export',view.active_pair_guidance.some(g=>g.regulatory_status==='contraindicated')&&view.active_pair_guidance.some(g=>g.regulatory_status==='conditional_contraindication'));
  const ctx=loadApp(l),app=ctx.__app;app.state.clinicalNote='Norvir. '+sil+'. tacrolimus. simvastatin.';
  const step4=app.steps[4].body(),report=app.buildReport(),step6=app.steps[6].body(),txt=ctx.ReportContract.toClinicalText(report,l),csv=ctx.ReportContract.toCsv(report,l);
  assertEqual(l+' formal CI count',report.interaction_summary.contraindicated,1);assertEqual(l+' maximum review count',report.interaction_summary.maximum_priority_unconfirmed,2);
  assert(l+' distinct cards',step4.includes('ddi-card--maximum')&&step4.includes('ddi-card--contraindicated')&&step6.includes('ddi-card--maximum')&&step6.includes('ddi-card--contraindicated'));
  assert(l+' text & csv status',txt.includes('DDI002')&&txt.includes('DDI013')&&csv.includes('conditional_contraindication')&&csv.includes('context_dependent'));
 }
 const r=summary();console.log('  -> '+r.pass+' passed, '+r.fail+' failed');return r.fail===0;
}
module.exports={run};if(require.main===module)process.exit(run()?0:1);
