'use strict';
/* Explicit, reviewable participant lists for every rule in ddi_watchlist.json.
 *
 * WHY: the engine used to derive participants by splitting the free-text
 * drug_a / drug_b labels. Labels that name a class ("Proton pump inhibitors")
 * or a medicine absent from drug_dictionary.json produced names that could
 * never match a real note: 27/60 rules — 8 of them CONTRAINDICATED — could
 * never fire. Participants are now explicit canonical names (drug_dictionary
 * `canonical`), and tests/kb-ddi-coverage.test.js fails if any of them does
 * not resolve.
 *
 * RULES OF THIS TRANSCRIPTION (see docs/validation/fase0-ddi-participants.md):
 *   - Within one side, membership is OR (any listed medicine activates it).
 *   - Each list transcribes what the rule text itself names. Where the text
 *     names a CLASS, members are enumerated and the rule is listed in
 *     `CLASS_EXPANSIONS` for clinical validation.
 *   - Where the text names a combined regimen ("Elvitegravir / Cobicistat",
 *     "Lopinavir/ritonavir"), side A is the regimen-defining ingredient, so a
 *     different booster alone does not inherit that rule.
 *   - Severity, mechanism and management texts are NOT changed here.
 *   - `applicability_note_*` carries a dose/route/duration condition the text
 *     states but that a free-text note cannot verify; it is displayed with
 *     the alert instead of being silently dropped.
 *
 * Usage: node kb/dev/ddi_participants.js   (rewrites kb/prod and kb/dev)
 */

var BOOSTERS = ['ritonavir', 'cobicistat'];
var PPIS = ['omeprazole', 'esomeprazole', 'pantoprazole', 'lansoprazole', 'rabeprazole'];
var H2 = ['famotidine', 'ranitidine', 'cimetidine'];
var NSAIDS = ['ibuprofen', 'naproxen', 'diclofenac', 'dexketoprofen', 'ketoprofen', 'indomethacin',
  'meloxicam', 'piroxicam', 'aceclofenac', 'celecoxib', 'etoricoxib'];
var AMINOGLYCOSIDES = ['gentamicin', 'amikacin', 'tobramycin'];
var MACROLIDES = ['clarithromycin', 'erythromycin', 'azithromycin'];
var FLUOROQUINOLONES = ['levofloxacin', 'moxifloxacin', 'ciprofloxacin', 'ofloxacin', 'norfloxacin'];
var AZOLES = ['fluconazole', 'itraconazole', 'ketoconazole', 'voriconazole', 'posaconazole'];
var ANTIPSYCHOTICS = ['haloperidol', 'quetiapine', 'olanzapine', 'risperidone', 'aripiprazole',
  'ziprasidone', 'chlorpromazine', 'amisulpride', 'paliperidone', 'clozapine', 'pimozide'];
var TCAS = ['amitriptyline', 'nortriptyline', 'imipramine', 'clomipramine', 'doxepin'];
var DOACS = ['dabigatran', 'rivaroxaban', 'apixaban', 'edoxaban'];
var HORMONAL_CONTRACEPTIVES = ['ethinylestradiol', 'levonorgestrel', 'desogestrel', 'norethisterone',
  'drospirenone', 'norgestimate', 'gestodene', 'dienogest'];
/* calcium acetate is a phosphate binder: covered by the more specific DDI059 (D3). */
var POLYVALENT_CATIONS = ['calcium carbonate', 'magnesium hydroxide', 'magnesium oxide',
  'aluminum hydroxide', 'almagate', 'magaldrate'];
var NON_NRTI_ARVS = ['darunavir', 'atazanavir', 'lopinavir', 'ritonavir', 'cobicistat',
  'dolutegravir', 'raltegravir', 'bictegravir', 'elvitegravir', 'cabotegravir',
  'efavirenz', 'rilpivirine', 'nevirapine', 'doravirine', 'etravirine'];

/* id -> { a: [...], b: [...], note_es?, note_en? } */
var PARTICIPANTS = {
  DDI001: { a: BOOSTERS, b: ['simvastatin', 'lovastatin'] },
  DDI002: { a: BOOSTERS, b: ['sildenafil', 'tadalafil', 'vardenafil'],
    note_es: 'Sildenafilo para HAP: CONTRAINDICADO con ritonavir o cobicistat; no inferir indicación por dosis. Véase orientación por par activo.',
    note_en: 'Sildenafil for PAH: contraindicated with ritonavir or cobicistat; do not infer indication from dose. See active pair guidance.' },
  DDI003: { a: ['dolutegravir'], b: ['metformin'] },
  DDI004: { a: ['efavirenz', 'nevirapine', 'rifampicin', 'etravirine'], b: ['warfarin', 'acenocoumarol'].concat(DOACS),
    /* DDI031 owns EFV/ETR + AVK; NIH 24b supports excluding EFV/ETR + dabigatran/edoxaban. */
    excluded_pairs: [['efavirenz', 'warfarin'], ['efavirenz', 'acenocoumarol'], ['efavirenz', 'dabigatran'], ['efavirenz', 'edoxaban'], ['etravirine', 'warfarin'], ['etravirine', 'acenocoumarol'], ['etravirine', 'dabigatran'], ['etravirine', 'edoxaban']] },
  DDI005: { a: BOOSTERS, b: ['midazolam', 'triazolam'],
    note_es: 'La vía de midazolam no se verifica en la nota; consultar orientación por par activo.',
    note_en: 'Midazolam route is not verified from the note; see active pair guidance.' },
  DDI006: { a: BOOSTERS, b: ['colchicine'] },
  DDI007: { a: ['efavirenz'], b: ['methadone'] },
  DDI008: { a: ['tenofovir disoproxil fumarate'], b: NSAIDS.concat(AMINOGLYCOSIDES),
    note_es: 'Los contrastes yodados no se detectan mediante esta regla; valorar por separado exposición reciente o prevista.',
    note_en: 'Iodinated contrast agents are not detected by this rule; assess recent or planned exposure separately.' },
  /* D3: quetiapine and pimozide with a boosted PI are covered by DDI019. */
  DDI009: { a: ['saquinavir', 'lopinavir'], b: MACROLIDES.concat(FLUOROQUINOLONES, AZOLES,
    ANTIPSYCHOTICS.filter(function (d) { return d !== 'quetiapine' && d !== 'pimozide'; }), TCAS),
    note_es: 'Rilpivirina solo prolonga el QT a dosis supraterapéuticas: no se incluye como desencadenante. Revisar ECG y electrolitos.',
    note_en: 'Rilpivirine prolongs QT only at supratherapeutic doses and is not used as a trigger. Check ECG and electrolytes.' },
  DDI010: { a: BOOSTERS, b: ['fluticasone', 'budesonide'] },
  DDI011: { a: BOOSTERS, b: ['atorvastatin'] },
  /* D3: nevirapine is covered by the specific DDI039. */
  DDI012: { a: ['efavirenz', 'etravirine'], b: HORMONAL_CONTRACEPTIVES.concat(['etonogestrel']),
    excluded_pairs: [['etravirine', 'etonogestrel']] },
  DDI013: { a: BOOSTERS, b: ['tacrolimus', 'cyclosporine', 'sirolimus'] },
  DDI014: { a: ['dolutegravir', 'bictegravir', 'raltegravir'], b: POLYVALENT_CATIONS.concat(['ferrous sulfate']) },
  DDI015: { a: BOOSTERS, b: ['rifampicin'] },
  DDI016: { a: ['elvitegravir'], b: ['rifampicin', 'rifabutin'] },
  DDI017: { a: ['atazanavir'], b: PPIS },
  /* D1 (reviewer, 2026-11-13): PPIs only; H2 blockers moved to DDI061. */
  DDI018: { a: ['rilpivirine'], b: PPIS,
    note_es: 'Contraindicación con rilpivirina oral; si vía desconocida, prioridad máxima para verificar; no aplica si exposición exclusivamente IM documentada.',
    note_en: 'Contraindicated with oral rilpivirine; unknown route requires maximum-priority verification; does not apply to documented exclusively IM exposure.' },
  DDI019: { a: BOOSTERS, b: ['quetiapine', 'pimozide', 'lurasidone'] },
  DDI020: { a: BOOSTERS, b: ['amiodarone', 'dronedarone'] },
  DDI021: { a: BOOSTERS, b: ['salmeterol'] },
  DDI022: { a: ['efavirenz', 'nevirapine'], b: ['voriconazole'] },
  DDI023: { a: BOOSTERS, b: ['carbamazepine', 'phenytoin', 'phenobarbital'] },
  DDI024: { a: ['efavirenz', 'nevirapine', 'rifampicin'], b: ['methadone'] },
  DDI025: { a: ['dolutegravir'], b: ['rifampicin'] },
  DDI026: { a: ['bictegravir'], b: ['rifampicin', 'rifabutin'] },
  DDI027: { a: BOOSTERS, b: ['clarithromycin'] },
  DDI028: { a: ['lopinavir', 'darunavir', 'atazanavir'], b: ['rosuvastatin'],
    note_es: 'Evidencia en IP potenciados; confirmar potenciador, especialmente con atazanavir; no se verifica la pauta.',
    note_en: 'Evidence relates to boosted PIs; verify booster, especially with atazanavir; regimen not verified.' },
  DDI029: { a: BOOSTERS, b: ['trazodone'] },
  DDI030: { a: BOOSTERS, b: ['amlodipine', 'felodipine', 'nifedipine'] },
  DDI031: { a: ['efavirenz', 'etravirine'], b: ['warfarin', 'acenocoumarol'] },
  DDI032: { a: BOOSTERS, b: ['fentanyl', 'alfentanil', 'buprenorphine', 'oxycodone', 'tramadol'],
    note_es: 'La vía, formulación, tolerancia e indicación no se verifican en la nota.',
    note_en: 'Route, formulation, tolerance and indication are not verified from the note.' },
  DDI033: { a: ['lopinavir'], b: ['lamotrigine'] },
  DDI034: { a: ['efavirenz', 'etravirine'], b: ['clopidogrel'] },
  DDI035: { a: BOOSTERS, b: ['dexamethasone', 'methylprednisolone'],
    note_es: 'La vía y duración no se verifican en la nota; no asumir seguridad con exposición breve o local.',
    note_en: 'Route and duration are not verified from the note; do not assume brief or local exposure is safe.' },
  DDI036: { a: NON_NRTI_ARVS, b: ['hypericum'] },
  DDI037: { a: BOOSTERS, b: ['alprazolam', 'clonazepam', 'diazepam'] },
  DDI038: { a: ['atazanavir'], b: ['irinotecan'] },
  DDI039: { a: ['nevirapine'], b: HORMONAL_CONTRACEPTIVES.concat(['etonogestrel']) },
  DDI040: { a: BOOSTERS, b: ['ibrutinib'] },
  DDI041: { a: ['atazanavir'], b: ['tenofovir disoproxil fumarate'] },
  DDI042: { a: BOOSTERS, b: ['itraconazole', 'ketoconazole', 'voriconazole'] },
  DDI043: { a: ['raltegravir'], b: ['rifampicin'] },
  DDI044: { a: ['cobicistat'], b: ['ethinylestradiol', 'norgestimate', 'drospirenone'] },
  DDI045: { a: BOOSTERS, b: ['dabigatran'] },
  DDI046: { a: BOOSTERS, b: ['rivaroxaban', 'apixaban'] },
  DDI047: { a: ['dolutegravir', 'bictegravir'], b: ['dofetilide'] },
  DDI048: { a: ['efavirenz'], b: ['etoposide', 'cyclophosphamide'] },
  DDI049: { a: BOOSTERS, b: ['ergotamine', 'dihydroergotamine'] },
  DDI050: { a: ['efavirenz', 'nevirapine'], b: ['sertraline', 'citalopram', 'escitalopram'] },
  DDI051: { a: BOOSTERS, b: ['alfuzosin'] },
  DDI052: { a: BOOSTERS, b: ['rifabutin'] },
  DDI053: { a: ['tenofovir alafenamide'], b: ['rifampicin', 'carbamazepine', 'hypericum', 'rifabutin', 'phenobarbital', 'phenytoin'] },
  DDI061: { a: ['rilpivirine'], b: H2,
    note_es: 'Aplica a rilpivirina ORAL, no a la intramuscular.',
    note_en: 'Applies to ORAL rilpivirine, not the intramuscular form.' },
  DDI054: { a: ['lopinavir'], b: ['sildenafil'],
    note_es: 'Contraindicación ligada a la indicación HAP, no a un umbral de dosis. Véase DDI002.',
    note_en: 'Contraindication depends on PAH indication, not a dose threshold. See DDI002.' },
  DDI055: { a: ['dolutegravir'], b: ['riluzole'] },
  DDI056: { a: BOOSTERS, b: ['venetoclax'] },
  DDI057: { a: ['efavirenz', 'etravirine'], b: ['imatinib', 'dasatinib', 'nilotinib'] },
  DDI058: { a: BOOSTERS, b: ['bedaquiline'] },
  DDI059: { a: ['dolutegravir', 'bictegravir'], b: ['sevelamer', 'calcium acetate', 'lanthanum'] },
  DDI060: { a: BOOSTERS, b: ['digoxin'] },
  DDI062: { a: ['cabotegravir', 'rilpivirine'], b: ['rifampicin', 'rifapentine', 'carbamazepine', 'oxcarbazepine', 'phenytoin', 'phenobarbital'] },
  DDI063: { a: ['cabotegravir','rilpivirine'], b: ['rifabutin'] },
  DDI064: { a: ['rilpivirine'], b: ['dexamethasone'] }
};

/* Rules whose text names a class: the enumerated members need clinical validation. */
var CLASS_EXPANSIONS = ['DDI004', 'DDI008', 'DDI009', 'DDI012', 'DDI014', 'DDI017', 'DDI018',
  'DDI024', 'DDI036', 'DDI039', 'DDI044'];

/* D3 (reviewer, 2026-11-13): fully redundant rules are retired, not deleted:
 * kept for traceability with the same status/merged_into convention used for
 * cascade rules, and never evaluated. */
var RETIRED = {
  DDI007: { merged_into: 'DDI024',
    reason_es: 'Duplicada: efavirenz + metadona está incluida en DDI024 con la misma gravedad y manejo.',
    reason_en: 'Duplicate: efavirenz + methadone is included in DDI024 with the same severity and management.' },
  DDI054: { merged_into: 'DDI002',
    reason_es: 'Duplicada a nivel de pauta con DDI002 (lopinavir/ritonavir + sildenafilo); la contraindicación para la indicación HAP queda recogida por par en DDI002.',
    reason_en: 'Regimen-level duplicate of DDI002 (lopinavir/ritonavir + sildenafil); the PAH indication contraindication is addressed per pair in DDI002.' }
};

/* D1 (reviewer, 2026-11-13): rilpivirine + H2 blockers is not contraindicated. */
var NEW_RULES = [{
  id: 'DDI061',
  drug_a: 'Rilpivirine (oral)',
  drug_a_class: 'NNRTI (pH-dependent absorption)',
  drug_b: 'H2 blockers (famotidine, ranitidine, cimetidine)',
  drug_b_class: 'H2 receptor antagonist',
  severity: 'MODERATE',
  mechanism_es: 'Aumento del pH gástrico → reducción de absorción de rilpivirina (pH-dependiente) → niveles subóptimos',
  mechanism_en: 'Raised gastric pH → reduced rilpivirine absorption (pH-dependent) → subtherapeutic levels',
  consequence_es: 'Riesgo de fracaso virológico y selección de resistencias a INNTI si las tomas no se separan.',
  consequence_en: 'Risk of virological failure and NNRTI resistance selection if intakes are not separated.',
  management_es: 'Separar la toma 12 h entre el anti-H2 y la rilpivirina oral.',
  management_en: 'Separate H2 blocker and oral rilpivirine intake by 12 h.',
  cascade_relevance_es: 'Cascada: RPV → síntomas dispépticos → anti-H2 → eficacia del TAR comprometida si no se separan las tomas.',
  cascade_relevance_en: 'Cascade: RPV → dyspeptic symptoms → H2 blocker → compromised ART efficacy if intakes are not separated.',
  source: 'Clinical reviewer decision D1, 2026-11-13 (split from DDI018)'
}];

