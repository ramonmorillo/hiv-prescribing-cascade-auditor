'use strict';
// Standalone clinical audit: no production changes; default fails on any unmet target.
// --baseline checks exact known failures, never asserts clinical correctness.
const {CE,loadKB}=require('./helpers');
const kb=loadKB('prod');
const N=CE.normalizeDrugText;
const rules=kb.ddiWatchlist.interactions.filter(r=>r.status!=='merged');
const dict=new Map(kb.drugDictionary.entries.map(e=>[N(e.canonical),e]));
const spanish=n=>{const e=dict.get(N(n));return (e?.variants||[]).find(v=>/^[a-záéíóúñü][a-záéíóúñü\s-]+$/i.test(v)&&/(o|a|ina|ol|ib|an)$/.test(v)&&N(v)!==N(n))||n;};
let results=[];
function test(id,lang,note,{present=[],absent=[],active=[],inactive=[],exactIds=null}={}){
 const m=CE.buildCaseModel(note,kb,{lang});
 const ids=m.currentInteractions.map(x=>x.id), a=m.activeMedications.map(x=>x.normalized_name), i=m.inactiveOrNegatedMedications.map(x=>x.normalized_name);
 const ok=present.every(x=>ids.includes(x))&&absent.every(x=>!ids.includes(x))&&active.every(x=>a.includes(x))&&inactive.every(x=>i.includes(x)&&!a.includes(x))&&new Set(ids).size===ids.length&&new Set(a).size===a.length&&(!exactIds||JSON.stringify([...ids].sort())===JSON.stringify([...exactIds].sort()));
 results.push({id,lang,note,expect:{present,absent,active,inactive,exactIds},actual:{ids,active:a,inactive:m.inactiveOrNegatedMedications.map(x=>[x.normalized_name,x.status])},ok});
}
const ignored=(r,a,b)=>(r.excluded_pairs||[]).some(([p,q])=>[N(p),N(q)].sort().join('|')===[N(a),N(b)].sort().join('|'));
if(rules.length!==60) throw Error(`Expected 60 active rules, got ${rules.length}`);
const owners=new Map();
for(const r of rules)for(const a of r.participants_a)for(const b of r.participants_b){if(N(a)===N(b)||ignored(r,a,b))continue; const key=[N(a),N(b)].sort().join('|'); if(owners.has(key)&&owners.get(key)!==r.id)throw Error(`Duplicate pair ${key}`);owners.set(key,r.id);
 for(const lang of ['es','en']){const f=lang==='es'?spanish:x=>x;const p=lang==='es'?'Tratamiento actual: ':'Current medication: ';test(`${r.id}:${a}:${b}:${lang}`,lang,`${p}${f(a)}. ${f(b)}.`,{present:[r.id],active:[a,b],exactIds:[r.id]});}
}
if(kb.ddiWatchlist.version==='1.6.0' && owners.size!==308) throw Error('Expected 308 non-excluded pairs, got '+owners.size);
if(kb.ddiWatchlist.version==='1.7.0' && owners.size!==311) throw Error('Expected 311 non-excluded pairs, got '+owners.size);
if(kb.ddiWatchlist.version==='1.8.0' && owners.size!==312) throw Error('Expected 312 non-excluded pairs, got '+owners.size);
if(kb.ddiWatchlist.version==='1.9.0' && owners.size!==314) throw Error('Expected 314 non-excluded pairs, got '+owners.size);
if(kb.ddiWatchlist.version==='1.10.0' && owners.size!==318) throw Error('Expected 318 non-excluded pairs, got '+owners.size);
if(['1.11.0','1.12.0'].includes(kb.ddiWatchlist.version) && owners.size!==320) throw Error('Expected 320 non-excluded pairs, got '+owners.size);
if(kb.ddiWatchlist.version!=='1.13.0' || owners.size!==333) throw Error('Expected KB 1.13.0 with 333 pairs');
const scenarios=[
 ['S01','es','Toma dolutegravir. No se suspendió metformina.',{active:['metformin'],present:['DDI003']}],
 ['S02','es','Toma dolutegravir. Se plantea suspender metformina, que sigue tomando.',{active:['metformin'],present:['DDI003']}],
 ['S03','es','Toma dolutegravir. Suspendió glibenclamida y metformina.',{inactive:['glibenclamide','metformin'],absent:['DDI003']}],
 ['S04','es','Toma dolutegravir. Suspendió metformina; reinició metformina.',{active:['metformin'],present:['DDI003']}],
 ['S05','es','Toma dolutegravir. Toma metformina; se suspendió metformina.',{inactive:['metformin'],absent:['DDI003']}],
 ['S06','es','Toma dolutegravir. Metformina suspendida temporalmente.',{inactive:['metformin'],absent:['DDI003']}],
 ['S07','en','Taking dolutegravir. Metformin was not discontinued.',{active:['metformin'],present:['DDI003']}],
 ['S08','en','Taking dolutegravir. Stopped glibenclamide and metformin.',{inactive:['glibenclamide','metformin'],absent:['DDI003']}],
 ['S09','en','Taking dolutegravir. Stopped metformin; restarted metformin.',{active:['metformin'],present:['DDI003']}],
 ['S10','en','Taking dolutegravir. Takes metformin; stopped metformin.',{inactive:['metformin'],absent:['DDI003']}],
 ['S11','en','Taking dolutegravir. Metformin on hold.',{inactive:['metformin'],absent:['DDI003']}],
 ['S12','es','Genvoya. No toma simvastatina ni lovastatina.',{inactive:['simvastatin','lovastatin'],absent:['DDI001']}],
 ['S13','en','Genvoya. No simvastatin or lovastatin.',{inactive:['simvastatin','lovastatin'],absent:['DDI001']}],
 ['S14','en','Dolutegravir. Metformin. Metformin.',{active:['metformin','dolutegravir'],exactIds:['DDI003']}],
 ['S15','es','Dolutegravir. Metformina. Metformina.',{active:['metformin','dolutegravir'],exactIds:['DDI003']}],
 ['S16','es','Se suspendió atorvastatina y se inició rosuvastatina. Kaletra.',{inactive:['atorvastatin'],active:['rosuvastatin'],present:['DDI028'],absent:['DDI011']}],
 ['S17','en','Stopped atorvastatin and started rosuvastatin. Kaletra.',{inactive:['atorvastatin'],active:['rosuvastatin'],present:['DDI028'],absent:['DDI011']}],
 ['S18','es','Rekambys. Omeprazol.',{absent:['DDI018']}],
 ['S19','en','Rekambys. Famotidine.',{absent:['DDI061']}],
 ['S20','en','Genvoya. Simvastatin. Lovastatin.',{exactIds:['DDI001']}],
 ['S21','en','Efavirenz. Methadone.',{exactIds:['DDI024'],absent:['DDI007']}],
 ['S22','en','Kaletra. Sildenafil.',{exactIds:['DDI002'],absent:['DDI054']}],
 ['S23','es','Dolutegravir. No toma metformina, pero sí omeprazol.',{inactive:['metformin'],active:['omeprazole'],absent:['DDI003']}],
 ['S24','en','Dolutegravir. Denies taking metformin but takes omeprazole.',{inactive:['metformin'],active:['omeprazole'],absent:['DDI003']}],
 ['S25','es','Suspendió Genvoya. Toma simvastatina.',{inactive:['elvitegravir','cobicistat','emtricitabine','tenofovir alafenamide'],absent:['DDI001']}],
 ['S26','en','Stopped Genvoya. Taking simvastatin.',{inactive:['elvitegravir','cobicistat','emtricitabine','tenofovir alafenamide'],absent:['DDI001']}],
];
for(const s of scenarios)test(...s);
const failures=results.filter(x=>!x.ok);
console.log(JSON.stringify({version:kb.ddiWatchlist.version,rules:rules.length,pairs:owners.size,total:results.length,passed:results.length-failures.length,failed:failures.length,failures:failures.map(x=>x.id),results},null,2));
if(process.argv.includes('--baseline')){
 const known=require('../docs/audit/ddi-audit-2026-12-baseline.json');
 if(kb.ddiWatchlist.version!==known.version){console.error('Historical baseline only applies to DDI KB '+known.version+'; use strict audit for this version.');process.exit(1);}
 // Compare every result, not only failure IDs, to detect newly lost or added alerts.
 process.exit(known.sha256_results===require('crypto').createHash('sha256').update(JSON.stringify(results)).digest('hex')?0:1);
}
process.exit(failures.length?1:0);
