'use strict';
/* Regression targets from DDI audit #75 (S01–S26), plus scope, route,
 * provenance and professional review edge cases. Synthetic data only. */
const { CE, loadKB, assert, assertEqual, reset, summary } = require('./helpers');
const MR = require('../medication-review.js');
const Adapter = require('../reviewed-input-adapter.js');
function run() {
  reset(); console.log('== medication-state-reconciliation.test.js ==');
  const kb = loadKB('prod');
  const scenarios = [
    ['S01','es','Toma dolutegravir. No se suspendió metformina.',['metformin'],[],['DDI003']],
    ['S02','es','Toma dolutegravir. Se plantea suspender metformina, que sigue tomando.',['metformin'],[],['DDI003']],
    ['S03','es','Toma dolutegravir. Suspendió glibenclamida y metformina.',[],['glibenclamide','metformin'],[]],
    ['S04','es','Toma dolutegravir. Suspendió metformina; reinició metformina.',['metformin'],[],['DDI003']],
    ['S05','es','Toma dolutegravir. Toma metformina; se suspendió metformina.',[],['metformin'],[]],
    ['S06','es','Toma dolutegravir. Metformina suspendida temporalmente.',[],['metformin'],[]],
    ['S07','en','Taking dolutegravir. Metformin was not discontinued.',['metformin'],[],['DDI003']],
    ['S08','en','Taking dolutegravir. Stopped glibenclamide and metformin.',[],['glibenclamide','metformin'],[]],
    ['S09','en','Taking dolutegravir. Stopped metformin; restarted metformin.',['metformin'],[],['DDI003']],
    ['S10','en','Taking dolutegravir. Takes metformin; stopped metformin.',[],['metformin'],[]],
    ['S11','en','Taking dolutegravir. Metformin on hold.',[],['metformin'],[]],
    ['S12','es','Genvoya. No toma simvastatina ni lovastatina.',[],['simvastatin','lovastatin'],[]],
    ['S13','en','Genvoya. No simvastatin or lovastatin.',[],['simvastatin','lovastatin'],[]],
    ['S14','en','Dolutegravir. Metformin. Metformin.',['metformin'],[],['DDI003']],
    ['S15','es','Dolutegravir. Metformina. Metformina.',['metformin'],[],['DDI003']],
    ['S16','es','Se suspendió atorvastatina y se inició rosuvastatina. Kaletra.',['rosuvastatin'],['atorvastatin'],['DDI028']],
    ['S17','en','Stopped atorvastatin and started rosuvastatin. Kaletra.',['rosuvastatin'],['atorvastatin'],['DDI028']],
    ['S18','es','Rekambys. Omeprazol.',['rilpivirine','omeprazole'],[],[]],
    ['S19','en','Rekambys. Famotidine.',['rilpivirine','famotidine'],[],[]],
    ['S20','en','Genvoya. Simvastatin. Lovastatin.',['simvastatin','lovastatin'],[],['DDI001']],
    ['S21','en','Efavirenz. Methadone.',['efavirenz','methadone'],[],['DDI024']],
    ['S22','en','Kaletra. Sildenafil.',['lopinavir','ritonavir','sildenafil'],[],['DDI002']],
    ['S23','es','Dolutegravir. No toma metformina, pero sí omeprazol.',['omeprazole'],['metformin'],[]],
    ['S24','en','Dolutegravir. Denies taking metformin but takes omeprazole.',['omeprazole'],['metformin'],[]],
    ['S25','es','Suspendió Genvoya. Toma simvastatina.',['simvastatin'],['elvitegravir','cobicistat','emtricitabine','tenofovir alafenamide'],[]],
    ['S26','en','Stopped Genvoya. Taking simvastatin.',['simvastatin'],['elvitegravir','cobicistat','emtricitabine','tenofovir alafenamide'],[]],
    ['E01','es','Dolutegravir. No toma glibenclamida y toma metformina.',['metformin'],['glibenclamide'],['DDI003']],
    ['E02','es','Dolutegravir. No toma glibenclamida, toma metformina.',['metformin'],['glibenclamide'],['DDI003']],
    ['E03','es','Dolutegravir. Suspendió glibenclamida en 2025 y metformina.',[],['glibenclamide','metformin'],[]],
    ['E04','es','Dolutegravir. Se plantea suspender metformina pero continúa tomándola.',['metformin'],[],['DDI003']],
    ['E05','en','Dolutegravir. Did not stop metformin.',['metformin'],[],['DDI003']],
    ['E06','en','Dolutegravir. No longer taking glibenclamide and metformin.',[],['glibenclamide','metformin'],[]],
    ['E07','en','Dolutegravir. Metformin held.',[],['metformin'],[]],
    ['E08','en','Dolutegravir. Takes metformin. Metformin held.',[],['metformin'],[]],
    ['E09','es','Dolutegravir. Toma metformina. Metformina suspendida en 2022.',['metformin'],[],['DDI003']],
    ['E10','en','Dolutegravir. Stopped metformin. Metformin 850 mg.',['metformin'],[],['DDI003']],
    ['E11','en','Dolutegravir. Metformin. If diabetes develops, consider starting insulin.',['metformin'],[],['DDI003']],
    ['E12','en','Rilpivirine. Omeprazole.',['rilpivirine'],[],['DDI018']],
    ['E13','es','Edurant. Famotidina.',['rilpivirine'],[],['DDI061']],
    ['E14','en','Rekambys. Edurant. Omeprazole.',['rilpivirine'],[],['DDI018']],
    ['E15','en','Rilpivirine IM or oral. Omeprazole.',['rilpivirine'],[],['DDI018']],
    ['E16','en','Rilpivirine IM, metformin oral. Omeprazole.',['rilpivirine','metformin'],[],[]],
    ['E17','en','Edurant. Rekambys discontinued. Omeprazole.',['rilpivirine'],[],['DDI018']],
    ['E18','en','Rekambys. Edurant discontinued. Omeprazole.',['rilpivirine'],[],[]],
    ['E19','en','Rilpivirine IM? Omeprazole.',['rilpivirine'],[],['DDI018']],
    ['E21','es','Dolutegravir. Toma metformina. No tomaba metformina en 2022.',['metformin'],[],['DDI003']],
    ['E22','en','Dolutegravir. Stopped glibenclamide, insulin and metformin.',[],['glibenclamide','insulin','metformin'],[]],
    ['E20','es','Dolutegravir. No se suspendió metformina y se suspendió glibenclamida.',['metformin'],['glibenclamide'],['DDI003']],
  ];
  for (const [id,lang,note,active,inactive,ids] of scenarios) {
    const m = CE.buildCaseModel(note,kb,{lang});
    const names = m.activeMedications.map(x=>x.normalized_name);
    assert(id+' expected active medicines', active.every(n=>names.includes(n)));
    assert(id+' excluded medicines traceable and absent from active', inactive.every(n=>!names.includes(n)&&m.inactiveOrNegatedMedications.some(x=>x.normalized_name===n)));
    assertEqual(id+' exact interactions',m.currentInteractions.map(x=>x.id).sort(),ids.slice().sort());
    assert(id+' active records coherent and deduplicated',new Set(names).size===names.length&&m.activeMedications.every(x=>x.status==='active'&&x.assertion==='affirmed'));
  }
  const stopped = CE.buildCaseModel(scenarios.find(x=>x[0]==='S05')[2],kb);
  const old = stopped.allMedicationMentions.find(m=>m.normalized_name==='metformin'&&m.status==='active');
  assert('superseded original fact kept unchanged but excluded',old && old.current_status==='superseded'&&old.active_for_clinical_reasoning===false&&old.superseded_by_transition.evidence_span.includes('suspendió'));
  const historical = CE.buildCaseModel(scenarios.find(x=>x[0]==='E09')[2],kb);
  assert('historical stop does not silently override current; reconciliation warning',historical.missingInformation.some(m=>m.type==='medication_state_reconciliation'&&m.drugs.includes('metformin')));
  const restarted = CE.buildCaseModel(scenarios.find(x=>x[0]==='S09')[2],kb);
  assert('active restart record derives from current mention, not initial withdrawal',restarted.activeMedications.find(m=>m.normalized_name==='metformin').status==='active');
  const note = 'Rekambys. Omeprazole.';
  const extracted = CE.buildCaseModel(note,kb,{lang:'en'});
  assert('route retained in active medication and trace',extracted.activeMedications.find(m=>m.normalized_name==='rilpivirine').route==='intramuscular'&&extracted.allMedicationMentions.find(m=>m.normalized_name==='rilpivirine').route==='intramuscular');
  assert('explicit excluded interaction has evidence trail',extracted.interactionApplicabilityExclusions.some(x=>x.rule_id==='DDI018'&&x.route==='intramuscular'&&x.evidence_spans.some(s=>/Rekambys/i.test(s))));
  assert('route uncertainty preserves the alert without exclusion trace',CE.buildCaseModel('Rilpivirine IM or oral. Omeprazole.',kb).interactionApplicabilityExclusions.length===0);
  const reviewed = MR.confirm(MR.create(extracted.medications),'2026-12-25T10:00:00Z').review;
  const effective = CE.buildCaseModel(note,kb,{lang:'en',reviewedInput:Adapter.build(extracted,reviewed,null,kb)});
  assert('confirmed unmodified professional review preserves documented route',!effective.currentInteractions.some(i=>i.id==='DDI018')&&effective.activeMedications.find(m=>m.normalized_name==='rilpivirine').route==='intramuscular');
  const correction = MR.create(extracted.medications);
  const item = correction.items.find(x=>x.normalized_name==='rilpivirine');
  const changed = MR.confirm(MR.updateItem(correction,item.id,{normalized_name:'dolutegravir',drug_class:'Antiretroviral / Unboosted INSTI'}),'2026-12-25T10:00:00Z').review;
  const corrected = CE.buildCaseModel(note,kb,{lang:'en',reviewedInput:Adapter.build(extracted,changed,null,kb)});
  assert('professional rename cannot inherit ingredient-specific route',corrected.activeMedications.find(m=>m.normalized_name==='dolutegravir')?.route===null);
  const r=summary(); console.log('  -> '+r.pass+' passed, '+r.fail+' failed'); return r.fail===0;
}
module.exports={run};
if(require.main===module)process.exit(run()?0:1);