/* Label/management texts aligned with the decisions above. */
var TEXT_OVERRIDES = {
  DDI005: {
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/87",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
      "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html"
    ],
    "drug_b": "Midazolam / Triazolam (verify route)",
    "management_es": "Confirmar vía, producto y pauta; revisión especializada, no ajustar ni retirar automáticamente.",
    "management_en": "Verify route, product and regimen; specialist review, do not automatically adjust or withdraw.",
    "pair_guidance": [
      {
        "a": "ritonavir",
        "b": [
          "midazolam"
        ],
        "es": "La vía oral está contraindicada con el potenciador. La vía parenteral requiere entorno de monitorización intensiva y capacidad de tratar depresión respiratoria/sedación prolongada; verificar vía, producto y pauta con especialista. No ajustar automáticamente.",
        "en": "Oral use is contraindicated with the booster. Parenteral use requires an intensive monitoring setting with capacity to manage respiratory depression/prolonged sedation; verify route, product and regimen with specialists. Do not adjust automatically.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM"
      },
      {
        "a": "ritonavir",
        "b": [
          "triazolam"
        ],
        "es": "Coadministración contraindicada por riesgo de sedación profunda y depresión respiratoria. Revisión prioritaria; no retirar ni sustituir automáticamente.",
        "en": "Coadministration contraindicated due to risk of deep sedation and respiratory depression. Priority review; do not automatically withdraw or substitute.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html"
        ],
        "severity": "CONTRAINDICATED",
        "regulatory_status": "contraindicated",
        "alert_priority": "MAXIMUM"
      },
      {
        "a": "cobicistat",
        "b": [
          "midazolam"
        ],
        "es": "La vía oral está contraindicada con el potenciador. La vía parenteral requiere entorno de monitorización intensiva y capacidad de tratar depresión respiratoria/sedación prolongada; verificar vía, producto y pauta con especialista. No ajustar automáticamente.",
        "en": "Oral use is contraindicated with the booster. Parenteral use requires an intensive monitoring setting with capacity to manage respiratory depression/prolonged sedation; verify route, product and regimen with specialists. Do not adjust automatically.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM"
      },
      {
        "a": "cobicistat",
        "b": [
          "triazolam"
        ],
        "es": "Coadministración contraindicada por riesgo de sedación profunda y depresión respiratoria. Revisión prioritaria; no retirar ni sustituir automáticamente.",
        "en": "Coadministration contraindicated due to risk of deep sedation and respiratory depression. Priority review; do not automatically withdraw or substitute.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html"
        ],
        "severity": "CONTRAINDICATED",
        "regulatory_status": "contraindicated",
        "alert_priority": "MAXIMUM"
      }
    ]
  },
  DDI021: {
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/87",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
      "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html"
    ],
    "management_es": "Coadministración no recomendada por aumento de exposición a salmeterol y riesgo de efectos cardiovasculares graves. Revisar tratamiento respiratorio, síntomas y riesgo cardiovascular con el equipo prescriptor; no sustituir automáticamente.",
    "management_en": "Coadministration is not recommended due to increased salmeterol exposure and risk of serious cardiovascular effects. Review respiratory treatment, symptoms and cardiovascular risk with the prescribing team; do not automatically substitute.",
    "pair_guidance": [
      {
        "a": "ritonavir",
        "b": [
          "salmeterol"
        ],
        "es": "Coadministración no recomendada según ficha.",
        "en": "Coadministration not recommended according to product information.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "not_recommended",
        "alert_priority": "MAJOR"
      },
      {
        "a": "cobicistat",
        "b": [
          "salmeterol"
        ],
        "es": "Coadministración no recomendada según ficha.",
        "en": "Coadministration not recommended according to product information.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "not_recommended",
        "alert_priority": "MAJOR"
      }
    ]
  },
  DDI029: {
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/87",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
      "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html",
      "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full"
    ],
    "management_es": "Puede aumentar la exposición a trazodona. Revisar sedación, hipotensión, síncope, riesgo de caídas y riesgo cardiovascular con el equipo prescriptor; considerar ajuste individual según ficha, no ajuste o sustitución automáticos.",
    "management_en": "Trazodone exposure may increase. Review sedation, hypotension, syncope, fall and cardiovascular risk with the prescribing team; consider individualized adjustment according to product information, not automatic adjustment or substitution."
  },
  DDI032: {
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/87",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
      "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html",
      "https://cima.aemps.es/cima/pdfs/ft/83100/FT_83100.pdf#page=13",
      "https://cima.aemps.es/cima/dochtml/ft/57471/FichaTecnica_57471.html",
      "https://cima.aemps.es/cima/dochtml/ft/08441010/FT_08441010.html",
      "https://cima.aemps.es/cima/dochtml/ft/1181336005/FT_1181336005.html",
      "https://cima.aemps.es/cima/dochtml/ft/90478/FT_90478.html",
      "https://cima.aemps.es/cima/dochtml/ft/66575/FT_66575.html",
      "https://cima.aemps.es/cima/dochtml/ft/65801/FT_65801.html",
      "https://cima.aemps.es/cima/pdfs/es/ft/64448/64448_ft.pdf#page=3",
      "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full"
    ],
    "drug_b": "Fentanyl / Alfentanil / Buprenorphine / Oxycodone / Tramadol (verify formulation)",
    "management_es": "Confirmar formulación, indicación, tolerancia y régimen; no ajustar, interrumpir ni sustituir automáticamente.",
    "management_en": "Verify formulation, indication, tolerance and regimen; do not automatically adjust, interrupt or substitute.",
    "mechanism_es": "Interacción metabólica dependiente del opioide, formulación y pauta; puede variar la exposición al fármaco o a sus metabolitos.",
    "mechanism_en": "Metabolic interaction depends on opioid, formulation and regimen; exposure to drug or metabolites may change.",
    "consequence_es": "Riesgo de toxicidad opioide, incluida depresión respiratoria, o respuesta analgésica alterada según fármaco.",
    "consequence_en": "Risk of opioid toxicity, including respiratory depression, or altered analgesic response depending on drug.",
    "pair_guidance": [
      {
        "a": "ritonavir",
        "b": [
          "fentanyl",
          "oxycodone"
        ],
        "es": "Riesgo de exposición elevada y depresión respiratoria potencialmente grave. Verificar formulación, pauta, otros depresores y régimen; revisión especializada y vigilancia clínica.",
        "en": "Risk of increased exposure and potentially serious respiratory depression. Verify formulation, regimen, other CNS depressants and ART; specialist review and clinical monitoring.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html",
          "https://cima.aemps.es/cima/pdfs/ft/83100/FT_83100.pdf#page=13",
          "https://cima.aemps.es/cima/dochtml/ft/57471/FichaTecnica_57471.html",
          "https://cima.aemps.es/cima/dochtml/ft/08441010/FT_08441010.html",
          "https://cima.aemps.es/cima/dochtml/ft/1181336005/FT_1181336005.html",
          "https://cima.aemps.es/cima/dochtml/ft/90478/FT_90478.html",
          "https://cima.aemps.es/cima/dochtml/ft/66575/FT_66575.html",
          "https://cima.aemps.es/cima/dochtml/ft/65801/FT_65801.html",
          "https://cima.aemps.es/cima/pdfs/es/ft/64448/64448_ft.pdf#page=3",
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full"
        ],
        "severity": "MAJOR",
        "regulatory_status": "context_dependent",
        "alert_priority": "MAJOR"
      },
      {
        "a": "ritonavir",
        "b": [
          "alfentanil"
        ],
        "es": "Riesgo de depresión respiratoria prolongada o retardada; verificar pauta y entorno anestésico con especialista, con vigilancia apropiada.",
        "en": "Risk of prolonged or delayed respiratory depression; verify regimen and anesthetic setting with specialists, with appropriate monitoring.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html",
          "https://cima.aemps.es/cima/pdfs/ft/83100/FT_83100.pdf#page=13",
          "https://cima.aemps.es/cima/dochtml/ft/57471/FichaTecnica_57471.html",
          "https://cima.aemps.es/cima/dochtml/ft/08441010/FT_08441010.html",
          "https://cima.aemps.es/cima/dochtml/ft/1181336005/FT_1181336005.html",
          "https://cima.aemps.es/cima/dochtml/ft/90478/FT_90478.html",
          "https://cima.aemps.es/cima/dochtml/ft/66575/FT_66575.html",
          "https://cima.aemps.es/cima/dochtml/ft/65801/FT_65801.html",
          "https://cima.aemps.es/cima/pdfs/es/ft/64448/64448_ft.pdf#page=3",
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full"
        ],
        "severity": "MAJOR",
        "regulatory_status": "context_dependent",
        "alert_priority": "MAJOR"
      },
      {
        "a": "ritonavir",
        "b": [
          "buprenorphine"
        ],
        "es": "Interacción variable según IP/potenciador, vía e indicación. Confirmar formulación y tolerancia; vigilar sedación, toxicidad y respuesta. No reducir ni interrumpir automáticamente.",
        "en": "Interaction varies by PI/booster, route and indication. Verify formulation and tolerance; monitor sedation, toxicity and response. Do not automatically reduce or interrupt.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html",
          "https://cima.aemps.es/cima/pdfs/ft/83100/FT_83100.pdf#page=13",
          "https://cima.aemps.es/cima/dochtml/ft/57471/FichaTecnica_57471.html",
          "https://cima.aemps.es/cima/dochtml/ft/08441010/FT_08441010.html",
          "https://cima.aemps.es/cima/dochtml/ft/1181336005/FT_1181336005.html",
          "https://cima.aemps.es/cima/dochtml/ft/90478/FT_90478.html",
          "https://cima.aemps.es/cima/dochtml/ft/66575/FT_66575.html",
          "https://cima.aemps.es/cima/dochtml/ft/65801/FT_65801.html",
          "https://cima.aemps.es/cima/pdfs/es/ft/64448/64448_ft.pdf#page=3",
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full"
        ],
        "severity": "MAJOR",
        "regulatory_status": "context_dependent",
        "alert_priority": "MAJOR"
      },
      {
        "a": "ritonavir",
        "b": [
          "tramadol"
        ],
        "es": "Puede cambiar la exposición a tramadol y su metabolito activo; riesgo de toxicidad y de pérdida de eficacia analgésica. Consultar ficha específica y revisar respuesta, otros depresores y fármacos serotoninérgicos; no ajustar automáticamente.",
        "en": "Tramadol and active metabolite exposure may change, with risk of toxicity and reduced analgesic efficacy. Verify product-specific information and review response, other CNS depressants and serotonergic drugs; do not adjust automatically.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html",
          "https://cima.aemps.es/cima/pdfs/ft/83100/FT_83100.pdf#page=13",
          "https://cima.aemps.es/cima/dochtml/ft/57471/FichaTecnica_57471.html",
          "https://cima.aemps.es/cima/dochtml/ft/08441010/FT_08441010.html",
          "https://cima.aemps.es/cima/dochtml/ft/1181336005/FT_1181336005.html",
          "https://cima.aemps.es/cima/dochtml/ft/90478/FT_90478.html",
          "https://cima.aemps.es/cima/dochtml/ft/66575/FT_66575.html",
          "https://cima.aemps.es/cima/dochtml/ft/65801/FT_65801.html",
          "https://cima.aemps.es/cima/pdfs/es/ft/64448/64448_ft.pdf#page=3",
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full"
        ],
        "severity": "MAJOR",
        "regulatory_status": "context_dependent",
        "alert_priority": "MAJOR"
      },
      {
        "a": "cobicistat",
        "b": [
          "fentanyl",
          "oxycodone"
        ],
        "es": "Riesgo de exposición elevada y depresión respiratoria potencialmente grave. Verificar formulación, pauta, otros depresores y régimen; revisión especializada y vigilancia clínica.",
        "en": "Risk of increased exposure and potentially serious respiratory depression. Verify formulation, regimen, other CNS depressants and ART; specialist review and clinical monitoring.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html",
          "https://cima.aemps.es/cima/pdfs/ft/83100/FT_83100.pdf#page=13",
          "https://cima.aemps.es/cima/dochtml/ft/57471/FichaTecnica_57471.html",
          "https://cima.aemps.es/cima/dochtml/ft/08441010/FT_08441010.html",
          "https://cima.aemps.es/cima/dochtml/ft/1181336005/FT_1181336005.html",
          "https://cima.aemps.es/cima/dochtml/ft/90478/FT_90478.html",
          "https://cima.aemps.es/cima/dochtml/ft/66575/FT_66575.html",
          "https://cima.aemps.es/cima/dochtml/ft/65801/FT_65801.html",
          "https://cima.aemps.es/cima/pdfs/es/ft/64448/64448_ft.pdf#page=3",
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full"
        ],
        "severity": "MAJOR",
        "regulatory_status": "context_dependent",
        "alert_priority": "MAJOR"
      },
      {
        "a": "cobicistat",
        "b": [
          "alfentanil"
        ],
        "es": "Riesgo de depresión respiratoria prolongada o retardada; verificar pauta y entorno anestésico con especialista, con vigilancia apropiada.",
        "en": "Risk of prolonged or delayed respiratory depression; verify regimen and anesthetic setting with specialists, with appropriate monitoring.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html",
          "https://cima.aemps.es/cima/pdfs/ft/83100/FT_83100.pdf#page=13",
          "https://cima.aemps.es/cima/dochtml/ft/57471/FichaTecnica_57471.html",
          "https://cima.aemps.es/cima/dochtml/ft/08441010/FT_08441010.html",
          "https://cima.aemps.es/cima/dochtml/ft/1181336005/FT_1181336005.html",
          "https://cima.aemps.es/cima/dochtml/ft/90478/FT_90478.html",
          "https://cima.aemps.es/cima/dochtml/ft/66575/FT_66575.html",
          "https://cima.aemps.es/cima/dochtml/ft/65801/FT_65801.html",
          "https://cima.aemps.es/cima/pdfs/es/ft/64448/64448_ft.pdf#page=3",
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full"
        ],
        "severity": "MAJOR",
        "regulatory_status": "context_dependent",
        "alert_priority": "MAJOR"
      },
      {
        "a": "cobicistat",
        "b": [
          "buprenorphine"
        ],
        "es": "Interacción variable según IP/potenciador, vía e indicación. Confirmar formulación y tolerancia; vigilar sedación, toxicidad y respuesta. No reducir ni interrumpir automáticamente.",
        "en": "Interaction varies by PI/booster, route and indication. Verify formulation and tolerance; monitor sedation, toxicity and response. Do not automatically reduce or interrupt.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html",
          "https://cima.aemps.es/cima/pdfs/ft/83100/FT_83100.pdf#page=13",
          "https://cima.aemps.es/cima/dochtml/ft/57471/FichaTecnica_57471.html",
          "https://cima.aemps.es/cima/dochtml/ft/08441010/FT_08441010.html",
          "https://cima.aemps.es/cima/dochtml/ft/1181336005/FT_1181336005.html",
          "https://cima.aemps.es/cima/dochtml/ft/90478/FT_90478.html",
          "https://cima.aemps.es/cima/dochtml/ft/66575/FT_66575.html",
          "https://cima.aemps.es/cima/dochtml/ft/65801/FT_65801.html",
          "https://cima.aemps.es/cima/pdfs/es/ft/64448/64448_ft.pdf#page=3",
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full"
        ],
        "severity": "MAJOR",
        "regulatory_status": "context_dependent",
        "alert_priority": "MAJOR"
      },
      {
        "a": "cobicistat",
        "b": [
          "tramadol"
        ],
        "es": "Puede cambiar la exposición a tramadol y su metabolito activo; riesgo de toxicidad y de pérdida de eficacia analgésica. Consultar ficha específica y revisar respuesta, otros depresores y fármacos serotoninérgicos; no ajustar automáticamente.",
        "en": "Tramadol and active metabolite exposure may change, with risk of toxicity and reduced analgesic efficacy. Verify product-specific information and review response, other CNS depressants and serotonergic drugs; do not adjust automatically.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html",
          "https://cima.aemps.es/cima/pdfs/ft/83100/FT_83100.pdf#page=13",
          "https://cima.aemps.es/cima/dochtml/ft/57471/FichaTecnica_57471.html",
          "https://cima.aemps.es/cima/dochtml/ft/08441010/FT_08441010.html",
          "https://cima.aemps.es/cima/dochtml/ft/1181336005/FT_1181336005.html",
          "https://cima.aemps.es/cima/dochtml/ft/90478/FT_90478.html",
          "https://cima.aemps.es/cima/dochtml/ft/66575/FT_66575.html",
          "https://cima.aemps.es/cima/dochtml/ft/65801/FT_65801.html",
          "https://cima.aemps.es/cima/pdfs/es/ft/64448/64448_ft.pdf#page=3",
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full"
        ],
        "severity": "MAJOR",
        "regulatory_status": "context_dependent",
        "alert_priority": "MAJOR"
      }
    ]
  },
  DDI035: {
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/87",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
      "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html",
      "https://cima.aemps.es/cima/dochtml/ft/90518/FT_90518.html",
      "https://cima.aemps.es/cima/dochtml/ft/89233/FT_89233.html",
      "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full"
    ],
    "drug_b": "Dexamethasone / Methylprednisolone (verify route and duration)",
    "drug_b_class": "Corticosteroid (CYP3A substrate; dexamethasone may induce CYP3A)",
    "management_es": "Confirmar vía, pauta y duración; valorar beneficio-riesgo con especialistas; no retirar bruscamente ni sustituir automáticamente.",
    "management_en": "Verify route, regimen and duration; assess benefit–risk with specialists; do not abruptly withdraw or automatically substitute.",
    "mechanism_es": "Inhibición de CYP3A puede aumentar exposición a corticosteroides; dexametasona sistémica puede inducir CYP3A y reducir exposición antirretroviral.",
    "mechanism_en": "CYP3A inhibition may increase corticosteroid exposure; systemic dexamethasone may induce CYP3A and reduce ART exposure.",
    "consequence_es": "Toxicidad corticosteroidea, supresión suprarrenal y, con dexametasona, posible pérdida de eficacia antirretroviral.",
    "consequence_en": "Corticosteroid toxicity, adrenal suppression and, with dexamethasone, possible loss of ART efficacy.",
    "pair_guidance": [
      {
        "a": "ritonavir",
        "b": [
          "dexamethasone"
        ],
        "es": "Riesgo de toxicidad corticosteroidea y posible reducción de exposición antirretroviral con dexametasona sistémica. Verificar vía, pauta y duración, respuesta virológica y riesgo de supresión suprarrenal con especialistas; no ajustar ni retirar automáticamente.",
        "en": "Risk of corticosteroid toxicity and possible reduced ART exposure with systemic dexamethasone. Verify route, regimen, duration, virological response and adrenal suppression risk with specialists; do not automatically adjust or withdraw.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html",
          "https://cima.aemps.es/cima/dochtml/ft/90518/FT_90518.html",
          "https://cima.aemps.es/cima/dochtml/ft/89233/FT_89233.html",
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full"
        ],
        "severity": "MAJOR",
        "regulatory_status": "context_dependent",
        "alert_priority": "MAJOR",
        "mechanism_es": "Interacción bidireccional: inhibición de CYP3A y posible inducción por dexametasona sistémica.",
        "mechanism_en": "Bidirectional interaction: CYP3A inhibition and possible induction by systemic dexamethasone.",
        "consequence_es": "Toxicidad corticosteroidea, supresión suprarrenal, posible pérdida de eficacia antirretroviral.",
        "consequence_en": "Corticosteroid toxicity, adrenal suppression, possible loss of ART efficacy."
      },
      {
        "a": "ritonavir",
        "b": [
          "methylprednisolone"
        ],
        "es": "Evitar asociación salvo beneficio que supere riesgo según ficha, con vigilancia especializada de efectos sistémicos. Las inyecciones locales tampoco deben considerarse seguras (NIH desaconseja con IP potenciados). Verificar vía, duración y riesgo de supresión suprarrenal; no retirar automáticamente.",
        "en": "Avoid coadministration unless benefit outweighs risk according to product information, with specialist monitoring of systemic effects. Local injections must not be assumed safe (NIH advises against them with boosted PIs). Verify route, duration and adrenal suppression risk; do not automatically withdraw.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html",
          "https://cima.aemps.es/cima/dochtml/ft/90518/FT_90518.html",
          "https://cima.aemps.es/cima/dochtml/ft/89233/FT_89233.html",
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full"
        ],
        "severity": "MAJOR",
        "regulatory_status": "context_dependent",
        "alert_priority": "MAJOR",
        "mechanism_es": "Inhibición de CYP3A puede aumentar exposición a metilprednisolona.",
        "mechanism_en": "CYP3A inhibition may increase methylprednisolone exposure.",
        "consequence_es": "Toxicidad corticosteroidea, incluida supresión suprarrenal; inyección local no implica seguridad.",
        "consequence_en": "Corticosteroid toxicity, including adrenal suppression; local injection does not imply safety."
      },
      {
        "a": "cobicistat",
        "b": [
          "dexamethasone"
        ],
        "es": "Riesgo de toxicidad corticosteroidea y posible reducción de exposición antirretroviral con dexametasona sistémica. Verificar vía, pauta y duración, respuesta virológica y riesgo de supresión suprarrenal con especialistas; no ajustar ni retirar automáticamente.",
        "en": "Risk of corticosteroid toxicity and possible reduced ART exposure with systemic dexamethasone. Verify route, regimen, duration, virological response and adrenal suppression risk with specialists; do not automatically adjust or withdraw.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html",
          "https://cima.aemps.es/cima/dochtml/ft/90518/FT_90518.html",
          "https://cima.aemps.es/cima/dochtml/ft/89233/FT_89233.html",
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full"
        ],
        "severity": "MAJOR",
        "regulatory_status": "context_dependent",
        "alert_priority": "MAJOR",
        "mechanism_es": "Interacción bidireccional: inhibición de CYP3A y posible inducción por dexametasona sistémica.",
        "mechanism_en": "Bidirectional interaction: CYP3A inhibition and possible induction by systemic dexamethasone.",
        "consequence_es": "Toxicidad corticosteroidea, supresión suprarrenal, posible pérdida de eficacia antirretroviral.",
        "consequence_en": "Corticosteroid toxicity, adrenal suppression, possible loss of ART efficacy."
      },
      {
        "a": "cobicistat",
        "b": [
          "methylprednisolone"
        ],
        "es": "Evitar asociación salvo beneficio que supere riesgo según ficha, con vigilancia especializada de efectos sistémicos. Las inyecciones locales tampoco deben considerarse seguras (NIH desaconseja con IP potenciados). Verificar vía, duración y riesgo de supresión suprarrenal; no retirar automáticamente.",
        "en": "Avoid coadministration unless benefit outweighs risk according to product information, with specialist monitoring of systemic effects. Local injections must not be assumed safe (NIH advises against them with boosted PIs). Verify route, duration and adrenal suppression risk; do not automatically withdraw.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html",
          "https://cima.aemps.es/cima/dochtml/ft/90518/FT_90518.html",
          "https://cima.aemps.es/cima/dochtml/ft/89233/FT_89233.html",
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full"
        ],
        "severity": "MAJOR",
        "regulatory_status": "context_dependent",
        "alert_priority": "MAJOR",
        "mechanism_es": "Inhibición de CYP3A puede aumentar exposición a metilprednisolona.",
        "mechanism_en": "CYP3A inhibition may increase methylprednisolone exposure.",
        "consequence_es": "Toxicidad corticosteroidea, incluida supresión suprarrenal; inyección local no implica seguridad.",
        "consequence_en": "Corticosteroid toxicity, including adrenal suppression; local injection does not imply safety."
      }
    ]
  },
  DDI037: {
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/87",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
      "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html",
      "https://cima.aemps.es/cima/dochtml/ft/64877/FichaTecnica_64877.html",
      "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full"
    ],
    "severity": "MAJOR",
    "drug_b": "Alprazolam / Clonazepam / Diazepam (verify route)",
    "management_es": "Revisar pauta, cronología y otros depresores con el prescriptor; no retirar bruscamente ni sustituir automáticamente.",
    "management_en": "Review regimen, timing and other CNS depressants with prescriber; do not abruptly withdraw or automatically substitute.",
    "mechanism_es": "Posible modificación de exposición a benzodiazepinas por metabolismo dependiente de fármaco, potenciador y fase de tratamiento.",
    "mechanism_en": "Potential change in benzodiazepine exposure through metabolism dependent on drug, booster and treatment phase.",
    "pair_guidance": [
      {
        "a": "ritonavir",
        "b": [
          "alprazolam"
        ],
        "es": "Puede aumentar exposición; con RTV el efecto depende de la fase de tratamiento. Verificar régimen y cronología, vigilar sedación y respuesta; no ajustar automáticamente.",
        "en": "Exposure may increase; with RTV the effect depends on treatment phase. Verify regimen and chronology, monitor sedation and response; do not adjust automatically.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html",
          "https://cima.aemps.es/cima/dochtml/ft/64877/FichaTecnica_64877.html",
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full"
        ],
        "severity": "MODERATE",
        "regulatory_status": "context_dependent",
        "alert_priority": "MODERATE"
      },
      {
        "a": "ritonavir",
        "b": [
          "clonazepam"
        ],
        "es": "Posible aumento de exposición; evidencia dependiente del régimen. Revisar sedación, respuesta y otros depresores; no ajustar automáticamente.",
        "en": "Possible increased exposure; evidence is regimen-dependent. Review sedation, response and other CNS depressants; do not adjust automatically.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html",
          "https://cima.aemps.es/cima/dochtml/ft/64877/FichaTecnica_64877.html",
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full"
        ],
        "severity": "MODERATE",
        "regulatory_status": "context_dependent",
        "alert_priority": "MODERATE"
      },
      {
        "a": "ritonavir",
        "b": [
          "diazepam"
        ],
        "es": "Contraindicado según Norvir por riesgo de sedación excesiva y depresión respiratoria; revisión prioritaria con prescriptor.",
        "en": "Contraindicated according to Norvir due to risk of excessive sedation and respiratory depression; priority review with prescriber.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html",
          "https://cima.aemps.es/cima/dochtml/ft/64877/FichaTecnica_64877.html",
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full"
        ],
        "severity": "CONTRAINDICATED",
        "regulatory_status": "contraindicated",
        "alert_priority": "MAXIMUM"
      },
      {
        "a": "cobicistat",
        "b": [
          "alprazolam"
        ],
        "es": "Puede aumentar exposición a alprazolam; verificar régimen y cronología, vigilar sedación y respuesta; no ajustar automáticamente.",
        "en": "Alprazolam exposure may increase; verify regimen and chronology, monitor sedation and response; do not adjust automatically.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html",
          "https://cima.aemps.es/cima/dochtml/ft/64877/FichaTecnica_64877.html",
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full"
        ],
        "severity": "MODERATE",
        "regulatory_status": "context_dependent",
        "alert_priority": "MODERATE"
      },
      {
        "a": "cobicistat",
        "b": [
          "clonazepam"
        ],
        "es": "Posible aumento de exposición; evidencia dependiente del régimen. Revisar sedación, respuesta y otros depresores; no ajustar automáticamente.",
        "en": "Possible increased exposure; evidence is regimen-dependent. Review sedation, response and other CNS depressants; do not adjust automatically.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html",
          "https://cima.aemps.es/cima/dochtml/ft/64877/FichaTecnica_64877.html",
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full"
        ],
        "severity": "MODERATE",
        "regulatory_status": "context_dependent",
        "alert_priority": "MODERATE"
      },
      {
        "a": "cobicistat",
        "b": [
          "diazepam"
        ],
        "es": "Puede aumentar la exposición; la ficha requiere precaución y vigilancia. Revisión de pauta, otros depresores, sedación y riesgo respiratorio.",
        "en": "Exposure may increase; product information calls for caution and monitoring. Review regimen, other CNS depressants, sedation and respiratory risk.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html",
          "https://cima.aemps.es/cima/dochtml/ft/64877/FichaTecnica_64877.html",
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full"
        ],
        "severity": "MAJOR",
        "regulatory_status": "context_dependent",
        "alert_priority": "MAJOR"
      }
    ]
  },
  DDI051: {
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/87",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
      "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html"
    ],
    "management_es": "Coadministración contraindicada por riesgo de hipotensión grave y síncope. Revisión prioritaria de la pauta completa y tratamiento urológico con el prescriptor; no sustituir automáticamente.",
    "management_en": "Coadministration contraindicated due to serious hypotension and syncope risk. Prioritize review of full regimen and urological treatment with prescriber; do not automatically substitute."
  },
  DDI060: {
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/87",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
      "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
      "https://cima.aemps.es/cima/dochtml/ft/23850/FT_23850.html",
      "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full"
    ],
    "management_es": "Revisión de inicio, cambios y retirada del potenciador con el equipo prescriptor; no ajustar automáticamente.",
    "management_en": "Review initiation, changes and withdrawal of the booster with the prescribing team; do not adjust automatically.",
    "mechanism_es": "Inhibición de P-gp puede modificar exposición a digoxina; magnitud y evolución dependen del potenciador y cronología.",
    "mechanism_en": "P-gp inhibition may alter digoxin exposure; magnitude and evolution depend on booster and timing.",
    "pair_guidance": [
      {
        "a": "ritonavir",
        "b": [
          "digoxin"
        ],
        "es": "Interacción dependiente de secuencia y tiempo. Revisar qué tratamiento se inicia/cambia, función renal, electrolitos, concentración de digoxina, síntomas y ECG con el equipo prescriptor; ajustar individualmente según ficha, nunca automáticamente.",
        "en": "Interaction depends on sequence and time. Review which treatment is started/changed, renal function, electrolytes, digoxin concentration, symptoms and ECG with the prescribing team; individual adjustment according to product information, never automatic.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/23850/FT_23850.html",
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full"
        ],
        "severity": "MODERATE",
        "regulatory_status": "context_dependent",
        "alert_priority": "MODERATE"
      },
      {
        "a": "cobicistat",
        "b": [
          "digoxin"
        ],
        "es": "Puede aumentar la concentración máxima de digoxina; revisar pauta, función renal, electrólitos, niveles, síntomas y ECG con el equipo prescriptor y ajustar individualmente según ficha.",
        "en": "Peak digoxin concentration may increase; review regimen, renal function, electrolytes, concentrations, symptoms and ECG with the prescribing team and adjust individually according to product information.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/23850/FT_23850.html",
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full"
        ],
        "severity": "MODERATE",
        "regulatory_status": "context_dependent",
        "alert_priority": "MODERATE"
      }
    ]
  },
  DDI001: {
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/85",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
      "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html"
    ],
    "management_es": "Coadministración contraindicada por riesgo de miopatía grave/rabdomiólisis. Revisar prioritariamente la pauta completa y la selección de hipolipemiante con el equipo prescriptor; no sustituir automáticamente.",
    "management_en": "Coadministration contraindicated due to risk of serious myopathy/rhabdomyolysis. Prioritize review of the full regimen and lipid-lowering therapy with the prescribing team; do not automatically substitute."
  },
  DDI002: {
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/85",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
      "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html"
    ],
    "management_es": "Confirmar indicación y pauta con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
    "management_en": "Verify indication and regimen with the prescribing team; do not automatically adjust or substitute.",
    "pair_guidance": [
      {
        "a": "ritonavir",
        "b": [
          "sildenafil"
        ],
        "es": "Contraindicado para HAP con el potenciador. En disfunción eréctil las fichas contemplan restricciones específicas. Confirmar indicación, producto y pauta; no ajustar ni sustituir automáticamente.",
        "en": "Contraindicated for PAH with the booster. For erectile dysfunction, product information specifies restrictions. Verify indication, product and regimen; do not automatically adjust or substitute.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM"
      },
      {
        "a": "ritonavir",
        "b": [
          "tadalafil"
        ],
        "es": "Riesgo de exposición elevada; manejo distinto en HAP y disfunción eréctil según ficha. Verificar indicación y régimen antes de cualquier intervención.",
        "en": "Risk of increased exposure; management differs between PAH and erectile dysfunction according to product information. Verify indication and regimen before intervention.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "context_dependent",
        "alert_priority": "MAJOR"
      },
      {
        "a": "ritonavir",
        "b": [
          "vardenafil"
        ],
        "es": "Coadministración contraindicada con ritonavir.",
        "en": "Coadministration contraindicated with ritonavir.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html"
        ],
        "severity": "CONTRAINDICATED",
        "regulatory_status": "contraindicated",
        "alert_priority": "MAXIMUM"
      },
      {
        "a": "cobicistat",
        "b": [
          "sildenafil"
        ],
        "es": "Contraindicado para HAP con el potenciador. En disfunción eréctil las fichas contemplan restricciones específicas. Confirmar indicación, producto y pauta; no ajustar ni sustituir automáticamente.",
        "en": "Contraindicated for PAH with the booster. For erectile dysfunction, product information specifies restrictions. Verify indication, product and regimen; do not automatically adjust or substitute.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM"
      },
      {
        "a": "cobicistat",
        "b": [
          "tadalafil"
        ],
        "es": "Riesgo de exposición elevada; manejo distinto en HAP y disfunción eréctil según ficha. Verificar indicación y régimen antes de cualquier intervención.",
        "en": "Risk of increased exposure; management differs between PAH and erectile dysfunction according to product information. Verify indication and regimen before intervention.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "context_dependent",
        "alert_priority": "MAJOR"
      },
      {
        "a": "cobicistat",
        "b": [
          "vardenafil"
        ],
        "es": "Riesgo de exposición elevada con cobicistat; confirmar las restricciones de la ficha específica con el especialista.",
        "en": "Risk of increased exposure with cobicistat; verify product-specific restrictions with specialist.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "context_dependent",
        "alert_priority": "MAJOR"
      }
    ]
  },
  DDI003: {
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/85",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/113892001/FT_113892001.html",
      "https://cima.aemps.es/cima/dochtml/ft/70557/FichaTecnica_70557.html",
      "https://cima.aemps.es/cima/dochtml/ft/1181289001/FT_1181289001.html"
    ],
    "management_es": "Aumento de exposición a metformina, con riesgo de acidosis láctica, especialmente si deterioro renal. Revisar función renal, control glucémico y tratamiento concomitante; valorar ajuste individual al iniciar o suspender dolutegravir según ficha. No ajustar automáticamente.",
    "management_en": "Increased metformin exposure and risk of lactic acidosis, especially with renal impairment. Review renal function, glycemic control and co-medication; consider individualized adjustment when starting or stopping dolutegravir according to product information. Do not automatically adjust.",
    "consequence_es": "Mayor exposición a metformina, con riesgo de acidosis láctica (rara pero grave).",
    "consequence_en": "Increased metformin exposure, with risk of lactic acidosis (rare but serious)."
  },
  DDI008: {
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/85",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/01200001/FT_01200001.html"
    ],
    "severity": "MAJOR",
    "drug_b": "NSAIDs / Aminoglycosides",
    "management_es": "Revisar vía, pauta y función renal; la conciliación de medicación activa no evalúa exposición reciente.",
    "management_en": "Review route, regimen and renal function; active medication reconciliation does not assess recent exposure.",
    "pair_guidance": [
      {
        "a": "tenofovir disoproxil fumarate",
        "b": [
          "ibuprofen",
          "naproxen",
          "diclofenac",
          "dexketoprofen",
          "ketoprofen",
          "indomethacin",
          "meloxicam",
          "piroxicam",
          "aceclofenac",
          "celecoxib",
          "etoricoxib"
        ],
        "es": "Riesgo de lesión renal, especialmente dosis altas o múltiples AINE y factores predisponentes. Revisar necesidad, vía, pauta y función renal; no asumir seguridad por duración breve.",
        "en": "Risk of renal injury, particularly high-dose or multiple NSAIDs and predisposing factors. Review necessity, route, regimen and renal function; do not assume brief use is safe.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/01200001/FT_01200001.html"
        ],
        "severity": "MODERATE",
        "regulatory_status": "context_dependent",
        "alert_priority": "MODERATE"
      },
      {
        "a": "tenofovir disoproxil fumarate",
        "b": [
          "gentamicin",
          "amikacin",
          "tobramycin"
        ],
        "es": "Evitar exposición nefrotóxica concomitante o reciente según ficha; si inevitable, revisión especializada y vigilancia renal según ficha. Confirmar vía y cronología.",
        "en": "Avoid concurrent or recent nephrotoxic exposure according to product information; if unavoidable, specialist review and renal monitoring in accordance with the label. Verify route and timing.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/01200001/FT_01200001.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "not_recommended",
        "alert_priority": "MAJOR"
      }
    ]
  },
  DDI011: {
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/85",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html",
      "https://cima.aemps.es/cima/dochtml/ft/01172005/FT_01172005.html",
      "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
      "https://cima.aemps.es/cima/dochtml/ft/85079/FT_85079.html"
    ],
    "severity": "MAJOR",
    "management_es": "Aumento de exposición dependiente de la pauta; asociación no recomendada con atazanavir/cobicistat y con lopinavir/ritonavir según sus fichas. Otras pautas requieren valoración individual, vigilancia de toxicidad muscular y consulta de ficha. No ajustar automáticamente.",
    "management_en": "Regimen-dependent increase in exposure; coadministration not recommended with atazanavir/cobicistat or lopinavir/ritonavir according to their product information. Other regimens require individual assessment, muscle toxicity monitoring and label review. Do not automatically adjust.",
    "mechanism_es": "Inhibición del metabolismo de atorvastatina: aumento de exposición dependiente de la pauta.",
    "mechanism_en": "Inhibition of atorvastatin metabolism: regimen-dependent increase in exposure.",
    "cascade_relevance_es": "Posible toxicidad muscular con potenciadores; revisar la selección de hipolipemiante.",
    "cascade_relevance_en": "Possible muscle toxicity with boosters; review lipid-lowering therapy selection."
  },
  DDI013: {
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/85",
    "review_sources": [
      "https://www.ema.europa.eu/es/documents/product-information/tacforius-epar-product-information_es.pdf",
      "https://cima.aemps.es/cima/dochtml/ft/01171008/FT_01171008.html",
      "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html",
      "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
      "https://www.ema.europa.eu/en/documents/dhpc/direct-healthcare-professional-communication-dhpc-paxlovid-nirmatrelvir-ritonavir-reminder-life-threatening-fatal-drug-drug-interactions-certain-immunosuppressants-including-tacrolimus_en.pdf"
    ],
    "management_es": "Riesgo de toxicidad grave por inhibición de metabolismo/transportadores. Coordinar revisión prioritaria con equipos de trasplante/VIH; consultar ficha (evitar combinaciones según producto), monitorizar concentraciones, función renal y toxicidad al iniciar, modificar y retirar potenciador; ajuste individual especializado, nunca automático.",
    "management_en": "Risk of serious toxicity due to metabolic/transporter inhibition. Prioritize transplant/HIV specialist coordination; consult product information (avoid combinations when indicated), monitor concentrations, renal function and toxicity when starting, changing or stopping the booster; specialist-directed individualized adjustment only.",
    "mechanism_es": "Inhibición de CYP3A y transportadores: aumento de exposición a inmunosupresores.",
    "mechanism_en": "CYP3A and transporter inhibition: increased immunosuppressant exposure.",
    "pair_guidance": [
      {
        "a": "ritonavir",
        "b": [
          "tacrolimus",
          "cyclosporine",
          "sirolimus"
        ],
        "es": "Margen terapéutico estrecho: revisión especializada prioritaria; no se confirma contraindicación universal.",
        "en": "Narrow therapeutic index: priority specialist review; no universal contraindication is confirmed.",
        "sources": [
          "https://www.ema.europa.eu/es/documents/product-information/tacforius-epar-product-information_es.pdf",
          "https://cima.aemps.es/cima/dochtml/ft/01171008/FT_01171008.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html",
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://www.ema.europa.eu/en/documents/dhpc/direct-healthcare-professional-communication-dhpc-paxlovid-nirmatrelvir-ritonavir-reminder-life-threatening-fatal-drug-drug-interactions-certain-immunosuppressants-including-tacrolimus_en.pdf"
        ],
        "severity": "MAJOR",
        "regulatory_status": "context_dependent",
        "alert_priority": "MAXIMUM"
      },
      {
        "a": "cobicistat",
        "b": [
          "tacrolimus",
          "cyclosporine",
          "sirolimus"
        ],
        "es": "Margen terapéutico estrecho: revisión especializada prioritaria; no se confirma contraindicación universal.",
        "en": "Narrow therapeutic index: priority specialist review; no universal contraindication is confirmed.",
        "sources": [
          "https://www.ema.europa.eu/es/documents/product-information/tacforius-epar-product-information_es.pdf",
          "https://cima.aemps.es/cima/dochtml/ft/01171008/FT_01171008.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html",
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://www.ema.europa.eu/en/documents/dhpc/direct-healthcare-professional-communication-dhpc-paxlovid-nirmatrelvir-ritonavir-reminder-life-threatening-fatal-drug-drug-interactions-certain-immunosuppressants-including-tacrolimus_en.pdf"
        ],
        "severity": "MAJOR",
        "regulatory_status": "context_dependent",
        "alert_priority": "MAXIMUM"
      }
    ]
  },
  DDI017: {
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/85",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/03267008/FT_03267008.html",
      "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html"
    ],
    "drug_b": "Proton pump inhibitors (omeprazole, esomeprazole, pantoprazole, lansoprazole, rabeprazole)",
    "management_es": "Coadministración no recomendada por disminución de absorción de atazanavir y riesgo de fracaso virológico. Si excepcionalmente necesaria, revisar producto, pauta, antecedentes y seguimiento con especialista conforme a ficha; no corregir automáticamente mediante separación o cambio de dosis.",
    "management_en": "Coadministration not recommended because atazanavir absorption is reduced and virological failure may occur. If exceptionally necessary, specialist review of product, regimen, history and monitoring according to product information; no automatic timing or dose adjustment."
  },
  DDI028: {
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/85",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/01172005/FT_01172005.html",
      "https://cima.aemps.es/cima/dochtml/ft/85079/FT_85079.html",
      "https://cima.aemps.es/cima/dochtml/ft/77697/FT_77697.html",
      "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html"
    ],
    "drug_a": "Lopinavir / Darunavir / Atazanavir (boosted PI regimens; verify booster)",
    "drug_a_class": "Protease inhibitor (verify booster)",
    "management_es": "La exposición a rosuvastatina puede aumentar con estos regímenes de IP potenciados por mecanismos de transporte. Confirmar régimen y potenciador; valorar restricciones de la ficha específica y vigilancia de síntomas musculares. No ajustar automáticamente.",
    "management_en": "Rosuvastatin exposure may increase with these boosted PI regimens through transporter mechanisms. Verify regimen and booster; consider product-specific restrictions and muscle symptom monitoring. Do not automatically adjust.",
    "mechanism_es": "Inhibición de transportadores: aumento de exposición dependiente del régimen de IP potenciado.",
    "mechanism_en": "Transporter inhibition: exposure increase depends on the boosted PI regimen.",
    "consequence_es": "Mialgia, miopatía, posible rabdomiólisis.",
    "consequence_en": "Myalgia, myopathy, possible rhabdomyolysis.",
    "cascade_relevance_es": "Posible toxicidad muscular; rosuvastatina no es alternativa universal.",
    "cascade_relevance_en": "Possible muscle toxicity; rosuvastatin is not a universal alternative."
  },
  DDI054: {
    "drug_b": "Sildenafil (for PAH; historical merged rule)",
    "management_es": "Regla histórica fusionada; consultar DDI002. No inferir indicación por dosis ni recomendar sustitución automática.",
    "management_en": "Historical merged rule; refer to DDI002. Do not infer indication from dose or automatically recommend substitution."
  },
  // Block 3 approved proposals; independent clinical validation pending.
  DDI006: {
    "management_es": "Riesgo de toxicidad grave por colchicina. Las fichas de potenciadores/régimen contemplan contraindicación o no coadministración en insuficiencia renal o hepática. Verificar producto, función renal y hepática, indicación y pauta con el equipo prescriptor. No ajustar ni sustituir automáticamente.",
    "management_en": "Risk of serious colchicine toxicity. Booster/regimen product information contraindicates or advises against coadministration in renal or hepatic impairment. Verify product, renal and hepatic function, indication and regimen with the prescribing team. Do not automatically adjust or substitute.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/83",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
      "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1151061001/FT_1151061001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html",
      "https://www.ema.europa.eu/en/documents/product-information/evotaz-epar-product-information_en.pdf",
      "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html",
      "https://cima.aemps.es/cima/dochtml/ft/78947/FichaTecnica_78947.html"
    ],
    "drug_a": "Ritonavir / Cobicistat",
    "mechanism_es": "Inhibición de CYP3A y P-gp: puede aumentar la exposición a colchicina.",
    "mechanism_en": "CYP3A and P-gp inhibition may increase colchicine exposure.",
    "cascade_relevance_es": "Posible toxicidad por colchicina con potenciadores; no inferir causalidad.",
    "cascade_relevance_en": "Possible colchicine toxicity with boosters; do not infer causality.",
    "pair_guidance": [
      {
        "a": "ritonavir",
        "b": [
          "colchicine"
        ],
        "es": "Contraindicación condicionada a la ficha y función renal/hepática; no se ha verificado el contexto del paciente.",
        "en": "Contraindication depends on product information and renal/hepatic function; patient context has not been verified.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151061001/FT_1151061001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html",
          "https://www.ema.europa.eu/en/documents/product-information/evotaz-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html",
          "https://cima.aemps.es/cima/dochtml/ft/78947/FichaTecnica_78947.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM"
      },
      {
        "a": "cobicistat",
        "b": [
          "colchicine"
        ],
        "es": "Contraindicación condicionada a la ficha y función renal/hepática; no se ha verificado el contexto del paciente.",
        "en": "Contraindication depends on product information and renal/hepatic function; patient context has not been verified.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151061001/FT_1151061001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html",
          "https://www.ema.europa.eu/en/documents/product-information/evotaz-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html",
          "https://cima.aemps.es/cima/dochtml/ft/78947/FichaTecnica_78947.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM"
      }
    ]
  },
  DDI016: {
    "management_es": "Revisar el régimen completo con el equipo especialista; no cambiar ni ajustar automáticamente.",
    "management_en": "Review the full regimen with the specialist team; do not switch or adjust automatically.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/83",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/1151061001/FT_1151061001.html",
      "https://cima.aemps.es/cima/dochtml/ft/113830001/FT_113830001.html"
    ],
    "severity": "CONTRAINDICATED",
    "mechanism_es": "Inducción de CYP3A: reducción de exposición a elvitegravir/cobicistat; con rifabutina también puede aumentar su metabolito activo.",
    "mechanism_en": "CYP3A induction reduces elvitegravir/cobicistat exposure; with rifabutin its active metabolite may also increase.",
    "consequence_es": "Riesgo de pérdida de eficacia antirretroviral y resistencias; con rifabutina también toxicidad.",
    "consequence_en": "Risk of loss of ART efficacy and resistance; with rifabutin also toxicity.",
    "cascade_relevance_es": "Coinfección TB-VIH: revisar la rifamicina y el régimen completo.",
    "cascade_relevance_en": "TB-HIV coinfection: review the rifamycin and full regimen.",
    "pair_guidance": [
      {
        "a": "elvitegravir",
        "b": [
          "rifampicin"
        ],
        "es": "Coadministración contraindicada con elvitegravir/cobicistat por riesgo de pérdida de eficacia y resistencia. Revisión prioritaria del régimen completo con el equipo especialista.",
        "en": "Coadministration with elvitegravir/cobicistat is contraindicated due to risk of loss of efficacy and resistance. Priority specialist review of the full regimen.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/1151061001/FT_1151061001.html",
          "https://cima.aemps.es/cima/dochtml/ft/113830001/FT_113830001.html"
        ],
        "severity": "CONTRAINDICATED",
        "regulatory_status": "contraindicated",
        "alert_priority": "MAXIMUM"
      },
      {
        "a": "elvitegravir",
        "b": [
          "rifabutin"
        ],
        "es": "Coadministración no recomendada; posible pérdida de exposición a elvitegravir/cobicistat y aumento del metabolito activo de rifabutina. Si excepcionalmente necesaria, manejo y seguimiento según ficha y especialista; no ajustar automáticamente.",
        "en": "Coadministration is not recommended; potential reduction in elvitegravir/cobicistat exposure and increased exposure to the active rifabutin metabolite. If exceptionally necessary, specialist management and monitoring according to product information; no automatic adjustment.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/1151061001/FT_1151061001.html",
          "https://cima.aemps.es/cima/dochtml/ft/113830001/FT_113830001.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "not_recommended",
        "alert_priority": "MAJOR"
      }
    ]
  },
  DDI023: {
    "management_es": "Revisar régimen completo y tratamiento anticonvulsivante con los especialistas; no sustituir ni ajustar automáticamente.",
    "management_en": "Review the full regimen and anticonvulsant therapy with specialists; do not automatically substitute or adjust.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/83",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1151061001/FT_1151061001.html",
      "https://www.ema.europa.eu/es/documents/product-information/prezista-epar-product-information_es.pdf#page=18",
      "https://cima.aemps.es/cima/dochtml/ft/01172005/FT_01172005.html",
      "https://cima.aemps.es/cima/dochtml/ft/113830001/FT_113830001.html"
    ],
    "mechanism_es": "Inducción por anticonvulsivantes: posible pérdida de exposición antirretroviral. Con ritonavir algunos anticonvulsivantes pueden cambiar de exposición de forma dependiente del fármaco y régimen.",
    "mechanism_en": "Anticonvulsant induction may reduce ART exposure. With ritonavir, some anticonvulsant exposures may change depending on drug and regimen.",
    "pair_guidance": [
      {
        "a": "cobicistat",
        "b": [
          "carbamazepine",
          "phenytoin",
          "phenobarbital"
        ],
        "es": "Coadministración contraindicada con estos inductores potentes según fichas aplicables; riesgo de pérdida de eficacia antirretroviral. Revisar régimen completo y tratamiento anticonvulsivante con los especialistas.",
        "en": "Coadministration with these strong inducers is contraindicated according to applicable product information; risk of loss of ART efficacy. Review the full regimen and anticonvulsant therapy with specialists.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151061001/FT_1151061001.html",
          "https://www.ema.europa.eu/es/documents/product-information/prezista-epar-product-information_es.pdf#page=18",
          "https://cima.aemps.es/cima/dochtml/ft/01172005/FT_01172005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113830001/FT_113830001.html"
        ],
        "severity": "CONTRAINDICATED",
        "regulatory_status": "contraindicated",
        "alert_priority": "MAXIMUM"
      },
      {
        "a": "ritonavir",
        "b": [
          "phenytoin",
          "phenobarbital"
        ],
        "es": "Interacción dependiente del IP y del anticonvulsivante. Con darunavir/ritonavir no se deben coadministrar fenitoína/fenobarbital; otras pautas requieren consulta de su ficha específica. No sustituir ni ajustar automáticamente.",
        "en": "Interaction depends on PI and anticonvulsant. With darunavir/ritonavir, phenytoin/phenobarbital should not be coadministered; other regimens require their specific product information. Do not automatically substitute or adjust.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151061001/FT_1151061001.html",
          "https://www.ema.europa.eu/es/documents/product-information/prezista-epar-product-information_es.pdf#page=18",
          "https://cima.aemps.es/cima/dochtml/ft/01172005/FT_01172005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113830001/FT_113830001.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "regimen_dependent",
        "alert_priority": "MAJOR"
      },
      {
        "a": "ritonavir",
        "b": [
          "carbamazepine"
        ],
        "es": "Interacción bidireccional dependiente del IP. Con darunavir/ritonavir, carbamazepina requiere valoración y monitorización individual; otras pautas requieren consulta de su ficha específica. No sustituir ni ajustar automáticamente.",
        "en": "Bidirectional interaction depends on PI. With darunavir/ritonavir, carbamazepine requires individual assessment and monitoring; other regimens require their specific product information. Do not automatically substitute or adjust.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151061001/FT_1151061001.html",
          "https://www.ema.europa.eu/es/documents/product-information/prezista-epar-product-information_es.pdf#page=18",
          "https://cima.aemps.es/cima/dochtml/ft/01172005/FT_01172005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113830001/FT_113830001.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "regimen_dependent",
        "alert_priority": "MAJOR"
      }
    ]
  },
  DDI025: {
    "management_es": "Rifampicina reduce la exposición a dolutegravir. La ficha contempla ajuste en ausencia de resistencia a inhibidores de integrasa; si existe resistencia, evitar la combinación. Revisar historial de resistencia, régimen completo, inicio y finalización de rifampicina y posible inducción residual con el especialista. No ajustar automáticamente.",
    "management_en": "Rifampicin reduces dolutegravir exposure. Product information addresses regimen adjustment when integrase inhibitor resistance is absent; avoid the combination if resistance is present. Review resistance history, full regimen, rifampicin start and stop dates and possible residual induction with the specialist. Do not adjust automatically.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/83",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/113892001/FT_113892001.html",
      "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-opportunistic-infections/mycobacterium"
    ],
    "mechanism_es": "Inducción de UGT1A1/CYP3A por rifampicina: reducción de exposición a dolutegravir.",
    "mechanism_en": "Rifampicin induction of UGT1A1/CYP3A reduces dolutegravir exposure.",
    "cascade_relevance_es": "Coinfección TB-VIH: revisión individual de resistencia y pauta.",
    "cascade_relevance_en": "TB-HIV coinfection: individual review of resistance and regimen."
  },
  DDI026: {
    "management_es": "Riesgo de pérdida de exposición y eficacia; revisar régimen completo con el especialista. No cambiar ni ajustar automáticamente.",
    "management_en": "Risk of reduced exposure and efficacy; review the full regimen with the specialist. Do not switch or adjust automatically.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/83",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/1181289001/FT_1181289001.html"
    ],
    "cascade_relevance_es": "Coinfección TB-VIH: revisar rifamicina y régimen completo.",
    "cascade_relevance_en": "TB-HIV coinfection: review the rifamycin and full regimen.",
    "pair_guidance": [
      {
        "a": "bictegravir",
        "b": [
          "rifampicin"
        ],
        "es": "Rifampicina: contraindicación en ficha técnica.",
        "en": "Rifampicin: contraindicated in product information.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/1181289001/FT_1181289001.html"
        ],
        "severity": "CONTRAINDICATED",
        "regulatory_status": "contraindicated",
        "alert_priority": "MAXIMUM"
      },
      {
        "a": "bictegravir",
        "b": [
          "rifabutin"
        ],
        "es": "Rifabutina: coadministración no recomendada.",
        "en": "Rifabutin: coadministration not recommended.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/1181289001/FT_1181289001.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "not_recommended",
        "alert_priority": "MAJOR"
      }
    ]
  },
  DDI043: {
    "management_es": "Rifampicina reduce la exposición a raltegravir. La presentación de 400 mg permite considerar ajuste bajo especialista si la asociación es inevitable en adultos; la pauta de 1.200 mg una vez al día no está recomendada. Verificar formulación y pauta reales y respuesta virológica; no ajustar automáticamente.",
    "management_en": "Rifampicin reduces raltegravir exposure. The 400 mg formulation allows specialist-directed adjustment if coadministration is unavoidable in adults; the 1,200 mg once-daily regimen is not recommended. Verify actual formulation, regimen and virological response; do not adjust automatically.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/83",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/07436001/FT_07436001.html",
      "https://cima.aemps.es/cima/dochtml/ft/107436006/FT_107436006.html"
    ],
    "mechanism_es": "Inducción de UGT1A1: reducción de exposición a raltegravir; impacto clínico incierto.",
    "mechanism_en": "UGT1A1 induction reduces raltegravir exposure; clinical impact uncertain.",
    "cascade_relevance_es": "Coinfección TB-VIH: confirmar formulación y pauta.",
    "cascade_relevance_en": "TB-HIV coinfection: verify formulation and regimen."
  },
  DDI052: {
    "management_es": "Revisar el régimen completo, indicación, eficacia y toxicidad con especialista. No ajustar automáticamente.",
    "management_en": "Review the full regimen, indication, efficacy and toxicity with a specialist. Do not adjust automatically.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/83",
    "review_sources": [
      "https://www.ema.europa.eu/es/documents/product-information/prezista-epar-product-information_es.pdf#page=21",
      "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1151061001/FT_1151061001.html",
      "https://www.ema.europa.eu/en/documents/product-information/rezolsta-epar-product-information_en.pdf#page=14"
    ],
    "severity": "MAJOR",
    "mechanism_es": "Rifabutina induce CYP3A y es sustrato de CYP3A; los potenciadores pueden aumentar la exposición a rifabutina/metabolito y la inducción puede reducir la exposición del TAR, según régimen.",
    "mechanism_en": "Rifabutin induces and is a substrate of CYP3A; boosters may increase rifabutin/metabolite exposure and induction may reduce ART exposure depending on regimen.",
    "consequence_es": "Riesgo de toxicidad por rifabutina (uveítis, neutropenia) y pérdida de eficacia del TAR o antimicobacteriano.",
    "consequence_en": "Risk of rifabutin toxicity (uveitis, neutropenia) and loss of ART or antimycobacterial efficacy.",
    "cascade_relevance_es": "Coinfección TB/MAC-VIH: seleccionar manejo individualizado según régimen.",
    "cascade_relevance_en": "TB/MAC-HIV coinfection: individualized regimen management.",
    "pair_guidance": [
      {
        "a": "ritonavir",
        "b": [
          "rifabutin"
        ],
        "es": "Interacción bidireccional dependiente del régimen; puede aumentar la exposición a rifabutina y su metabolito. Revisar indicación, pauta, hemograma y riesgo de uveítis con especialista según ficha y guía de TB/MAC.",
        "en": "Regimen-dependent bidirectional interaction; rifabutin and metabolite exposure may increase. Review indication, regimen, blood count and uveitis risk with the specialist according to product information and TB/MAC guidance.",
        "sources": [
          "https://www.ema.europa.eu/es/documents/product-information/prezista-epar-product-information_es.pdf#page=21",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151061001/FT_1151061001.html",
          "https://www.ema.europa.eu/en/documents/product-information/rezolsta-epar-product-information_en.pdf#page=14"
        ],
        "severity": "MAJOR",
        "regulatory_status": "regimen_dependent",
        "alert_priority": "MAJOR"
      },
      {
        "a": "cobicistat",
        "b": [
          "rifabutin"
        ],
        "es": "Coadministración no recomendada en las fichas revisadas; riesgo de pérdida de eficacia del TAR y toxicidad por rifabutina. Si excepcionalmente necesaria, manejo especializado conforme al producto e indicación. No ajustar automáticamente.",
        "en": "Coadministration is not recommended in the reviewed product information; risk of ART loss of efficacy and rifabutin toxicity. If exceptionally necessary, specialist management according to product and indication. Do not adjust automatically.",
        "sources": [
          "https://www.ema.europa.eu/es/documents/product-information/prezista-epar-product-information_es.pdf#page=21",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151061001/FT_1151061001.html",
          "https://www.ema.europa.eu/en/documents/product-information/rezolsta-epar-product-information_en.pdf#page=14"
        ],
        "severity": "MAJOR",
        "regulatory_status": "not_recommended",
        "alert_priority": "MAJOR"
      }
    ]
  },
  DDI061: {
    "management_es": "Aplicable a rilpivirina oral. Solo antagonistas H2 que permitan administración una vez al día; según ficha, el H2 debe tomarse al menos 12 h antes o al menos 4 h después de rilpivirina. Confirmar vía, formulación y horario con el equipo prescriptor. No aplica a la formulación IM confirmada exclusivamente.",
    "management_en": "Applies to oral rilpivirine. Only H2 antagonists that can be taken once daily; according to product information, take the H2 antagonist at least 12 h before or at least 4 h after rilpivirine. Confirm route, formulation and timing with the prescribing team. Does not apply to confirmed exclusively IM exposure.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/83",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/11736001/FT_11736001.html",
      "https://www.ema.europa.eu/es/documents/product-information/edurant-epar-product-information_es.pdf#page=33",
      "https://cima.aemps.es/cima/dochtml/ft/1201482002/FT_1201482002.html"
    ],
    "source": "Clinical reviewer decision D1 (2026-11-13), updated after PR83 approval; see product information"
  },

  // Block 2: approved owner scope; independent clinical validation remains pending.
  DDI019: {
    "management_es": "Combinación contraindicada con inhibidores potentes del CYP3A según las fichas técnicas aplicables. Riesgo de toxicidad antipsicótica grave. Revisión farmacéutica y del equipo prescriptor; no iniciar ni ajustar automáticamente.",
    "management_en": "Combination contraindicated with strong CYP3A inhibitors according to applicable product information. Risk of serious antipsychotic toxicity. Pharmacist and prescribing-team review; do not initiate or adjust automatically.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/80",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/63054/FichaTecnica_63054.html",
      "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
      "https://cima.aemps.es/cima/dochtml/ft/114913002/FT_114913002.html",
      "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html"
    ]
  },
  DDI022: {
    "management_es": "Verificar la pauta completa con el equipo especialista; no ajustar automáticamente.",
    "management_en": "Verify the full regimen with the specialist team; do not adjust automatically.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/80",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/90690/FT_90690.html",
      "https://cima.aemps.es/cima/dochtml/ft/81100/FT_81100.html",
      "https://www.ema.europa.eu/es/documents/product-information/viramune-epar-product-information_es.pdf"
    ],
    "severity": "MAJOR",
    "mechanism_es": "Interacción dependiente del NNRTI: ver orientación por par activo.",
    "mechanism_en": "NNRTI-dependent interaction: see guidance for the active pair.",
    "consequence_es": "Riesgo de exposición antifúngica insuficiente; ver orientación por par activo.",
    "consequence_en": "Risk of inadequate antifungal exposure; see guidance for the active pair.",
    "pair_guidance": [
      {
        "a": "efavirenz",
        "b": [
          "voriconazole"
        ],
        "consequence_es": "Posible fracaso antifúngico y toxicidad por efavirenz.",
        "consequence_en": "Potential antifungal failure and efavirenz toxicity.",
        "mechanism_es": "Inducción del metabolismo de voriconazol por EFV e inhibición del metabolismo de EFV por voriconazol.",
        "mechanism_en": "EFV induces voriconazole metabolism and voriconazole inhibits EFV metabolism.",
        "es": "Contraindicación dependiente de pauta y dosis. La excepción de ficha técnica requiere ajuste coordinado de ambos medicamentos y supervisión especializada. EFV puede reducir la exposición a voriconazol y este aumentar EFV.",
        "en": "Contraindication depends on regimen and dose. The product-label exception requires coordinated adjustment of both drugs and specialist oversight. EFV may reduce voriconazole exposure and voriconazole increase EFV.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/90690/FT_90690.html"
        ],
        "alert_priority": "MAXIMUM",
        "regulatory_status": "conditional_contraindication"
      },
      {
        "a": "nevirapine",
        "b": [
          "voriconazole"
        ],
        "consequence_es": "Posible pérdida de eficacia antifúngica; relevancia clínica no establecida.",
        "consequence_en": "Potential loss of antifungal efficacy; clinical significance not established.",
        "mechanism_es": "Posible inducción del metabolismo de voriconazol por nevirapina.",
        "mechanism_en": "Possible induction of voriconazole metabolism by nevirapine.",
        "es": "Posible reducción de la exposición a voriconazol por inducción; interacción clínica no caracterizada. Revisar eficacia antifúngica, toxicidad y necesidad de monitorización farmacocinética con el equipo especialista. No se ha establecido contraindicación formal en las fuentes revisadas.",
        "en": "Possible reduction in voriconazole exposure through induction; clinical interaction not characterized. Review antifungal efficacy, toxicity and need for therapeutic drug monitoring with the specialist team. A formal contraindication has not been established in the reviewed sources.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/81100/FT_81100.html",
          "https://www.ema.europa.eu/es/documents/product-information/viramune-epar-product-information_es.pdf"
        ],
        "alert_priority": "MAJOR",
        "regulatory_status": "not_characterized"
      }
    ]
  },
  DDI040: {
    "management_es": "Evitar la asociación con inhibidores potentes de CYP3A. Si resulta imprescindible, el especialista en hematología debe valorar la modificación o interrupción temporal conforme a la ficha técnica y a la situación clínica.",
    "management_en": "Avoid coadministration with strong CYP3A inhibitors. If unavoidable, the hematology specialist must assess dose modification or temporary interruption according to product information and clinical context.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/80",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/114945010/FT_114945010.html"
    ],
    "mechanism_es": "Inhibición de CYP3A4 por ritonavir o cobicistat: aumento potencial de la exposición a ibrutinib y de su toxicidad.",
    "mechanism_en": "CYP3A4 inhibition by ritonavir or cobicistat: potential increase in ibrutinib exposure and toxicity."
  },
  DDI045: {
    "management_es": "Riesgo hemorrágico grave. Verificar producto antirretroviral exacto, ficha técnica vigente, indicación, función renal y pauta anticoagulante con el equipo prescriptor. No sustituir ni ajustar automáticamente.",
    "management_en": "Serious bleeding risk. Verify the exact antiretroviral product, current product information, indication, renal function and anticoagulant regimen with the prescribing team. Do not automatically substitute or adjust therapy.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/81",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1151061001/FT_1151061001.html",
      "https://cima.aemps.es/cima/dochtml/ft/113830001/FT_113830001.html",
      "https://cima.aemps.es/cima/dochtml/ft/114967001/FT_114967001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html",
      "https://cima.aemps.es/cima/dochtml/ft/08442011/FT_08442011.html",
      "https://www.ema.europa.eu/es/documents/product-information/rezolsta-epar-product-information_es.pdf#page=12",
      "https://www.ema.europa.eu/es/documents/product-information/symtuza-epar-product-information_es.pdf#page=11",
      "https://www.ema.europa.eu/en/documents/procedural-steps-after/rezolsta-epar-procedural-steps-taken-scientific-information-after-authorisation-archive_en.pdf#page=5",
      "https://www.ema.europa.eu/es/documents/product-information/pradaxa-epar-product-information_es.pdf#page=48",
      "https://www.ema.europa.eu/es/documents/product-information/tybost-epar-product-information_es.pdf#page=13",
      "https://www.ema.europa.eu/es/documents/product-information/evotaz-epar-product-information_es.pdf#page=4",
      "https://www.ema.europa.eu/es/documents/product-information/genvoya-epar-product-information_es.pdf#page=19",
      "https://www.ema.europa.eu/en/documents/product-information/stribild-epar-product-information_en.pdf#page=18"
    ],
    "severity": "MAJOR",
    "mechanism_es": "Interacción con P-gp dependiente del potenciador y del régimen; puede aumentar la exposición a dabigatrán.",
    "mechanism_en": "P-gp interaction depends on the booster and regimen; dabigatran exposure may increase.",
    "pair_guidance": [
      {
        "a": "ritonavir",
        "b": [
          "dabigatran"
        ],
        "es": "Pradaxa no recomienda el uso concomitante con inhibidores de proteasa como ritonavir; verificar producto y ficha específica, incluido darunavir/ritonavir.",
        "en": "Pradaxa does not recommend concomitant use with protease inhibitors such as ritonavir; verify the specific product and label, including darunavir/ritonavir.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/08442011/FT_08442011.html",
          "https://www.ema.europa.eu/en/documents/procedural-steps-after/rezolsta-epar-procedural-steps-taken-scientific-information-after-authorisation-archive_en.pdf#page=5",
          "https://www.ema.europa.eu/es/documents/product-information/pradaxa-epar-product-information_es.pdf#page=48"
        ],
        "alert_priority": "MAJOR",
        "regulatory_status": "not_recommended"
      },
      {
        "a": "cobicistat",
        "b": [
          "dabigatran"
        ],
        "es": "Posible contraindicación: verificar el producto activo. Tybost, Evotaz, Genvoya y Stribild: contraindicación en sus fichas. Symtuza: manejo condicionado por especialista. Rezolsta: discrepancia EMA/CIMA; revisión farmacéutica prioritaria de la ficha vigente. No interpretar la alerta como autorización de coadministración. El motor no confirma identidad comercial ni contexto.",
        "en": "Possible contraindication: verify the active product. Tybost, Evotaz, Genvoya and Stribild: contraindication in their product information. Symtuza: specialist-directed conditional management. Rezolsta: EMA/CIMA discrepancy; priority pharmacist review of current product information. Do not interpret this alert as authorization for coadministration. The engine does not confirm product identity or context.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151061001/FT_1151061001.html",
          "https://cima.aemps.es/cima/dochtml/ft/113830001/FT_113830001.html",
          "https://cima.aemps.es/cima/dochtml/ft/114967001/FT_114967001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html",
          "https://cima.aemps.es/cima/dochtml/ft/08442011/FT_08442011.html",
          "https://www.ema.europa.eu/es/documents/product-information/rezolsta-epar-product-information_es.pdf#page=12",
          "https://www.ema.europa.eu/es/documents/product-information/symtuza-epar-product-information_es.pdf#page=11",
          "https://www.ema.europa.eu/en/documents/procedural-steps-after/rezolsta-epar-procedural-steps-taken-scientific-information-after-authorisation-archive_en.pdf#page=5",
          "https://www.ema.europa.eu/es/documents/product-information/pradaxa-epar-product-information_es.pdf#page=48",
          "https://www.ema.europa.eu/es/documents/product-information/tybost-epar-product-information_es.pdf#page=13",
          "https://www.ema.europa.eu/es/documents/product-information/evotaz-epar-product-information_es.pdf#page=4",
          "https://www.ema.europa.eu/es/documents/product-information/genvoya-epar-product-information_es.pdf#page=19",
          "https://www.ema.europa.eu/en/documents/product-information/stribild-epar-product-information_en.pdf#page=18"
        ],
        "alert_priority": "MAXIMUM",
        "regulatory_status": "product_dependent_or_source_conflict"
      }
    ]
  },
  DDI046: {
    "management_es": "Coadministración no recomendada con inhibidores potentes de CYP3A4/P-gp por riesgo hemorrágico. Revisión individualizada de indicación, función renal, riesgo hemorrágico y opciones terapéuticas junto con el equipo prescriptor; sin sustitución ni ajuste automático.",
    "management_en": "Coadministration with strong CYP3A4/P-gp inhibitors is not recommended due to bleeding risk. Individually review indication, renal function, bleeding risk and therapeutic options with the prescribing team; no automatic substitution or dose adjustment.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/80",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/08472007/FT_08472007.html",
      "https://cima.aemps.es/cima/dochtml/ft/111691014/",
      "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html"
    ],
    "cascade_relevance_es": "Cascada: FA/ETV → ACOD → riesgo hemorrágico crítico con inhibidores potentes de CYP3A4/P-gp.",
    "cascade_relevance_en": "Cascade: AF/VTE → DOAC → critical bleeding risk with strong CYP3A4/P-gp inhibitors."
  },
  DDI049: {
    "management_es": "Combinación contraindicada por riesgo de ergotismo e isquemia grave. Revisar el tratamiento de la migraña con el equipo prescriptor y verificar las interacciones de cada alternativa específica.",
    "management_en": "Combination contraindicated due to risk of ergotism and severe ischemia. Review migraine therapy with the prescribing team and verify interactions for each specific alternative.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/80",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
      "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
      "https://cima.aemps.es/cima/pdfs/es/ft/83611/83611_ft.pdf"
    ]
  },
  DDI053: {
    "management_es": "Evitar la coadministración de TAF con los inductores identificados por riesgo de reducción de exposición y pérdida de eficacia antiviral. Revisar régimen completo, indicación y alternativas con el equipo especialista; no cambiar el régimen automáticamente.",
    "management_en": "Avoid coadministration of TAF with the identified inducers due to reduced exposure and potential loss of antiviral efficacy. Review the full regimen, indication and alternatives with the specialist team; do not automatically change the regimen.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/80",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/1161099001/FT_1161099001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1181289001/FT_1181289001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1161154001/FT_1161154001.html"
    ],
    "drug_b": "P-gp inducers: Rifampicin / Carbamazepine / St. John's Wort / Rifabutin / Phenobarbital / Phenytoin",
    "consequence_es": "Posible pérdida de eficacia antiviral.",
    "consequence_en": "Potential loss of antiviral efficacy."
  },
  DDI056: {
    "management_es": "Riesgo de toxicidad grave y síndrome de lisis tumoral. Contraindicado con inhibidores potentes durante inicio/escalado de LLC. En otros contextos la ficha contempla manejo específico por hematología. Verificar indicación, fase y pauta; no ajustar automáticamente.",
    "management_en": "Risk of serious toxicity and tumor lysis syndrome. Contraindicated with strong inhibitors during CLL initiation/ramp-up. Other contexts have hematology-directed management in the product information. Verify indication, phase and regimen; do not adjust automatically.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/80",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/161138002/FT_161138002.html"
    ],
    "severity": "MAJOR",
    "mechanism_es": "Inhibición de CYP3A4: aumento de exposición a venetoclax y riesgo de toxicidad grave.",
    "mechanism_en": "CYP3A4 inhibition: increased venetoclax exposure and risk of severe toxicity.",
    "pair_guidance": [
      {
        "a": "ritonavir",
        "b": [
          "venetoclax"
        ],
        "es": "Contraindicación condicionada a indicación/fase. El motor no confirma LLC/LMA ni inicio/escalado/mantenimiento.",
        "en": "Contraindication depends on indication/phase. The engine does not confirm CLL/AML or initiation/ramp-up/maintenance.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/161138002/FT_161138002.html"
        ],
        "alert_priority": "MAXIMUM",
        "regulatory_status": "conditional_contraindication"
      },
      {
        "a": "cobicistat",
        "b": [
          "venetoclax"
        ],
        "es": "Contraindicación condicionada a indicación/fase. El motor no confirma LLC/LMA ni inicio/escalado/mantenimiento.",
        "en": "Contraindication depends on indication/phase. The engine does not confirm CLL/AML or initiation/ramp-up/maintenance.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/161138002/FT_161138002.html"
        ],
        "alert_priority": "MAXIMUM",
        "regulatory_status": "conditional_contraindication"
      }
    ]
  },

  // Approved implementation scope PR78, 2026-12-25. Independent validation remains pending.
  DDI010: {
    "drug_a": "Ritonavir / Cobicistat",
    "drug_b": "Corticosteroids (fluticasone, budesonide)",
    "mechanism_es": "Ritonavir o cobicistat pueden aumentar la exposición a fluticasona o budesonida por inhibición de CYP3A.",
    "mechanism_en": "Ritonavir or cobicistat may increase fluticasone or budesonide exposure through CYP3A inhibition.",
    "consequence_es": "Riesgo de efectos sistémicos del corticoide, incluido síndrome de Cushing iatrogénico y supresión suprarrenal.",
    "consequence_en": "Risk of systemic corticosteroid effects, including iatrogenic Cushing syndrome and adrenal suppression.",
    "management_es": "Revisar vía, dosis, duración y pauta antirretroviral. Evitar la asociación salvo valoración beneficio-riesgo favorable y seguimiento profesional; valorar beclometasona cuando sea apropiada para la indicación y vía. No retirar bruscamente el corticoide ni modificar el TAR automáticamente.",
    "management_en": "Review route, dose, duration and ART regimen. Avoid coadministration unless professional benefit-risk assessment and monitoring support it; consider beclomethasone when appropriate for the indication and route. Do not abruptly stop the corticosteroid or automatically change ART.",
    "cascade_relevance_es": "Posible toxicidad esteroidea seguida de tratamientos de sus manifestaciones; no inferir causalidad.",
    "cascade_relevance_en": "Possible steroid toxicity followed by treatment of its manifestations; do not infer causality.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/78"
  },
  DDI020: {
    "drug_a": "Ritonavir / Cobicistat",
    "drug_b": "Amiodarone / Dronedarone",
    "mechanism_es": "La inhibición de CYP3A por ritonavir o cobicistat puede aumentar la exposición a amiodarona o dronedarona.",
    "mechanism_en": "CYP3A inhibition by ritonavir or cobicistat may increase amiodarone or dronedarone exposure.",
    "consequence_es": "Posible toxicidad grave, incluidas alteraciones del ritmo; toxicidad orgánica específica de cada fármaco.",
    "consequence_en": "Potential severe toxicity including cardiac rhythm disturbances; drug-specific organ toxicity.",
    "management_es": "Asociación contraindicada según ficha aplicable; requiere revisión prioritaria por farmacia y equipo prescriptor, con reconciliación del TAR y antiarrítmico. No sugerir sustituto ni suspensión automática.",
    "management_en": "Coadministration is contraindicated under the applicable product information; prompt pharmacist and prescriber review of ART and antiarrhythmic regimen is required. Do not automatically suggest a substitute or discontinuation.",
    "cascade_relevance_es": "Posible toxicidad cardiovascular y tratamientos derivados; no inferir causalidad.",
    "cascade_relevance_en": "Potential cardiovascular toxicity and subsequent treatments; do not infer causality.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/78"
  },
  DDI034: {
    "drug_a": "Efavirenz / Etravirine",
    "drug_b": "Clopidogrel",
    "mechanism_es": "Efavirenz o etravirina pueden reducir la activación del profármaco clopidogrel; EFV presenta incertidumbre sobre el efecto neto en CYP2C19, ETR puede inhibirlo.",
    "mechanism_en": "Efavirenz or etravirine may reduce activation of clopidogrel; EFV has uncertain net CYP2C19 effects, ETR may inhibit CYP2C19.",
    "consequence_es": "Posible disminución del efecto antiagregante y riesgo trombótico; relevancia clínica no establecida.",
    "consequence_en": "Potential reduction in antiplatelet effect and thrombotic risk; clinical significance is not established.",
    "management_es": "Revisión farmacéutica y del equipo prescriptor de indicación, riesgo trombótico/hemorrágico y opciones individualizadas; con ETR se desaconseja la asociación por precaución. No sugerir ticagrelor ni prasugrel como sustitutos automáticos.",
    "management_en": "Pharmacist and prescriber review of indication, thrombotic/bleeding risks and individual alternatives; precautionary avoidance of ETR coadministration. Do not automatically suggest ticagrelor or prasugrel.",
    "cascade_relevance_es": "Posible pérdida de eficacia de antiagregación y complicaciones cardiovasculares; no inferir causalidad.",
    "cascade_relevance_en": "Potential loss of antiplatelet effect and cardiovascular complications; do not infer causality.",
    "drug_a_class": "NNRTI",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/78"
  },
  DDI014: {
    "drug_a": "Dolutegravir / Bictegravir / Raltegravir",
    "drug_b": "Oral polyvalent cations (Ca/Mg/Al and ferrous sulfate)",
    "mechanism_es": "Quelación oral de integrasas con cationes polivalentes que puede reducir exposición, dependiendo del fármaco y producto.",
    "mechanism_en": "Oral chelation of integrase inhibitors by polyvalent cations may reduce exposure, depending on drug and product.",
    "consequence_es": "Riesgo potencial de exposición subóptima y pérdida de eficacia virológica si la coadministración es inadecuada; no implica que todos los pares estén contraindicados.",
    "consequence_en": "Potential suboptimal exposure and loss of virological efficacy if coadministration is inappropriate; not all pairs are contraindicated.",
    "management_es": "Confirmar integrasa, catión y producto (antiácido o suplemento oral), formulación, horario, alimentos y embarazo cuando proceda; consultar la orientación específica de ficha para ese par. Si faltan datos, mantener revisión contextual, sin pauta única ni afirmar contraindicación general. No inferir incumplimiento ni modificar automáticamente el TAR.",
    "management_en": "Confirm integrase inhibitor, cation and product (oral antacid or supplement), formulation, timing, food and pregnancy when relevant; consult the applicable product information for that pair. If data are missing, retain a contextual review without a universal interval or blanket contraindication. Do not infer nonadherence or automatically change ART.",
    "cascade_relevance_es": "Antiácidos/suplementos pueden comprometer exposición si administración inadecuada; no asumir cascada ni fracaso.",
    "cascade_relevance_en": "Antacids or supplements may affect exposure if administered inappropriately; do not assume a cascade or treatment failure.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/78",
    "pair_guidance": [
      {
        "a": "dolutegravir",
        "b": [
          "calcium carbonate"
        ],
        "es": "Si se confirma suplemento oral de calcio: ficha Tivicay distingue administración con alimentos de administración en ayunas; verificar producto y horario.",
        "en": "If an oral calcium supplement is confirmed: Tivicay product information distinguishes administration with food from fasting; verify product and timing.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/113892005/FT_113892005.html"
        ]
      },
      {
        "a": "dolutegravir",
        "b": [
          "magnesium hydroxide",
          "magnesium oxide",
          "aluminum hydroxide",
          "almagate",
          "magaldrate"
        ],
        "es": "Confirmar si es antiácido Al/Mg o suplemento de magnesio: Tivicay tiene instrucciones distintas según producto y alimentos.",
        "en": "Confirm whether this is an Al/Mg antacid or a magnesium supplement: Tivicay has different instructions by product and food.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/113892005/FT_113892005.html"
        ]
      },
      {
        "a": "dolutegravir",
        "b": [
          "ferrous sulfate"
        ],
        "es": "Si se confirma hierro oral: Tivicay permite coadministración con comida; en ayunas requiere separación. Confirmar horario.",
        "en": "If oral iron is confirmed: Tivicay allows coadministration with food; fasting requires separation. Confirm timing.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/113892005/FT_113892005.html"
        ]
      },
      {
        "a": "bictegravir",
        "b": [
          "calcium carbonate"
        ],
        "es": "Si se confirma calcio oral: Biktarvy EMA permite coadministración en pacientes no embarazadas; durante el embarazo requiere condiciones específicas. Confirmar embarazo y alimentos.",
        "en": "If oral calcium is confirmed: Biktarvy EMA allows coadministration in nonpregnant patients; pregnancy requires specific conditions. Confirm pregnancy and food.",
        "sources": [
          "https://www.ema.europa.eu/es/documents/product-information/biktarvy-epar-product-information_es.pdf"
        ]
      },
      {
        "a": "bictegravir",
        "b": [
          "magnesium hydroxide",
          "magnesium oxide",
          "aluminum hydroxide",
          "almagate",
          "magaldrate"
        ],
        "es": "Biktarvy EMA distingue antiácidos/suplementos Al/Mg, alimentos y embarazo; no asumir que la toma simultánea es adecuada. Confirmar producto y horario.",
        "en": "Biktarvy EMA distinguishes Al/Mg antacids/supplements, food and pregnancy; do not assume simultaneous dosing is appropriate. Confirm product and timing.",
        "sources": [
          "https://www.ema.europa.eu/es/documents/product-information/biktarvy-epar-product-information_es.pdf"
        ]
      },
      {
        "a": "bictegravir",
        "b": [
          "ferrous sulfate"
        ],
        "es": "Si se confirma hierro oral: Biktarvy EMA distingue toma con alimentos y separación temporal, con condiciones específicas durante el embarazo. Confirmar esos datos.",
        "en": "If oral iron is confirmed: Biktarvy EMA distinguishes use with food and temporal separation, with specific pregnancy conditions. Confirm these details.",
        "sources": [
          "https://www.ema.europa.eu/es/documents/product-information/biktarvy-epar-product-information_es.pdf"
        ]
      },
      {
        "a": "raltegravir",
        "b": [
          "calcium carbonate"
        ],
        "es": "Si se confirma carbonato cálcico antiácido: Isentress 400 mg dos veces al día no exige ajuste según ficha; Isentress 1200 mg una vez al día no recomienda administración simultánea. Confirmar formulación y pauta.",
        "en": "If calcium carbonate antacid is confirmed: Isentress 400 mg twice daily does not require adjustment under its label; simultaneous administration with Isentress 1200 mg once daily is not recommended. Confirm formulation and regimen.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/07436001/FT_07436001.html",
          "https://cima.aemps.es/cima/dochtml/ft/107436006/FT_107436006.html"
        ]
      },
      {
        "a": "raltegravir",
        "b": [
          "magnesium hydroxide",
          "magnesium oxide",
          "aluminum hydroxide",
          "almagate",
          "magaldrate"
        ],
        "es": "Si se confirma antiácido Al/Mg: ambas formulaciones de Isentress desaconsejan administración simultánea; no extrapolar a otros suplementos sin verificar producto.",
        "en": "If an Al/Mg antacid is confirmed: both Isentress formulations advise against simultaneous administration; do not extrapolate to other supplements without verifying product.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/07436001/FT_07436001.html",
          "https://cima.aemps.es/cima/dochtml/ft/107436006/FT_107436006.html"
        ]
      },
      {
        "a": "raltegravir",
        "b": [
          "ferrous sulfate"
        ],
        "es": "Si se confirma hierro oral: ambas fichas Isentress contemplan separación temporal; verificar formulación y horario.",
        "en": "If oral iron is confirmed: both Isentress labels address temporal separation; verify formulation and timing.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/07436001/FT_07436001.html",
          "https://cima.aemps.es/cima/dochtml/ft/107436006/FT_107436006.html"
        ]
      }
    ]
  },
  DDI004: {
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/89",
    "review_sources": [
      "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-nnrti",
      "https://cima.aemps.es/cima/dochtml/ft/97055008/FT_97055008.html",
      "https://cima.aemps.es/cima/dochtml/ft/32864/FT_32864.html",
      "https://cima.aemps.es/cima/dochtml/ft/58994/FT_58994.html",
      "https://cima.aemps.es/cima/dochtml/ft/11691002/FT_11691002.html",
      "https://cima.aemps.es/cima/dochtml/ft/108472027/FT_108472027.html",
      "https://cima.aemps.es/cima/dochtml/ft/08442006/FT_08442006.html",
      "https://cima.aemps.es/cima/dochtml/ft/115993001/FT_115993001.html"
    ],
    "drug_a": "Efavirenz / Etravirine / Nevirapine / Rifampicin",
    "drug_b": "Vitamin K antagonists / selected direct oral anticoagulants",
    "severity": "MAJOR",
    "mechanism_es": "Interacción dependiente del inductor y anticoagulante; posible variación bidireccional de AVK, reducción de exposición de ciertos ACOD o evidencia limitada.",
    "mechanism_en": "Interaction depends on inducer and anticoagulant; possible bidirectional VKA response, reduced exposure of selected DOACs or limited evidence.",
    "consequence_es": "Riesgo de trombosis o hemorragia según fármaco, indicación y respuesta.",
    "consequence_en": "Thrombosis or bleeding risk depending on drug, indication and response.",
    "management_es": "Verificar la exposición y el contexto con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
    "management_en": "Verify exposure and context with the prescribing team; do not automatically adjust or substitute.",
    "pair_guidance": [
      {
        "a": "efavirenz",
        "b": [
          "apixaban",
          "rivaroxaban"
        ],
        "es": "Posible reducción de exposición y eficacia; para nevirapina la evidencia específica es limitada. Verificar anticoagulante, indicación, pauta y riesgo trombótico/hemorrágico con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
        "en": "Exposure and efficacy may decrease; evidence specific to nevirapine is limited. Verify anticoagulant, indication, regimen and thrombotic/bleeding risk with the prescribing team; do not automatically adjust or substitute.",
        "sources": [
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-nnrti",
          "https://cima.aemps.es/cima/dochtml/ft/11691002/FT_11691002.html",
          "https://cima.aemps.es/cima/dochtml/ft/108472027/FT_108472027.html",
          "https://cima.aemps.es/cima/dochtml/ft/97055008/FT_97055008.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR"
      },
      {
        "a": "etravirine",
        "b": [
          "apixaban",
          "rivaroxaban"
        ],
        "es": "Posible reducción de exposición y eficacia; para nevirapina la evidencia específica es limitada. Verificar anticoagulante, indicación, pauta y riesgo trombótico/hemorrágico con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
        "en": "Exposure and efficacy may decrease; evidence specific to nevirapine is limited. Verify anticoagulant, indication, regimen and thrombotic/bleeding risk with the prescribing team; do not automatically adjust or substitute.",
        "sources": [
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-nnrti",
          "https://cima.aemps.es/cima/dochtml/ft/11691002/FT_11691002.html",
          "https://cima.aemps.es/cima/dochtml/ft/108472027/FT_108472027.html",
          "https://cima.aemps.es/cima/dochtml/ft/97055008/FT_97055008.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR"
      },
      {
        "a": "nevirapine",
        "b": [
          "apixaban",
          "rivaroxaban"
        ],
        "es": "Posible reducción de exposición y eficacia; para nevirapina la evidencia específica es limitada. Verificar anticoagulante, indicación, pauta y riesgo trombótico/hemorrágico con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
        "en": "Exposure and efficacy may decrease; evidence specific to nevirapine is limited. Verify anticoagulant, indication, regimen and thrombotic/bleeding risk with the prescribing team; do not automatically adjust or substitute.",
        "sources": [
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-nnrti",
          "https://cima.aemps.es/cima/dochtml/ft/11691002/FT_11691002.html",
          "https://cima.aemps.es/cima/dochtml/ft/108472027/FT_108472027.html",
          "https://cima.aemps.es/cima/dochtml/ft/97055008/FT_97055008.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR"
      },
      {
        "a": "nevirapine",
        "b": [
          "dabigatran",
          "edoxaban"
        ],
        "es": "Evidencia específica insuficiente para cuantificar o confirmar interacción. Revisar ficha y pauta individual, función renal y riesgo trombótico/hemorrágico; no asumir contraindicación.",
        "en": "Specific evidence is insufficient to quantify or establish the interaction. Review product information, individual regimen, renal function and thrombotic/bleeding risk; do not assume contraindication.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/97055008/FT_97055008.html",
          "https://cima.aemps.es/cima/dochtml/ft/08442006/FT_08442006.html",
          "https://cima.aemps.es/cima/dochtml/ft/115993001/FT_115993001.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "evidence_limited",
        "alert_priority": "MAJOR"
      },
      {
        "a": "nevirapine",
        "b": [
          "warfarin",
          "acenocoumarol"
        ],
        "es": "La respuesta anticoagulante puede variar en ambos sentidos (documentado para warfarina); revisar INR al iniciar, modificar y retirar, sin ajuste automático.",
        "en": "Anticoagulant response may change in either direction (documented for warfarin); review INR at initiation, change and withdrawal, without automatic adjustment.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/97055008/FT_97055008.html",
          "https://cima.aemps.es/cima/dochtml/ft/58994/FT_58994.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR"
      },
      {
        "a": "rifampicin",
        "b": [
          "warfarin",
          "acenocoumarol"
        ],
        "es": "Inducción con disminución del efecto anticoagulante; revisar INR estrechamente durante inicio, tratamiento y retirada, cuando el efecto puede aumentar.",
        "en": "Induction with reduced anticoagulant effect; review INR closely at initiation, during treatment and after withdrawal, when anticoagulant effect may increase.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/32864/FT_32864.html",
          "https://cima.aemps.es/cima/dochtml/ft/58994/FT_58994.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR"
      },
      {
        "a": "rifampicin",
        "b": [
          "apixaban"
        ],
        "es": "Reducción de exposición; según ficha no utilizar para tratamiento de TVP/EP, precaución para las indicaciones preventivas especificadas. Confirmar indicación; revisión prioritaria.",
        "en": "Reduced exposure; product information advises against use for acute DVT/PE treatment and calls for caution in specified prevention indications. Verify indication; priority review.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/11691002/FT_11691002.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "avoid_or_caution_by_indication",
        "alert_priority": "MAJOR"
      },
      {
        "a": "rifampicin",
        "b": [
          "rivaroxaban"
        ],
        "es": "Evitar salvo circunstancias contempladas en ficha con vigilancia estrecha de trombosis; revisión prioritaria sin cambio automático.",
        "en": "Avoid except in circumstances described in product information with close thrombosis surveillance; priority review without automatic switching.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/108472027/FT_108472027.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "not_recommended",
        "alert_priority": "MAJOR"
      },
      {
        "a": "rifampicin",
        "b": [
          "dabigatran"
        ],
        "es": "Evitar coadministración por reducción de exposición mediada por P-gp; revisión prioritaria de la pauta.",
        "en": "Avoid coadministration because P-gp induction reduces exposure; priority regimen review.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/08442006/FT_08442006.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "not_recommended",
        "alert_priority": "MAJOR"
      },
      {
        "a": "rifampicin",
        "b": [
          "edoxaban"
        ],
        "es": "Posible reducción de efectos por inducción de P-gp; precaución según ficha y revisión prioritaria.",
        "en": "Possible reduced effects due to P-gp induction; caution per product information and priority review.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/115993001/FT_115993001.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR"
      }
    ],
    "review_exclusions": [
      {
        "a": "efavirenz",
        "b": [
          "dabigatran",
          "edoxaban"
        ],
        "reason_es": "NIH 24b: no se espera interacción con EFV; no implica garantía de seguridad.",
        "reason_en": "NIH 24b: no interaction expected with EFV; not a guarantee of safety.",
        "sources": [
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-nnrti"
        ]
      },
      {
        "a": "etravirine",
        "b": [
          "dabigatran",
          "edoxaban"
        ],
        "reason_es": "NIH 24b: no se espera interacción con ETR; no implica garantía de seguridad.",
        "reason_en": "NIH 24b: no interaction expected with ETR; not a guarantee of safety.",
        "sources": [
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-nnrti"
        ]
      }
    ],
    "cascade_relevance_es": "Señal de revisión farmacoterapéutica: no demuestra causalidad, fracaso terapéutico ni cascada.",
    "cascade_relevance_en": "Pharmacotherapy review signal: does not establish causality, treatment failure or a prescribing cascade."
  },
  DDI012: {
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/89",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/99110009/FT_99110009.html",
      "https://www.ema.europa.eu/en/documents/product-information/intelence-epar-product-information_en.pdf#page=13",
      "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-nnrti",
      "https://clinicalinfo.hiv.gov/en/guidelines/perinatal/safety-toxicity-arv-agents-nnrtis-efavirenz-sustiva"
    ],
    "drug_a": "Efavirenz / Etravirine (nevirapine: see DDI039)",
    "drug_b": "Selected hormonal medicines (verify formulation and indication)",
    "severity": "MAJOR",
    "mechanism_es": "EFV puede reducir exposición de varias hormonas; ETR tiene efectos distintos según formulación.",
    "mechanism_en": "EFV may reduce exposure to several hormones; ETR effects differ by formulation.",
    "consequence_es": "Posible reducción de eficacia hormonal/anticonceptiva, según fármaco y formulación. No inferir embarazo ni teratogenicidad demostrada.",
    "consequence_en": "Possible reduced hormonal/contraceptive efficacy depending on drug and formulation. Do not infer pregnancy or established teratogenicity.",
    "management_es": "Verificar la exposición y el contexto con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
    "management_en": "Verify exposure and context with the prescribing team; do not automatically adjust or substitute.",
    "pair_guidance": [
      {
        "a": "efavirenz",
        "b": [
          "ethinylestradiol",
          "levonorgestrel",
          "desogestrel",
          "norethisterone",
          "drospirenone",
          "norgestimate",
          "gestodene",
          "dienogest",
          "etonogestrel"
        ],
        "es": "Puede reducir eficacia de determinadas hormonas, incluidos implantes de etonogestrel y levonorgestrel. Confirmar producto, indicación y método; revisión especializada de anticoncepción, incluida protección adicional según ficha durante y después de EFV. No equiparar embarazo a malformación demostrada ni suspender TAR automáticamente.",
        "en": "May reduce effectiveness of selected hormones, including etonogestrel and levonorgestrel implants. Verify product, indication and method; specialist contraception review including additional protection during and after EFV per product information. Do not equate pregnancy with established malformation or automatically stop ART.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/99110009/FT_99110009.html",
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-nnrti",
          "https://clinicalinfo.hiv.gov/en/guidelines/perinatal/safety-toxicity-arv-agents-nnrtis-efavirenz-sustiva"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR"
      },
      {
        "a": "etravirine",
        "b": [
          "drospirenone"
        ],
        "es": "Posible reducción de exposición; NIH diferencia uso anticonceptivo y otras indicaciones. Verificar formulación y objetivo, revisar alternativas o eficacia con especialista según corresponda.",
        "en": "Possible reduced exposure; NIH distinguishes contraceptive use from other indications. Verify formulation and purpose and review alternatives or effectiveness with a specialist as appropriate.",
        "sources": [
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-nnrti",
          "https://www.ema.europa.eu/en/documents/product-information/intelence-epar-product-information_en.pdf#page=13"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR"
      },
      {
        "a": "etravirine",
        "b": [
          "ethinylestradiol",
          "levonorgestrel",
          "desogestrel",
          "norethisterone",
          "norgestimate",
          "gestodene",
          "dienogest"
        ],
        "es": "La ficha de Intelence no exige ajuste de anticonceptivos estrogénicos/progestágenos; datos directos con etinilestradiol/noretindrona. Confirmar formulación y resto de componentes antes de extrapolar. No indicar fracaso ni sustitución automática.",
        "en": "Intelence product information does not require adjustment of estrogen/progestogen contraceptives; direct data are for ethinylestradiol/norethindrone. Verify formulation and other components before extrapolation. Do not assert failure or automatically switch.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/intelence-epar-product-information_en.pdf#page=13",
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-nnrti"
        ],
        "severity": "MODERATE",
        "regulatory_status": "monitor",
        "alert_priority": "MODERATE"
      }
    ],
    "review_exclusions": [
      {
        "a": "etravirine",
        "b": [
          "etonogestrel"
        ],
        "reason_es": "Evidencia no adjudicada para este par; no extrapolar EFV.",
        "reason_en": "Evidence not adjudicated for this pair; do not extrapolate EFV.",
        "sources": [
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-nnrti",
          "https://www.ema.europa.eu/en/documents/product-information/intelence-epar-product-information_en.pdf#page=13"
        ]
      }
    ],
    "cascade_relevance_es": "Señal de revisión farmacoterapéutica: no demuestra causalidad, fracaso terapéutico ni cascada.",
    "cascade_relevance_en": "Pharmacotherapy review signal: does not establish causality, treatment failure or a prescribing cascade."
  },
  DDI015: {
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/89",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
      "https://cima.aemps.es/cima/dochtml/ft/06380002/FT_06380002.html",
      "https://cima.aemps.es/cima/dochtml/ft/03267004/FT_03267004.html",
      "https://cima.aemps.es/cima/dochtml/ft/196016009/FT_196016009.html",
      "https://cima.aemps.es/cima/dochtml/ft/01172006/FT_01172006.html",
      "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html"
    ],
    "drug_a": "Ritonavir / Cobicistat (verify active regimen)",
    "drug_b": "Rifampicin",
    "severity": "CONTRAINDICATED",
    "mechanism_es": "Inducción potente de CYP3A por rifampicina puede reducir exposición del régimen potenciado.",
    "mechanism_en": "Strong CYP3A induction by rifampicin may reduce boosted regimen exposure.",
    "consequence_es": "Fracaso virológico; riesgo de toxicidad según régimen y cambios.",
    "consequence_en": "Virological failure; toxicity risk depending on regimen and changes.",
    "management_es": "Verificar la exposición y el contexto con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
    "management_en": "Verify exposure and context with the prescribing team; do not automatically adjust or substitute.",
    "pair_guidance": [
      {
        "a": "ritonavir",
        "b": [
          "rifampicin"
        ],
        "es": "Rifampicina puede reducir exposición del régimen potenciado y causar fracaso virológico. Con cobicistat y determinados IP/r está contraindicada; Kaletra desaconseja la asociación salvo manejo excepcional especializado. Confirmar régimen activo y coordinar VIH/TB; rifabutina no es sustitución automática.",
        "en": "Rifampicin can reduce boosted regimen exposure and cause virologic failure. It is contraindicated with cobicistat and certain boosted PIs; Kaletra advises against coadministration except exceptional specialist-managed circumstances. Verify active regimen and coordinate HIV/TB care; rifabutin is not an automatic substitute.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/06380002/FT_06380002.html",
          "https://cima.aemps.es/cima/dochtml/ft/03267004/FT_03267004.html",
          "https://cima.aemps.es/cima/dochtml/ft/196016009/FT_196016009.html",
          "https://cima.aemps.es/cima/dochtml/ft/01172006/FT_01172006.html",
          "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "context_variants": {
          "formal_ci": {
            "severity": "CONTRAINDICATED",
            "regulatory_status": "contraindicated",
            "es": "Rifampicina contraindicada con DRV/r o ATV/r según ficha. Confirmar régimen activo y coordinar VIH/TB; no sustituir automáticamente por rifabutina.",
            "en": "Rifampicin contraindicated with DRV/r or ATV/r per product information. Verify active regimen and coordinate HIV/TB care; do not automatically substitute rifabutin."
          },
          "lpv": {
            "severity": "MAJOR",
            "regulatory_status": "not_recommended",
            "es": "Kaletra desaconseja coadministración con rifampicina salvo manejo excepcional especializado; prioridad máxima. No ajustar ni sustituir automáticamente.",
            "en": "Kaletra advises against rifampicin coadministration except exceptional specialist-managed circumstances; maximum priority. Do not automatically adjust or substitute."
          }
        }
      },
      {
        "a": "cobicistat",
        "b": [
          "rifampicin"
        ],
        "es": "Cobicistat y rifampicina: coadministración contraindicada por pérdida de exposición del régimen. Coordinar revisión VIH/TB; rifabutina no es sustitución automática.",
        "en": "Cobicistat and rifampicin: coadministration contraindicated due to loss of regimen exposure. Coordinate HIV/TB review; rifabutin is not an automatic substitute.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/06380002/FT_06380002.html",
          "https://cima.aemps.es/cima/dochtml/ft/03267004/FT_03267004.html",
          "https://cima.aemps.es/cima/dochtml/ft/196016009/FT_196016009.html",
          "https://cima.aemps.es/cima/dochtml/ft/01172006/FT_01172006.html",
          "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html"
        ],
        "severity": "CONTRAINDICATED",
        "regulatory_status": "contraindicated",
        "alert_priority": "MAXIMUM"
      }
    ],
    "cascade_relevance_es": "Señal de revisión farmacoterapéutica: no demuestra causalidad, fracaso terapéutico ni cascada.",
    "cascade_relevance_en": "Pharmacotherapy review signal: does not establish causality, treatment failure or a prescribing cascade."
  },
  DDI018: {
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/89",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/11736001/FT_11736001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1201482002/FT_1201482002.html",
      "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-nnrti",
      "https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/212888Orig1s017lbl.pdf"
    ],
    "drug_a": "Rilpivirine (oral or route unknown)",
    "drug_b": "Proton pump inhibitors",
    "severity": "CONTRAINDICATED",
    "mechanism_es": "Aumento del pH gástrico reduce absorción de RPV oral; no afecta absorción de RPV IM.",
    "mechanism_en": "Increased gastric pH reduces oral RPV absorption; does not affect IM absorption.",
    "consequence_es": "Riesgo de fracaso virológico y resistencia si exposición oral.",
    "consequence_en": "Virological failure and resistance risk with oral exposure.",
    "management_es": "Verificar la exposición y el contexto con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
    "management_en": "Verify exposure and context with the prescribing team; do not automatically adjust or substitute.",
    "pair_guidance": [
      {
        "a": "rilpivirine",
        "b": [
          "omeprazole",
          "esomeprazole",
          "pantoprazole",
          "lansoprazole",
          "rabeprazole"
        ],
        "es": "Rilpivirina oral e IBP: contraindicación por reducción de absorción y riesgo de fracaso virológico. No aplica a exposición exclusivamente IM documentada. Si vía desconocida o puente oral posible, verificar pauta con prioridad máxima; revisar tratamiento con el equipo prescriptor.",
        "en": "Oral rilpivirine and PPIs: contraindicated due to reduced absorption and virologic failure risk. Does not apply to documented exclusively IM exposure. If route is unknown or oral bridging possible, verify regimen with maximum priority; review treatment with the prescribing team.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/11736001/FT_11736001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1201482002/FT_1201482002.html",
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-nnrti",
          "https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/212888Orig1s017lbl.pdf"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "context_variants": {
          "oral": {
            "severity": "CONTRAINDICATED",
            "regulatory_status": "contraindicated",
            "es": "Rilpivirina oral e IBP: contraindicación por reducción de absorción y riesgo de fracaso virológico. Confirmar pauta y revisar tratamiento con el equipo prescriptor.",
            "en": "Oral rilpivirine and PPIs: contraindicated due to reduced absorption and virologic failure risk. Verify regimen and review treatment with the prescribing team."
          }
        }
      }
    ],
    "cascade_relevance_es": "Señal de revisión farmacoterapéutica: no demuestra causalidad, fracaso terapéutico ni cascada.",
    "cascade_relevance_en": "Pharmacotherapy review signal: does not establish causality, treatment failure or a prescribing cascade."
  },
  DDI031: {
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/89",
    "review_sources": [
      "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-nnrti",
      "https://cima.aemps.es/cima/dochtml/ft/58994/FT_58994.html",
      "https://cima.aemps.es/cima/dochtml/ft/32864/FT_32864.html"
    ],
    "drug_a": "Efavirenz / Etravirine",
    "drug_b": "Warfarin / Acenocoumarol",
    "severity": "MAJOR",
    "mechanism_es": "Interacción metabólica variable, posible aumento o disminución de respuesta anticoagulante.",
    "mechanism_en": "Variable metabolic interaction, possible increased or decreased anticoagulant response.",
    "consequence_es": "INR alto o bajo; riesgo hemorrágico o trombótico.",
    "consequence_en": "High or low INR; bleeding or thrombotic risk.",
    "management_es": "Verificar la exposición y el contexto con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
    "management_en": "Verify exposure and context with the prescribing team; do not automatically adjust or substitute.",
    "pair_guidance": [
      {
        "a": "efavirenz",
        "b": [
          "warfarin",
          "acenocoumarol"
        ],
        "es": "Respuesta anticoagulante variable, con INR alto o bajo; evidencia directa para warfarina, extrapolación prudente para acenocumarol. Monitorizar INR al inicio, cambio y retirada; revisar factores clínicos con prescriptor. No sustituir automáticamente AVK/ARV.",
        "en": "Variable anticoagulant response, with high or low INR; direct evidence for warfarin, cautious extrapolation to acenocoumarol. Monitor INR at initiation, change and withdrawal; review clinical factors with prescriber. Do not automatically switch VKA/ART.",
        "sources": [
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-nnrti",
          "https://cima.aemps.es/cima/dochtml/ft/58994/FT_58994.html",
          "https://cima.aemps.es/cima/dochtml/ft/32864/FT_32864.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR"
      },
      {
        "a": "etravirine",
        "b": [
          "warfarin",
          "acenocoumarol"
        ],
        "es": "Respuesta anticoagulante variable, con INR alto o bajo; evidencia directa para warfarina, extrapolación prudente para acenocumarol. Monitorizar INR al inicio, cambio y retirada; revisar factores clínicos con prescriptor. No sustituir automáticamente AVK/ARV.",
        "en": "Variable anticoagulant response, with high or low INR; direct evidence for warfarin, cautious extrapolation to acenocoumarol. Monitor INR at initiation, change and withdrawal; review clinical factors with prescriber. Do not automatically switch VKA/ART.",
        "sources": [
          "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-nnrti",
          "https://cima.aemps.es/cima/dochtml/ft/58994/FT_58994.html",
          "https://cima.aemps.es/cima/dochtml/ft/32864/FT_32864.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR"
      }
    ],
    "cascade_relevance_es": "Señal de revisión farmacoterapéutica: no demuestra causalidad, fracaso terapéutico ni cascada.",
    "cascade_relevance_en": "Pharmacotherapy review signal: does not establish causality, treatment failure or a prescribing cascade."
  },
  DDI039: {
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/89",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/97055008/FT_97055008.html",
      "https://www.cdc.gov/mmwr/volumes/73/rr/rr7304a1_appendix.htm"
    ],
    "drug_a": "Nevirapine",
    "drug_b": "Selected hormonal medicines (verify formulation)",
    "severity": "MAJOR",
    "mechanism_es": "Posible reducción de exposición hormonal oral; datos de implantes más tranquilizadores, no extrapolar EFV.",
    "mechanism_en": "Possible reduced oral hormone exposure; more reassuring implant data; do not extrapolate EFV.",
    "consequence_es": "Puede variar eficacia según formulación, sin asumir fallo anticonceptivo.",
    "consequence_en": "Effectiveness may vary by formulation; do not assume contraceptive failure.",
    "management_es": "Verificar la exposición y el contexto con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
    "management_en": "Verify exposure and context with the prescribing team; do not automatically adjust or substitute.",
    "pair_guidance": [
      {
        "a": "nevirapine",
        "b": [
          "ethinylestradiol",
          "levonorgestrel",
          "desogestrel",
          "norethisterone",
          "drospirenone",
          "norgestimate",
          "gestodene",
          "dienogest"
        ],
        "es": "Nevirapina puede reducir exposición a algunas hormonas orales; la ficha desaconseja depender únicamente de ACO. Evidencia clínica con implantes es más tranquilizadora (CDC); confirmar formulación e indicación y revisar método y protección adicional con especialista. No asumir fracaso ni sustituir automáticamente.",
        "en": "Nevirapine may reduce exposure to some oral hormones; product information advises against relying on OCs alone. Clinical evidence for implants is more reassuring (CDC); verify formulation and indication and review method and additional protection with specialists. Do not assume failure or automatically switch.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/97055008/FT_97055008.html",
          "https://www.cdc.gov/mmwr/volumes/73/rr/rr7304a1_appendix.htm"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR"
      },
      {
        "a": "nevirapine",
        "b": [
          "etonogestrel"
        ],
        "es": "Nevirapina puede reducir exposición a algunas hormonas orales; la ficha desaconseja depender únicamente de ACO. Evidencia clínica con implantes es más tranquilizadora (CDC); confirmar formulación e indicación y revisar método y protección adicional con especialista. No asumir fracaso ni sustituir automáticamente.",
        "en": "Nevirapine may reduce exposure to some oral hormones; product information advises against relying on OCs alone. Clinical evidence for implants is more reassuring (CDC); verify formulation and indication and review method and additional protection with specialists. Do not assume failure or automatically switch.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/97055008/FT_97055008.html",
          "https://www.cdc.gov/mmwr/volumes/73/rr/rr7304a1_appendix.htm"
        ],
        "severity": "MODERATE",
        "regulatory_status": "monitor",
        "alert_priority": "MODERATE"
      }
    ],
    "cascade_relevance_es": "Señal de revisión farmacoterapéutica: no demuestra causalidad, fracaso terapéutico ni cascada.",
    "cascade_relevance_en": "Pharmacotherapy review signal: does not establish causality, treatment failure or a prescribing cascade."
  },
  DDI041: {
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/89",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/03267004/FT_03267004.html",
      "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html"
    ],
    "drug_a": "Atazanavir (verify regimen)",
    "drug_b": "Tenofovir DF",
    "severity": "MAJOR",
    "mechanism_es": "TDF puede reducir exposición ATV; ATV potenciado puede aumentar exposición a tenofovir.",
    "mechanism_en": "TDF may reduce ATV exposure; boosted ATV may increase tenofovir exposure.",
    "consequence_es": "Riesgo de insuficiente exposición ATV y toxicidad renal por TDF.",
    "consequence_en": "Risk of insufficient ATV exposure and TDF renal toxicity.",
    "management_es": "Verificar la exposición y el contexto con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
    "management_en": "Verify exposure and context with the prescribing team; do not automatically adjust or substitute.",
    "pair_guidance": [
      {
        "a": "atazanavir",
        "b": [
          "tenofovir disoproxil fumarate"
        ],
        "es": "TDF puede reducir exposición a ATV; con ATV potenciado, puede aumentar exposición a tenofovir y riesgo renal. Confirmar régimen/potenciación y función renal, revisar respuesta virológica y tolerabilidad. Si potenciación no consta, revisión prioritaria. No añadir potenciador ni sustituir TDF automáticamente.",
        "en": "TDF may reduce ATV exposure; boosted ATV may increase tenofovir exposure and renal risk. Verify regimen/boosting and renal function, review virologic response and tolerability. If boosting is undocumented, prioritize review. Do not automatically add a booster or switch TDF.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/03267004/FT_03267004.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "context_variants": {
          "boosted": {
            "severity": "MODERATE",
            "alert_priority": "MODERATE",
            "regulatory_status": "monitor",
            "es": "ATV y potenciador identificados conjuntamente activos: revisar pauta, función renal y respuesta virológica; no modificar automáticamente.",
            "en": "ATV and booster identified jointly active: review regimen, renal function and virologic response; do not automatically modify."
          }
        }
      }
    ],
    "cascade_relevance_es": "Señal de revisión farmacoterapéutica: no demuestra causalidad, fracaso terapéutico ni cascada.",
    "cascade_relevance_en": "Pharmacotherapy review signal: does not establish causality, treatment failure or a prescribing cascade."
  },
  DDI044: {
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/89",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/1151061001/FT_1151061001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html"
    ],
    "drug_a": "Cobicistat (verify regimen)",
    "drug_b": "Selected hormonal medicines",
    "severity": "MAJOR",
    "mechanism_es": "Efectos sobre exposición hormonal dependientes de régimen y formulación; posible aumento de progestágeno y menor exposición estrogénica.",
    "mechanism_en": "Hormonal exposure effects depend on regimen and formulation; possible increased progestogen and reduced estrogen exposure.",
    "consequence_es": "Posible alteración de eficacia/tolerabilidad; drospirenona puede aumentar riesgo de hiperpotasemia.",
    "consequence_en": "Possible altered efficacy/tolerability; drospirenone may increase hyperkalemia risk.",
    "management_es": "Verificar la exposición y el contexto con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
    "management_en": "Verify exposure and context with the prescribing team; do not automatically adjust or substitute.",
    "pair_guidance": [
      {
        "a": "cobicistat",
        "b": [
          "ethinylestradiol",
          "norgestimate"
        ],
        "es": "La interacción depende del régimen y de la formulación; Genvoya establece requisitos específicos, Evotaz/Symtuza tienen recomendaciones distintas. Verificar medicamento completo, indicación, eficacia y tolerabilidad con el equipo prescriptor; no sustituir automáticamente.",
        "en": "The interaction depends on regimen and formulation; Genvoya has specific requirements, Evotaz/Symtuza have different recommendations. Verify full product, indication, effectiveness and tolerability with the prescribing team; do not automatically switch.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/1151061001/FT_1151061001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html"
        ],
        "severity": "MODERATE",
        "regulatory_status": "monitor",
        "alert_priority": "MODERATE"
      },
      {
        "a": "cobicistat",
        "b": [
          "drospirenone"
        ],
        "es": "Puede aumentar exposición a drospirenona y riesgo de hiperpotasemia. Revisar potasio, función renal, otros medicamentos y formulación/indicación con especialista; no asumir autorización universal ni modificar automáticamente.",
        "en": "Drospirenone exposure and hyperkalemia risk may increase. Review potassium, renal function, other medications and formulation/indication with specialists; do not assume universal suitability or automatically modify.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/1151061001/FT_1151061001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR"
      }
    ],
    "cascade_relevance_es": "Señal de revisión farmacoterapéutica: no demuestra causalidad, fracaso terapéutico ni cascada.",
    "cascade_relevance_en": "Pharmacotherapy review signal: does not establish causality, treatment failure or a prescribing cascade."
  }
};

