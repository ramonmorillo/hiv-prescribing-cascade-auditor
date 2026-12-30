'use strict';
// Generate an immutable review intake template from the current rule snapshot.
// No approval, clinical reclassification or mutation of the KB is performed.
const fs=require('fs'), path=require('path'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..');
const bytes=fs.readFileSync(path.join(root,'kb/prod/ddi_watchlist.json'));
const kb=JSON.parse(bytes);
const dev=fs.readFileSync(path.join(root,'kb/dev/ddi_watchlist.json'));
if(!bytes.equals(dev))throw Error('PROD/DEV mismatch');
if(kb.version!=='1.15.0')throw Error('Version-specific review intake; regenerate a new review snapshot for a new KB.');
const base='https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/blob/79a58e4c2a01bea34b16d347487ce63afca16b70/';
const block1=base+'docs/audit/ddi-block1-approval-2026-12-25.md';
const C='https://cima.aemps.es/cima/dochtml/ft/';
const dossier={
 DDI010:[C+'60530/FichaTecnica_60530.html',C+'78537/FichaTecnica_78537.html',C+'66671/FT_66671.html','https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full'],
 DDI020:[C+'1171225001/FT_1171225001.html',C+'114967001/FT_114967001.html',C+'1151025001/FT_1151025001.html',C+'113872001/FT_113872001.html',C+'1151061001/FT_1151061001.html',C+'85109/FT_85109.html',C+'96016005/FT_96016005.html'],
 DDI034:['https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-nnrti','https://www.ema.europa.eu/en/documents/product-information/intelence-epar-product-information_en.pdf#page=14',C+'111742001/FT_111742001.html',C+'98069009/FT_98069009.html']
};
// Context checkpoints summarize documented scope. Not new clinical decisions.
const checkpoints={
 DDI010:'route; duration; ART; no automatic withdrawal',
 DDI014:'cation/product/route; formulation; timing; food; gestation; iron analytic vs exposure',
 DDI020:'booster regimen; product; class inference for COBI/dronedarone; recent exposure',
 DDI015:'PI/booster regimen; formal_ci vs lpv',
 DDI018:'oral versus injectable; product; active exposure',
 DDI041:'ATV regimen; boosted versus unverified',
 DDI061:'RPV product/route; timing',
 DDI063:'specific CAB/RPV product; oral/IM; prevention/treatment; Odefsey aggregation; uncertain or conflicting context',
 DDI064:'RPV product/route; dexamethasone route/course; single/local exception; uncertain context',
 DDI065:'systemic versus unknown/conflicting; documented ophthalmic-only moxifloxacin; legacy QT unaffected',
 DDI066:'induction versus inhibition; DDI058 retained; multiple exposures',
 DDI067:'clinical response; no automatic dose change',
 DDI030:'route; conduction/hemodynamic effects; documented DRV/r vs unverified RTV for newly added pairs'
};
const header=['kb_version','pair_key','rule_id','ingredient_a','ingredient_b','severity_base_kb','severity_pair_if_defined','alert_priority_pair_if_defined','regulatory_status_pair_if_defined','review_queue_technical','source_scope','source_urls','source_dossier','proposal_pr','extension_pr','context_checkpoints','context_variants_kb','mechanism_es_kb','mechanism_en_kb','management_es_kb','management_en_kb','kb_review_status','review_decision','independent_reviewer','review_date_iso','verified_product_and_jurisdiction','verified_source_url_and_section','source_version_date','clinical_context_reviewed','rationale_and_discrepancies','signed_record_ref'];
const fields=v=>String(v??'').replace(/[\r\n\t]+/g,' ').replace(/^[=+@-]/,"'$&");
const sortPair=(a,b)=>[a,b].sort().join('|');
const owners=new Set(),counts={},queues={},rows=[];
const rules=kb.interactions.filter(r=>r.status!=='merged');
for(const r of rules)for(const a of r.participants_a)for(const b of r.participants_b){
 const key=sortPair(a,b);
 if(a===b||(r.excluded_pairs||[]).some(([p,q])=>sortPair(p,q)===key))continue;
 if(owners.has(key))throw Error('Repeated key '+key); owners.add(key);
 const gs=(r.pair_guidance||[]).filter(g=>g.a===a&&g.b.includes(b));if(gs.length>1)throw Error('Multiple pair guidance for '+key);
 const g=gs[0]||{}, pv=g.context_variants||{}, rv=r.context_variants||{};
 const variants=Object.keys(pv).length?pv:rv;
 const contextSources=Object.values(variants).flatMap(v=>v.sources||[]);
 let scope=g.sources?.length?'PAIR_KB':contextSources.length?'CONTEXT_RULE_KB':r.review_sources?.length?'RULE_KB':dossier[r.id]?'DOSSIER_RULE_ONLY':'MISSING';
 const srcs=Array.from(new Set([...(g.sources?.length?g.sources:scope==='CONTEXT_RULE_KB'?contextSources:scope==='RULE_KB'?r.review_sources:dossier[r.id]||[]),...contextSources]));
 if(scope==='MISSING'||!srcs.length)throw Error('No recorded source for '+key);
 if(srcs.some(s=>!/^https:\/\//.test(s)))throw Error('Non HTTPS source '+key);
 const ranks=[g.severity||r.severity,...Object.values(variants).map(v=>v.severity)];
 const priorities=[g.alert_priority,...Object.values(variants).map(v=>v.alert_priority)];
 const queue=priorities.includes('MAXIMUM')||ranks.includes('CONTRAINDICATED')?'Q1_MAX_OR_CI':ranks.includes('MAJOR')?'Q2_MAJOR':'Q3_OTHER';
 counts[scope]=(counts[scope]||0)+1;queues[queue]=(queues[queue]||0)+1;
 const extension=r.id==='DDI030'&&['diltiazem','verapamil','nicardipine'].includes(b)?r.review_extension_proposal:'';
 const doc=scope==='DOSSIER_RULE_ONLY'?block1:'';
 const ctx=[checkpoints[r.id]||'',Object.keys(variants).length?'Variant keys are KB scope, verify applicability; not universal for this pair.':''].filter(Boolean).join('; ');
 rows.push([kb.version,key,r.id,a,b,r.severity,g.severity,g.alert_priority,g.regulatory_status,queue,scope,srcs.join(' | '),doc,r.review_proposal,extension,ctx,Object.keys(variants).length?JSON.stringify(variants):'',g.mechanism_es||r.mechanism_es,g.mechanism_en||r.mechanism_en,g.es||r.management_es,g.en||r.management_en,r.review_status,'PENDING','','','','','','','','']);
}
if(rules.length!==65||owners.size!==348||rows.length!==348)throw Error('Unexpected snapshot inventory');
if(rows.some(r=>r.length!==header.length||r[21]!=='pending_independent_clinical_validation'||r[22]!=='PENDING'))throw Error('Invalid intake row');
const out=[header,...rows].map(r=>r.map(fields).join('\t')).join('\n')+'\n';
const dest=path.join(root,'docs/validation/ddi-review-register-v1.15.0.tsv');
if(process.argv.includes('--check')){if(!fs.readFileSync(dest,'utf8').includes(out)||fs.readFileSync(dest,'utf8')!==out)throw Error('Intake snapshot differs');}
else if(process.argv.includes('--write')){fs.writeFileSync(dest,out);}
else process.stdout.write(out);
console.error(JSON.stringify({version:kb.version,rules:rules.length,pairs:owners.size,source_scopes:counts,technical_queues:queues,sha256_kb:crypto.createHash('sha256').update(bytes).digest('hex'),sha256_register:crypto.createHash('sha256').update(out).digest('hex')},null,2));
