'use strict';
const fs=require('fs'),path=require('path');
const {CE,loadKB,assert,assertEqual,reset,summary}=require('./helpers');
const MR=require('../medication-review'),Adapter=require('../reviewed-input-adapter'),RC=require('../report-contract');
const baseline=fs.readFileSync(path.join(__dirname,'../docs/validation/ddi-phase9b2-baseline-2026-12-29.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
function contextRoute(m) {
 if(!m)return null;
 const vals=[...new Set((m.exposure_context||[]).map(x=>x.route.value))];
 return vals.length===1&&!['unknown','conflicting'].includes(vals[0])?vals[0]:null;
}
function run(){
 reset();console.log('== ddi-phase9b2a.test.js ==');
 const kb=loadKB('prod'); assertEqual('unchanged rules',kb.ddiWatchlist.interactions.filter(x=>x.status!=='merged').length,62);
 assertEqual('unchanged version',kb.ddiWatchlist.version,'1.14.0'); assertEqual('78 audit rows',baseline.length,78);
 const by=(m,n)=>m.activeMedications.find(x=>x.normalized_name===n);
 for(const x of baseline){
  const m=CE.buildCaseModel(x.note,kb,{lang:x.lang}),label=x.id+' '+x.lang;
  assertEqual(label+' exact active',m.activeMedications.map(a=>a.normalized_name).sort(),x.target_active);
  const approved={R01:['DDI063','MODERATE'],R02:['DDI063','MAJOR'],R03:['DDI063','MODERATE'],R04:['DDI063','MAJOR'],R05:['DDI063','MAJOR'],R06:['DDI063','MAJOR'],R07:['DDI063','CONTRAINDICATED'],R08:['DDI063','CONTRAINDICATED'],R09:['DDI063','MAJOR'],R10:['DDI063','MAJOR'],R11:['DDI063','MAJOR'],R12:['DDI063','MAJOR'],R13:['DDI063','MAJOR'],R14:['DDI063','CONTRAINDICATED'],R15:['DDI063','MAJOR'],R16:['DDI063','MAJOR'],D02:['DDI064','CONTRAINDICATED'],D03:['DDI064','CONTRAINDICATED'],D06:['DDI064','MAJOR'],D07:['DDI064','MAJOR'],D08:['DDI064','MAJOR'],D11:['DDI064','MAJOR'],D12:['DDI064','MAJOR'],D13:['DDI064','MAJOR'],H10:['DDI063','CONTRAINDICATED']};
  const expect=x.interactions.filter(a=>!(x.id==='H02'&&a.id==='DDI062')&&!(x.id==='R14'&&a.id==='DDI053')).map(a=>[a.id,a.severity]);if(approved[x.id])expect.push(approved[x.id]);
  assertEqual(label+' exact interaction delta',m.currentInteractions.map(a=>[a.id,a.severity]).sort(),expect.sort());
  assertEqual(label+' no duplicates',new Set(m.activeMedications.map(a=>a.normalized_name)).size,m.activeMedications.length);
  for(const [name,route] of Object.entries(x.target_route))assertEqual(label+' context route '+name,contextRoute(by(m,name)),route);
  if(['H02','H03','H08'].includes(x.id)){
   const h=m.inactiveOrNegatedMedications.filter(v=>v.status==='historical_administration');
   assert(label+' retrospective record preserved',h.length>0&&h.every(v=>v.active_for_clinical_reasoning===false&&v.exposure_context.last_administration.value));
  }
  if(['D01','D02','D13'].includes(x.id)){
   assertEqual(label+' no dose bleed to RPV',by(m,'rilpivirine')?.dose,null);
   if(x.id==='D13'){assertEqual(label+' no metformin dose bleed',by(m,'dexamethasone').dose,null);assertEqual(label+' no frequency bleed',by(m,'dexamethasone').frequency,null);assertEqual(label+' metformin dose intact',by(m,'metformin').dose,'500 mg');}
  }
  if(['D01','D02','D03','D06','D07','D08','D12'].includes(x.id)){
   const expected={D01:'single',D02:'repeated',D03:'repeated',D06:'unknown',D07:'unknown',D08:'conflicting',D12:'unknown'};
   assert(label+' documented duration not guess',by(m,'dexamethasone').exposure_context.every(v=>v.duration.value===expected[x.id]));
  }
  if(['R01','R02','R03','R04'].includes(x.id))assertEqual(label+' contextual indication',by(m,'cabotegravir').exposure_context[0].indication.value,x.id==='R01'||x.id==='R02'?'TAR':'PrEP');
  for(const med of m.activeMedications)for(const e of med.exposure_context||[])for(const field of ['product','route','indication','dose','frequency','duration','last_administration']){
   const v=e[field];assert(label+' field provenance '+field,!!v&&typeof v.evidence==='string'&&v.start<=e.mention_start&&v.end>=e.mention_end&&v.source&&v.confidence);
  }
 }
 for(const l of ['es','en']){
  const es=l==='es';
  const inspect=(note)=>CE.buildCaseModel(note,kb,{lang:l});
  let extra=inspect(es?'Dexametasona inyectable.':'Dexamethasone injectable.');
  assertEqual(l+' unspecified injection route remains unknown',contextRoute(by(extra,'dexamethasone')),null);
  extra=inspect(es?'Oral dexametasona 2 mg si precisa.':'Oral dexamethasone 2 mg as needed.');
  assertEqual(l+' route before name',contextRoute(by(extra,'dexamethasone')),'oral');
  assertEqual(l+' bounded dose and PRN',[by(extra,'dexamethasone').dose,by(extra,'dexamethasone').prn],['2 mg',true]);
  extra=inspect(es?'Dexametasona no dosis única.':'Dexamethasone not a single dose.');
  assertEqual(l+' negated course not asserted',by(extra,'dexamethasone').exposure_context[0].duration.value,'unknown');
  extra=inspect(es?'Vocabria no para PrEP.':'Vocabria not for PrEP.');
  assertEqual(l+' negated indication not asserted',by(extra,'cabotegravir').exposure_context[0].indication.value,'unknown');
  const rif=es?'Rifampicina.':'Rifampicin.';
  const last=es?'Última inyección de Cabenuva':'Last injection of Cabenuva';
  extra=inspect(last+' 2025-11. '+rif);
  assert(l+' partial history remains noncurrent',!by(extra,'cabotegravir')&&extra.inactiveOrNegatedMedications.every(x=>x.exposure_context.last_administration.precision==='partial_text'));
  extra=inspect(last+'? '+rif);
  assert(l+' question not an affirmative current or historical injection',!by(extra,'cabotegravir')&&extra.inactiveOrNegatedMedications.every(x=>x.status==='historical_administration_uncertain'));
  extra=inspect((es?'Próxima inyección de Cabenuva. ':'Next injection of Cabenuva. ')+rif);
  assert(l+' future injection not current',!by(extra,'cabotegravir'));
  extra=inspect('Cabenuva. '+last+' 2025-11. '+rif);
  assert(l+' current established separately stays active',!!by(extra,'cabotegravir')&&extra.currentInteractions.some(x=>x.id==='DDI062'));
  const n=l==='es'?'Vocabria IM. Rifabutina.':'Vocabria IM. Rifabutin.';
  const m=CE.buildCaseModel(n,kb,{lang:l});
  let r=MR.create(m.activeMedications);
  r=MR.updateItem(r,'extracted-1',{context_edits:{'0:route':'oral','0:indication':'TAR','0:duration':'unknown','0:bad':'not allowed'}});
  assert(l+' review tracks changes',MR.hasChanges(r));
  r=MR.confirm(r,'2026-12-29T09:00:00Z').review;
  const a=Adapter.adaptMedications(m.activeMedications,r);
  assert(l+' context applied',a.applied);
  assertEqual(l+' professional route separate',a.items[0].exposure_context[0].route.value,'oral');
  assertEqual(l+' original route preserved',a.items[0].exposure_context[0].route.original.value,'intramuscular');
  assertEqual(l+' legacy route unchanged',a.items[0].route,m.activeMedications[0].route);
  assert(l+' audit counts context edit',a.audit.changed.length===1);
  const product=MR.confirm(MR.updateItem(r,'extracted-1',{context_edits:{'0:product':'apretude'}}),'2026-12-29T09:00:00Z').review;
  const replacement=Adapter.adaptMedications(m.activeMedications,product).items[0].exposure_context[0];
  assertEqual(l+' product correction invalidates prior dependent context',[replacement.product.value,replacement.route.value,replacement.indication.value],['apretude','unknown','unknown']);
  const stale=CE.buildCaseModel('Vocabria oral. Rifabutin.',kb,{lang:l});
  assert(l+' changed source episode invalidates review',!Adapter.adaptMedications(stale.activeMedications,r).applied);
  const renamed=MR.confirm(MR.updateItem(r,'extracted-1',{normalized_name:'doravirine'}),'2026-12-29T09:01:00Z').review;
  assertEqual(l+' rename invalidates exposure context',Adapter.adaptMedications(m.activeMedications,renamed).items[0].exposure_context,[]);
  const report={medication_exposure_context:[{medication:'cabotegravir',current:true,episodes:a.items[0].exposure_context}],cascades:[]};
  assert(l+' CSV context present',RC.toCsv(report,l).includes('medication_exposure_context_json')&&RC.toCsv(report,l).includes('professional_review'));
  assert(l+' clinical text context present',RC.toClinicalText(report,l).includes('cabotegravir')&&RC.toClinicalText(report,l).includes('route=oral'));
 }
 const result=summary();console.log('  -> '+result.pass+' passed, '+result.fail+' failed');return result.fail===0;
}
module.exports={run};if(require.main===module)process.exit(run()?0:1);
