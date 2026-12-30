'use strict';
const fs=require('fs'),p=require('path'),crypto=require('crypto');
const {CE,loadKB,assert,assertEqual,reset,summary}=require('./helpers');
const {interactionView,toClinicalText,toCsv}=require('../report-contract');
const {loadApp}=require('./ddi-display.test');
const MR=require('../medication-review'),Adapter=require('../reviewed-input-adapter');
const {legacyRules,legacyDictionary}=require('./ddi-phase9b3-legacy');
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
function run(){
 reset();console.log('== ddi-phase9b3.test.js ==');
 const kb=loadKB('prod'),r=kb.ddiWatchlist.interactions;
 assertEqual('all 64 legacy rule objects exact after approved projection',hash(legacyRules(r)),'f7d6ceafc5f9fe78cf60cd282529a33a281458a2c3b2b00adf3cc2ca46100004');
 assertEqual('all legacy dictionary entries exact after approved projection',hash(legacyDictionary(kb.drugDictionary.entries)),'4717a6342798c88590e71df6173e2dd2c7c7086407e487c2a66990ef69237254');
 const raw=fs.readFileSync(p.join(__dirname,'../docs/validation/ddi-phase9b3-baseline-2026-12-30.jsonl'),'utf8');
 assertEqual('immutable baseline',crypto.createHash('sha256').update(raw).digest('hex'),'1717205ea17ab18d40fe88d99c74f47d15f804a71a3037ebbfc460700f7b3506');
 const rows=raw.trim().split('\n').map(JSON.parse);assertEqual('306 notes',rows.length,306);
 const owner=id=>id.startsWith('QT')?'DDI065':id.startsWith('BDQ')?'DDI066':id.startsWith('BUP')?'DDI067':id.startsWith('BCC')?'DDI030':null;
 const context={ 'QT-oral':['DDI065'],'QT-eye':[],'QT-mixed':['DDI065'],'QT-brand':[],'BDQ-mixed':['DDI058','DDI066'],'BCC-DRV-verapamil':['DDI030'],'BCC-DRV-nicardipine':['DDI030'],'BCC-nicardipine-brand':['DDI030'],'BCC-mixed':['DDI030'],'BCC-direction':['DDI030']};
 for(const row of rows){
  const m=CE.buildCaseModel(row.note,kb,{lang:row.lang}),ids=m.currentInteractions.map(x=>x.id),active=m.activeMedications.map(x=>x.normalized_name);
  const expected=row.scenario==='context'?context[row.id]:row.expected_active.length===2&&owner(row.id)?[owner(row.id)]:[];
  assertEqual(row.note+' state',active.slice().sort(),row.expected_active.slice().sort());
  assertEqual(row.note+' exact alerts',ids.slice().sort(),expected.slice().sort());
  assert(row.note+' inactive never reasoned as active',m.inactiveOrNegatedMedications.every(x=>x.active_for_clinical_reasoning===false));
  assertEqual(row.note+' unique active',new Set(active).size,active.length);
  for(const x of m.currentInteractions)if(['DDI065','DDI066','DDI067','DDI030'].includes(x.id)){
   assert(row.note+' review gate',x.review_status==='pending_independent_clinical_validation');
   const v=interactionView(x,row.lang);assert(row.note+' active sourced guidance',v.active_pair_guidance.every(g=>g.sources.length&&g.mechanism&&g.consequence));
  }
  if(['QT-eye','QT-brand'].includes(row.id))assert(row.note+' traced exclusion',m.interactionApplicabilityExclusions.some(x=>x.rule_id==='DDI065'&&x.context_evidence.length&&x.sources.length));
 }
 for(const l of ['es','en']){
  const model=n=>CE.buildCaseModel(n,kb,{lang:l});
  for(const [note,sev] of [['Sustiva. Moxifloxacin.','MAJOR'],['Sustiva. Vigamox IV.','MAJOR'],['Sustiva. Moxifloxacin eye drops. Moxifloxacin.','MAJOR'],['Sustiva. Haloperidol IM.','CONTRAINDICATED'],['Sustiva. Ziprasidone oral.','CONTRAINDICATED'],['Sustiva. Moxifloxacin oral.','CONTRAINDICATED']]){
   const x=model(note).currentInteractions.find(x=>x.id==='DDI065');assertEqual(l+note+' severity/priority',[x?.severity,x?.alert_priority],[sev,'MAXIMUM']);
  }
  for(const [n,d] of [['Darunavir/ritonavir. Nicardipine.','documented_drv_r'],['Darunavir. Norvir. Nicardipine.','regimen_unverified']]){
   const x=model(n).currentInteractions.find(x=>x.id==='DDI030');assertEqual(l+n+' context',x.active_pair_guidance[0].context_decisions,[d]);}
  const med=model('Sustiva. Moxifloxacin.');
  let rev=MR.create(med.activeMedications);
  rev=MR.confirm(MR.updateItem(rev,'extracted-2',{context_edits:{'0:route':'ophthalmic'}}),'2026-12-30T09:00:00Z').review;
  const adapted=Adapter.adaptMedications(med.activeMedications,rev);
  assert(l+' confirmed context preserves original uncertainty',adapted.applied&&adapted.items[1].exposure_context[0].route.original.value==='unknown'&&adapted.items[1].exposure_context[0].route.source==='professional_review');
  const app=loadApp(l).__app;app.state.clinicalNote='Sustiva. Vigamox.';
  const report=app.buildReport(),lim=report.limitations.find(x=>x.code==='ddi065_documented_exception');
  assert(l+' exception in report/export',lim?.evidence.length&&lim.sources.length&&toClinicalText(report,l).includes(l==='es'?'oftálmica':'ophthalmic')&&toCsv(report,l).includes('ddi065_documented_exception'));
  const x=model('Sustiva. Vigamox. Saquinavir.').currentInteractions;assert(l+' prior QT not suppressed',x.some(y=>y.id==='DDI009'));
 }
 const res=summary();console.log('  -> '+res.pass+' passed, '+res.fail+' failed');return res.fail===0;
}
module.exports={run};
if(require.main===module)process.exit(run()?0:1);
