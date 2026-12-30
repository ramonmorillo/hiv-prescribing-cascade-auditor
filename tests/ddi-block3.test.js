'use strict';
const fs=require('fs'),path=require('path');
const {CE,loadKB,assert,assertEqual,reset,summary}=require('./helpers');
const RC=require('../report-contract.js');
const {loadApp}=require('./ddi-display.test.js');
function run(){
 reset();console.log('== ddi-block3.test.js ==');
 const kb=loadKB('prod');assertEqual('DEV/PROD identical',loadKB('dev').ddiWatchlist,kb.ddiWatchlist);
 const rules=kb.ddiWatchlist.interactions.filter(r=>r.status!=='merged');
 assertEqual('version',kb.ddiWatchlist.version,'1.14.0');assertEqual('active IDs',rules.length,62);
 const expected={DDI006:'MAJOR',DDI016:'CONTRAINDICATED',DDI023:'MAJOR',DDI025:'MAJOR',DDI026:'CONTRAINDICATED',DDI043:'MAJOR',DDI052:'MAJOR',DDI061:'MODERATE'};
 for(const [id,severity] of Object.entries(expected)){
  let r=rules.find(x=>x.id===id);assertEqual(id+' base severity',r.severity,severity);
  assert(id+' source trace',r.review_sources.length>0&&r.review_status==='pending_independent_clinical_validation');
  if(r.pair_guidance)assertEqual(id+' pair guidance coverage',r.pair_guidance.flatMap(g=>g.b.map(b=>g.a+'|'+b)).sort(),r.participants_a.flatMap(a=>r.participants_b.map(b=>a+'|'+b)).sort());
 }
 const model=(n,l='es',options={})=>CE.buildCaseModel(n,kb,{lang:l,...options});
 const find=(n,id,l='es')=>model(n,l).currentInteractions.find(x=>x.id===id);
 const lines=fs.readFileSync(path.join(__dirname,'../docs/validation/ddi-block3-baseline-2026-12-28.tsv'),'utf8').trimEnd().split('\n').slice(1);
 assertEqual('exact documented 266 scenarios',lines.length,266);
 let existing=0,candidate=0;
 for(const line of lines){
  const [id,a,b,c,lang,scenario,note,on,active0,inactive0,ids0,recognized,unique,actual]=line.split('\t');
  const label=[id,a,b,lang,scenario].join(':');const m=model(note,lang),active=m.activeMedications.map(x=>x.normalized_name),inactive=m.inactiveOrNegatedMedications.map(x=>x.normalized_name),ids=m.currentInteractions.map(x=>x.id);
  if(c==='True')candidate++;else existing++;
  assertEqual(label+' exact active',active,active0.split(';').filter(Boolean));
  assertEqual(label+' exact inactive',inactive,inactive0.split(';').filter(Boolean));
  assertEqual(label+' alert set',ids.sort(),(c==='True'&&on==='True'?[id]:ids0.split(';').filter(Boolean)).sort());
  assertEqual(label+' unique alerts',new Set(ids).size,ids.length);
 }
 assertEqual('existing cases',existing,252);assertEqual('candidate cases',candidate,14);
 for(const l of ['es','en']){
  const col=l==='es'?'colchicina':'colchicine',rif=l==='es'?'rifampicina':'rifampicin',rbu=l==='es'?'rifabutina':'rifabutin',phe=l==='es'?'fenitoína':'phenytoin',fam=l==='es'?'famotidina':'famotidine';
  for(const a of ['Tybost','Symtuza','Evotaz','Norvir','Genvoya','Cobicistat','Norvir. Symtuza'])
   for(const context of ['', l==='es'?'Función renal normal.':'Normal renal function.',l==='es'?'Insuficiencia hepática.':'Hepatic impairment.',l==='es'?'No insuficiencia renal.':'No renal impairment.']){
    let x=find(a+'. '+col+'. '+context,'DDI006',l);assertEqual(l+a+context+' maximum',x.alert_priority,'MAXIMUM');assertEqual(l+a+context+' conditional',x.severity,'MAJOR');assertEqual(l+a+context+' status',x.regulatory_statuses,['conditional_contraindication']);
   }
  for(const [a,id] of [['Genvoya','DDI016'],['Stribild','DDI016'],['Biktarvy','DDI026']]){
   const x=find(a+'. '+rif+'.',id,l), y=find(a+'. '+rbu+'.',id,l),both=find(a+'. '+rif+'. '+rbu+'.',id,l);
   assertEqual(l+a+' rifampicin CI',x.severity,'CONTRAINDICATED');
   assertEqual(l+a+' rifabutin major',y.severity,'MAJOR');assertEqual(l+a+' rifabutin not recommended',y.regulatory_statuses,['not_recommended']);
   assertEqual(l+a+' mixed CI',both.severity,'CONTRAINDICATED');assertEqual(l+a+' mixed details',both.active_pair_guidance.length,2);
   const v=RC.interactionView(both,l);assert(l+a+' pair status & severity export',v.active_pair_guidance.some(g=>g.severity==='CONTRAINDICATED'&&g.regulatory_status==='contraindicated')&&v.active_pair_guidance.some(g=>g.severity==='MAJOR'&&g.regulatory_status==='not_recommended'));
  }
  for(const b of [phe,l==='es'?'fenobarbital':'phenobarbital',l==='es'?'carbamazepina':'carbamazepine']){
   let x=find('Symtuza. '+b+'.','DDI023',l),y=find('Norvir. '+b+'.','DDI023',l),z=find('Norvir. Symtuza. '+b+'.','DDI023',l);
   assertEqual(l+b+' COBI CI',x.severity,'CONTRAINDICATED');assertEqual(l+b+' RTV major',y.severity,'MAJOR');assertEqual(l+b+' mixed CI',z.severity,'CONTRAINDICATED');assertEqual(l+b+' mixed pairs',z.active_pair_guidance.length,2);
  }
  for(const [a,id] of [['Tivicay','DDI025'],['Isentress','DDI043']]){
   for(const context of ['', '400 mg.', '1200 mg.', 'Resistencia INSTI.', 'No INSTI resistance.']){
    const x=find(a+'. '+rif+'. '+context,id,l);assertEqual(l+a+context+' major',x.severity,'MAJOR');
    assert(l+a+context+' no automatic dosing',!(/800 mg|800mg|50mg\/12h|50 mg\/12 h/.test(x['management_'+l])));
   }
  }
  const stopped=l==='es'?'Tivicay. Suspendió rifampicina ayer.':'Tivicay. Stopped rifampicin yesterday.';
  assert(l+' no reactivation after stopping',!find(stopped,'DDI025',l));
  assert(l+' residual limitation',find('Tivicay. '+rif+'.','DDI025',l)['applicability_note_'+l].includes(l==='es'?'periodo residual':'residual period'));
  let x=find('Norvir. '+rbu+'.','DDI052',l),y=find('Tybost. '+rbu+'.','DDI052',l);
  assertEqual(l+' RTV rifabutin major',x.severity,'MAJOR');assertEqual(l+' COBI rifabutin major',y.severity,'MAJOR');assertEqual(l+' COBI not recommended',y.regulatory_statuses,['not_recommended']);
  assertEqual(l+' Genvoya reflex separate mechanisms',model('Genvoya. '+rbu+'.',l).currentInteractions.map(x=>x.id).sort(),['DDI016','DDI052','DDI053']);
  assertEqual(l+' Biktarvy separate mechanisms',model('Biktarvy. '+rbu+'.',l).currentInteractions.map(x=>x.id).sort(),['DDI026','DDI053']);
  assert(l+' IM only excluded',!find('Rekambys. '+fam+'.','DDI061',l));
  for(const a of ['Edurant','Rekambys. Edurant','Rilpivirine']){
   x=find(a+'. '+fam+'.','DDI061',l);assertEqual(l+a+' H2 moderate',x.severity,'MODERATE');
   assert(l+a+' correctly directed time intervals',l==='es'?/12 h antes.*4 h después/.test(x.management_es):/12 h before.*4 h after/.test(x.management_en));
  }
  const ctx=loadApp(l),app=ctx.__app;app.state.clinicalNote='Tybost. '+col+'. '+phe+'.';
  const step4=app.steps[4].body(),report=app.buildReport(),step6=app.steps[6].body(),txt=ctx.ReportContract.toClinicalText(report,l),csv=ctx.ReportContract.toCsv(report,l);
  assertEqual(l+' actual CI count',report.interaction_summary.contraindicated,1);assertEqual(l+' conditional count',report.interaction_summary.maximum_priority_unconfirmed,1);
  assert(l+' distinct cards',step4.includes('ddi-card--maximum')&&step4.includes('ddi-card--contraindicated')&&step6.includes('ddi-card--maximum')&&step6.includes('ddi-card--contraindicated'));
  assert(l+' text & csv status',txt.includes('DDI006')&&txt.includes('DDI023')&&csv.includes('conditional_contraindication')&&csv.includes('contraindicated'));
 }
 const r=summary();console.log('  -> '+r.pass+' passed, '+r.fail+' failed');return r.fail===0;
}
module.exports={run};if(require.main===module)process.exit(run()?0:1);