// Phase 9A: approved conservative review of existing pairs only.
Object.assign(TEXT_OVERRIDES, {
  "DDI024": {
    "severity": "MAJOR",
    "mechanism_es": "Mecanismo específico por pareja; consultar orientación activa.",
    "mechanism_en": "Pair-specific mechanism; see active guidance.",
    "consequence_es": "Riesgo potencial dependiente de la pareja y el contexto.",
    "consequence_en": "Potential risk depends on pair and context.",
    "management_es": "Verificar exposición y contexto con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
    "management_en": "Verify exposure and context with the prescribing team; do not automatically adjust or substitute.",
    "cascade_relevance_es": "Señal de revisión farmacoterapéutica: no demuestra causalidad, fracaso terapéutico ni cascada.",
    "cascade_relevance_en": "Pharmacotherapy review signal: does not establish causality, treatment failure or a prescribing cascade.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/92",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/79191/FichaTecnica_79191.html",
      "https://cima.aemps.es/cima/dochtml/ft/78456/FT_78456.html",
      "https://cima.aemps.es/cima/dochtml/ft/97055006/FT_97055006.html"
    ],
    "pair_guidance": [
      {
        "a": "efavirenz",
        "b": [
          "methadone"
        ],
        "es": "Revisar síntomas de abstinencia, pauta y cambios de inducción; al retirar el inductor puede aumentar la exposición. No ajustar automáticamente. La ficha de EFV contraindica coadministrar metadona por riesgo QT; revisión máxima. Confirmar ficha del producto exacto.",
        "en": "Review withdrawal symptoms, regimen and induction changes; exposure may increase after inducer withdrawal. Do not automatically adjust. EFV labeling contraindicates methadone coadministration because of QT risk; maximum-priority review. Verify exact product information.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/79191/FichaTecnica_79191.html",
          "https://cima.aemps.es/cima/dochtml/ft/78456/FT_78456.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Inducción metabólica puede reducir exposición a metadona. Riesgo QT concomitante.",
        "mechanism_en": "Metabolic induction may reduce methadone exposure. Concomitant QT risk.",
        "consequence_es": "Abstinencia; exposición puede aumentar tras retirada. Riesgo arrítmico.",
        "consequence_en": "Withdrawal; exposure may increase after withdrawal of inducer. Arrhythmia risk."
      },
      {
        "a": "nevirapine",
        "b": [
          "methadone"
        ],
        "es": "Revisar síntomas de abstinencia, pauta y cambios de inducción; al retirar el inductor puede aumentar la exposición. No ajustar automáticamente.",
        "en": "Review withdrawal symptoms, regimen and induction changes; exposure may increase after inducer withdrawal. Do not automatically adjust.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/97055006/FT_97055006.html",
          "https://cima.aemps.es/cima/dochtml/ft/78456/FT_78456.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Inducción metabólica puede reducir exposición a metadona.",
        "mechanism_en": "Metabolic induction may reduce methadone exposure.",
        "consequence_es": "Abstinencia; exposición puede aumentar tras retirada.",
        "consequence_en": "Withdrawal; exposure may increase after withdrawal of inducer."
      },
      {
        "a": "rifampicin",
        "b": [
          "methadone"
        ],
        "es": "Revisar síntomas de abstinencia, pauta y cambios de inducción; al retirar el inductor puede aumentar la exposición. No ajustar automáticamente.",
        "en": "Review withdrawal symptoms, regimen and induction changes; exposure may increase after inducer withdrawal. Do not automatically adjust.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/78456/FT_78456.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Inducción metabólica puede reducir exposición a metadona.",
        "mechanism_en": "Metabolic induction may reduce methadone exposure.",
        "consequence_es": "Abstinencia; exposición puede aumentar tras retirada.",
        "consequence_en": "Withdrawal; exposure may increase after withdrawal of inducer."
      }
    ],
    "drug_a": "Efavirenz / Nevirapine / Rifampicin"
  },
  "DDI027": {
    "severity": "MODERATE",
    "mechanism_es": "Mecanismo específico por pareja; consultar orientación activa.",
    "mechanism_en": "Pair-specific mechanism; see active guidance.",
    "consequence_es": "Riesgo potencial dependiente de la pareja y el contexto.",
    "consequence_en": "Potential risk depends on pair and context.",
    "management_es": "Verificar exposición y contexto con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
    "management_en": "Verify exposure and context with the prescribing team; do not automatically adjust or substitute.",
    "cascade_relevance_es": "Señal de revisión farmacoterapéutica: no demuestra causalidad, fracaso terapéutico ni cascada.",
    "cascade_relevance_en": "Pharmacotherapy review signal: does not establish causality, treatment failure or a prescribing cascade.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/92",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
      "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html"
    ],
    "pair_guidance": [
      {
        "a": "ritonavir",
        "b": [
          "clarithromycin"
        ],
        "es": "Revisar aclaramiento de creatinina, dosis, QT y antirretroviral asociado; valorar alternativas con prescriptor.",
        "en": "Review creatinine clearance, dose, QT and associated antiretroviral; discuss alternatives with prescriber.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html"
        ],
        "severity": "MODERATE",
        "regulatory_status": "monitor",
        "alert_priority": "MODERATE",
        "mechanism_es": "Aumento de AUC de claritromicina del 77% documentado con RTV.",
        "mechanism_en": "Clarithromycin AUC increased by 77% with RTV.",
        "consequence_es": "Posible toxicidad por claritromicina, incluido riesgo QT.",
        "consequence_en": "Possible clarithromycin toxicity, including QT risk."
      },
      {
        "a": "cobicistat",
        "b": [
          "clarithromycin"
        ],
        "es": "Revisar aclaramiento de creatinina, dosis, QT y antirretroviral asociado; valorar alternativas con prescriptor.",
        "en": "Review creatinine clearance, dose, QT and associated antiretroviral; discuss alternatives with prescriber.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html"
        ],
        "severity": "MODERATE",
        "regulatory_status": "monitor",
        "alert_priority": "MODERATE",
        "mechanism_es": "Posible aumento de exposición de claritromicina con COBI; interacción prevista.",
        "mechanism_en": "Predicted increase in clarithromycin exposure with COBI.",
        "consequence_es": "Posible toxicidad por claritromicina, incluido riesgo QT.",
        "consequence_en": "Possible clarithromycin toxicity, including QT risk."
      }
    ]
  },
  "DDI030": {
    "severity": "MODERATE",
    "mechanism_es": "Mecanismo específico por pareja; consultar orientación activa.",
    "mechanism_en": "Pair-specific mechanism; see active guidance.",
    "consequence_es": "Riesgo potencial dependiente de la pareja y el contexto.",
    "consequence_en": "Potential risk depends on pair and context.",
    "management_es": "Verificar exposición y contexto con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
    "management_en": "Verify exposure and context with the prescribing team; do not automatically adjust or substitute.",
    "cascade_relevance_es": "Señal de revisión farmacoterapéutica: no demuestra causalidad, fracaso terapéutico ni cascada.",
    "cascade_relevance_en": "Pharmacotherapy review signal: does not establish causality, treatment failure or a prescribing cascade.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/92",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
      "https://cima.aemps.es/cima/dochtml/ft/06380002/FT_06380002.html",
      "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html"
    ],
    "pair_guidance": [
      {
        "a": "ritonavir",
        "b": [
          "amlodipine",
          "felodipine",
          "nifedipine"
        ],
        "es": "Confirmar vía y pauta; revisar tensión arterial, edema y tolerabilidad.",
        "en": "Verify route and regimen; review blood pressure, edema and tolerability.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/06380002/FT_06380002.html"
        ],
        "severity": "MODERATE",
        "regulatory_status": "monitor",
        "alert_priority": "MODERATE",
        "mechanism_es": "Inhibición de CYP3A: posible aumento de exposición al antagonista del calcio.",
        "mechanism_en": "CYP3A inhibition may increase calcium-channel blocker exposure.",
        "consequence_es": "Hipotensión, edema o mareos.",
        "consequence_en": "Hypotension, edema or dizziness."
      },
      {
        "a": "cobicistat",
        "b": [
          "amlodipine",
          "felodipine",
          "nifedipine"
        ],
        "es": "Confirmar vía y pauta; revisar tensión arterial, edema y tolerabilidad.",
        "en": "Verify route and regimen; review blood pressure, edema and tolerability.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://cima.aemps.es/cima/dochtml/ft/06380002/FT_06380002.html"
        ],
        "severity": "MODERATE",
        "regulatory_status": "monitor",
        "alert_priority": "MODERATE",
        "mechanism_es": "Inhibición de CYP3A: posible aumento de exposición al antagonista del calcio.",
        "mechanism_en": "CYP3A inhibition may increase calcium-channel blocker exposure.",
        "consequence_es": "Hipotensión, edema o mareos.",
        "consequence_en": "Hypotension, edema or dizziness."
      }
    ]
  },
  "DDI033": {
    "severity": "MODERATE",
    "mechanism_es": "Mecanismo específico por pareja; consultar orientación activa.",
    "mechanism_en": "Pair-specific mechanism; see active guidance.",
    "consequence_es": "Riesgo potencial dependiente de la pareja y el contexto.",
    "consequence_en": "Potential risk depends on pair and context.",
    "management_es": "Verificar exposición y contexto con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
    "management_en": "Verify exposure and context with the prescribing team; do not automatically adjust or substitute.",
    "cascade_relevance_es": "Señal de revisión farmacoterapéutica: no demuestra causalidad, fracaso terapéutico ni cascada.",
    "cascade_relevance_en": "Pharmacotherapy review signal: does not establish causality, treatment failure or a prescribing cascade.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/92",
    "review_sources": [
      "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf"
    ],
    "pair_guidance": [
      {
        "a": "lopinavir",
        "b": [
          "lamotrigine"
        ],
        "es": "Revisar niveles y respuesta clínica antes y durante cambios de pauta (ficha Kaletra: dos semanas tras inicio o retirada); no ajustar automáticamente.",
        "en": "Review levels and clinical response before and during regimen changes (Kaletra labeling: two weeks after initiation or withdrawal); do not automatically adjust.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf"
        ],
        "severity": "MODERATE",
        "regulatory_status": "monitor",
        "alert_priority": "MODERATE",
        "mechanism_es": "LPV/r induce glucuronidación de lamotrigina; AUC disminuye aproximadamente 50%.",
        "mechanism_en": "LPV/r induces lamotrigine glucuronidation; AUC decreases approximately 50%.",
        "consequence_es": "Posible pérdida de eficacia al iniciar LPV/r; exposición puede aumentar tras retirarlo.",
        "consequence_en": "Possible reduced efficacy at LPV/r initiation; exposure may increase after withdrawal."
      }
    ],
    "drug_a_class": "Boosted protease inhibitor (UGT induction)"
  },
  "DDI036": {
    "severity": "CONTRAINDICATED",
    "mechanism_es": "Mecanismo específico por pareja; consultar orientación activa.",
    "mechanism_en": "Pair-specific mechanism; see active guidance.",
    "consequence_es": "Riesgo potencial dependiente de la pareja y el contexto.",
    "consequence_en": "Potential risk depends on pair and context.",
    "management_es": "Verificar exposición y contexto con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
    "management_en": "Verify exposure and context with the prescribing team; do not automatically adjust or substitute.",
    "cascade_relevance_es": "Señal de revisión farmacoterapéutica: no demuestra causalidad, fracaso terapéutico ni cascada.",
    "cascade_relevance_en": "Pharmacotherapy review signal: does not establish causality, treatment failure or a prescribing cascade.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/92",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/06380002/FT_06380002.html",
      "https://www.ema.europa.eu/en/documents/product-information/reyataz-epar-product-information_en.pdf",
      "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
      "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
      "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
      "https://cima.aemps.es/cima/dochtml/ft/113892003/FT_113892003.html",
      "https://clinicalinfo.hiv.gov/sites/clinicalinfo/files/guidelines/archive/adult-adolescent-arv-drug-drug-interactions-2024-09-12.pdf#page=87",
      "https://cima.aemps.es/cima/dochtml/ft/07436001/FT_07436001.html",
      "https://cima.aemps.es/cima/dochtml/ft/107436006/FT_107436006.html",
      "https://cima.aemps.es/cima/dochtml/ft/1181289001/FT_1181289001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1151061001/FT_1151061001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1201481001/FT_1201481001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1201481003/FT_1201481003.html",
      "https://cima.aemps.es/cima/dochtml/ft/1201482002/FT_1201482002.html",
      "https://cima.aemps.es/cima/dochtml/ft/79191/FichaTecnica_79191.html",
      "https://cima.aemps.es/cima/dochtml/ft/11736001/FT_11736001.html",
      "https://cima.aemps.es/cima/dochtml/ft/97055006/FT_97055006.html",
      "https://cima.aemps.es/cima/dochtml/ft/1181332001/FT_1181332001.html",
      "https://cima.aemps.es/cima/pdfs/es/ft/08468002/08468002_ft.pdf#page=7"
    ],
    "pair_guidance": [
      {
        "a": "darunavir",
        "b": [
          "hypericum"
        ],
        "es": "Contraindicación según ficha del producto. Verificar régimen completo y persistencia de inducción tras retirada; no suspender TAR automáticamente.",
        "en": "Contraindicated per product information. Verify full regimen and persistent induction after withdrawal; do not automatically stop ART.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/06380002/FT_06380002.html"
        ],
        "severity": "CONTRAINDICATED",
        "regulatory_status": "contraindicated",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Inducción puede reducir exposición al antirretroviral.",
        "mechanism_en": "Induction may reduce antiretroviral exposure.",
        "consequence_es": "Riesgo de fracaso virológico y resistencias.",
        "consequence_en": "Virological failure and resistance risk."
      },
      {
        "a": "atazanavir",
        "b": [
          "hypericum"
        ],
        "es": "Contraindicación según ficha del producto. Verificar régimen completo y persistencia de inducción tras retirada; no suspender TAR automáticamente.",
        "en": "Contraindicated per product information. Verify full regimen and persistent induction after withdrawal; do not automatically stop ART.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/reyataz-epar-product-information_en.pdf"
        ],
        "severity": "CONTRAINDICATED",
        "regulatory_status": "contraindicated",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Inducción puede reducir exposición al antirretroviral.",
        "mechanism_en": "Induction may reduce antiretroviral exposure.",
        "consequence_es": "Riesgo de fracaso virológico y resistencias.",
        "consequence_en": "Virological failure and resistance risk."
      },
      {
        "a": "lopinavir",
        "b": [
          "hypericum"
        ],
        "es": "Contraindicación según ficha del producto. Verificar régimen completo y persistencia de inducción tras retirada; no suspender TAR automáticamente.",
        "en": "Contraindicated per product information. Verify full regimen and persistent induction after withdrawal; do not automatically stop ART.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf"
        ],
        "severity": "CONTRAINDICATED",
        "regulatory_status": "contraindicated",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Inducción puede reducir exposición al antirretroviral.",
        "mechanism_en": "Induction may reduce antiretroviral exposure.",
        "consequence_es": "Riesgo de fracaso virológico y resistencias.",
        "consequence_en": "Virological failure and resistance risk."
      },
      {
        "a": "ritonavir",
        "b": [
          "hypericum"
        ],
        "es": "Contraindicación según ficha del producto. Verificar régimen completo y persistencia de inducción tras retirada; no suspender TAR automáticamente.",
        "en": "Contraindicated per product information. Verify full regimen and persistent induction after withdrawal; do not automatically stop ART.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html"
        ],
        "severity": "CONTRAINDICATED",
        "regulatory_status": "contraindicated",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Inducción puede reducir exposición al antirretroviral.",
        "mechanism_en": "Induction may reduce antiretroviral exposure.",
        "consequence_es": "Riesgo de fracaso virológico y resistencias.",
        "consequence_en": "Virological failure and resistance risk."
      },
      {
        "a": "cobicistat",
        "b": [
          "hypericum"
        ],
        "es": "Contraindicación según ficha del producto. Verificar régimen completo y persistencia de inducción tras retirada; no suspender TAR automáticamente.",
        "en": "Contraindicated per product information. Verify full regimen and persistent induction after withdrawal; do not automatically stop ART.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html"
        ],
        "severity": "CONTRAINDICATED",
        "regulatory_status": "contraindicated",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Inducción puede reducir exposición al antirretroviral.",
        "mechanism_en": "Induction may reduce antiretroviral exposure.",
        "consequence_es": "Riesgo de fracaso virológico y resistencias.",
        "consequence_en": "Virological failure and resistance risk."
      },
      {
        "a": "dolutegravir",
        "b": [
          "hypericum"
        ],
        "es": "Tivicay contempla ajuste de pauta según contexto y resistencias; NIH aconseja evitar. Verificar régimen y revisar con especialista, sin ajuste automático.",
        "en": "Tivicay labeling allows regimen adjustment depending on context and resistance; NIH advises avoidance. Verify regimen and review with specialist; do not automatically adjust.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/113892003/FT_113892003.html",
          "https://clinicalinfo.hiv.gov/sites/clinicalinfo/files/guidelines/archive/adult-adolescent-arv-drug-drug-interactions-2024-09-12.pdf#page=87"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Inducción de UGT1A1/CYP3A puede reducir exposición.",
        "mechanism_en": "UGT1A1/CYP3A induction may reduce exposure.",
        "consequence_es": "Riesgo de pérdida de eficacia; no CI universal.",
        "consequence_en": "Risk of reduced efficacy; not universally contraindicated."
      },
      {
        "a": "raltegravir",
        "b": [
          "hypericum"
        ],
        "es": "Las fichas Isentress 400 y 600 mg permiten dosis habitual con hipérico; no es contraindicación. Revisar resto del régimen y confirmar producto. Alerta contextual conservada provisionalmente.",
        "en": "Isentress 400 and 600 mg labeling allows usual dosing with St John’s wort; not contraindicated. Review remaining regimen and verify product. Contextual alert provisionally retained.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/07436001/FT_07436001.html",
          "https://cima.aemps.es/cima/dochtml/ft/107436006/FT_107436006.html"
        ],
        "severity": "MODERATE",
        "regulatory_status": "monitor",
        "alert_priority": "MODERATE",
        "mechanism_es": "No se ha establecido reducción clínicamente relevante de raltegravir en estas fichas.",
        "mechanism_en": "Clinically relevant raltegravir reduction is not established by these labels.",
        "consequence_es": "Revisión contextual; no inferir fracaso ni seguridad del régimen completo.",
        "consequence_en": "Contextual review; do not infer failure or safety of the full regimen."
      },
      {
        "a": "bictegravir",
        "b": [
          "hypericum"
        ],
        "es": "Contraindicación según ficha del producto. Verificar régimen completo y persistencia de inducción tras retirada; no suspender TAR automáticamente.",
        "en": "Contraindicated per product information. Verify full regimen and persistent induction after withdrawal; do not automatically stop ART.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/1181289001/FT_1181289001.html"
        ],
        "severity": "CONTRAINDICATED",
        "regulatory_status": "contraindicated",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Inducción puede reducir exposición al antirretroviral.",
        "mechanism_en": "Induction may reduce antiretroviral exposure.",
        "consequence_es": "Riesgo de fracaso virológico y resistencias.",
        "consequence_en": "Virological failure and resistance risk."
      },
      {
        "a": "elvitegravir",
        "b": [
          "hypericum"
        ],
        "es": "Contraindicación según ficha del producto. Verificar régimen completo y persistencia de inducción tras retirada; no suspender TAR automáticamente.",
        "en": "Contraindicated per product information. Verify full regimen and persistent induction after withdrawal; do not automatically stop ART.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/1151061001/FT_1151061001.html"
        ],
        "severity": "CONTRAINDICATED",
        "regulatory_status": "contraindicated",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Inducción puede reducir exposición al antirretroviral.",
        "mechanism_en": "Induction may reduce antiretroviral exposure.",
        "consequence_es": "Riesgo de fracaso virológico y resistencias.",
        "consequence_en": "Virological failure and resistance risk."
      },
      {
        "a": "cabotegravir",
        "b": [
          "hypericum"
        ],
        "es": "NIH aconseja no coadministrar CAB e hipérico; no atribuir contraindicación formal AEMPS a CAB aislado. Si RPV activa, su pareja sí es CI. Verificar producto e indicación.",
        "en": "NIH advises against CAB with St John’s wort; do not attribute an AEMPS formal contraindication to CAB alone. If RPV is active its pair is contraindicated. Verify product and indication.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/1201481001/FT_1201481001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1201481003/FT_1201481003.html",
          "https://clinicalinfo.hiv.gov/sites/clinicalinfo/files/guidelines/archive/adult-adolescent-arv-drug-drug-interactions-2024-09-12.pdf#page=87",
          "https://cima.aemps.es/cima/dochtml/ft/1201482002/FT_1201482002.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "not_recommended",
        "alert_priority": "MAJOR",
        "mechanism_es": "Posible inducción y reducción de exposición a CAB.",
        "mechanism_en": "Possible induction and reduced CAB exposure.",
        "consequence_es": "Posible pérdida de eficacia.",
        "consequence_en": "Possible reduced efficacy."
      },
      {
        "a": "efavirenz",
        "b": [
          "hypericum"
        ],
        "es": "Contraindicación según ficha del producto. Verificar régimen completo y persistencia de inducción tras retirada; no suspender TAR automáticamente.",
        "en": "Contraindicated per product information. Verify full regimen and persistent induction after withdrawal; do not automatically stop ART.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/79191/FichaTecnica_79191.html"
        ],
        "severity": "CONTRAINDICATED",
        "regulatory_status": "contraindicated",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Inducción puede reducir exposición al antirretroviral.",
        "mechanism_en": "Induction may reduce antiretroviral exposure.",
        "consequence_es": "Riesgo de fracaso virológico y resistencias.",
        "consequence_en": "Virological failure and resistance risk."
      },
      {
        "a": "rilpivirine",
        "b": [
          "hypericum"
        ],
        "es": "Contraindicación según ficha del producto. Verificar régimen completo y persistencia de inducción tras retirada; no suspender TAR automáticamente.",
        "en": "Contraindicated per product information. Verify full regimen and persistent induction after withdrawal; do not automatically stop ART.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/11736001/FT_11736001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1201482002/FT_1201482002.html"
        ],
        "severity": "CONTRAINDICATED",
        "regulatory_status": "contraindicated",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Inducción puede reducir exposición al antirretroviral.",
        "mechanism_en": "Induction may reduce antiretroviral exposure.",
        "consequence_es": "Riesgo de fracaso virológico y resistencias.",
        "consequence_en": "Virological failure and resistance risk."
      },
      {
        "a": "nevirapine",
        "b": [
          "hypericum"
        ],
        "es": "Contraindicación según ficha del producto. Verificar régimen completo y persistencia de inducción tras retirada; no suspender TAR automáticamente.",
        "en": "Contraindicated per product information. Verify full regimen and persistent induction after withdrawal; do not automatically stop ART.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/97055006/FT_97055006.html"
        ],
        "severity": "CONTRAINDICATED",
        "regulatory_status": "contraindicated",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Inducción puede reducir exposición al antirretroviral.",
        "mechanism_en": "Induction may reduce antiretroviral exposure.",
        "consequence_es": "Riesgo de fracaso virológico y resistencias.",
        "consequence_en": "Virological failure and resistance risk."
      },
      {
        "a": "doravirine",
        "b": [
          "hypericum"
        ],
        "es": "Contraindicación según ficha del producto. Verificar régimen completo y persistencia de inducción tras retirada; no suspender TAR automáticamente.",
        "en": "Contraindicated per product information. Verify full regimen and persistent induction after withdrawal; do not automatically stop ART.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/1181332001/FT_1181332001.html"
        ],
        "severity": "CONTRAINDICATED",
        "regulatory_status": "contraindicated",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Inducción puede reducir exposición al antirretroviral.",
        "mechanism_en": "Induction may reduce antiretroviral exposure.",
        "consequence_es": "Riesgo de fracaso virológico y resistencias.",
        "consequence_en": "Virological failure and resistance risk."
      },
      {
        "a": "etravirine",
        "b": [
          "hypericum"
        ],
        "es": "Evidencia específica pendiente de adjudicación; revisión prioritaria, no asumir contraindicación formal ni ausencia de riesgo.",
        "en": "Specific evidence pending adjudication; priority review, do not assume formal contraindication or absence of risk.",
        "sources": [
          "https://cima.aemps.es/cima/pdfs/es/ft/08468002/08468002_ft.pdf#page=7",
          "https://clinicalinfo.hiv.gov/sites/clinicalinfo/files/guidelines/archive/adult-adolescent-arv-drug-drug-interactions-2024-09-12.pdf#page=87"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Inducción metabólica plausible; magnitud incierta.",
        "mechanism_en": "Plausible metabolic induction; magnitude uncertain.",
        "consequence_es": "Posible pérdida de eficacia.",
        "consequence_en": "Possible reduced efficacy."
      }
    ],
    "drug_a": "Selected antiretrovirals (pair-specific; verify full regimen)"
  },
  "DDI038": {
    "severity": "MAJOR",
    "mechanism_es": "Mecanismo específico por pareja; consultar orientación activa.",
    "mechanism_en": "Pair-specific mechanism; see active guidance.",
    "consequence_es": "Riesgo potencial dependiente de la pareja y el contexto.",
    "consequence_en": "Potential risk depends on pair and context.",
    "management_es": "Verificar exposición y contexto con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
    "management_en": "Verify exposure and context with the prescribing team; do not automatically adjust or substitute.",
    "cascade_relevance_es": "Señal de revisión farmacoterapéutica: no demuestra causalidad, fracaso terapéutico ni cascada.",
    "cascade_relevance_en": "Pharmacotherapy review signal: does not establish causality, treatment failure or a prescribing cascade.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/92",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/03267006/FT_03267006.html"
    ],
    "pair_guidance": [
      {
        "a": "atazanavir",
        "b": [
          "irinotecan"
        ],
        "es": "Revisión prioritaria conjunta VIH-oncología y vigilancia estrecha si se coadministra según Reyataz; confirmar formulación y ficha del irinotecán.",
        "en": "Priority joint HIV-oncology review and close monitoring if coadministered per Reyataz; verify irinotecan formulation and labeling.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/03267006/FT_03267006.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Inhibición UGT puede reducir metabolismo del SN-38.",
        "mechanism_en": "UGT inhibition may reduce SN-38 metabolism.",
        "consequence_es": "Posible incremento de toxicidad hematológica y gastrointestinal.",
        "consequence_en": "Possible increased hematologic and gastrointestinal toxicity."
      }
    ]
  },
  "DDI042": {
    "severity": "MAJOR",
    "mechanism_es": "Mecanismo específico por pareja; consultar orientación activa.",
    "mechanism_en": "Pair-specific mechanism; see active guidance.",
    "consequence_es": "Riesgo potencial dependiente de la pareja y el contexto.",
    "consequence_en": "Potential risk depends on pair and context.",
    "management_es": "Verificar exposición y contexto con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
    "management_en": "Verify exposure and context with the prescribing team; do not automatically adjust or substitute.",
    "cascade_relevance_es": "Señal de revisión farmacoterapéutica: no demuestra causalidad, fracaso terapéutico ni cascada.",
    "cascade_relevance_en": "Pharmacotherapy review signal: does not establish causality, treatment failure or a prescribing cascade.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/92",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
      "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
      "https://www.ema.europa.eu/en/documents/product-information/ketoconazole-esteve-epar-product-information_en.pdf",
      "https://cima.aemps.es/cima/dochtml/ft/113835027/FT_113835027.html",
      "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html"
    ],
    "pair_guidance": [
      {
        "a": "ritonavir",
        "b": [
          "itraconazole"
        ],
        "es": "Confirmar vía, dosis, indicación y ficha del producto exacto; revisar restricciones de dosis de azol sistémico. No asumir contraindicación universal ni sustituir automáticamente.",
        "en": "Verify route, dose, indication and exact product information; review systemic azole dose restrictions. Do not assume universal contraindication or automatically switch.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Inhibición CYP3A puede aumentar exposición al azol.",
        "mechanism_en": "CYP3A inhibition may increase azole exposure.",
        "consequence_es": "Posible toxicidad, especialmente si exposición sistémica elevada.",
        "consequence_en": "Possible toxicity, especially with high systemic exposure."
      },
      {
        "a": "ritonavir",
        "b": [
          "ketoconazole"
        ],
        "es": "Confirmar vía, dosis, indicación y ficha del producto exacto; revisar restricciones de dosis de azol sistémico. No asumir contraindicación universal ni sustituir automáticamente.",
        "en": "Verify route, dose, indication and exact product information; review systemic azole dose restrictions. Do not assume universal contraindication or automatically switch.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/documents/product-information/ketoconazole-esteve-epar-product-information_en.pdf"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Inhibición CYP3A puede aumentar exposición al azol.",
        "mechanism_en": "CYP3A inhibition may increase azole exposure.",
        "consequence_es": "Posible toxicidad, especialmente si exposición sistémica elevada.",
        "consequence_en": "Possible toxicity, especially with high systemic exposure."
      },
      {
        "a": "ritonavir",
        "b": [
          "voriconazole"
        ],
        "es": "Evitar con RTV potenciador salvo evaluación especializada beneficio/riesgo; dosis altas de RTV contraindicadas según Norvir. Verificar dosis, no inferirla.",
        "en": "Avoid with booster-dose RTV unless specialist benefit-risk assessment justifies it; high-dose RTV is contraindicated per Norvir. Verify dose; do not infer it.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
          "https://cima.aemps.es/cima/dochtml/ft/113835027/FT_113835027.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Con RTV disminuye exposición a voriconazol.",
        "mechanism_en": "RTV decreases voriconazole exposure.",
        "consequence_es": "Riesgo de pérdida de eficacia antifúngica.",
        "consequence_en": "Risk of reduced antifungal efficacy."
      },
      {
        "a": "cobicistat",
        "b": [
          "itraconazole"
        ],
        "es": "Confirmar vía, dosis, indicación y ficha del producto exacto; revisar restricciones de dosis de azol sistémico. No asumir contraindicación universal ni sustituir automáticamente.",
        "en": "Verify route, dose, indication and exact product information; review systemic azole dose restrictions. Do not assume universal contraindication or automatically switch.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Inhibición CYP3A puede aumentar exposición al azol.",
        "mechanism_en": "CYP3A inhibition may increase azole exposure.",
        "consequence_es": "Posible toxicidad, especialmente si exposición sistémica elevada.",
        "consequence_en": "Possible toxicity, especially with high systemic exposure."
      },
      {
        "a": "cobicistat",
        "b": [
          "ketoconazole"
        ],
        "es": "Confirmar vía, dosis, indicación y ficha del producto exacto; revisar restricciones de dosis de azol sistémico. No asumir contraindicación universal ni sustituir automáticamente.",
        "en": "Verify route, dose, indication and exact product information; review systemic azole dose restrictions. Do not assume universal contraindication or automatically switch.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/documents/product-information/ketoconazole-esteve-epar-product-information_en.pdf"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Inhibición CYP3A puede aumentar exposición al azol.",
        "mechanism_en": "CYP3A inhibition may increase azole exposure.",
        "consequence_es": "Posible toxicidad, especialmente si exposición sistémica elevada.",
        "consequence_en": "Possible toxicity, especially with high systemic exposure."
      },
      {
        "a": "cobicistat",
        "b": [
          "voriconazole"
        ],
        "es": "Evitar salvo beneficio/riesgo justificado por especialista; revisar exposición y pauta.",
        "en": "Avoid unless specialist benefit-risk assessment justifies use; review exposure and regimen.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "not_recommended",
        "alert_priority": "MAJOR",
        "mechanism_es": "Efecto impredecible sobre concentración de voriconazol con COBI.",
        "mechanism_en": "Unpredictable effect on voriconazole concentration with COBI.",
        "consequence_es": "Riesgo de toxicidad o pérdida de eficacia.",
        "consequence_en": "Risk of toxicity or reduced efficacy."
      }
    ],
    "drug_b_class": "Azole antifungal (pair-specific PK effects)"
  },
  "DDI047": {
    "severity": "CONTRAINDICATED",
    "mechanism_es": "Mecanismo específico por pareja; consultar orientación activa.",
    "mechanism_en": "Pair-specific mechanism; see active guidance.",
    "consequence_es": "Riesgo potencial dependiente de la pareja y el contexto.",
    "consequence_en": "Potential risk depends on pair and context.",
    "management_es": "Verificar exposición y contexto con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
    "management_en": "Verify exposure and context with the prescribing team; do not automatically adjust or substitute.",
    "cascade_relevance_es": "Señal de revisión farmacoterapéutica: no demuestra causalidad, fracaso terapéutico ni cascada.",
    "cascade_relevance_en": "Pharmacotherapy review signal: does not establish causality, treatment failure or a prescribing cascade.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/92",
    "review_sources": [
      "https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/204790s033lbl.pdf",
      "https://cima.aemps.es/cima/dochtml/ft/113892003/FT_113892003.html"
    ],
    "pair_guidance": [
      {
        "a": "dolutegravir",
        "b": [
          "dofetilide"
        ],
        "es": "Contraindicación según ficha FDA; verificar disponibilidad y ficha local, revisar prioritariamente con prescriptor.",
        "en": "Contraindicated per FDA labeling; verify local availability and labeling, prioritize review with prescriber.",
        "sources": [
          "https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/204790s033lbl.pdf",
          "https://cima.aemps.es/cima/dochtml/ft/113892003/FT_113892003.html"
        ],
        "severity": "CONTRAINDICATED",
        "regulatory_status": "contraindicated",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Inhibición del transporte renal por DTG puede aumentar exposición a dofetilida.",
        "mechanism_en": "Renal transporter inhibition by DTG may increase dofetilide exposure.",
        "consequence_es": "Riesgo de arritmia grave.",
        "consequence_en": "Risk of severe arrhythmia."
      }
    ]
  },
  "DDI009": {
    "severity": "MAJOR",
    "mechanism_es": "Mecanismo específico por pareja; consultar orientación activa.",
    "mechanism_en": "Pair-specific mechanism; see active guidance.",
    "consequence_es": "Riesgo potencial dependiente de la pareja y el contexto.",
    "consequence_en": "Potential risk depends on pair and context.",
    "management_es": "Verificar exposición y contexto con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
    "management_en": "Verify exposure and context with the prescribing team; do not automatically adjust or substitute.",
    "cascade_relevance_es": "Señal de revisión farmacoterapéutica: no demuestra causalidad, fracaso terapéutico ni cascada.",
    "cascade_relevance_en": "Pharmacotherapy review signal: does not establish causality, treatment failure or a prescribing cascade.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/93",
    "review_sources": [
      "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
      "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
      "https://cima.aemps.es/cima/dochtml/ft/75639/FichaTecnica_75639.html",
      "https://cima.aemps.es/cima/dochtml/ft/39690/FT_39690.html",
      "https://cima.aemps.es/cima/dochtml/ft/65616/FichaTecnica_65616.html",
      "https://cima.aemps.es/cima/dochtml/ft/74700/FT_74700.html",
      "https://cima.aemps.es/cima/dochtml/ft/78683/FT_78683.html",
      "https://cima.aemps.es/cima/dochtml/ft/67554/FichaTecnica_67554.html",
      "https://cima.aemps.es/cima/pdfs/es/ft/67741/67741_ft.pdf#page=11",
      "https://cima.aemps.es/cima/dochtml/ft/63159/FT_63159.html",
      "https://cima.aemps.es/cima/dochtml/ft/68049/FichaTecnica_68049.html",
      "https://cima.aemps.es/cima/pdfs/es/ft/77459/FT_77459.pdf#page=9",
      "https://www.ema.europa.eu/en/documents/product-information/ketoconazole-esteve-epar-product-information_en.pdf#page=12",
      "https://cima.aemps.es/cima/dochtml/ft/81100/FT_81100.html",
      "https://cima.aemps.es/cima/pdfs/es/ft/84701/84701_ft.pdf#page=11",
      "https://cima.aemps.es/cima/dochtml/ft/58343/FichaTecnica_58343.html",
      "https://cima.aemps.es/cima/dochtml/ft/68835/FT_68835.html",
      "https://cima.aemps.es/cima/dochtml/ft/66583/FT_66583.html",
      "https://cima.aemps.es/cima/dochtml/ft/79981/FT_79981.html",
      "https://cima.aemps.es/cima/pdfs/es/ft/78167/78167_ft.pdf#page=3",
      "https://cima.aemps.es/cima/pdfs/es/ft/23661/FichaTecnica_23661.html.pdf#page=4",
      "https://cima.aemps.es/cima/dochtml/ft/82058/FT_82058.html",
      "https://cima.aemps.es/cima/dochtml/ft/1241795003/FT_1241795003.html",
      "https://cima.aemps.es/cima/dochtml/ft/88020/FT_88020.html",
      "https://cima.aemps.es/cima/pdfs/es/ft/55013/FT_55013.pdf#page=7",
      "https://cima.aemps.es/cima/pdfs/es/ft/48463/FT_48463.html.pdf#page=6",
      "https://cima.aemps.es/cima/pdfs/es/ft/31004/FT_31004.pdf#page=4",
      "https://cima.aemps.es/cima/pdfs/es/ft/44656/FT_44656.html.pdf#page=4",
      "https://cima.aemps.es/cima/pdfs/es/ft/75814/75814_ft.pdf#page=7",
      "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf"
    ],
    "pair_guidance": [
      {
        "a": "saquinavir",
        "b": [
          "clarithromycin"
        ],
        "es": "Última ficha histórica Invirase/r: CI con fármacos que prolonguen QT/PR; autorización retirada en UE en 2023. Confirmar régimen activo y fármaco. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Historical Invirase/r labeling: contraindicated with QT/PR prolonging drugs; EU authorization withdrawn in 2023. Verify current regimen and medicine. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://cima.aemps.es/cima/dochtml/ft/75639/FichaTecnica_75639.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "saquinavir",
        "b": [
          "erythromycin"
        ],
        "es": "Última ficha histórica Invirase/r: CI con fármacos que prolonguen QT/PR; autorización retirada en UE en 2023. Confirmar régimen activo y fármaco. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Historical Invirase/r labeling: contraindicated with QT/PR prolonging drugs; EU authorization withdrawn in 2023. Verify current regimen and medicine. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://cima.aemps.es/cima/dochtml/ft/39690/FT_39690.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "saquinavir",
        "b": [
          "azithromycin"
        ],
        "es": "Última ficha histórica Invirase/r: CI con fármacos que prolonguen QT/PR; autorización retirada en UE en 2023. Confirmar régimen activo y fármaco. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Historical Invirase/r labeling: contraindicated with QT/PR prolonging drugs; EU authorization withdrawn in 2023. Verify current regimen and medicine. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://cima.aemps.es/cima/dochtml/ft/65616/FichaTecnica_65616.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "saquinavir",
        "b": [
          "levofloxacin"
        ],
        "es": "Última ficha histórica Invirase/r: CI con fármacos que prolonguen QT/PR; autorización retirada en UE en 2023. Confirmar régimen activo y fármaco. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Historical Invirase/r labeling: contraindicated with QT/PR prolonging drugs; EU authorization withdrawn in 2023. Verify current regimen and medicine. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://cima.aemps.es/cima/dochtml/ft/74700/FT_74700.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "saquinavir",
        "b": [
          "moxifloxacin"
        ],
        "es": "Última ficha histórica Invirase/r: CI con fármacos que prolonguen QT/PR; autorización retirada en UE en 2023. Confirmar régimen activo y fármaco. Revisar restricciones de ficha del concomitante con otros prolongadores; prioridad máxima. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Historical Invirase/r labeling: contraindicated with QT/PR prolonging drugs; EU authorization withdrawn in 2023. Verify current regimen and medicine. Review concomitant product restrictions with other QT-prolonging medicines; maximum priority. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://cima.aemps.es/cima/dochtml/ft/78683/FT_78683.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "saquinavir",
        "b": [
          "ciprofloxacin"
        ],
        "es": "Última ficha histórica Invirase/r: CI con fármacos que prolonguen QT/PR; autorización retirada en UE en 2023. Confirmar régimen activo y fármaco. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Historical Invirase/r labeling: contraindicated with QT/PR prolonging drugs; EU authorization withdrawn in 2023. Verify current regimen and medicine. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://cima.aemps.es/cima/dochtml/ft/67554/FichaTecnica_67554.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "saquinavir",
        "b": [
          "ofloxacin"
        ],
        "es": "Última ficha histórica Invirase/r: CI con fármacos que prolonguen QT/PR; autorización retirada en UE en 2023. Confirmar régimen activo y fármaco. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Historical Invirase/r labeling: contraindicated with QT/PR prolonging drugs; EU authorization withdrawn in 2023. Verify current regimen and medicine. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://cima.aemps.es/cima/pdfs/es/ft/67741/67741_ft.pdf#page=11"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "saquinavir",
        "b": [
          "norfloxacin"
        ],
        "es": "Última ficha histórica Invirase/r: CI con fármacos que prolonguen QT/PR; autorización retirada en UE en 2023. Confirmar régimen activo y fármaco. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Historical Invirase/r labeling: contraindicated with QT/PR prolonging drugs; EU authorization withdrawn in 2023. Verify current regimen and medicine. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://cima.aemps.es/cima/dochtml/ft/63159/FT_63159.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "saquinavir",
        "b": [
          "fluconazole"
        ],
        "es": "Última ficha histórica Invirase/r: CI con fármacos que prolonguen QT/PR; autorización retirada en UE en 2023. Confirmar régimen activo y fármaco. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Historical Invirase/r labeling: contraindicated with QT/PR prolonging drugs; EU authorization withdrawn in 2023. Verify current regimen and medicine. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://cima.aemps.es/cima/dochtml/ft/68049/FichaTecnica_68049.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "saquinavir",
        "b": [
          "itraconazole"
        ],
        "es": "Invirase retirado en UE en 2023; verificar exposición activa y riesgo específico, sin inferir CI por clase. Priorizar revisión PK, no afirmar prolongación QT aditiva demostrada. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Invirase EU authorization withdrawn in 2023; verify current exposure and specific risk, without assuming class-wide contraindication. Prioritize PK review; do not assert established additive QT prolongation. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://cima.aemps.es/cima/pdfs/es/ft/77459/FT_77459.pdf#page=9"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Posible interacción farmacocinética; QT directo aditivo no demostrado de forma equivalente.",
        "mechanism_en": "Potential pharmacokinetic interaction; direct additive QT effect not equivalently established.",
        "consequence_es": "Posible cambio de exposición; riesgo clínico dependiente del contexto.",
        "consequence_en": "Possible altered exposure; clinical risk is context-dependent."
      },
      {
        "a": "saquinavir",
        "b": [
          "ketoconazole"
        ],
        "es": "Última ficha histórica Invirase/r: CI con fármacos que prolonguen QT/PR; autorización retirada en UE en 2023. Confirmar régimen activo y fármaco. Ketoconazol sistémico con SQV/r tiene CI específica; tópico no equivale a sistémico. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Historical Invirase/r labeling: contraindicated with QT/PR prolonging drugs; EU authorization withdrawn in 2023. Verify current regimen and medicine. Systemic ketoconazole with SQV/r is specifically contraindicated; topical is not equivalent to systemic. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://www.ema.europa.eu/en/documents/product-information/ketoconazole-esteve-epar-product-information_en.pdf#page=12"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "saquinavir",
        "b": [
          "voriconazole"
        ],
        "es": "Última ficha histórica Invirase/r: CI con fármacos que prolonguen QT/PR; autorización retirada en UE en 2023. Confirmar régimen activo y fármaco. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Historical Invirase/r labeling: contraindicated with QT/PR prolonging drugs; EU authorization withdrawn in 2023. Verify current regimen and medicine. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://cima.aemps.es/cima/dochtml/ft/81100/FT_81100.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "saquinavir",
        "b": [
          "posaconazole"
        ],
        "es": "Última ficha histórica Invirase/r: CI con fármacos que prolonguen QT/PR; autorización retirada en UE en 2023. Confirmar régimen activo y fármaco. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Historical Invirase/r labeling: contraindicated with QT/PR prolonging drugs; EU authorization withdrawn in 2023. Verify current regimen and medicine. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://cima.aemps.es/cima/pdfs/es/ft/84701/84701_ft.pdf#page=11"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "saquinavir",
        "b": [
          "haloperidol"
        ],
        "es": "Última ficha histórica Invirase/r: CI con fármacos que prolonguen QT/PR; autorización retirada en UE en 2023. Confirmar régimen activo y fármaco. Revisar restricciones de ficha del concomitante con otros prolongadores; prioridad máxima. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Historical Invirase/r labeling: contraindicated with QT/PR prolonging drugs; EU authorization withdrawn in 2023. Verify current regimen and medicine. Review concomitant product restrictions with other QT-prolonging medicines; maximum priority. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://cima.aemps.es/cima/dochtml/ft/58343/FichaTecnica_58343.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "saquinavir",
        "b": [
          "olanzapine"
        ],
        "es": "Última ficha histórica Invirase/r: CI con fármacos que prolonguen QT/PR; autorización retirada en UE en 2023. Confirmar régimen activo y fármaco. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Historical Invirase/r labeling: contraindicated with QT/PR prolonging drugs; EU authorization withdrawn in 2023. Verify current regimen and medicine. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://cima.aemps.es/cima/dochtml/ft/68835/FT_68835.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "saquinavir",
        "b": [
          "risperidone"
        ],
        "es": "Última ficha histórica Invirase/r: CI con fármacos que prolonguen QT/PR; autorización retirada en UE en 2023. Confirmar régimen activo y fármaco. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Historical Invirase/r labeling: contraindicated with QT/PR prolonging drugs; EU authorization withdrawn in 2023. Verify current regimen and medicine. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://cima.aemps.es/cima/dochtml/ft/66583/FT_66583.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "saquinavir",
        "b": [
          "aripiprazole"
        ],
        "es": "Invirase retirado en UE en 2023; verificar exposición activa y riesgo específico, sin inferir CI por clase. Priorizar revisión PK, no afirmar prolongación QT aditiva demostrada. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Invirase EU authorization withdrawn in 2023; verify current exposure and specific risk, without assuming class-wide contraindication. Prioritize PK review; do not assert established additive QT prolongation. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://cima.aemps.es/cima/dochtml/ft/79981/FT_79981.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Posible interacción farmacocinética; QT directo aditivo no demostrado de forma equivalente.",
        "mechanism_en": "Potential pharmacokinetic interaction; direct additive QT effect not equivalently established.",
        "consequence_es": "Posible cambio de exposición; riesgo clínico dependiente del contexto.",
        "consequence_en": "Possible altered exposure; clinical risk is context-dependent."
      },
      {
        "a": "saquinavir",
        "b": [
          "ziprasidone"
        ],
        "es": "Última ficha histórica Invirase/r: CI con fármacos que prolonguen QT/PR; autorización retirada en UE en 2023. Confirmar régimen activo y fármaco. Revisar restricciones de ficha del concomitante con otros prolongadores; prioridad máxima. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Historical Invirase/r labeling: contraindicated with QT/PR prolonging drugs; EU authorization withdrawn in 2023. Verify current regimen and medicine. Review concomitant product restrictions with other QT-prolonging medicines; maximum priority. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://cima.aemps.es/cima/pdfs/es/ft/78167/78167_ft.pdf#page=3"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "saquinavir",
        "b": [
          "chlorpromazine"
        ],
        "es": "Última ficha histórica Invirase/r: CI con fármacos que prolonguen QT/PR; autorización retirada en UE en 2023. Confirmar régimen activo y fármaco. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Historical Invirase/r labeling: contraindicated with QT/PR prolonging drugs; EU authorization withdrawn in 2023. Verify current regimen and medicine. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://cima.aemps.es/cima/pdfs/es/ft/23661/FichaTecnica_23661.html.pdf#page=4"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "saquinavir",
        "b": [
          "amisulpride"
        ],
        "es": "Última ficha histórica Invirase/r: CI con fármacos que prolonguen QT/PR; autorización retirada en UE en 2023. Confirmar régimen activo y fármaco. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Historical Invirase/r labeling: contraindicated with QT/PR prolonging drugs; EU authorization withdrawn in 2023. Verify current regimen and medicine. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://cima.aemps.es/cima/dochtml/ft/82058/FT_82058.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "saquinavir",
        "b": [
          "paliperidone"
        ],
        "es": "Última ficha histórica Invirase/r: CI con fármacos que prolonguen QT/PR; autorización retirada en UE en 2023. Confirmar régimen activo y fármaco. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Historical Invirase/r labeling: contraindicated with QT/PR prolonging drugs; EU authorization withdrawn in 2023. Verify current regimen and medicine. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://cima.aemps.es/cima/dochtml/ft/1241795003/FT_1241795003.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "saquinavir",
        "b": [
          "clozapine"
        ],
        "es": "Última ficha histórica Invirase/r: CI con fármacos que prolonguen QT/PR; autorización retirada en UE en 2023. Confirmar régimen activo y fármaco. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Historical Invirase/r labeling: contraindicated with QT/PR prolonging drugs; EU authorization withdrawn in 2023. Verify current regimen and medicine. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://cima.aemps.es/cima/dochtml/ft/88020/FT_88020.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "saquinavir",
        "b": [
          "amitriptyline"
        ],
        "es": "Última ficha histórica Invirase/r: CI con fármacos que prolonguen QT/PR; autorización retirada en UE en 2023. Confirmar régimen activo y fármaco. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Historical Invirase/r labeling: contraindicated with QT/PR prolonging drugs; EU authorization withdrawn in 2023. Verify current regimen and medicine. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://cima.aemps.es/cima/pdfs/es/ft/55013/FT_55013.pdf#page=7"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "saquinavir",
        "b": [
          "nortriptyline"
        ],
        "es": "Última ficha histórica Invirase/r: CI con fármacos que prolonguen QT/PR; autorización retirada en UE en 2023. Confirmar régimen activo y fármaco. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Historical Invirase/r labeling: contraindicated with QT/PR prolonging drugs; EU authorization withdrawn in 2023. Verify current regimen and medicine. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://cima.aemps.es/cima/pdfs/es/ft/48463/FT_48463.html.pdf#page=6"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "saquinavir",
        "b": [
          "imipramine"
        ],
        "es": "Última ficha histórica Invirase/r: CI con fármacos que prolonguen QT/PR; autorización retirada en UE en 2023. Confirmar régimen activo y fármaco. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Historical Invirase/r labeling: contraindicated with QT/PR prolonging drugs; EU authorization withdrawn in 2023. Verify current regimen and medicine. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://cima.aemps.es/cima/pdfs/es/ft/31004/FT_31004.pdf#page=4"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "saquinavir",
        "b": [
          "clomipramine"
        ],
        "es": "Última ficha histórica Invirase/r: CI con fármacos que prolonguen QT/PR; autorización retirada en UE en 2023. Confirmar régimen activo y fármaco. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Historical Invirase/r labeling: contraindicated with QT/PR prolonging drugs; EU authorization withdrawn in 2023. Verify current regimen and medicine. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://cima.aemps.es/cima/pdfs/es/ft/44656/FT_44656.html.pdf#page=4"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "saquinavir",
        "b": [
          "doxepin"
        ],
        "es": "Última ficha histórica Invirase/r: CI con fármacos que prolonguen QT/PR; autorización retirada en UE en 2023. Confirmar régimen activo y fármaco. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Historical Invirase/r labeling: contraindicated with QT/PR prolonging drugs; EU authorization withdrawn in 2023. Verify current regimen and medicine. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/invirase-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/medicines/human/EPAR/invirase",
          "https://cima.aemps.es/cima/pdfs/es/ft/75814/75814_ft.pdf#page=7"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "lopinavir",
        "b": [
          "clarithromycin"
        ],
        "es": "Kaletra: revisar riesgo QT y farmacocinética específicos, sin extrapolar CI de saquinavir. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Kaletra: review specific QT and pharmacokinetic risk; do not extrapolate saquinavir contraindications. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/dochtml/ft/75639/FichaTecnica_75639.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "lopinavir",
        "b": [
          "erythromycin"
        ],
        "es": "Kaletra: revisar riesgo QT y farmacocinética específicos, sin extrapolar CI de saquinavir. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Kaletra: review specific QT and pharmacokinetic risk; do not extrapolate saquinavir contraindications. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/dochtml/ft/39690/FT_39690.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "lopinavir",
        "b": [
          "azithromycin"
        ],
        "es": "Kaletra: revisar riesgo QT y farmacocinética específicos, sin extrapolar CI de saquinavir. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Kaletra: review specific QT and pharmacokinetic risk; do not extrapolate saquinavir contraindications. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/dochtml/ft/65616/FichaTecnica_65616.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "lopinavir",
        "b": [
          "levofloxacin"
        ],
        "es": "Kaletra: revisar riesgo QT y farmacocinética específicos, sin extrapolar CI de saquinavir. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Kaletra: review specific QT and pharmacokinetic risk; do not extrapolate saquinavir contraindications. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/dochtml/ft/74700/FT_74700.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "lopinavir",
        "b": [
          "moxifloxacin"
        ],
        "es": "Kaletra: revisar riesgo QT y farmacocinética específicos, sin extrapolar CI de saquinavir. Revisar restricciones de ficha del concomitante con otros prolongadores; prioridad máxima. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Kaletra: review specific QT and pharmacokinetic risk; do not extrapolate saquinavir contraindications. Review concomitant product restrictions with other QT-prolonging medicines; maximum priority. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/dochtml/ft/78683/FT_78683.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "lopinavir",
        "b": [
          "ciprofloxacin"
        ],
        "es": "Kaletra: revisar riesgo QT y farmacocinética específicos, sin extrapolar CI de saquinavir. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Kaletra: review specific QT and pharmacokinetic risk; do not extrapolate saquinavir contraindications. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/dochtml/ft/67554/FichaTecnica_67554.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "lopinavir",
        "b": [
          "ofloxacin"
        ],
        "es": "Kaletra: revisar riesgo QT y farmacocinética específicos, sin extrapolar CI de saquinavir. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Kaletra: review specific QT and pharmacokinetic risk; do not extrapolate saquinavir contraindications. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/pdfs/es/ft/67741/67741_ft.pdf#page=11"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "lopinavir",
        "b": [
          "norfloxacin"
        ],
        "es": "Kaletra: revisar riesgo QT y farmacocinética específicos, sin extrapolar CI de saquinavir. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Kaletra: review specific QT and pharmacokinetic risk; do not extrapolate saquinavir contraindications. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/dochtml/ft/63159/FT_63159.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "lopinavir",
        "b": [
          "fluconazole"
        ],
        "es": "Kaletra: revisar riesgo QT y farmacocinética específicos, sin extrapolar CI de saquinavir. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Kaletra: review specific QT and pharmacokinetic risk; do not extrapolate saquinavir contraindications. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/dochtml/ft/68049/FichaTecnica_68049.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "lopinavir",
        "b": [
          "itraconazole"
        ],
        "es": "Kaletra: revisar riesgo QT y farmacocinética específicos, sin extrapolar CI de saquinavir. Priorizar revisión PK, no afirmar prolongación QT aditiva demostrada. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Kaletra: review specific QT and pharmacokinetic risk; do not extrapolate saquinavir contraindications. Prioritize PK review; do not assert established additive QT prolongation. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/pdfs/es/ft/77459/FT_77459.pdf#page=9"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Posible interacción farmacocinética; QT directo aditivo no demostrado de forma equivalente.",
        "mechanism_en": "Potential pharmacokinetic interaction; direct additive QT effect not equivalently established.",
        "consequence_es": "Posible cambio de exposición; riesgo clínico dependiente del contexto.",
        "consequence_en": "Possible altered exposure; clinical risk is context-dependent."
      },
      {
        "a": "lopinavir",
        "b": [
          "ketoconazole"
        ],
        "es": "Kaletra: revisar riesgo QT y farmacocinética específicos, sin extrapolar CI de saquinavir. Ketoconazol sistémico con SQV/r tiene CI específica; tópico no equivale a sistémico. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Kaletra: review specific QT and pharmacokinetic risk; do not extrapolate saquinavir contraindications. Systemic ketoconazole with SQV/r is specifically contraindicated; topical is not equivalent to systemic. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://www.ema.europa.eu/en/documents/product-information/ketoconazole-esteve-epar-product-information_en.pdf#page=12"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "lopinavir",
        "b": [
          "voriconazole"
        ],
        "es": "Kaletra desaconseja voriconazol salvo evaluación beneficio/riesgo; con RTV puede reducirse exposición. Confirmar pauta, vía y revisar DDI042.",
        "en": "Kaletra advises against voriconazole unless benefit-risk assessment justifies it; RTV may decrease exposure. Verify regimen, route and review DDI042.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/dochtml/ft/81100/FT_81100.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "not_recommended",
        "alert_priority": "MAJOR",
        "mechanism_es": "Con LPV/r puede disminuir exposición a voriconazol; QT dependiente de contexto.",
        "mechanism_en": "LPV/r may decrease voriconazole exposure; QT risk is context-dependent.",
        "consequence_es": "Posible pérdida de eficacia antifúngica y riesgo arrítmico según contexto.",
        "consequence_en": "Possible reduced antifungal efficacy and context-dependent arrhythmia risk."
      },
      {
        "a": "lopinavir",
        "b": [
          "posaconazole"
        ],
        "es": "Kaletra: revisar riesgo QT y farmacocinética específicos, sin extrapolar CI de saquinavir. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Kaletra: review specific QT and pharmacokinetic risk; do not extrapolate saquinavir contraindications. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/pdfs/es/ft/84701/84701_ft.pdf#page=11"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "lopinavir",
        "b": [
          "haloperidol"
        ],
        "es": "Kaletra: revisar riesgo QT y farmacocinética específicos, sin extrapolar CI de saquinavir. Revisar restricciones de ficha del concomitante con otros prolongadores; prioridad máxima. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Kaletra: review specific QT and pharmacokinetic risk; do not extrapolate saquinavir contraindications. Review concomitant product restrictions with other QT-prolonging medicines; maximum priority. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/dochtml/ft/58343/FichaTecnica_58343.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "lopinavir",
        "b": [
          "olanzapine"
        ],
        "es": "Kaletra: revisar riesgo QT y farmacocinética específicos, sin extrapolar CI de saquinavir. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Kaletra: review specific QT and pharmacokinetic risk; do not extrapolate saquinavir contraindications. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/dochtml/ft/68835/FT_68835.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "lopinavir",
        "b": [
          "risperidone"
        ],
        "es": "Kaletra: revisar riesgo QT y farmacocinética específicos, sin extrapolar CI de saquinavir. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Kaletra: review specific QT and pharmacokinetic risk; do not extrapolate saquinavir contraindications. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/dochtml/ft/66583/FT_66583.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "lopinavir",
        "b": [
          "aripiprazole"
        ],
        "es": "Kaletra: revisar riesgo QT y farmacocinética específicos, sin extrapolar CI de saquinavir. Priorizar revisión PK, no afirmar prolongación QT aditiva demostrada. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Kaletra: review specific QT and pharmacokinetic risk; do not extrapolate saquinavir contraindications. Prioritize PK review; do not assert established additive QT prolongation. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/dochtml/ft/79981/FT_79981.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Posible interacción farmacocinética; QT directo aditivo no demostrado de forma equivalente.",
        "mechanism_en": "Potential pharmacokinetic interaction; direct additive QT effect not equivalently established.",
        "consequence_es": "Posible cambio de exposición; riesgo clínico dependiente del contexto.",
        "consequence_en": "Possible altered exposure; clinical risk is context-dependent."
      },
      {
        "a": "lopinavir",
        "b": [
          "ziprasidone"
        ],
        "es": "Kaletra: revisar riesgo QT y farmacocinética específicos, sin extrapolar CI de saquinavir. Revisar restricciones de ficha del concomitante con otros prolongadores; prioridad máxima. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Kaletra: review specific QT and pharmacokinetic risk; do not extrapolate saquinavir contraindications. Review concomitant product restrictions with other QT-prolonging medicines; maximum priority. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/pdfs/es/ft/78167/78167_ft.pdf#page=3"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "lopinavir",
        "b": [
          "chlorpromazine"
        ],
        "es": "Kaletra: revisar riesgo QT y farmacocinética específicos, sin extrapolar CI de saquinavir. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Kaletra: review specific QT and pharmacokinetic risk; do not extrapolate saquinavir contraindications. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/pdfs/es/ft/23661/FichaTecnica_23661.html.pdf#page=4"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "lopinavir",
        "b": [
          "amisulpride"
        ],
        "es": "Kaletra: revisar riesgo QT y farmacocinética específicos, sin extrapolar CI de saquinavir. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Kaletra: review specific QT and pharmacokinetic risk; do not extrapolate saquinavir contraindications. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/dochtml/ft/82058/FT_82058.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "lopinavir",
        "b": [
          "paliperidone"
        ],
        "es": "Kaletra: revisar riesgo QT y farmacocinética específicos, sin extrapolar CI de saquinavir. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Kaletra: review specific QT and pharmacokinetic risk; do not extrapolate saquinavir contraindications. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/dochtml/ft/1241795003/FT_1241795003.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "lopinavir",
        "b": [
          "clozapine"
        ],
        "es": "Kaletra: revisar riesgo QT y farmacocinética específicos, sin extrapolar CI de saquinavir. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Kaletra: review specific QT and pharmacokinetic risk; do not extrapolate saquinavir contraindications. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/dochtml/ft/88020/FT_88020.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "lopinavir",
        "b": [
          "amitriptyline"
        ],
        "es": "Kaletra: revisar riesgo QT y farmacocinética específicos, sin extrapolar CI de saquinavir. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Kaletra: review specific QT and pharmacokinetic risk; do not extrapolate saquinavir contraindications. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/pdfs/es/ft/55013/FT_55013.pdf#page=7"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "lopinavir",
        "b": [
          "nortriptyline"
        ],
        "es": "Kaletra: revisar riesgo QT y farmacocinética específicos, sin extrapolar CI de saquinavir. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Kaletra: review specific QT and pharmacokinetic risk; do not extrapolate saquinavir contraindications. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/pdfs/es/ft/48463/FT_48463.html.pdf#page=6"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "lopinavir",
        "b": [
          "imipramine"
        ],
        "es": "Kaletra: revisar riesgo QT y farmacocinética específicos, sin extrapolar CI de saquinavir. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Kaletra: review specific QT and pharmacokinetic risk; do not extrapolate saquinavir contraindications. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/pdfs/es/ft/31004/FT_31004.pdf#page=4"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "lopinavir",
        "b": [
          "clomipramine"
        ],
        "es": "Kaletra: revisar riesgo QT y farmacocinética específicos, sin extrapolar CI de saquinavir. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Kaletra: review specific QT and pharmacokinetic risk; do not extrapolate saquinavir contraindications. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/pdfs/es/ft/44656/FT_44656.html.pdf#page=4"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      },
      {
        "a": "lopinavir",
        "b": [
          "doxepin"
        ],
        "es": "Kaletra: revisar riesgo QT y farmacocinética específicos, sin extrapolar CI de saquinavir. Confirmar vía, ECG, electrolitos y comedicación.",
        "en": "Kaletra: review specific QT and pharmacokinetic risk; do not extrapolate saquinavir contraindications. Verify route, ECG, electrolytes and concomitant medication.",
        "sources": [
          "https://www.ema.europa.eu/en/documents/product-information/kaletra-epar-product-information_en.pdf",
          "https://cima.aemps.es/cima/pdfs/es/ft/75814/75814_ft.pdf#page=7"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Riesgo QT/PR o alteración de exposición dependientes de fármaco, régimen y vía.",
        "mechanism_en": "QT/PR risk or altered exposure depends on medicine, regimen and route.",
        "consequence_es": "Posible arritmia; riesgo variable según exposición y factores clínicos.",
        "consequence_en": "Possible arrhythmia; risk varies by exposure and clinical factors."
      }
    ],
    "drug_a": "Saquinavir (historical EU labeling) / Lopinavir",
    "drug_b": "Selected QT/PK-relevant medicines",
    "drug_b_class": "Medicines with QT or pharmacokinetic considerations"
  },
  "DDI048": {
    "severity": "MODERATE",
    "mechanism_es": "Mecanismo específico por pareja; consultar orientación activa.",
    "mechanism_en": "Pair-specific mechanism; see active guidance.",
    "consequence_es": "Riesgo potencial dependiente de la pareja y el contexto.",
    "consequence_en": "Potential risk depends on pair and context.",
    "management_es": "Verificar exposición y contexto con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
    "management_en": "Verify exposure and context with the prescribing team; do not automatically adjust or substitute.",
    "cascade_relevance_es": "Señal de revisión farmacoterapéutica: no demuestra causalidad, fracaso terapéutico ni cascada.",
    "cascade_relevance_en": "Pharmacotherapy review signal: does not establish causality, treatment failure or a prescribing cascade.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/93",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/79191/FichaTecnica_79191.html",
      "https://cima.aemps.es/cima/pdfs/es/ft/64713/64713_ft.pdf#page=12",
      "https://cima.aemps.es/cima/dochtml/ft/89739/FT_89739.html"
    ],
    "pair_guidance": [
      {
        "a": "efavirenz",
        "b": [
          "etoposide"
        ],
        "es": "Interacción plausible; dirección y magnitud inciertas. Revisar pauta antineoplásica, respuesta y toxicidad con equipo VIH-oncología.",
        "en": "Potential interaction; direction and magnitude uncertain. Review antineoplastic regimen, response and toxicity with HIV-oncology team.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/79191/FichaTecnica_79191.html",
          "https://cima.aemps.es/cima/pdfs/es/ft/64713/64713_ft.pdf#page=12"
        ],
        "severity": "MODERATE",
        "regulatory_status": "monitor",
        "alert_priority": "MODERATE",
        "mechanism_es": "Metabolismo parcial CYP3A4; inducción plausible, no datos directos con EFV.",
        "mechanism_en": "Partial CYP3A4 metabolism; plausible induction, no direct EFV data.",
        "consequence_es": "Posible variación de eficacia/toxicidad; no demostrada para este par.",
        "consequence_en": "Possible altered efficacy/toxicity; not established for this pair."
      },
      {
        "a": "efavirenz",
        "b": [
          "cyclophosphamide"
        ],
        "es": "Interacción plausible; dirección y magnitud inciertas. Revisar pauta antineoplásica, respuesta y toxicidad con equipo VIH-oncología.",
        "en": "Potential interaction; direction and magnitude uncertain. Review antineoplastic regimen, response and toxicity with HIV-oncology team.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/79191/FichaTecnica_79191.html",
          "https://cima.aemps.es/cima/dochtml/ft/89739/FT_89739.html"
        ],
        "severity": "MODERATE",
        "regulatory_status": "monitor",
        "alert_priority": "MODERATE",
        "mechanism_es": "Ciclofosfamida: profármaco con múltiples CYP; no establecer efecto neto por EFV.",
        "mechanism_en": "Cyclophosphamide: prodrug with multiple CYP pathways; net EFV effect not established.",
        "consequence_es": "Posible variación de eficacia/toxicidad; no demostrada para este par.",
        "consequence_en": "Possible altered efficacy/toxicity; not established for this pair."
      }
    ]
  },
  "DDI050": {
    "severity": "CONTRAINDICATED",
    "mechanism_es": "Mecanismo específico por pareja; consultar orientación activa.",
    "mechanism_en": "Pair-specific mechanism; see active guidance.",
    "consequence_es": "Riesgo potencial dependiente de la pareja y el contexto.",
    "consequence_en": "Potential risk depends on pair and context.",
    "management_es": "Verificar exposición y contexto con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
    "management_en": "Verify exposure and context with the prescribing team; do not automatically adjust or substitute.",
    "cascade_relevance_es": "Señal de revisión farmacoterapéutica: no demuestra causalidad, fracaso terapéutico ni cascada.",
    "cascade_relevance_en": "Pharmacotherapy review signal: does not establish causality, treatment failure or a prescribing cascade.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/93",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/79191/FichaTecnica_79191.html",
      "https://cima.aemps.es/cima/dochtml/ft/66278/FT_66278.html",
      "https://cima.aemps.es/cima/dochtml/ft/78520/FT_78520.html",
      "https://cima.aemps.es/cima/dochtml/ft/97055006/FT_97055006.html"
    ],
    "pair_guidance": [
      {
        "a": "efavirenz",
        "b": [
          "sertraline"
        ],
        "es": "Revisar respuesta y tolerabilidad; no ajustar automáticamente.",
        "en": "Review response and tolerability; do not automatically adjust.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/79191/FichaTecnica_79191.html"
        ],
        "severity": "MODERATE",
        "regulatory_status": "monitor",
        "alert_priority": "MODERATE",
        "mechanism_es": "EFV reduce AUC de sertralina aproximadamente 39%.",
        "mechanism_en": "EFV reduces sertraline AUC approximately 39%.",
        "consequence_es": "Posible reducción de eficacia.",
        "consequence_en": "Possible reduced efficacy."
      },
      {
        "a": "efavirenz",
        "b": [
          "citalopram"
        ],
        "es": "Contraindicación según fichas consultadas por riesgo QT; revisión prioritaria especializada.",
        "en": "Contraindicated per reviewed product information because of QT risk; priority specialist review.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/79191/FichaTecnica_79191.html",
          "https://cima.aemps.es/cima/dochtml/ft/66278/FT_66278.html"
        ],
        "severity": "CONTRAINDICATED",
        "regulatory_status": "contraindicated",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo de prolongación QT; no reducir a inducción metabólica.",
        "mechanism_en": "QT prolongation risk; not merely metabolic induction.",
        "consequence_es": "Riesgo de arritmia grave.",
        "consequence_en": "Risk of severe arrhythmia."
      },
      {
        "a": "efavirenz",
        "b": [
          "escitalopram"
        ],
        "es": "Contraindicación según fichas consultadas por riesgo QT; revisión prioritaria especializada.",
        "en": "Contraindicated per reviewed product information because of QT risk; priority specialist review.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/79191/FichaTecnica_79191.html",
          "https://cima.aemps.es/cima/dochtml/ft/78520/FT_78520.html"
        ],
        "severity": "CONTRAINDICATED",
        "regulatory_status": "contraindicated",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo de prolongación QT; no reducir a inducción metabólica.",
        "mechanism_en": "QT prolongation risk; not merely metabolic induction.",
        "consequence_es": "Riesgo de arritmia grave.",
        "consequence_en": "Risk of severe arrhythmia."
      },
      {
        "a": "nevirapine",
        "b": [
          "sertraline"
        ],
        "es": "Interacción metabólica posible, evidencia clínica directa limitada; revisar respuesta y otros factores.",
        "en": "Possible metabolic interaction, limited direct clinical evidence; review response and other factors.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/97055006/FT_97055006.html"
        ],
        "severity": "MODERATE",
        "regulatory_status": "monitor",
        "alert_priority": "MODERATE",
        "mechanism_es": "Inducción plausible; magnitud específica no establecida.",
        "mechanism_en": "Plausible induction; specific magnitude not established.",
        "consequence_es": "Posible alteración de respuesta, no demostrada.",
        "consequence_en": "Possible altered response, not established."
      },
      {
        "a": "nevirapine",
        "b": [
          "citalopram"
        ],
        "es": "Interacción metabólica posible, evidencia clínica directa limitada; revisar respuesta y otros factores.",
        "en": "Possible metabolic interaction, limited direct clinical evidence; review response and other factors.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/97055006/FT_97055006.html"
        ],
        "severity": "MODERATE",
        "regulatory_status": "monitor",
        "alert_priority": "MODERATE",
        "mechanism_es": "Inducción plausible; magnitud específica no establecida.",
        "mechanism_en": "Plausible induction; specific magnitude not established.",
        "consequence_es": "Posible alteración de respuesta, no demostrada.",
        "consequence_en": "Possible altered response, not established."
      },
      {
        "a": "nevirapine",
        "b": [
          "escitalopram"
        ],
        "es": "Interacción metabólica posible, evidencia clínica directa limitada; revisar respuesta y otros factores.",
        "en": "Possible metabolic interaction, limited direct clinical evidence; review response and other factors.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/97055006/FT_97055006.html"
        ],
        "severity": "MODERATE",
        "regulatory_status": "monitor",
        "alert_priority": "MODERATE",
        "mechanism_es": "Inducción plausible; magnitud específica no establecida.",
        "mechanism_en": "Plausible induction; specific magnitude not established.",
        "consequence_es": "Posible alteración de respuesta, no demostrada.",
        "consequence_en": "Possible altered response, not established."
      }
    ]
  },
  "DDI055": {
    "severity": "MODERATE",
    "mechanism_es": "Mecanismo específico por pareja; consultar orientación activa.",
    "mechanism_en": "Pair-specific mechanism; see active guidance.",
    "consequence_es": "Riesgo potencial dependiente de la pareja y el contexto.",
    "consequence_en": "Potential risk depends on pair and context.",
    "management_es": "Verificar exposición y contexto con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
    "management_en": "Verify exposure and context with the prescribing team; do not automatically adjust or substitute.",
    "cascade_relevance_es": "Señal de revisión farmacoterapéutica: no demuestra causalidad, fracaso terapéutico ni cascada.",
    "cascade_relevance_en": "Pharmacotherapy review signal: does not establish causality, treatment failure or a prescribing cascade.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/93",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/78243/FT_78243.html",
      "https://cima.aemps.es/cima/pdfs/es/ft/75160/75160_ft.pdf#page=7",
      "https://cima.aemps.es/cima/dochtml/ft/113892003/FT_113892003.html"
    ],
    "pair_guidance": [
      {
        "a": "dolutegravir",
        "b": [
          "riluzole"
        ],
        "es": "No se ha confirmado interacción específica; revisar monitorización hepática de riluzol según su ficha y contexto clínico. No atribuir acumulación a DTG ni ajustar automáticamente. Alerta provisional.",
        "en": "Specific interaction is unconfirmed; review riluzole hepatic monitoring according to its label and clinical context. Do not attribute accumulation to DTG or automatically adjust. Provisional alert.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/78243/FT_78243.html",
          "https://cima.aemps.es/cima/pdfs/es/ft/75160/75160_ft.pdf#page=7",
          "https://cima.aemps.es/cima/dochtml/ft/113892003/FT_113892003.html"
        ],
        "severity": "MODERATE",
        "regulatory_status": "monitor",
        "alert_priority": "MODERATE",
        "mechanism_es": "Riluzol se metaboliza principalmente por CYP1A2; mecanismo OCT/MATE no corroborado.",
        "mechanism_en": "Riluzole is metabolized mainly by CYP1A2; OCT/MATE mechanism uncorroborated.",
        "consequence_es": "Riesgo hepático basal de riluzol; interacción con DTG no demostrada.",
        "consequence_en": "Baseline riluzole hepatic risk; DTG interaction not established."
      }
    ],
    "drug_b_class": "Riluzole (primarily CYP1A2 metabolism)"
  },
  "DDI057": {
    "severity": "MAJOR",
    "mechanism_es": "Mecanismo específico por pareja; consultar orientación activa.",
    "mechanism_en": "Pair-specific mechanism; see active guidance.",
    "consequence_es": "Riesgo potencial dependiente de la pareja y el contexto.",
    "consequence_en": "Potential risk depends on pair and context.",
    "management_es": "Verificar exposición y contexto con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
    "management_en": "Verify exposure and context with the prescribing team; do not automatically adjust or substitute.",
    "cascade_relevance_es": "Señal de revisión farmacoterapéutica: no demuestra causalidad, fracaso terapéutico ni cascada.",
    "cascade_relevance_en": "Pharmacotherapy review signal: does not establish causality, treatment failure or a prescribing cascade.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/93",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/79191/FichaTecnica_79191.html",
      "https://cima.aemps.es/cima/dochtml/ft/01198010/FT_01198010.html",
      "https://cima.aemps.es/cima/dochtml/ft/85231/FT_85231.html",
      "https://cima.aemps.es/cima/dochtml/ft/91425/FT_91425.html",
      "https://cima.aemps.es/cima/pdfs/es/ft/08468002/08468002_ft.pdf#page=7"
    ],
    "pair_guidance": [
      {
        "a": "efavirenz",
        "b": [
          "imatinib"
        ],
        "es": "Puede reducir exposición; magnitud específica no establecida. Revisar pauta, respuesta, toxicidad y alternativas con equipo VIH-oncología.",
        "en": "Exposure may decrease; specific magnitude not established. Review regimen, response, toxicity and alternatives with HIV-oncology team.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/79191/FichaTecnica_79191.html",
          "https://cima.aemps.es/cima/dochtml/ft/01198010/FT_01198010.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Inducción CYP3A plausible; no extrapolar magnitud de rifampicina.",
        "mechanism_en": "Plausible CYP3A induction; do not extrapolate rifampicin magnitude.",
        "consequence_es": "Posible reducción de eficacia.",
        "consequence_en": "Possible reduced efficacy."
      },
      {
        "a": "efavirenz",
        "b": [
          "dasatinib"
        ],
        "es": "Puede reducir exposición; magnitud específica no establecida. Revisar pauta, respuesta, toxicidad y alternativas con equipo VIH-oncología.",
        "en": "Exposure may decrease; specific magnitude not established. Review regimen, response, toxicity and alternatives with HIV-oncology team.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/79191/FichaTecnica_79191.html",
          "https://cima.aemps.es/cima/dochtml/ft/85231/FT_85231.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Inducción CYP3A plausible; no extrapolar magnitud de rifampicina.",
        "mechanism_en": "Plausible CYP3A induction; do not extrapolate rifampicin magnitude.",
        "consequence_es": "Posible reducción de eficacia.",
        "consequence_en": "Possible reduced efficacy."
      },
      {
        "a": "efavirenz",
        "b": [
          "nilotinib"
        ],
        "es": "Puede reducir exposición; magnitud específica no establecida. Revisar pauta, respuesta, toxicidad y alternativas con equipo VIH-oncología. Revisar riesgo QT y restricciones de ficha con prioridad máxima.",
        "en": "Exposure may decrease; specific magnitude not established. Review regimen, response, toxicity and alternatives with HIV-oncology team. Review QT risk and labeling restrictions with maximum priority.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/79191/FichaTecnica_79191.html",
          "https://cima.aemps.es/cima/dochtml/ft/91425/FT_91425.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Inducción CYP3A plausible; no extrapolar magnitud de rifampicina. Riesgo QT adicional.",
        "mechanism_en": "Plausible CYP3A induction; do not extrapolate rifampicin magnitude. Additional QT risk.",
        "consequence_es": "Posible reducción de eficacia. Riesgo arrítmico.",
        "consequence_en": "Possible reduced efficacy. Arrhythmia risk."
      },
      {
        "a": "etravirine",
        "b": [
          "imatinib"
        ],
        "es": "Puede reducir exposición; magnitud específica no establecida. Revisar pauta, respuesta, toxicidad y alternativas con equipo VIH-oncología.",
        "en": "Exposure may decrease; specific magnitude not established. Review regimen, response, toxicity and alternatives with HIV-oncology team.",
        "sources": [
          "https://cima.aemps.es/cima/pdfs/es/ft/08468002/08468002_ft.pdf#page=7",
          "https://cima.aemps.es/cima/dochtml/ft/01198010/FT_01198010.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Inducción CYP3A plausible; no extrapolar magnitud de rifampicina.",
        "mechanism_en": "Plausible CYP3A induction; do not extrapolate rifampicin magnitude.",
        "consequence_es": "Posible reducción de eficacia.",
        "consequence_en": "Possible reduced efficacy."
      },
      {
        "a": "etravirine",
        "b": [
          "dasatinib"
        ],
        "es": "Puede reducir exposición; magnitud específica no establecida. Revisar pauta, respuesta, toxicidad y alternativas con equipo VIH-oncología.",
        "en": "Exposure may decrease; specific magnitude not established. Review regimen, response, toxicity and alternatives with HIV-oncology team.",
        "sources": [
          "https://cima.aemps.es/cima/pdfs/es/ft/08468002/08468002_ft.pdf#page=7",
          "https://cima.aemps.es/cima/dochtml/ft/85231/FT_85231.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Inducción CYP3A plausible; no extrapolar magnitud de rifampicina.",
        "mechanism_en": "Plausible CYP3A induction; do not extrapolate rifampicin magnitude.",
        "consequence_es": "Posible reducción de eficacia.",
        "consequence_en": "Possible reduced efficacy."
      },
      {
        "a": "etravirine",
        "b": [
          "nilotinib"
        ],
        "es": "Puede reducir exposición; magnitud específica no establecida. Revisar pauta, respuesta, toxicidad y alternativas con equipo VIH-oncología.",
        "en": "Exposure may decrease; specific magnitude not established. Review regimen, response, toxicity and alternatives with HIV-oncology team.",
        "sources": [
          "https://cima.aemps.es/cima/pdfs/es/ft/08468002/08468002_ft.pdf#page=7",
          "https://cima.aemps.es/cima/dochtml/ft/91425/FT_91425.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "monitor",
        "alert_priority": "MAJOR",
        "mechanism_es": "Inducción CYP3A plausible; no extrapolar magnitud de rifampicina.",
        "mechanism_en": "Plausible CYP3A induction; do not extrapolate rifampicin magnitude.",
        "consequence_es": "Posible reducción de eficacia.",
        "consequence_en": "Possible reduced efficacy."
      }
    ]
  },
  "DDI058": {
    "severity": "MAJOR",
    "mechanism_es": "Mecanismo específico por pareja; consultar orientación activa.",
    "mechanism_en": "Pair-specific mechanism; see active guidance.",
    "consequence_es": "Riesgo potencial dependiente de la pareja y el contexto.",
    "consequence_en": "Potential risk depends on pair and context.",
    "management_es": "Verificar exposición y contexto con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
    "management_en": "Verify exposure and context with the prescribing team; do not automatically adjust or substitute.",
    "cascade_relevance_es": "Señal de revisión farmacoterapéutica: no demuestra causalidad, fracaso terapéutico ni cascada.",
    "cascade_relevance_en": "Pharmacotherapy review signal: does not establish causality, treatment failure or a prescribing cascade.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/93",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/113901001/ft_113901001.html",
      "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html",
      "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html"
    ],
    "pair_guidance": [
      {
        "a": "ritonavir",
        "b": [
          "bedaquiline"
        ],
        "es": "Evaluar exposición sistémica prolongada y beneficio-riesgo; revisar ECG más frecuente, electrolitos y transaminasas con equipo VIH/TB. No ajustar automáticamente.",
        "en": "Evaluate prolonged systemic exposure and benefit-risk; review more frequent ECG, electrolytes and transaminases with HIV/TB team. Do not automatically adjust.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/113901001/ft_113901001.html",
          "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "not_recommended",
        "alert_priority": "MAJOR",
        "mechanism_es": "Exposición aumentada con LPV/r (estudio dosis única AUC +22%; efecto mayor con uso prolongado).",
        "mechanism_en": "Exposure increased with LPV/r (single-dose study AUC +22%; greater effect with prolonged use).",
        "consequence_es": "Posible toxicidad por bedaquilina, incluido riesgo QT/hepático.",
        "consequence_en": "Possible bedaquiline toxicity, including QT/hepatic risk."
      },
      {
        "a": "cobicistat",
        "b": [
          "bedaquiline"
        ],
        "es": "Evaluar exposición sistémica prolongada y beneficio-riesgo; revisar ECG más frecuente, electrolitos y transaminasas con equipo VIH/TB. No ajustar automáticamente.",
        "en": "Evaluate prolonged systemic exposure and benefit-risk; review more frequent ECG, electrolytes and transaminases with HIV/TB team. Do not automatically adjust.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/113901001/ft_113901001.html",
          "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "not_recommended",
        "alert_priority": "MAJOR",
        "mechanism_es": "Inhibición CYP3A por COBI puede aumentar exposición; magnitud no cuantificada.",
        "mechanism_en": "CYP3A inhibition by COBI may increase exposure; magnitude not quantified.",
        "consequence_es": "Posible toxicidad por bedaquilina, incluido riesgo QT/hepático.",
        "consequence_en": "Possible bedaquiline toxicity, including QT/hepatic risk."
      }
    ]
  },
  "DDI059": {
    "severity": "MODERATE",
    "mechanism_es": "Mecanismo específico por pareja; consultar orientación activa.",
    "mechanism_en": "Pair-specific mechanism; see active guidance.",
    "consequence_es": "Riesgo potencial dependiente de la pareja y el contexto.",
    "consequence_en": "Potential risk depends on pair and context.",
    "management_es": "Verificar exposición y contexto con el equipo prescriptor; no ajustar ni sustituir automáticamente.",
    "management_en": "Verify exposure and context with the prescribing team; do not automatically adjust or substitute.",
    "cascade_relevance_es": "Señal de revisión farmacoterapéutica: no demuestra causalidad, fracaso terapéutico ni cascada.",
    "cascade_relevance_en": "Pharmacotherapy review signal: does not establish causality, treatment failure or a prescribing cascade.",
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/93",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/113892003/FT_113892003.html",
      "https://cima.aemps.es/cima/dochtml/ft/09521003/FT",
      "https://cima.aemps.es/cima/pdfs/ft/73125/FT_73125.pdf#page=3",
      "https://cima.aemps.es/cima/pdfs/es/ft/68434/FichaTecnica_68434.html.pdf#page=3",
      "https://cima.aemps.es/cima/dochtml/ft/1181289001/FT_1181289001.html"
    ],
    "pair_guidance": [
      {
        "a": "dolutegravir",
        "b": [
          "sevelamer"
        ],
        "es": "Verificar producto, vía, pauta y horario con comidas, embarazo cuando proceda y fichas del TAR y fijador; no usar separación fija universal.",
        "en": "Verify product, route, regimen, timing with meals, pregnancy when relevant and both product labels; do not use universal fixed separation.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/113892003/FT_113892003.html",
          "https://cima.aemps.es/cima/dochtml/ft/09521003/FT"
        ],
        "severity": "MODERATE",
        "regulatory_status": "monitor",
        "alert_priority": "MODERATE",
        "mechanism_es": "Posible unión a polímero no absorbido; sevelámero no es catión polivalente.",
        "mechanism_en": "Possible binding to unabsorbed polymer; sevelamer is not a polyvalent cation.",
        "consequence_es": "Posible reducción de absorción; evidencia directa limitada.",
        "consequence_en": "Possible reduced absorption; limited direct evidence."
      },
      {
        "a": "dolutegravir",
        "b": [
          "calcium acetate"
        ],
        "es": "Verificar producto, vía, pauta y horario con comidas, embarazo cuando proceda y fichas del TAR y fijador; no usar separación fija universal.",
        "en": "Verify product, route, regimen, timing with meals, pregnancy when relevant and both product labels; do not use universal fixed separation.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/113892003/FT_113892003.html",
          "https://cima.aemps.es/cima/pdfs/ft/73125/FT_73125.pdf#page=3"
        ],
        "severity": "MODERATE",
        "regulatory_status": "monitor",
        "alert_priority": "MODERATE",
        "mechanism_es": "Posible complejación; no extrapolar cuantía de otros productos cálcicos o antiácidos.",
        "mechanism_en": "Possible complexation; do not extrapolate magnitude from other calcium products or antacids.",
        "consequence_es": "Posible reducción de absorción; evidencia directa limitada.",
        "consequence_en": "Possible reduced absorption; limited direct evidence."
      },
      {
        "a": "dolutegravir",
        "b": [
          "lanthanum"
        ],
        "es": "Verificar producto, vía, pauta y horario con comidas, embarazo cuando proceda y fichas del TAR y fijador; no usar separación fija universal.",
        "en": "Verify product, route, regimen, timing with meals, pregnancy when relevant and both product labels; do not use universal fixed separation.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/113892003/FT_113892003.html",
          "https://cima.aemps.es/cima/pdfs/es/ft/68434/FichaTecnica_68434.html.pdf#page=3"
        ],
        "severity": "MODERATE",
        "regulatory_status": "monitor",
        "alert_priority": "MODERATE",
        "mechanism_es": "Posible complejación; no extrapolar cuantía de otros productos cálcicos o antiácidos.",
        "mechanism_en": "Possible complexation; do not extrapolate magnitude from other calcium products or antacids.",
        "consequence_es": "Posible reducción de absorción; evidencia directa limitada.",
        "consequence_en": "Possible reduced absorption; limited direct evidence."
      },
      {
        "a": "bictegravir",
        "b": [
          "sevelamer"
        ],
        "es": "Verificar producto, vía, pauta y horario con comidas, embarazo cuando proceda y fichas del TAR y fijador; no usar separación fija universal.",
        "en": "Verify product, route, regimen, timing with meals, pregnancy when relevant and both product labels; do not use universal fixed separation.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/1181289001/FT_1181289001.html",
          "https://cima.aemps.es/cima/dochtml/ft/09521003/FT"
        ],
        "severity": "MODERATE",
        "regulatory_status": "monitor",
        "alert_priority": "MODERATE",
        "mechanism_es": "Posible unión a polímero no absorbido; sevelámero no es catión polivalente.",
        "mechanism_en": "Possible binding to unabsorbed polymer; sevelamer is not a polyvalent cation.",
        "consequence_es": "Posible reducción de absorción; evidencia directa limitada.",
        "consequence_en": "Possible reduced absorption; limited direct evidence."
      },
      {
        "a": "bictegravir",
        "b": [
          "calcium acetate"
        ],
        "es": "Verificar producto, vía, pauta y horario con comidas, embarazo cuando proceda y fichas del TAR y fijador; no usar separación fija universal.",
        "en": "Verify product, route, regimen, timing with meals, pregnancy when relevant and both product labels; do not use universal fixed separation.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/1181289001/FT_1181289001.html",
          "https://cima.aemps.es/cima/pdfs/ft/73125/FT_73125.pdf#page=3"
        ],
        "severity": "MODERATE",
        "regulatory_status": "monitor",
        "alert_priority": "MODERATE",
        "mechanism_es": "Posible complejación; no extrapolar cuantía de otros productos cálcicos o antiácidos.",
        "mechanism_en": "Possible complexation; do not extrapolate magnitude from other calcium products or antacids.",
        "consequence_es": "Posible reducción de absorción; evidencia directa limitada.",
        "consequence_en": "Possible reduced absorption; limited direct evidence."
      },
      {
        "a": "bictegravir",
        "b": [
          "lanthanum"
        ],
        "es": "Verificar producto, vía, pauta y horario con comidas, embarazo cuando proceda y fichas del TAR y fijador; no usar separación fija universal.",
        "en": "Verify product, route, regimen, timing with meals, pregnancy when relevant and both product labels; do not use universal fixed separation.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/1181289001/FT_1181289001.html",
          "https://cima.aemps.es/cima/pdfs/es/ft/68434/FichaTecnica_68434.html.pdf#page=3"
        ],
        "severity": "MODERATE",
        "regulatory_status": "monitor",
        "alert_priority": "MODERATE",
        "mechanism_es": "Posible complejación; no extrapolar cuantía de otros productos cálcicos o antiácidos.",
        "mechanism_en": "Possible complexation; do not extrapolate magnitude from other calcium products or antacids.",
        "consequence_es": "Posible reducción de absorción; evidencia directa limitada.",
        "consequence_en": "Possible reduced absorption; limited direct evidence."
      }
    ],
    "drug_b_class": "Phosphate binder (binding or complexation)"
  }
});

