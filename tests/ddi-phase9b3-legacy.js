'use strict';
// Reconstruct exactly the previous snapshot, solely for historical hash tests.
// New tests independently assert the complete approved delta.
function legacyRules(rules){
 return rules.filter(r=>!['DDI065','DDI066','DDI067'].includes(r.id)).map(r=>{
  if(r.id!=='DDI030') return r;
  const x={...r,drug_b:'Amlodipine / Felodipine / Nifedipine (dihydropyridine CCBs)',participants_b:r.participants_b.slice(0,3),pair_guidance:r.pair_guidance.slice(0,2),review_sources:r.review_sources.slice(0,3)};
  delete x.review_extension_proposal;
  return x;
 });
}
function legacyDictionary(entries){
 return entries.filter(x=>x.canonical!=='nicardipine').map(x=>x.canonical==='moxifloxacin'?{...x,variants:x.variants.filter(v=>v!=='vigamox')}:x);
}
module.exports={legacyRules,legacyDictionary};
