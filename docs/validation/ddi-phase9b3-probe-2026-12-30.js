'use strict';
// Documentary probe: targets are synthetic medication states, not clinical
// authorisation. No production imports beyond the normal public engine.
const {CE,loadKB}=require('../../tests/helpers');
const kb=loadKB('prod');
const pairs=[
 ['QT1','efavirenz','moxifloxacin'],['QT2','efavirenz','haloperidol'],['QT3','efavirenz','ziprasidone'],
 ['BDQ1','efavirenz','bedaquiline'],['BDQ2','etravirine','bedaquiline'],['BUP','efavirenz','bupropion'],
 ['BCC1','cobicistat','diltiazem'],['BCC2','cobicistat','verapamil'],['BCC3','cobicistat','nicardipine'],
 ['BCC4','ritonavir','diltiazem'],['BCC5','ritonavir','verapamil'],['BCC6','ritonavir','nicardipine'],
 ['EXTRA','efavirenz','diltiazem']
];
const es={moxifloxacin:'moxifloxacino',ziprasidone:'ziprasidona',bedaquiline:'bedaquilina',etravirine:'etravirina',bupropion:'bupropión',verapamil:'verapamilo',nicardipine:'nicardipino'};
function probe(id,lang,scenario,note,expected){
 const m=CE.buildCaseModel(note,kb,{lang}),actual=m.activeMedications.map(x=>x.normalized_name).sort(),inactive=m.inactiveOrNegatedMedications.map(x=>({name:x.normalized_name,status:x.status})),alerts=m.currentInteractions.map(x=>({id:x.id,severity:x.severity,participants:x.active_participants})).sort((a,b)=>a.id.localeCompare(b.id));
 console.log(JSON.stringify({id,lang,scenario,note,expected_active:expected.sort(),actual_active:actual,inactive,alerts,state_correct:JSON.stringify(expected)===JSON.stringify(actual),unique:new Set(actual).size===actual.length&&new Set(alerts.map(x=>x.id)).size===alerts.length}));
}
for(const [id,a,b] of pairs)for(const l of ['es','en']){
 const A=l==='es'?(es[a]||a):a,B=l==='es'?(es[b]||b):b;
 const cases=l==='es'?[
 ['active',`Toma ${A}. Toma ${B}.`,[a,b]],
 ['stop-b',`Toma ${A}. Suspendió ${B}.`,[a]],
 ['stop-a',`Suspendió ${A}. Toma ${B}.`,[b]],
 ['negate-b',`Toma ${A}. No toma ${B}.`,[a]],
 ['negate-a',`No toma ${A}. Toma ${B}.`,[b]],
 ['negated-stop',`Toma ${A}. No se suspendió ${B}.`,[a,b]],
 ['restart-b',`Toma ${A}. Suspendió ${B}; reinició ${B}.`,[a,b]],
 ['restart-a',`Suspendió ${A}; reinició ${A}. Toma ${B}.`,[a,b]],
 ['duplicate',`Toma ${A}. Toma ${B}. ${A}. ${B}.`,[a,b]],
 ['future-stop',`Toma ${A}. Se plantea suspender ${B}, que sigue tomando.`,[a,b]],
 ['later-stop',`Toma ${A}. Toma ${B}. Suspendió ${B}.`,[a]]
 ]:[
 ['active',`Taking ${A}. Taking ${B}.`,[a,b]],
 ['stop-b',`Taking ${A}. Stopped ${B}.`,[a]],
 ['stop-a',`Stopped ${A}. Taking ${B}.`,[b]],
 ['negate-b',`Taking ${A}. No ${B}.`,[a]],
 ['negate-a',`No ${A}. Taking ${B}.`,[b]],
 ['negated-stop',`Taking ${A}. ${B} was not discontinued.`,[a,b]],
 ['restart-b',`Taking ${A}. Stopped ${B}; restarted ${B}.`,[a,b]],
 ['restart-a',`Stopped ${A}; restarted ${A}. Taking ${B}.`,[a,b]],
 ['duplicate',`Taking ${A}. Taking ${B}. ${A}. ${B}.`,[a,b]],
 ['future-stop',`Taking ${A}. Plans to stop ${B}, still taking ${B}.`,[a,b]],
 ['later-stop',`Taking ${A}. Taking ${B}. Stopped ${B}.`,[a]]
 ];
 for(const [scenario,note,target] of cases)probe(id,l,scenario,note,target);
}
for(const l of ['es','en']){
 const spanish=l==='es';
 for(const [id,note,target] of [
 ['QT-oral',spanish?'Sustiva. Moxifloxacino oral.':'Sustiva. Moxifloxacin oral.',['efavirenz','moxifloxacin']],
 ['QT-eye',spanish?'Sustiva. Moxifloxacino colirio.':'Sustiva. Moxifloxacin eye drops.',['efavirenz','moxifloxacin']],
 ['QT-mixed',spanish?'Sustiva. Moxifloxacino colirio. Moxifloxacino IV.':'Sustiva. Moxifloxacin eye drops. Moxifloxacin IV.',['efavirenz','moxifloxacin']],
 ['QT-brand', 'Sustiva. Vigamox.', ['efavirenz','moxifloxacin']],
 ['BDQ-mixed','Sustiva. Intelence. Norvir. Sirturo.',['efavirenz','etravirine','ritonavir','bedaquiline']],
 ['BCC-DRV-verapamil',spanish?'Darunavir/ritonavir. Verapamilo.':'Darunavir/ritonavir. Verapamil.',['darunavir','ritonavir','verapamil']],
 ['BCC-DRV-nicardipine',spanish?'Darunavir/ritonavir. Nicardipino.':'Darunavir/ritonavir. Nicardipine.',['darunavir','ritonavir','nicardipine']],
 ['BCC-nicardipine-brand','Tybost. Vasonase.',['cobicistat','nicardipine']],
 ['BCC-mixed','Tybost. Norvir. Diltiazem.',['cobicistat','ritonavir','diltiazem']],
 ['BCC-direction','Sustiva. Norvir. Diltiazem.',['efavirenz','ritonavir','diltiazem']]
 ])probe(id,l,'context',note,target);
}
