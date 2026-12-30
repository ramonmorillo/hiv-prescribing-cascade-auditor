'use strict';
// Synthetic, read-only cross-matrix. This is a technical oracle of current
// active-medication ownership, not a clinical classification or patient data.
const {CE,loadKB}=require('../../tests/helpers');
const crypto=require('crypto');
const kb=loadKB('prod'), N=CE.normalizeDrugText;
const dict=new Map(kb.drugDictionary.entries.map(e=>[N(e.canonical),e]));
const spanish=n=>(dict.get(N(n))?.variants||[]).find(v=>/^[a-záéíóúñü][a-záéíóúñü\s-]+$/i.test(v)&&/(o|a|ina|ol|ib|an)$/.test(v)&&N(v)!==N(n))||n;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const sorted=a=>[...a].sort();
const key=(a,b)=>sorted([N(a),N(b)]).join('|');
const owners=new Set(), failures=[], totals={}, hash=crypto.createHash('sha256');
let count=0, failed=0, missed=0, unexpected=0, state=0, duplicate=0;
function run(r,a,b,l){
 const A=l==='es'?spanish(a):a,B=l==='es'?spanish(b):b;
 const cases=l==='es'?[
 ['active',`Toma ${A}. Toma ${B}.`,[a,b]],
 ['stop-b',`Toma ${A}. Suspendió ${B}.`,[a],[b]],
 ['stop-a',`Suspendió ${A}. Toma ${B}.`,[b],[a]],
 ['negate-b',`Toma ${A}. No toma ${B}.`,[a],[b]],
 ['negate-a',`No toma ${A}. Toma ${B}.`,[b],[a]],
 ['negated-stop-b',`Toma ${A}. No se suspendió ${B}.`,[a,b]],
 ['negated-stop-a',`No se suspendió ${A}. Toma ${B}.`,[a,b]],
 ['restart-b',`Toma ${A}. Suspendió ${B}; reinició ${B}.`,[a,b]],
 ['restart-a',`Suspendió ${A}; reinició ${A}. Toma ${B}.`,[a,b]],
 ['duplicate',`Toma ${A}. Toma ${B}. ${A}. ${B}.`,[a,b]],
 ['future-stop-b',`Toma ${A}. Se plantea suspender ${B}, que sigue tomando.`,[a,b]],
 ['later-stop-b',`Toma ${A}. Toma ${B}. Suspendió ${B}.`,[a],[b]],
 ['later-stop-a',`Toma ${A}. Toma ${B}. Suspendió ${A}.`,[b],[a]]
 ]:[
 ['active',`Taking ${A}. Taking ${B}.`,[a,b]],
 ['stop-b',`Taking ${A}. Stopped ${B}.`,[a],[b]],
 ['stop-a',`Stopped ${A}. Taking ${B}.`,[b],[a]],
 ['negate-b',`Taking ${A}. No ${B}.`,[a],[b]],
 ['negate-a',`No ${A}. Taking ${B}.`,[b],[a]],
 ['negated-stop-b',`Taking ${A}. ${B} was not discontinued.`,[a,b]],
 ['negated-stop-a',`${A} was not discontinued. Taking ${B}.`,[a,b]],
 ['restart-b',`Taking ${A}. Stopped ${B}; restarted ${B}.`,[a,b]],
 ['restart-a',`Stopped ${A}; restarted ${A}. Taking ${B}.`,[a,b]],
 ['duplicate',`Taking ${A}. Taking ${B}. ${A}. ${B}.`,[a,b]],
 ['future-stop-b',`Taking ${A}. Plans to stop ${B}, still taking ${B}.`,[a,b]],
 ['later-stop-b',`Taking ${A}. Taking ${B}. Stopped ${B}.`,[a],[b]],
 ['later-stop-a',`Taking ${A}. Taking ${B}. Stopped ${A}.`,[b],[a]]
 ];
 for(const [scenario,note,target,inactive=[]] of cases){
  const m=CE.buildCaseModel(note,kb,{lang:l});
  const active=sorted(m.activeMedications.map(x=>x.normalized_name)),ids=sorted(m.currentInteractions.map(x=>x.id));
  const history=sorted(m.inactiveOrNegatedMedications.map(x=>x.normalized_name));
  const expected=target.length===2?[r.id]:[];
  const stateOk=same(active,sorted(target))&&inactive.every(x=>history.includes(x)&&!active.includes(x));
  const unique=new Set(active).size===active.length&&new Set(ids).size===ids.length;
  const missing=expected.some(x=>!ids.includes(x)),extra=ids.some(x=>!expected.includes(x));
  const ok=stateOk&&unique&&!missing&&!extra;
  const item={id:r.id,a,b,lang:l,scenario,note,expected_active:sorted(target),expected_inactive:inactive,expected_ids:expected,active,history,ids,state_ok:stateOk,unique,missing,extra,ok};
  hash.update(JSON.stringify(item)+'\n');
  count++;const bucket=totals[scenario+'_'+l]||={total:0,failed:0};bucket.total++;
  if(!ok){failed++;bucket.failed++;failures.push(item);}if(!stateOk)state++;if(!unique)duplicate++;if(missing)missed++;if(extra)unexpected++;
 }
}
const rules=kb.ddiWatchlist.interactions.filter(r=>r.status!=='merged');
for(const r of rules)for(const a of r.participants_a)for(const b of r.participants_b){
 if(N(a)===N(b)||(r.excluded_pairs||[]).some(([p,q])=>key(a,b)===key(p,q)))continue;
 if(owners.has(key(a,b)))throw Error('Duplicate configured pair '+key(a,b));
 owners.add(key(a,b));for(const l of ['es','en'])run(r,a,b,l);
}
console.log(JSON.stringify({version:kb.ddiWatchlist.version,rules:rules.length,pairs:owners.size,total:count,passed:count-failed,failed,missing_expected_alert:missed,unexpected_alert:unexpected,state_mismatch:state,duplicates:duplicate,scenario_totals:totals,sha256_all_results:hash.digest('hex'),failures},null,2));
process.exitCode=failed?1:0;
