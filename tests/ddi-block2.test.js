'use strict';
const fs=require('fs'),path=require('path');
const {CE,loadKB,assert,assertEqual,reset,summary}=require('./helpers');
const RC=require('../report-contract.js');
const {loadApp}=require('./ddi-display.test.js');
function run(){
 reset(); console.log('== ddi-block2.test.js ==');
 const kb=loadKB('prod');assertEqual('DEV/PROD identical',loadKB('dev').ddiWatchlist,kb.ddiWatchlist);
 const rules=kb.ddiWatchlist.interactions.filter(r=>r.status!=='merged');
 assertEqual('version',kb.ddiWatchlist.version,'1.14.0');assertEqual('active IDs',rules.length,62);
 const expected={DDI019:'CONTRAINDICATED',DDI022:'MAJOR',DDI040:'MAJOR',DDI045:'MAJOR',DDI046:'MAJOR',DDI049:'CONTRAINDICATED',DDI053:'MAJOR',DDI056:'MAJOR'};
 for(const [id,severity] of Object.entries(expected)){
  let r=rules.find(x=>x.id===id);assertEqual(id+' severity',r.severity,severity);
  assert(id+' source trace',r.review_sources.length>0&&r.review_status==='pending_independent_clinical_validation');
 }
 const model=(n,l='es',options={})=>CE.buildCaseModel(n,kb,{lang:l,...options});
 const find=(n,id,l='es')=>model(n,l).currentInteractions.find(x=>x.id===id);
 const lines=fs.readFileSync(path.join(__dirname,'../docs/validation/ddi-block2-baseline-2026-12-25.tsv'),'utf8').trimEnd().split('\n').slice(1);
 assertEqual('exact documented original 392 scenarios',lines.length,392);
 let existing=0,candidate=0;
 for(const line of lines){
  const [id,a,b,c,lang,scenario,note,on,active0,inactive0,ids0,recognized,actual]=line.split('\t');
  const label=[id,a,b,lang,scenario].join(':');const m=model(note,lang),active=m.activeMedications.map(x=>x.normalized_name),inactive=m.inactiveOrNegatedMedications.map(x=>x.normalized_name),ids=m.currentInteractions.map(x=>x.id);
  if(c==='True')candidate++;else existing++;
  assertEqual(label+' exact active',active,active0.split(';').filter(Boolean));
  assertEqual(label+' exact inactive',inactive,inactive0.split(';').filter(Boolean));
  assertEqual(label+' alert set',ids.sort(),(c==='True'&&on==='True'?[id]:ids0.split(';').filter(Boolean)).sort());
  assertEqual(label+' unique alerts',new Set(ids).size,ids.length);
 }
 assertEqual('existing cases',existing,350);assertEqual('new cases',candidate,42);
 for(const l of ['es','en']){
  const vor=l==='es'?'voriconazol':'voriconazole',dab=l==='es'?'dabigatrán':'dabigatran',ven=l==='es'?'venetoclax':'venetoclax';
  let x=find('Viramune. '+vor+'.','DDI022',l);
  assertEqual(l+' NVP major only',x.alert_priority,'MAJOR');assertEqual(l+' NVP only',x.regulatory_statuses,['not_characterized']);assert(l+' NVP-only mechanism/consequence not extrapolated',!(/efavirenz|EFV/i.test(x['mechanism_'+l]+' '+x['consequence_'+l])));
  for(const name of ['Efavirenz','Efavirenz 400 mg','Efavirenz 300 mg']){
   x=find(name+'. '+vor+'.','DDI022',l);
   assertEqual(l+name+' EFV maximum regardless of free text dose',x.alert_priority,'MAXIMUM');
   assertEqual(l+name+' conditional only',x.regulatory_statuses,['conditional_contraindication']);
  }
  x=find('Efavirenz. Viramune. '+vor+'.','DDI022',l);assertEqual(l+' both actual pairs',x.active_pair_guidance.length,2);assertEqual(l+' maximum',x.alert_priority,'MAXIMUM');
  for(const a of ['Tybost','Evotaz','Genvoya','Stribild','Symtuza','Rezolsta','Cobicistat','Darunavir. Cobicistat','Rezolsta. Symtuza']){
   x=find(a+'. '+dab+'.','DDI045',l);
   assertEqual(l+a+' no confirmed status by free text',x.regulatory_statuses,['product_dependent_or_source_conflict']);
   assertEqual(l+a+' maximum',x.alert_priority,'MAXIMUM');
   const v=RC.interactionView(x,l);assert(l+a+' label distinct',v.severity_label.includes(l==='es'?'Posible contraindicación':'Possible contraindication'));
   assert(l+a+' reconciliation evidence',v.active_pair_guidance[0].sources.length>0&&v.management.includes('EMA/CIMA'));
  }
  x=find('Norvir. '+dab+'.','DDI045',l);assertEqual(l+' RTV only',x.alert_priority,'MAJOR');assertEqual(l+' RTV status',x.regulatory_statuses,['not_recommended']);
  x=find('Norvir. Symtuza. '+dab+'.','DDI045',l);assertEqual(l+' both booster pairs',x.active_pair_guidance.length,2);assertEqual(l+' highest priority mixed',x.alert_priority,'MAXIMUM');
  for(const context of ['', ' LLC escalado.', ' LMA inicio.', ' CLL ramp-up.', ' AML maintenance.', ' No CLL.']){
   x=find('Norvir. '+ven+'.'+context,'DDI056',l);assertEqual(l+context+' maximum',x.alert_priority,'MAXIMUM');assertEqual(l+context+' conditional',x.regulatory_statuses,['conditional_contraindication']);
  }
  for(const n of l==='es'?['Suspendió Rezolsta. Symtuza. '+dab+'.','Suspendió Symtuza. Rezolsta. '+dab+'.','No toma Rezolsta. Cobicistat. '+dab+'.']:['Stopped Rezolsta. Symtuza. '+dab+'.','Stopped Symtuza. Rezolsta. '+dab+'.','No Rezolsta. Cobicistat. '+dab+'.']){
   x=find(n,'DDI045',l);assert(n+' maximum after regimen history',x&&x.alert_priority==='MAXIMUM');
  }
  const stopped=l==='es'?'Suspendió cobicistat. Toma dabigatrán.':'Stopped cobicistat. Taking dabigatran.';
  assert(!find(stopped,'DDI045',l)?'stopped booster excluded '+l:'stopped booster false alert '+l,!find(stopped,'DDI045',l));
  let ctx=loadApp(l),app=ctx.__app;app.state.clinicalNote='Rezolsta. '+dab+'. Atorvastatin.';
  const step4=app.steps[4].body(),report=app.buildReport(),step6=app.steps[6].body(),txt=ctx.ReportContract.toClinicalText(report,l),csv=ctx.ReportContract.toCsv(report,l);
  const v=report.drug_interactions.find(r=>r.id==='DDI045');assertEqual(l+' report priority',v.alert_priority,'MAXIMUM');
  assertEqual(l+' separate counts',report.interaction_summary.maximum_priority_unconfirmed,1);assertEqual(l+' no formal CI counted',report.interaction_summary.contraindicated,0);
  assert(l+' UI steps distinct priority',step4.includes('ddi-card--maximum')&&step6.includes('ddi-card--maximum'));
  assert(l+' UI maximum before lower alert',step4.indexOf('DDI045')<step4.indexOf('DDI011'));
  assert(l+' clinical text priority context',txt.includes(v.severity_label.toUpperCase())&&txt.includes('EMA/CIMA'));
  assert(l+' export preserves context/priority/source',csv.includes('product_dependent_or_source_conflict')&&csv.includes('MAXIMUM')&&csv.includes('EMA/CIMA'));
 }
 const r=summary();console.log('  -> '+r.pass+' passed, '+r.fail+' failed');return r.fail===0;
}
module.exports={run};if(require.main===module)process.exit(run()?0:1);