// Phase 9B.1, owner approved 2026-12-29; PR95 documentation, independent review pending.
var PHASE9B1_RULE = {
  "id": "DDI062",
  "drug_a": "Cabotegravir / Rilpivirine",
  "drug_a_class": "INSTI / NNRTI",
  "drug_b": "Rifampicin / Rifapentine / Carbamazepine / Oxcarbazepine / Phenytoin / Phenobarbital",
  "drug_b_class": "Named metabolic inducers",
  "severity": "CONTRAINDICATED",
  "mechanism_es": "Inducción metabólica de UGT/CYP3A según pareja.",
  "mechanism_en": "Metabolic induction of UGT/CYP3A depending on pair.",
  "consequence_es": "Posible pérdida de eficacia antirretroviral o preventiva y resistencias.",
  "consequence_en": "Potential loss of treatment or prevention efficacy and resistance.",
  "management_es": "Verificar medicación actual y el producto exacto; revisión farmacéutica prioritaria.",
  "management_en": "Verify current medication and exact product; priority pharmacist review.",
  "cascade_relevance_es": "Señal de revisión farmacoterapéutica; no demuestra fracaso ni cascada.",
  "cascade_relevance_en": "Pharmacotherapy review signal; does not establish failure or cascade.",
  "source": "AEMPS product information 4.3/4.5; FDA Cabenuva 4/7; see PR 95",
  "review_status": "pending_independent_clinical_validation",
  "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/95",
  "review_sources": [
    "https://cima.aemps.es/cima/dochtml/ft/1201481001/FT_1201481001.html",
    "https://cima.aemps.es/cima/dochtml/ft/1201481003/FT_1201481003.html",
    "https://cima.aemps.es/cima/dochtml/ft/1231760001/FT_1231760001.html",
    "https://cima.aemps.es/cima/dochtml/ft/1231760002/FT_1231760002.html",
    "https://cima.aemps.es/cima/dochtml/ft/1201482002/FT_1201482002.html",
    "https://cima.aemps.es/cima/dochtml/ft/11736001/FT_11736001.html",
    "https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/212888Orig1s017lbl.pdf"
  ],
  "pair_guidance": [
    {
      "a": "cabotegravir",
      "b": [
        "rifampicin",
        "rifapentine",
        "carbamazepine",
        "oxcarbazepine",
        "phenytoin",
        "phenobarbital"
      ],
      "es": "Contraindicación según fichas citadas. Confirmar producto, tratamiento actual e indicación; revisión prioritaria con equipo asistencial. No ajustar ni suspender automáticamente.",
      "en": "Contraindicated per cited labels. Verify product, current treatment and indication; priority specialist review. Do not automatically adjust or discontinue.",
      "sources": [
        "https://cima.aemps.es/cima/dochtml/ft/1201481001/FT_1201481001.html",
        "https://cima.aemps.es/cima/dochtml/ft/1201481003/FT_1201481003.html",
        "https://cima.aemps.es/cima/dochtml/ft/1231760001/FT_1231760001.html",
        "https://cima.aemps.es/cima/dochtml/ft/1231760002/FT_1231760002.html",
        "https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/212888Orig1s017lbl.pdf"
      ],
      "severity": "CONTRAINDICATED",
      "regulatory_status": "contraindicated",
      "alert_priority": "MAXIMUM",
      "mechanism_es": "Inducción de UGT: posible disminución de exposición a cabotegravir.",
      "mechanism_en": "UGT induction may reduce cabotegravir exposure.",
      "consequence_es": "Riesgo de pérdida de eficacia antirretroviral o preventiva y selección de resistencias.",
      "consequence_en": "Risk of loss of treatment or prevention efficacy and resistance selection."
    },
    {
      "a": "rilpivirine",
      "b": [
        "rifampicin",
        "rifapentine",
        "carbamazepine",
        "oxcarbazepine",
        "phenytoin",
        "phenobarbital"
      ],
      "es": "Contraindicación según fichas citadas. Confirmar producto, tratamiento actual e indicación; revisión prioritaria con equipo asistencial. No ajustar ni suspender automáticamente.",
      "en": "Contraindicated per cited labels. Verify product, current treatment and indication; priority specialist review. Do not automatically adjust or discontinue.",
      "sources": [
        "https://cima.aemps.es/cima/dochtml/ft/1201482002/FT_1201482002.html",
        "https://cima.aemps.es/cima/dochtml/ft/11736001/FT_11736001.html",
        "https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/212888Orig1s017lbl.pdf"
      ],
      "severity": "CONTRAINDICATED",
      "regulatory_status": "contraindicated",
      "alert_priority": "MAXIMUM",
      "mechanism_es": "Inducción de CYP3A: posible disminución de exposición a rilpivirina.",
      "mechanism_en": "CYP3A induction may reduce rilpivirine exposure.",
      "consequence_es": "Riesgo de pérdida de eficacia antirretroviral o preventiva y selección de resistencias.",
      "consequence_en": "Risk of loss of treatment or prevention efficacy and resistance selection."
    }
  ]
};
NEW_RULES.push(PHASE9B1_RULE);
TEXT_OVERRIDES.DDI062 = PHASE9B1_RULE;
var BIC_DOFETILIDE = {
  "a": "bictegravir",
  "b": [
    "dofetilide"
  ],
  "es": "Contraindicación en ficha FDA de Biktarvy (4/7); la ficha AEMPS 4.3 no enumera dofetilida. Verificar jurisdicción, producto y disponibilidad; revisión prioritaria, no sustituir automáticamente.",
  "en": "Contraindicated in FDA Biktarvy labeling (4/7); AEMPS section 4.3 does not list dofetilide. Verify jurisdiction, product and availability; priority review, no automatic substitution.",
  "sources": [
    "https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/210251s023lbl.pdf",
    "https://cima.aemps.es/cima/dochtml/ft/1181289001/FT_1181289001.html"
  ],
  "severity": "CONTRAINDICATED",
  "regulatory_status": "contraindicated",
  "alert_priority": "MAXIMUM",
  "mechanism_es": "Inhibición del transporte renal por bictegravir puede aumentar exposición a dofetilida.",
  "mechanism_en": "Renal transporter inhibition by bictegravir may increase dofetilide exposure.",
  "consequence_es": "Riesgo de arritmia grave.",
  "consequence_en": "Risk of severe arrhythmia."
};
TEXT_OVERRIDES.DDI047.drug_a = 'Dolutegravir / Bictegravir';
TEXT_OVERRIDES.DDI047.pair_guidance.push(BIC_DOFETILIDE);
TEXT_OVERRIDES.DDI047.review_sources = TEXT_OVERRIDES.DDI047.review_sources.concat(BIC_DOFETILIDE.sources);
TEXT_OVERRIDES.DDI047.review_proposal = 'https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/95';

