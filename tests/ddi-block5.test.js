'use strict';
const fs=require('fs'),path=require('path');
const {CE,loadKB,assert,assertEqual,reset,summary}=require('./helpers');
const RC=require('../report-contract.js');
const {loadApp}=require('./ddi-display.test.js');
function run(){
 reset();console.log('== ddi-block5.test.js ==');
 const kb=loadKB('prod');assertEqual('DEV/PROD identical',loadKB('dev').ddiWatchlist,kb.ddiWatchlist);
 const rules=kb.ddiWatchlist.interactions.filter(r=>r.status!=='merged');
 assertEqual('version',kb.ddiWatchlist.version,'1.11.0');assertEqual('active IDs',rules.length,59);
 const expected={DDI005:'CONTRAINDICATED',DDI021:'MAJOR',DDI029:'MAJOR',DDI032:'MAJOR',DDI035:'MAJOR',DDI037:'MAJOR',DDI051:'CONTRAINDICATED',DDI060:'MODERATE'};
 for(const [id,severity] of Object.entries(expected)){
  let r=rules.find(x=>x.id===id);assertEqual(id+' base severity',r.severity,severity);
  assert(id+' source trace',r.review_sources.length>0&&r.review_status==='pending_independent_clinical_validation'&&r.review_proposal.endsWith('/87'));
  if(r.pair_guidance)assertEqual(id+' pair guidance coverage',r.pair_guidance.flatMap(g=>g.b.map(b=>g.a+'|'+b)).sort(),r.participants_a.flatMap(a=>r.participants_b.map(b=>a+'|'+b)).sort());
 }
 assertEqual('DDI032 exact participants',rules.find(x=>x.id==='DDI032').participants_b,['fentanyl','alfentanil','buprenorphine','oxycodone','tramadol']);
 assertEqual('DDI003 only DTG',rules.find(x=>x.id==='DDI003').participants_a,['dolutegravir']);
 const model=(n,l='es',options={})=>CE.buildCaseModel(n,kb,{lang:l,...options});
 const find=(n,id,l='es')=>model(n,l).currentInteractions.find(x=>x.id===id);
 const lines=fs.readFileSync(path.join(__dirname,'../docs/validation/ddi-block5-baseline-2026-12-28.tsv'),'utf8').trimEnd().split('\n').slice(1);
 assertEqual('exact documented 462 scenarios',lines.length,462);
 let existing=0,expanded=0,deferred=0;
 for(const line of lines){
  const [id,a,b,scope,lang,scenario,note,on,active0,inactive0,ids0,recognized,unique,actual,severity]=line.split('\t');
  const label=[id,a,b,lang,scenario].join(':');const m=model(note,lang),active=m.activeMedications.map(x=>x.normalized_name),inactive=m.inactiveOrNegatedMedications.map(x=>x.normalized_name),ids=m.currentInteractions.map(x=>x.id);
  if(scope==='existing')existing++;else if(scope==='proposed')expanded++;else deferred++;
  assertEqual(label+' exact active',active,active0.split(';').filter(Boolean));
  assertEqual(label+' exact inactive',inactive,inactive0.split(';').filter(Boolean));
  assertEqual(label+' alert set',ids.sort(),(scope==='proposed'&&on==='True'?[id]:ids0.split(';').filter(Boolean)).sort());
  assertEqual(label+' unique alerts',new Set(ids).size,ids.length);
  if(ids.includes(id)){
   const r=m.currentInteractions.find(x=>x.id===id);let want=expected[id];
   if(id==='DDI005')want=b==='midazolam'?'MAJOR':'CONTRAINDICATED';
   if(id==='DDI037')want=b==='diazepam'?(a==='ritonavir'?'CONTRAINDICATED':'MAJOR'):'MODERATE';
   assertEqual(label+' severity',r.severity,want);
   if(id==='DDI005')assertEqual(label+' priority',r.alert_priority,'MAXIMUM');
   if(id==='DDI037')assertEqual(label+' priority',r.alert_priority,want==='CONTRAINDICATED'?'MAXIMUM':want);
   if(id==='DDI021')assertEqual(label+' not recommended',r.regulatory_statuses,['not_recommended']);
   if(id==='DDI032'||id==='DDI035'||id==='DDI060')assertEqual(label+' matching pair',r.active_pair_guidance.flatMap(g=>g.b.map(b=>g.a+'|'+b)),[a+'|'+b]);
  }
 }
 assertEqual('existing cases',existing,392);assertEqual('expanded cases',expanded,56);assertEqual('deferred COBI cases',deferred,14);
 for(const l of ['es','en']){
  const [fent,alf,bupr,oxy,dex,meth,clon,alfu,dig,met]=l==='es'?['fentanilo','alfentanilo','buprenorfina','oxicodona','dexametasona','metilprednisolona','clonazepam','alfuzosina','digoxina','metformina']:['fentanyl','alfentanil','buprenorphine','oxycodone','dexamethasone','methylprednisolone','clonazepam','alfuzosin','digoxin','metformin'];
  for(const a of ['Norvir','Tybost','Kaletra','Evotaz','Symtuza','Stribild']){
   for(const context of ['', 'IV.', 'oral.',l==='es'?'vía intramuscular.':'intramuscular route.',l==='es'?'dosis única.':'single dose.']){
    const x=find(a+'. midazolam '+context,'DDI005',l);
    assertEqual(l+a+context+' midazolam major',x.severity,'MAJOR');assertEqual(l+a+context+' conditional maximum',x.alert_priority,'MAXIMUM');assertEqual(l+a+context+' dependent on route',x.regulatory_statuses,['conditional_contraindication']);
    assert(l+a+context+' oral CI and intensive monitoring',/oral/i.test(x['management_'+l])&&/intensiv/i.test(x['management_'+l]));
   }
   const t=find(a+'. triazolam.','DDI005',l);assertEqual(l+a+' triazolam CI',t.severity,'CONTRAINDICATED');assert(l+a+' no midazolam text in triazolam',!/midazolam/i.test(t['management_'+l]));
   const b=find(a+'. midazolam. triazolam.','DDI005',l);assertEqual(l+a+' mixed CI',b.severity,'CONTRAINDICATED');assertEqual(l+a+' two pair details',b.active_pair_guidance.length,2);
   const d=find(a+'. diazepam. '+clon+'.','DDI037',l),rtv=['Norvir','Kaletra'].includes(a);
   assertEqual(l+a+' diazepam severity',d.severity,rtv?'CONTRAINDICATED':'MAJOR');assertEqual(l+a+' diazepam mixed details',d.active_pair_guidance.length,2);
   const c=find(a+'. '+clon+'.','DDI037',l);assertEqual(l+a+' clonazepam moderate',c.severity,'MODERATE');
   assert(l+a+' clonazepam no unrelated contraindication',!/contraindica/i.test(c['management_'+l]));
  }
  for(const a of ['Norvir','Symtuza']){
   const o=find(a+'. '+fent+'. '+alf+'. '+bupr+'. '+oxy+'. tramadol.','DDI032',l);
   assertEqual(l+a+' all five opioids one rule',o.active_pair_guidance.flatMap(g=>g.b).sort(),['fentanyl','alfentanil','buprenorphine','oxycodone','tramadol'].sort());
   assert(l+a+' tramadol metabolite note',/metabolit/i.test(o['management_'+l]));
   const m=find(a+'. '+meth+'. '+(l==='es'?'inyección local.':'local injection.'),'DDI035',l);
   assertEqual(l+a+' local methyl major',m.severity,'MAJOR');assert(l+a+' local uncertainty',/local/i.test(m['management_'+l]));assert(l+a+' no dexamethasone mechanism',!/dexamet/i.test(m['mechanism_'+l]));
   const d=find(a+'. '+dex+'.','DDI035',l);assert(l+a+' bidirectional mechanism',/inducci[oó]n|induction/i.test(d['mechanism_'+l]));
   const mixed=find(a+'. '+dex+'. '+meth+'.','DDI035',l);assertEqual(l+a+' steroid details',mixed.active_pair_guidance.length,2);
   for(const brand of ['Seretide','Seretide Accuhaler','Advair Diskus','Advair HFA']){
    const stop=l==='es'?'Suspendió ':'Stopped ',neg=l==='es'?'No toma ':'No ',restart=l==='es'?'; reinició ':'; restarted ';
    for(const [note,on] of [[a+'. '+brand+'.',true],[a+'. '+stop+brand+'.',false],[a+'. '+neg+brand+'.',false],[a+'. '+stop+brand+restart+brand+'.',true],[a+'. '+brand+'. salmeterol. fluticasone.',true]]){
     const m=model(note,l),ids=m.currentInteractions.map(r=>r.id),active=m.activeMedications.map(r=>r.normalized_name),inactive=m.inactiveOrNegatedMedications.map(r=>r.normalized_name);
     assertEqual(l+note+' both ingredient alerts',ids.filter(v=>['DDI010','DDI021'].includes(v)).sort(),on?['DDI010','DDI021']:[]);
     for(const b of ['fluticasone','salmeterol'])assertEqual(l+note+' '+b+' status',on?active.filter(v=>v===b).length:inactive.filter(v=>v===b).length,1);
     assertEqual(l+note+' no duplicate interactions',new Set(ids).size,ids.length);
    }
   }
   const al=find(a+'. '+alfu+'.','DDI051',l);assertEqual(l+a+' alfuzosin CI',al.severity,'CONTRAINDICATED');assert(l+a+' no automated alternatives',!/tamsulo|doxazo|surgery|cirug/i.test(al['management_'+l]));
   const dg=find(a+'. '+dig+'.','DDI060',l);assertEqual(l+a+' digoxin moderate',dg.severity,'MODERATE');assert(l+a+' digoxin ECG',/ECG/.test(dg['management_'+l]));
  }
  assert(l+' COBI-metformin deferred',!find('Tybost. '+met+'.','DDI003',l));
  assert(l+' BIC-metformin deferred',!find('Biktarvy. '+met+'.','DDI003',l));
  const mix=find('Norvir. Tybost. diazepam.','DDI037',l);assertEqual(l+' mixed RTV COBI diazepam CI',mix.severity,'CONTRAINDICATED');assertEqual(l+' mixed boosters details',mix.active_pair_guidance.length,2);
  const mid=find('Norvir. midazolam.','DDI005',l),v=RC.interactionView(mid,l);assertEqual(l+' export conditional status',v.active_pair_guidance[0].regulatory_status,'conditional_contraindication');
  const ctx=loadApp(l),app=ctx.__app;app.state.clinicalNote='Norvir. midazolam. diazepam. '+oxy+'.';
  const step4=app.steps[4].body(),report=app.buildReport(),step6=app.steps[6].body(),txt=ctx.ReportContract.toClinicalText(report,l),csv=ctx.ReportContract.toCsv(report,l);
  assertEqual(l+' formal CI count',report.interaction_summary.contraindicated,1);assertEqual(l+' conditional count',report.interaction_summary.maximum_priority_unconfirmed,1);
  assert(l+' distinct cards',step4.includes('ddi-card--maximum')&&step4.includes('ddi-card--contraindicated')&&step6.includes('ddi-card--maximum')&&step6.includes('ddi-card--contraindicated'));
  assert(l+' text & csv status',txt.includes('DDI005')&&txt.includes('DDI037')&&txt.includes('DDI032')&&csv.includes('conditional_contraindication')&&csv.includes('contraindicated'));
 }
 const r=summary();console.log('  -> '+r.pass+' passed, '+r.fail+' failed');return r.fail===0;
}
module.exports={run};if(require.main===module)process.exit(run()?0:1);
