'use strict';
const {CE,loadKB,assert,assertEqual,reset,summary}=require('./helpers');
const {interactionView,toClinicalText,toCsv}=require('../report-contract');
const {loadApp}=require('./ddi-display.test');
const {createHash}=require('crypto');
function run(){
 reset();console.log('== ddi-phase9b2b.test.js ==');
 const kb=loadKB('prod'),r=kb.ddiWatchlist.interactions;
 assertEqual('all pre-existing KB rules unchanged',createHash('sha256').update(JSON.stringify(require('./ddi-phase9b3-legacy').legacyRules(r).filter(x=>!['DDI063','DDI064'].includes(x.id)))).digest('hex'),'e34538e285fba0ab7bed4eda047a8f393682258dbe7d40802a493db8e3d37cb0');
 assertEqual('prod/dev identical',kb.ddiWatchlist,loadKB('dev').ddiWatchlist);
 for(const id of ['DDI063','DDI064'])assert(id+' independent validation pending',r.find(x=>x.id===id).review_status==='pending_independent_clinical_validation');
 for(const l of ['es','en']){
  const es=l==='es',rif=es?'rifabutina':'rifabutin',dex=es?'dexametasona':'dexamethasone';
  const inspect=n=>CE.buildCaseModel(n,kb,{lang:l});
  const cases=[
   ['Cabenuva. '+rif,'DDI063','CONTRAINDICATED','MAXIMUM','contraindicated'],
   ['Rekambys. '+rif,'DDI063','CONTRAINDICATED','MAXIMUM','contraindicated'],
   ['Odefsey. '+rif,'DDI063','CONTRAINDICATED','MAXIMUM','contraindicated'],
   ['Vocabria IM. '+rif,'DDI063','MAJOR','MAXIMUM','not_recommended'],
   ['Apretude IM. '+rif,'DDI063','MAJOR','MAJOR','regimen_review'],
   ['Vocabria oral. '+rif,'DDI063','MODERATE','MODERATE','no_adjustment_for_cab_oral'],
   ['Apretude oral. '+rif,'DDI063','MODERATE','MODERATE','no_adjustment_for_cab_oral'],
   ['Edurant. '+rif,'DDI063','MAJOR','MAJOR','regimen_review'],
   ['Juluca. '+rif,'DDI063','MAJOR','MAJOR','regimen_review'],
   ['Eviplera. '+rif,'DDI063','MAJOR','MAJOR','regimen_review'],
   ['Cabenuva oral. '+rif,'DDI063','MAJOR','MAXIMUM','conditional_contraindication'],
   ['Vocabria. '+rif,'DDI063','MAJOR','MAXIMUM','conditional_contraindication'],
   ['Vocabria IM '+(es?'para PrEP':'for PrEP')+'. '+rif,'DDI063','MAJOR','MAXIMUM','conditional_contraindication'],
   ['Edurant. '+dex+' oral '+(es?'durante 3 días':'for 3 days'),'DDI064','CONTRAINDICATED','MAXIMUM','contraindicated'],
   ['Edurant. '+dex+' IV '+(es?'durante 3 días':'for 3 days'),'DDI064','CONTRAINDICATED','MAXIMUM','contraindicated'],
   ['Edurant. '+dex+' oral','DDI064','MAJOR','MAXIMUM','conditional_contraindication'],
   ['Edurant. '+dex,'DDI064','MAJOR','MAXIMUM','conditional_contraindication'],
   ['Edurant. '+dex+' '+(es?'tópica, oral':'topical, oral'),'DDI064','MAJOR','MAXIMUM','conditional_contraindication'],
   ['Edurant. '+dex+' oral '+(es?'dosis única':'single dose')+'. '+dex+' oral '+(es?'dosis única':'single dose'),'DDI064','MAJOR','MAXIMUM','conditional_contraindication'],
   ['Edurant. '+dex+' oral '+(es?'dosis única':'single dose')+'. '+dex+' IV '+(es?'durante 3 días':'for 3 days'),'DDI064','CONTRAINDICATED','MAXIMUM','contraindicated']
  ];
  for(const [note,id,sev,pri,status] of cases){
   const m=inspect(note),a=m.currentInteractions.find(x=>x.id===id),v=a&&interactionView(a,l);
   assertEqual(l+note+' severity',[a?.severity,a?.alert_priority],[sev,pri]);
   assert(l+note+' expected regulator status',a?.regulatory_statuses.includes(status));
   assert(l+note+' sourced context in export',v?.active_pair_guidance.every(g=>g.context_evidence.length&&g.sources.length));
   assertEqual(l+note+' unique IDs',m.currentInteractions.length,new Set(m.currentInteractions.map(x=>x.id)).size);
  }
  let m=inspect('Odefsey. '+rif);assertEqual(l+' one combined signal',m.currentInteractions.map(x=>x.id),['DDI063']);
  assertEqual(l+' DDI053 provenance',m.currentInteractions[0].supporting_interactions[0].id,'DDI053');
  m=inspect('Odefsey. '+rif+'. '+(es?'rifampicina':'rifampicin'));
  assertEqual(l+' other DDI053 pair preserved',m.currentInteractions.find(x=>x.id==='DDI053').active_participants_b,['rifampicin']);
  for(const note of ['Edurant. '+dex+' oral '+(es?'dosis única':'single dose'),'Edurant. '+dex+' '+(es?'tópica':'topical'),'Edurant. '+dex+' '+(es?'gotas oculares':'eye drops')]){
   m=inspect(note);assert(l+note+' specific exception, not universal safety',!m.currentInteractions.some(x=>x.id==='DDI064')&&m.interactionApplicabilityExclusions.some(x=>x.rule_id==='DDI064')&&m.missingInformation.some(x=>x.type==='ddi064_documented_exception'));
  }
  for(const note of ['Apretude IM. '+dex+' oral daily','Cabenuva. '+(es?'No toma ':'No ')+rif,'Edurant. '+(es?'Suspendió ':'Stopped ')+dex]){
   assert(l+note+' no new DDI',!inspect(note).currentInteractions.some(x=>['DDI063','DDI064'].includes(x.id)));
  }
  const last=es?'Última inyección de ':'Last injection of ',stop=es?'Suspendió ':'Stopped ';
  for(const date of ['2025-11-15','2022-11-15','2018-11-15','',es?'hace 14 meses':'14 months ago']){
   m=inspect(stop+'Cabenuva. '+last+'Cabenuva '+date+'. '+rif);
   const item=m.missingInformation.find(x=>x.type==='possible_residual_exposure');
   assert(l+date+' residual separate and no current reactivation',!!item&&!m.activeMedications.some(x=>['cabotegravir','rilpivirine'].includes(x.normalized_name))&&!m.currentInteractions.some(x=>x.id==='DDI063'));
   assert(l+date+' evidence and no threshold',item?.historical_exposure.length===2);
  }
  for(const note of [stop+'Cabenuva. '+rif,stop+'Edurant. '+rif,last+'Cabenuva? '+rif,(es?'No consta última inyección de ':'No last injection of ')+'Cabenuva. '+rif,(es?'Última administración de Cabenuva programada. ':'Last administration of Cabenuva was planned. ')+rif,(es?'Cabenuva nunca iniciado. ':'Cabenuva never started. ')+rif,last+'Cabenuva 2025-11-15. Metformin.',(es?'Próxima inyección de ':'Next injection of ')+'Cabenuva. '+rif]){
   const check=inspect(note);assert(l+note+' no unsupported residual warning',!check.missingInformation.some(x=>x.type==='possible_residual_exposure')&&!check.currentInteractions.some(x=>x.id==='DDI063'));
  }
  const ctx=loadApp(l),app=ctx.__app;app.state.clinicalNote=stop+'Cabenuva. '+last+'Cabenuva 2025-11-15. '+rif+'.';
  const step4=app.steps[4].body(),report=app.buildReport(),step6=app.steps[6].body(),txt=toClinicalText(report,l),csv=toCsv(report,l);
  const title=es?'Posible exposición residual':'Possible residual exposure';
  assert(l+' residual warning separate UI and export',[step4,step6,txt,csv].every(x=>x.includes(title))&&report.interaction_summary.total===0&&report.limitations.some(x=>x.code==='possible_residual_exposure'&&x.evidence.length));
 }
 const result=summary();console.log('  -> '+result.pass+' passed, '+result.fail+' failed');return result.fail===0;
}
module.exports={run};if(require.main===module)process.exit(run()?0:1);