var PHASE9B2B_RULES = [
  {
    "id": "DDI063",
    "drug_a": "Cabotegravir / Rilpivirine",
    "drug_a_class": "INSTI / NNRTI",
    "drug_b": "Rifabutin",
    "drug_b_class": "Metabolic inducer",
    "severity": "MAJOR",
    "mechanism_es": "Inducción de UGT/CYP3A según el principio activo.",
    "mechanism_en": "UGT/CYP3A induction depending on the active ingredient.",
    "consequence_es": "Posible pérdida de eficacia antirretroviral o preventiva.",
    "consequence_en": "Potential loss of antiviral treatment or prevention efficacy.",
    "management_es": "Revisión farmacéutica individual imprescindible; no modificar automáticamente tratamientos.",
    "management_en": "Individual pharmacist review required; no automatic treatment changes.",
    "cascade_relevance_es": "Señal de seguridad, no demuestra fracaso ni cascada.",
    "cascade_relevance_en": "Safety signal, does not establish failure or cascade.",
    "participants_a": [
      "cabotegravir",
      "rilpivirine"
    ],
    "participants_b": [
      "rifabutin"
    ],
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/97",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/1201481003/FT_1201481003.html",
      "https://cima.aemps.es/cima/dochtml/ft/1201481001/FT_1201481001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1231760002/FT_1231760002.html",
      "https://cima.aemps.es/cima/dochtml/ft/1231760001/FT_1231760001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1201482002/FT_1201482002.html",
      "https://cima.aemps.es/cima/dochtml/ft/11736001/FT_11736001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1181282001/ft_118128",
      "https://cima.aemps.es/cima/dochtml/ft/11737001/FT_11737001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1161112001/FT_1161112001.html",
      "https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/212888Orig1s017lbl.pdf"
    ],
    "context_variants": {
      "uncertain": {
        "severity": "MAJOR",
        "alert_priority": "MAXIMUM",
        "regulatory_status": "conditional_contraindication",
        "es": "Contexto insuficiente o contradictorio: confirmar producto, vía, indicación y exposición actual.",
        "en": "Insufficient or conflicting context: verify product, route, indication and current exposure.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/1201481003/FT_1201481003.html",
          "https://cima.aemps.es/cima/dochtml/ft/1201481001/FT_1201481001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1231760002/FT_1231760002.html",
          "https://cima.aemps.es/cima/dochtml/ft/1231760001/FT_1231760001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1201482002/FT_1201482002.html",
          "https://cima.aemps.es/cima/dochtml/ft/11736001/FT_11736001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1181282001/ft_118128",
          "https://cima.aemps.es/cima/dochtml/ft/11737001/FT_11737001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1161112001/FT_1161112001.html",
          "https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/212888Orig1s017lbl.pdf"
        ]
      },
      "contraindicated": {
        "severity": "CONTRAINDICATED",
        "alert_priority": "MAXIMUM",
        "regulatory_status": "contraindicated",
        "es": "Contraindicación según la ficha del producto documentado; verificar el régimen con el equipo asistencial.",
        "en": "Contraindicated per the documented product label; verify the regimen with the care team.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/1201482002/FT_1201482002.html",
          "https://cima.aemps.es/cima/dochtml/ft/1161112001/FT_1161112001.html",
          "https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/212888Orig1s017lbl.pdf"
        ]
      },
      "cab_tar": {
        "severity": "MAJOR",
        "alert_priority": "MAXIMUM",
        "regulatory_status": "not_recommended",
        "es": "Vocabria IM: evitar coadministración; revisar con equipo tratante.",
        "en": "Vocabria IM: avoid coadministration; review with the care team.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/1201481003/FT_1201481003.html"
        ]
      },
      "cab_prep": {
        "severity": "MAJOR",
        "alert_priority": "MAJOR",
        "regulatory_status": "regimen_review",
        "es": "Apretude IM: la ficha contempla una pauta específica según la secuencia de administración; confirmar sin ajuste automático.",
        "en": "Apretude IM: product information specifies a regimen depending on administration sequence; verify without automatic adjustment.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/1231760002/FT_1231760002.html"
        ]
      },
      "cab_oral": {
        "severity": "MODERATE",
        "alert_priority": "MODERATE",
        "regulatory_status": "no_adjustment_for_cab_oral",
        "es": "La ficha no requiere ajuste para CAB oral aislado; verificar transición a IM y RPV asociada.",
        "en": "Label requires no adjustment for oral CAB alone; verify transition to IM and accompanying RPV.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/1201481001/FT_1201481001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1231760001/FT_1231760001.html"
        ]
      },
      "rpv_oral": {
        "severity": "MAJOR",
        "alert_priority": "MAJOR",
        "regulatory_status": "regimen_review",
        "es": "La ficha del producto oral contempla revisión específica de RPV; no extrapolar a Odefsey ni modificar dosis automáticamente.",
        "en": "The oral product label specifies RPV regimen review; do not extrapolate to Odefsey or adjust doses automatically.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/11736001/FT_11736001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1181282001/ft_118128",
          "https://cima.aemps.es/cima/dochtml/ft/11737001/FT_11737001.html"
        ]
      }
    }
  },
  {
    "id": "DDI064",
    "drug_a": "Rilpivirine",
    "drug_a_class": "NNRTI",
    "drug_b": "Dexamethasone",
    "drug_b_class": "CYP3A inducer",
    "severity": "MAJOR",
    "mechanism_es": "La dexametasona sistémica repetida puede reducir la exposición a RPV por inducción de CYP3A.",
    "mechanism_en": "Repeated systemic dexamethasone may reduce RPV exposure through CYP3A induction.",
    "consequence_es": "Posible pérdida de eficacia antirretroviral o preventiva.",
    "consequence_en": "Potential loss of antiviral treatment or prevention efficacy.",
    "management_es": "Revisión farmacéutica individual imprescindible; no modificar automáticamente tratamientos.",
    "management_en": "Individual pharmacist review required; no automatic treatment changes.",
    "cascade_relevance_es": "Señal de seguridad, no demuestra fracaso ni cascada.",
    "cascade_relevance_en": "Safety signal, does not establish failure or cascade.",
    "participants_a": [
      "rilpivirine"
    ],
    "participants_b": [
      "dexamethasone"
    ],
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/97",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/1201482002/FT_1201482002.html",
      "https://cima.aemps.es/cima/dochtml/ft/11736001/FT_11736001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1181282001/ft_118128",
      "https://cima.aemps.es/cima/dochtml/ft/11737001/FT_11737001.html",
      "https://cima.aemps.es/cima/dochtml/ft/1161112001/FT_1161112001.html",
      "https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/212888Orig1s017lbl.pdf"
    ],
    "context_variants": {
      "uncertain": {
        "severity": "MAJOR",
        "alert_priority": "MAXIMUM",
        "regulatory_status": "conditional_contraindication",
        "es": "Vía o curso de dexametasona insuficientes o contradictorios; verificar si es sistémico y repetido.",
        "en": "Dexamethasone route or course insufficient or conflicting; verify systemic and repeated exposure.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/1201482002/FT_1201482002.html",
          "https://cima.aemps.es/cima/dochtml/ft/11736001/FT_11736001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1181282001/ft_118128",
          "https://cima.aemps.es/cima/dochtml/ft/11737001/FT_11737001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1161112001/FT_1161112001.html",
          "https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/212888Orig1s017lbl.pdf"
        ]
      },
      "contraindicated": {
        "severity": "CONTRAINDICATED",
        "alert_priority": "MAXIMUM",
        "regulatory_status": "contraindicated",
        "es": "Dexametasona sistémica repetida con RPV: contraindicación en las fichas citadas.",
        "en": "Repeated systemic dexamethasone with RPV: contraindicated in cited labels.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/1201482002/FT_1201482002.html",
          "https://cima.aemps.es/cima/dochtml/ft/11736001/FT_11736001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1181282001/ft_118128",
          "https://cima.aemps.es/cima/dochtml/ft/11737001/FT_11737001.html",
          "https://cima.aemps.es/cima/dochtml/ft/1161112001/FT_1161112001.html",
          "https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/212888Orig1s017lbl.pdf"
        ]
      }
    }
  }
];
PHASE9B2B_RULES.forEach(function(r){NEW_RULES.push(r);TEXT_OVERRIDES[r.id]=r;});

