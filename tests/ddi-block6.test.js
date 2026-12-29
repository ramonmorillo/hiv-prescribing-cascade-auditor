'use strict';
const fs=require('fs'),path=require('path');
const {CE,loadKB,assert,assertEqual,reset,summary}=require('./helpers');
const RC=require('../report-contract.js');
const {loadApp}=require('./ddi-display.test.js');
function run(){
 reset();console.log('== ddi-block6.test.js ==');
 const kb=loadKB('prod'), rules=kb.ddiWatchlist.interactions.filter(r=>r.status!=='merged');
 assertEqual('DEV/PROD identical',loadKB('dev').ddiWatchlist,kb.ddiWatchlist);
 assertEqual('KB version',kb.ddiWatchlist.version,'1.13.0');assertEqual('active IDs',rules.length,60);
 const ruleIds=['DDI004','DDI012','DDI015','DDI018','DDI031','DDI039','DDI041','DDI044'];
 const exclude=(r,a,b)=>(r.excluded_pairs||[]).some(([x,y])=>x===a&&y===b);
 assertEqual('all unique pairs',rules.reduce((n,r)=>n+r.participants_a.flatMap(a=>r.participants_b.filter(b=>!exclude(r,a,b)&&a!==b)).length,0),333);
 for(const id of ruleIds){
  const r=rules.find(x=>x.id===id);
  assert(id+' formal source and status',r.review_sources.length>0&&r.review_status==='pending_independent_clinical_validation'&&r.review_proposal.endsWith('/89'));
  assertEqual(id+' exact approved guidance coverage',r.pair_guidance.flatMap(g=>g.b.map(b=>g.a+'|'+b)).sort(),r.participants_a.flatMap(a=>r.participants_b.filter(b=>!exclude(r,a,b)).map(b=>a+'|'+b)).sort());
  assert(id+' every pair bilingual and sourced',r.pair_guidance.every(g=>g.es&&g.en&&g.sources.length&&g.severity&&g.alert_priority&&g.regulatory_status));
 }
 const model=(n,l='es',options={})=>CE.buildCaseModel(n,kb,{lang:l,...options});
 const find=(n,id,l='es',options={})=>model(n,l,options).currentInteractions.find(x=>x.id===id);
 const lines=fs.readFileSync(path.join(__dirname,'../docs/validation/ddi-block6-baseline-2026-12-28.tsv'),'utf8').trimEnd().split('\n').slice(1);
 assertEqual('documented baseline count',lines.length,826);let existing=0,expanded=0,removed=0;
 for(const line of lines){
  const [id,a,b,scope,l,scenario,n,on,active0,inactive0,ids0,strict,unique,actual,severity,state]=line.split('\t');
  const label=[id,a,b,l,scenario].join(':');const m=model(n,l), active=m.activeMedications.map(x=>x.normalized_name), inactive=m.inactiveOrNegatedMedications.map(x=>x.normalized_name),ids=m.currentInteractions.map(x=>x.id);
  if(scope==='existing')existing++;else expanded++;
  const rem=id==='DDI004'&&a==='efavirenz'&&['dabigatran','edoxaban'].includes(b);
  if(rem)removed++;
  const expected=ids0.split(';').filter(Boolean).filter(x=>!(rem&&x===id));
  if(scope==='proposed'&&on==='True')expected.push(id);
  assertEqual(label+' exact active',active,active0.split(';').filter(Boolean));
  assertEqual(label+' exact historical/negated',inactive,inactive0.split(';').filter(Boolean));
  assertEqual(label+' exact alert set',ids.sort(),expected.sort());
  assertEqual(label+' unique alerts',new Set(ids).size,ids.length);
  assertEqual(label+' unique current ingredients',new Set(active).size,active.length);
  if(scenario==='restart'){
   assert(label+' history not active for reasoning',m.inactiveOrNegatedMedications.some(x=>x.normalized_name===b&&x.temporality==='historical'&&x.active_for_clinical_reasoning===false));
  }
  if(ids.includes(id)){
   const r=m.currentInteractions.find(x=>x.id===id);
   let want='MAJOR',priority='MAJOR';
   if(id==='DDI012'&&a==='etravirine'&&b!=='drospirenone'||id==='DDI039'&&b==='etonogestrel'||id==='DDI044'&&b!=='drospirenone')want=priority='MODERATE';
   if(id==='DDI015'||id==='DDI018')priority='MAXIMUM';
   if(id==='DDI015'&&a==='cobicistat')want='CONTRAINDICATED';
   assertEqual(label+' severity',r.severity,want);
   assertEqual(label+' priority',r.alert_priority,priority);
   assertEqual(label+' active pair',r.active_pair_guidance.flatMap(g=>g.b.map(b=>g.a+'|'+b)),[a+'|'+b]);
  }
 }
 assertEqual('existing cases',existing,770);assertEqual('addition candidate cases',expanded,56);assertEqual('approved exclusion cases',removed,28);
 for(const l of ['es','en']){
  const om=l==='es'?'omeprazol':'omeprazole',fam=l==='es'?'famotidina':'famotidine',rif=l==='es'?'rifampicina':'rifampicin';
  const h=l==='es'?'drospirenona':'drospirenone',stop=l==='es'?'Suspendió ':'Stopped ',neg=l==='es'?'No toma ':'No ',restart=l==='es'?'; reinició ':'; restarted ';
  for(const [note,severity,reg] of [
   ['Norvir. '+rif,'MAJOR','conditional_contraindication'],['Kaletra. '+rif,'MAJOR','not_recommended'],['Prezista. Norvir. '+rif,'CONTRAINDICATED','contraindicated'],['Reyataz. Norvir. '+rif,'CONTRAINDICATED','contraindicated'],['Symtuza. '+rif,'CONTRAINDICATED','contraindicated'],['Kaletra. Prezista. '+rif,'CONTRAINDICATED','contraindicated'],['Norvir. '+stop+'Prezista. '+rif,'MAJOR','conditional_contraindication']]){
   const x=find(note,'DDI015',l);
   assertEqual(l+note+' severity',x?.severity,severity);assertEqual(l+note+' status',x?.regulatory_statuses,[reg]);assertEqual(l+note+' maximum',x?.alert_priority,'MAXIMUM');
  }
  for(const [note,severity] of [['Rilpivirine. '+om,'MAJOR'],['Rilpivirine IM or oral. '+om,'MAJOR'],['Rilpivirine IM? '+om,'MAJOR'],['Edurant. '+om,'CONTRAINDICATED'],['Juluca. '+om,'CONTRAINDICATED'],['Odefsey. '+om,'CONTRAINDICATED'],['Rekambys. Edurant. '+om,'CONTRAINDICATED'],['Cabenuva. Edurant. '+om,'CONTRAINDICATED'],['Cabenuva oral. '+om,'MAJOR']]){
   const x=find(note,'DDI018',l);assertEqual(l+note+' severity',x?.severity,severity);assertEqual(l+note+' maximum',x?.alert_priority,'MAXIMUM');assertEqual(l+note+' status',x?.regulatory_statuses,[severity==='MAJOR'?'conditional_contraindication':'contraindicated']);
  }
  for(const [note,active] of [['Cabenuva. '+om,true],[stop+'Cabenuva. '+om,false],[neg+'Cabenuva. '+om,false], [stop+'Cabenuva'+restart+'Cabenuva. '+om,true],['Cabenuva. Cabenuva. '+om,true],['Cabenuva. '+stop+'Edurant. '+om,true],['Cabenuva. '+fam,true]]){
   const m=model(note,l);for(const b of ['cabotegravir','rilpivirine']){
    assertEqual(l+note+b+' active count',m.activeMedications.filter(x=>x.normalized_name===b).length,active?1:0);
    if(active)assertEqual(l+note+b+' IM route',m.activeMedications.find(x=>x.normalized_name===b)?.route,'intramuscular');
   }
   assert(l+note+' no pH signal',!m.currentInteractions.some(x=>['DDI018','DDI061'].includes(x.id)));
   if(active)assert(l+note+' documented exclusion',m.interactionApplicabilityExclusions.some(x=>['DDI018','DDI061'].includes(x.rule_id)&&x.route==='intramuscular'));
  }
  for(const [note,severity] of [['Reyataz. Truvada.','MAJOR'],['Reyataz. Norvir. Truvada.','MAJOR'],['Evotaz. Truvada.','MODERATE'],['Atazanavir/ritonavir. Truvada.','MODERATE'],['Evotaz. '+stop+'cobicistat. Truvada.','MAJOR'],['Atazanavir/ritonavir. '+stop+'ritonavir. Truvada.','MAJOR']])
   assertEqual(l+note+' ATV context',find(note,'DDI041',l)?.severity,severity);
  assert(l+' no TAF extrapolation',!find('Reyataz. Descovy.','DDI041',l));
  for(const product of ['Genvoya','Symtuza','Evotaz']){
   const x=find(product+'. '+h,'DDI044',l);assertEqual(l+product+' drospirenone',x?.severity,'MAJOR');assert(l+product+' potassium risk',/hiperpotasemia|hyperkalemia/i.test(x['management_'+l]));
   assert(l+product+' stopped drospirenone',!find(product+'. '+stop+h,'DDI044',l));
  }
  const mixed=find('Sustiva. Intelence. '+h+'. ethinylestradiol.','DDI012',l);
  assertEqual(l+' mixed contraceptive max',mixed.severity,'MAJOR');
  assertEqual(l+' mixed ETR/EFV guidance covers only active',mixed.active_pair_guidance.flatMap(g=>g.b.map(b=>g.a+'|'+b)).sort(),['efavirenz|drospirenone','efavirenz|ethinylestradiol','etravirine|drospirenone','etravirine|ethinylestradiol']);
  const mixedAC=find('Sustiva. dabigatran. apixaban.','DDI004',l);
  assertEqual(l+' excluded pair absent from participants',mixedAC.active_participants_b,['apixaban']);
  const both=model('Sustiva. Sintrom. apixaban.',l);assertEqual(l+' independent AVK and ACOD alerts',both.currentInteractions.map(x=>x.id).sort(),['DDI004','DDI031']);
  const hm=model('Cabenuva. hypericum.',l);assert(l+' recognition triggers existing independent hypericum alert',hm.currentInteractions.some(x=>x.id==='DDI036'));
  // Detect existing coverage gaps without enshrining false negatives as intended clinical behavior.
  for(const inducer of [rif,'carbamazepine','phenytoin','phenobarbital','rifabutin']){
   const m=model('Cabenuva. '+inducer,l);assert(l+inducer+' recognized CAB/RPV and inducer',m.activeMedications.length===3&&m.activeMedications.some(x=>x.normalized_name==='cabotegravir')&&m.activeMedications.some(x=>x.normalized_name==='rilpivirine'));
  }
  const ctx=loadApp(l),app=ctx.__app;app.state.clinicalNote='Norvir. '+rif+'. Edurant. '+om+'.';
  const step4=app.steps[4].body(),report=app.buildReport(),step6=app.steps[6].body(),txt=ctx.ReportContract.toClinicalText(report,l),csv=ctx.ReportContract.toCsv(report,l);
  assertEqual(l+' formal CI count (adds approved DDI062)',report.interaction_summary.contraindicated,2);
  assert(l+' DDI062 appears in clinical text and CSV',txt.includes('DDI062')&&csv.includes('DDI062'));
  assertEqual(l+' conditional maximum count',report.interaction_summary.maximum_priority_unconfirmed,1);
  assert(l+' both cards rendered',step4.includes('ddi-card--maximum')&&step4.includes('ddi-card--contraindicated')&&step6.includes('ddi-card--maximum')&&step6.includes('ddi-card--contraindicated'));
  assert(l+' both ids in export',txt.includes('DDI015')&&txt.includes('DDI018')&&csv.includes('conditional_contraindication')&&csv.includes('contraindicated'));
  app.state.clinicalNote='Sustiva. '+stop+'apixaban'+restart+'apixaban.';app.state.caseModel=null;
  const history=app.buildReport(),step2=app.steps[2].body();
  assert(l+' reintroduced ingredient active in report',history.drugs_detected.includes('apixaban')&&history.current_interactions.some(x=>x.id==='DDI004'));
  assert(l+' historical episode preserved separately in report',history.inactive_or_negated_medications.some(x=>x.normalized_name==='apixaban'&&x.temporality==='historical'&&x.active_for_clinical_reasoning===false));
  assert(l+' UI distinguishes history from active ingredient',step2.includes(l==='es'?'mención histórica; principio activo actual':'historical mention; ingredient currently active'));

 }
 const r=summary();console.log('  -> '+r.pass+' passed, '+r.fail+' failed');return r.fail===0;
}
module.exports={run};
if(require.main===module)process.exit(run()?0:1);