// Phase 9B.3: explicitly approved 12 pairs, dossier PR100.
var PHASE9B3_RULES = [
  {
    "id": "DDI065",
    "drug_a": "efavirenz",
    "drug_a_class": "NNRTI",
    "drug_b": "moxifloxacin / haloperidol / ziprasidone",
    "drug_b_class": "QT-prolonging agents",
    "severity": "MAJOR",
    "mechanism_es": "Mecanismo específico por pareja; consultar orientación activa.",
    "mechanism_en": "Pair-specific mechanism; see active guidance.",
    "consequence_es": "Riesgo potencial dependiente de la pareja y el contexto.",
    "consequence_en": "Potential risk depends on pair and context.",
    "management_es": "Revisión farmacéutica individual imprescindible; no modificar automáticamente tratamientos.",
    "management_en": "Individual pharmacist review required; no automatic treatment changes.",
    "cascade_relevance_es": "Señal de seguridad, no demuestra causalidad ni cascada.",
    "cascade_relevance_en": "Safety signal, does not establish causality or a cascade.",
    "participants_a": [
      "efavirenz"
    ],
    "participants_b": [
      "moxifloxacin",
      "haloperidol",
      "ziprasidone"
    ],
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/100",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/79191/FichaTecnica_79191.html",
      "https://cima.aemps.es/cima/dochtml/ft/78062/FichaTecnica_78062.html",
      "https://cima.aemps.es/cima/dochtml/ft/71576",
      "https://cima.aemps.es/cima/dochtml/ft/58343/FichaTecnica_58343.html",
      "https://cima.aemps.es/cima/dochtml/ft/80958/FT_80958.html"
    ],
    "pair_guidance": [
      {
        "a": "efavirenz",
        "b": [
          "moxifloxacin"
        ],
        "es": "Verificar vía y exposición; contraindicación para uso sistémico documentado. No inferir contraindicación universal.",
        "en": "Verify route and exposure; contraindicated for documented systemic use. Do not infer universal contraindication.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/79191/FichaTecnica_79191.html",
          "https://cima.aemps.es/cima/dochtml/ft/78062/FichaTecnica_78062.html",
          "https://cima.aemps.es/cima/dochtml/ft/71576"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo aditivo de prolongación QT por advertencias de clase de las fichas; no ensayo directo de la pareja.",
        "mechanism_en": "Additive QT prolongation risk based on labeling class warnings; no direct pair trial.",
        "consequence_es": "Posible arritmia ventricular.",
        "consequence_en": "Potential ventricular arrhythmia."
      },
      {
        "a": "efavirenz",
        "b": [
          "haloperidol"
        ],
        "es": "Verificar vía y exposición; contraindicación para uso sistémico documentado. No inferir contraindicación universal.",
        "en": "Verify route and exposure; contraindicated for documented systemic use. Do not infer universal contraindication.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/79191/FichaTecnica_79191.html",
          "https://cima.aemps.es/cima/dochtml/ft/58343/FichaTecnica_58343.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo aditivo de prolongación QT por advertencias de clase de las fichas; no ensayo directo de la pareja.",
        "mechanism_en": "Additive QT prolongation risk based on labeling class warnings; no direct pair trial.",
        "consequence_es": "Posible arritmia ventricular.",
        "consequence_en": "Potential ventricular arrhythmia."
      },
      {
        "a": "efavirenz",
        "b": [
          "ziprasidone"
        ],
        "es": "Verificar vía y exposición; contraindicación para uso sistémico documentado. No inferir contraindicación universal.",
        "en": "Verify route and exposure; contraindicated for documented systemic use. Do not infer universal contraindication.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/79191/FichaTecnica_79191.html",
          "https://cima.aemps.es/cima/dochtml/ft/80958/FT_80958.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "conditional_contraindication",
        "alert_priority": "MAXIMUM",
        "mechanism_es": "Riesgo aditivo de prolongación QT por advertencias de clase de las fichas; no ensayo directo de la pareja.",
        "mechanism_en": "Additive QT prolongation risk based on labeling class warnings; no direct pair trial.",
        "consequence_es": "Posible arritmia ventricular.",
        "consequence_en": "Potential ventricular arrhythmia."
      }
    ]
  },
  {
    "id": "DDI066",
    "drug_a": "efavirenz / etravirine",
    "drug_a_class": "NNRTI",
    "drug_b": "bedaquiline",
    "drug_b_class": "Antimycobacterial",
    "severity": "MAJOR",
    "mechanism_es": "Mecanismo específico por pareja; consultar orientación activa.",
    "mechanism_en": "Pair-specific mechanism; see active guidance.",
    "consequence_es": "Riesgo potencial dependiente de la pareja y el contexto.",
    "consequence_en": "Potential risk depends on pair and context.",
    "management_es": "Revisión farmacéutica individual imprescindible; no modificar automáticamente tratamientos.",
    "management_en": "Individual pharmacist review required; no automatic treatment changes.",
    "cascade_relevance_es": "Señal de seguridad, no demuestra causalidad ni cascada.",
    "cascade_relevance_en": "Safety signal, does not establish causality or a cascade.",
    "participants_a": [
      "efavirenz",
      "etravirine"
    ],
    "participants_b": [
      "bedaquiline"
    ],
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/100",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/113901001/FT_113901001.html"
    ],
    "pair_guidance": [
      {
        "a": "efavirenz",
        "b": [
          "bedaquiline"
        ],
        "es": "Evitar asociación según ficha Sirturo; revisar con equipo VIH/TB. No cuantificar ni cancelar efectos opuestos.",
        "en": "Avoid coadministration per Sirturo labeling; review with HIV/TB team. Do not quantify or cancel opposing effects.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/113901001/FT_113901001.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "not_recommended",
        "alert_priority": "MAJOR",
        "mechanism_es": "Inducción CYP3A4: posible descenso de exposición a bedaquilina.",
        "mechanism_en": "CYP3A4 induction may decrease bedaquiline exposure.",
        "consequence_es": "Posible menor eficacia; no demuestra fracaso.",
        "consequence_en": "Potential reduced efficacy; does not establish treatment failure."
      },
      {
        "a": "etravirine",
        "b": [
          "bedaquiline"
        ],
        "es": "Evitar asociación según ficha Sirturo; revisar con equipo VIH/TB. No cuantificar ni cancelar efectos opuestos.",
        "en": "Avoid coadministration per Sirturo labeling; review with HIV/TB team. Do not quantify or cancel opposing effects.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/113901001/FT_113901001.html"
        ],
        "severity": "MAJOR",
        "regulatory_status": "not_recommended",
        "alert_priority": "MAJOR",
        "mechanism_es": "Inducción CYP3A4: posible descenso de exposición a bedaquilina.",
        "mechanism_en": "CYP3A4 induction may decrease bedaquiline exposure.",
        "consequence_es": "Posible menor eficacia; no demuestra fracaso.",
        "consequence_en": "Potential reduced efficacy; does not establish treatment failure."
      }
    ]
  },
  {
    "id": "DDI067",
    "drug_a": "efavirenz",
    "drug_a_class": "NNRTI",
    "drug_b": "bupropion",
    "drug_b_class": "Antidepressant",
    "severity": "MODERATE",
    "mechanism_es": "Mecanismo específico por pareja; consultar orientación activa.",
    "mechanism_en": "Pair-specific mechanism; see active guidance.",
    "consequence_es": "Riesgo potencial dependiente de la pareja y el contexto.",
    "consequence_en": "Potential risk depends on pair and context.",
    "management_es": "Revisión farmacéutica individual imprescindible; no modificar automáticamente tratamientos.",
    "management_en": "Individual pharmacist review required; no automatic treatment changes.",
    "cascade_relevance_es": "Señal de seguridad, no demuestra causalidad ni cascada.",
    "cascade_relevance_en": "Safety signal, does not establish causality or a cascade.",
    "participants_a": [
      "efavirenz"
    ],
    "participants_b": [
      "bupropion"
    ],
    "review_status": "pending_independent_clinical_validation",
    "review_proposal": "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/100",
    "review_sources": [
      "https://cima.aemps.es/cima/dochtml/ft/79191/FichaTecnica_79191.html"
    ],
    "pair_guidance": [
      {
        "a": "efavirenz",
        "b": [
          "bupropion"
        ],
        "es": "Revisar respuesta y tolerancia; no ajustar automáticamente.",
        "en": "Review response and tolerability; no automatic dose adjustment.",
        "sources": [
          "https://cima.aemps.es/cima/dochtml/ft/79191/FichaTecnica_79191.html"
        ],
        "severity": "MODERATE",
        "regulatory_status": "monitor",
        "alert_priority": "MODERATE",
        "mechanism_es": "Inducción CYP2B6: AUC de bupropión disminuyó 55%; AUC de hidroxibupropión sin cambio en el estudio.",
        "mechanism_en": "CYP2B6 induction: bupropion AUC decreased 55%; hydroxybupropion AUC unchanged in the study.",
        "consequence_es": "Efecto clínico incierto; no presupone menor eficacia.",
        "consequence_en": "Clinical effect uncertain; does not establish reduced efficacy."
      }
    ]
  }
];
PHASE9B3_RULES.forEach(function(r){NEW_RULES.push(r);TEXT_OVERRIDES[r.id]=r;PARTICIPANTS[r.id]={a:r.participants_a,b:r.participants_b};});
var PHASE9B3_CCB = [
  {
    "a": "ritonavir",
    "b": [
      "diltiazem"
    ],
    "es": "Confirmar vía y pauta; revisar tensión arterial, frecuencia cardíaca, conducción y tolerancia.",
    "en": "Verify route and regimen; review blood pressure, heart rate, conduction and tolerability.",
    "sources": [
      "https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html"
    ],
    "severity": "MODERATE",
    "regulatory_status": "monitor",
    "alert_priority": "MODERATE",
    "mechanism_es": "Inhibición CYP3A: posible aumento de exposición; sin estudio directo de la pareja.",
    "mechanism_en": "CYP3A inhibition may increase exposure; no direct pair study.",
    "consequence_es": "Hipotensión, bradicardia o alteración de conducción.",
    "consequence_en": "Hypotension, bradycardia or conduction disturbance."
  },
  {
    "a": "ritonavir",
    "b": [
      "verapamil"
    ],
    "es": "Confirmar vía y pauta; revisar tensión arterial, frecuencia cardíaca, conducción y tolerancia. Evidencia de ficha específica DRV/r; si régimen no documentado, revisar posible interacción sin extrapolar evidencia directa.",
    "en": "Verify route and regimen; review blood pressure, heart rate, conduction and tolerability. Label evidence specific to DRV/r; if regimen undocumented, review potential interaction without extrapolating direct evidence.",
    "sources": [
      "https://www.ema.europa.eu/en/documents/product-information/prezista-epar-product-information_en.pdf"
    ],
    "severity": "MODERATE",
    "regulatory_status": "monitor",
    "alert_priority": "MODERATE",
    "mechanism_es": "Inhibición CYP3A: posible aumento de exposición; sin estudio directo de la pareja.",
    "mechanism_en": "CYP3A inhibition may increase exposure; no direct pair study.",
    "consequence_es": "Hipotensión, bradicardia o alteración de conducción.",
    "consequence_en": "Hypotension, bradycardia or conduction disturbance."
  },
  {
    "a": "ritonavir",
    "b": [
      "nicardipine"
    ],
    "es": "Confirmar vía y pauta; revisar tensión arterial y tolerancia. Evidencia de ficha específica DRV/r; si régimen no documentado, revisar posible interacción sin extrapolar evidencia directa.",
    "en": "Verify route and regimen; review blood pressure and tolerability. Label evidence specific to DRV/r; if regimen undocumented, review potential interaction without extrapolating direct evidence.",
    "sources": [
      "https://www.ema.europa.eu/en/documents/product-information/prezista-epar-product-information_en.pdf",
      "https://cima.aemps.es/cima/dochtml/ft/56305/FT_56305.html",
      "https://cima.aemps.es/cima/dochtml/ft/60975/FT_60975.html"
    ],
    "severity": "MODERATE",
    "regulatory_status": "monitor",
    "alert_priority": "MODERATE",
    "mechanism_es": "Inhibición CYP3A: posible aumento de exposición; sin estudio directo de la pareja.",
    "mechanism_en": "CYP3A inhibition may increase exposure; no direct pair study.",
    "consequence_es": "Hipotensión y efectos hemodinámicos.",
    "consequence_en": "Hypotension and hemodynamic effects."
  },
  {
    "a": "cobicistat",
    "b": [
      "diltiazem"
    ],
    "es": "Confirmar vía y pauta; revisar tensión arterial, frecuencia cardíaca, conducción y tolerancia.",
    "en": "Verify route and regimen; review blood pressure, heart rate, conduction and tolerability.",
    "sources": [
      "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html"
    ],
    "severity": "MODERATE",
    "regulatory_status": "monitor",
    "alert_priority": "MODERATE",
    "mechanism_es": "Inhibición CYP3A: posible aumento de exposición; sin estudio directo de la pareja.",
    "mechanism_en": "CYP3A inhibition may increase exposure; no direct pair study.",
    "consequence_es": "Hipotensión, bradicardia o alteración de conducción.",
    "consequence_en": "Hypotension, bradycardia or conduction disturbance."
  },
  {
    "a": "cobicistat",
    "b": [
      "verapamil"
    ],
    "es": "Confirmar vía y pauta; revisar tensión arterial, frecuencia cardíaca, conducción y tolerancia.",
    "en": "Verify route and regimen; review blood pressure, heart rate, conduction and tolerability.",
    "sources": [
      "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html"
    ],
    "severity": "MODERATE",
    "regulatory_status": "monitor",
    "alert_priority": "MODERATE",
    "mechanism_es": "Inhibición CYP3A: posible aumento de exposición; sin estudio directo de la pareja.",
    "mechanism_en": "CYP3A inhibition may increase exposure; no direct pair study.",
    "consequence_es": "Hipotensión, bradicardia o alteración de conducción.",
    "consequence_en": "Hypotension, bradycardia or conduction disturbance."
  },
  {
    "a": "cobicistat",
    "b": [
      "nicardipine"
    ],
    "es": "Confirmar vía y pauta; revisar tensión arterial y tolerancia.",
    "en": "Verify route and regimen; review blood pressure and tolerability.",
    "sources": [
      "https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html",
      "https://cima.aemps.es/cima/dochtml/ft/56305/FT_56305.html",
      "https://cima.aemps.es/cima/dochtml/ft/60975/FT_60975.html"
    ],
    "severity": "MODERATE",
    "regulatory_status": "monitor",
    "alert_priority": "MODERATE",
    "mechanism_es": "Inhibición CYP3A: posible aumento de exposición; sin estudio directo de la pareja.",
    "mechanism_en": "CYP3A inhibition may increase exposure; no direct pair study.",
    "consequence_es": "Hipotensión y efectos hemodinámicos.",
    "consequence_en": "Hypotension and hemodynamic effects."
  }
];
PARTICIPANTS.DDI030.b = PARTICIPANTS.DDI030.b.concat(['diltiazem','verapamil','nicardipine']);
TEXT_OVERRIDES.DDI030.pair_guidance = TEXT_OVERRIDES.DDI030.pair_guidance.concat(PHASE9B3_CCB);
TEXT_OVERRIDES.DDI030.review_sources = Array.from(new Set(TEXT_OVERRIDES.DDI030.review_sources.concat(PHASE9B3_CCB.flatMap(function(g){return g.sources;}))));
TEXT_OVERRIDES.DDI030.review_extension_proposal = "https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/100";
TEXT_OVERRIDES.DDI030.drug_b = 'Amlodipine / Felodipine / Nifedipine / Diltiazem / Verapamil / Nicardipine';

module.exports = { PARTICIPANTS: PARTICIPANTS, CLASS_EXPANSIONS: CLASS_EXPANSIONS, RETIRED: RETIRED, NEW_RULES: NEW_RULES };

if (require.main === module) {
  var fs = require('fs');
  var path = require('path');
  ['prod', 'dev'].forEach(function (track) {
    var file = path.join(__dirname, '..', track, 'ddi_watchlist.json');
    var kb = JSON.parse(fs.readFileSync(file, 'utf8'));
    NEW_RULES.forEach(function (nr) {
      if (!kb.interactions.some(function (r) { return r.id === nr.id; })) kb.interactions.push(JSON.parse(JSON.stringify(nr)));
    });
    kb.interactions.forEach(function (rule) {
      Object.assign(rule, TEXT_OVERRIDES[rule.id] || {});
      var retired = RETIRED[rule.id];
      if (retired) {
        rule.status = 'merged'; rule.merged_into = retired.merged_into;
        rule.merge_reason_es = retired.reason_es; rule.merge_reason_en = retired.reason_en;
      } else { delete rule.status; delete rule.merged_into; delete rule.merge_reason_es; delete rule.merge_reason_en; }
      var p = PARTICIPANTS[rule.id];
      if (!p) throw new Error('No participants defined for ' + rule.id);
      rule.participants_a = p.a.slice();
      rule.participants_b = p.b.slice();
      if (p.excluded_pairs) rule.excluded_pairs = p.excluded_pairs.map(function (x) { return x.slice(); });
      else delete rule.excluded_pairs;
      if (p.note_es) { rule.applicability_note_es = p.note_es; rule.applicability_note_en = p.note_en; }
      else { delete rule.applicability_note_es; delete rule.applicability_note_en; }
    });
    var missing = Object.keys(PARTICIPANTS).filter(function (id) {
      return !kb.interactions.some(function (r) { return r.id === id; });
    });
    if (missing.length) throw new Error('Participants for unknown rules: ' + missing.join(', '));
    kb.version = '1.15.0';
    kb.last_updated = '2026-12-30';
    fs.writeFileSync(file, JSON.stringify(kb, null, 2) + '\n');
    console.log('updated ' + path.relative(process.cwd(), file) + ' (' + kb.interactions.length + ' rules)');
  });
}
