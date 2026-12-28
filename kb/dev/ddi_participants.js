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
    note_es: 'Con lopinavir/ritonavir, el sildenafilo a dosis de hipertensión arterial pulmonar (>20 mg) está CONTRAINDICADO (antigua DDI054, fusionada aquí): considerar un TAR sin IP/r o, si no es posible, bosentán o iloprost. La dosis no se verifica en la nota.',
    note_en: 'With lopinavir/ritonavir, sildenafil at pulmonary arterial hypertension doses (>20 mg) is CONTRAINDICATED (former DDI054, merged here): consider a PI/r-free ART or, if impossible, bosentan or iloprost. Dose is not verified from the note.' },
  DDI003: { a: ['dolutegravir'], b: ['metformin'] },
  DDI004: { a: ['efavirenz', 'nevirapine', 'rifampicin'], b: ['warfarin', 'acenocoumarol'].concat(DOACS),
    /* D3: efavirenz + vitamin K antagonist is handled by the specific DDI031. */
    excluded_pairs: [['efavirenz', 'warfarin'], ['efavirenz', 'acenocoumarol']] },
  DDI005: { a: BOOSTERS, b: ['midazolam', 'triazolam'],
    note_es: 'La regla aplica a midazolam/triazolam ORALES; la vía no se verifica en la nota.',
    note_en: 'The rule applies to ORAL midazolam/triazolam; route is not verified from the note.' },
  DDI006: { a: ['ritonavir'], b: ['colchicine'] },
  DDI007: { a: ['efavirenz'], b: ['methadone'] },
  DDI008: { a: ['tenofovir disoproxil fumarate'], b: NSAIDS.concat(AMINOGLYCOSIDES),
    note_es: 'Los contrastes yodados no se detectan en la nota: valorar si hay exposición prevista.',
    note_en: 'Iodinated contrast agents are not detected from the note: check for planned exposure.' },
  /* D3: quetiapine and pimozide with a boosted PI are covered by DDI019. */
  DDI009: { a: ['saquinavir', 'lopinavir'], b: MACROLIDES.concat(FLUOROQUINOLONES, AZOLES,
    ANTIPSYCHOTICS.filter(function (d) { return d !== 'quetiapine' && d !== 'pimozide'; }), TCAS),
    note_es: 'Rilpivirina solo prolonga el QT a dosis supraterapéuticas: no se incluye como desencadenante. Revisar ECG y electrolitos.',
    note_en: 'Rilpivirine prolongs QT only at supratherapeutic doses and is not used as a trigger. Check ECG and electrolytes.' },
  DDI010: { a: BOOSTERS, b: ['fluticasone', 'budesonide'] },
  DDI011: { a: BOOSTERS, b: ['atorvastatin'] },
  /* D3: nevirapine is covered by the specific DDI039. */
  DDI012: { a: ['efavirenz', 'etravirine'], b: HORMONAL_CONTRACEPTIVES },
  DDI013: { a: BOOSTERS, b: ['tacrolimus', 'cyclosporine', 'sirolimus'] },
  DDI014: { a: ['dolutegravir', 'bictegravir', 'raltegravir'], b: POLYVALENT_CATIONS.concat(['ferrous sulfate']) },
  DDI015: { a: BOOSTERS, b: ['rifampicin'] },
  DDI016: { a: ['elvitegravir'], b: ['rifampicin', 'rifabutin'] },
  DDI017: { a: ['atazanavir'], b: PPIS },
  /* D1 (reviewer, 2026-11-13): PPIs only; H2 blockers moved to DDI061. */
  DDI018: { a: ['rilpivirine'], b: PPIS,
    note_es: 'Aplica a rilpivirina ORAL, no a la intramuscular.',
    note_en: 'Applies to ORAL rilpivirine, not the intramuscular form.' },
  DDI019: { a: BOOSTERS, b: ['quetiapine', 'pimozide', 'lurasidone'] },
  DDI020: { a: BOOSTERS, b: ['amiodarone', 'dronedarone'] },
  DDI021: { a: BOOSTERS, b: ['salmeterol'] },
  DDI022: { a: ['efavirenz', 'nevirapine'], b: ['voriconazole'] },
  DDI023: { a: BOOSTERS, b: ['carbamazepine', 'phenytoin', 'phenobarbital'] },
  DDI024: { a: ['efavirenz', 'nevirapine', 'rifampicin'], b: ['methadone'] },
  DDI025: { a: ['dolutegravir'], b: ['rifampicin'] },
  DDI026: { a: ['bictegravir'], b: ['rifampicin', 'rifabutin'] },
  DDI027: { a: BOOSTERS, b: ['clarithromycin'] },
  DDI028: { a: ['lopinavir'], b: ['rosuvastatin'] },
  DDI029: { a: BOOSTERS, b: ['trazodone'] },
  DDI030: { a: BOOSTERS, b: ['amlodipine', 'felodipine', 'nifedipine'] },
  DDI031: { a: ['efavirenz', 'etravirine'], b: ['warfarin', 'acenocoumarol'] },
  DDI032: { a: BOOSTERS, b: ['fentanyl', 'alfentanil', 'buprenorphine'],
    note_es: 'La regla se refiere a vía parenteral/transdérmica; la vía no se verifica en la nota.',
    note_en: 'The rule refers to parenteral/transdermal routes; route is not verified from the note.' },
  DDI033: { a: ['lopinavir'], b: ['lamotrigine'] },
  DDI034: { a: ['efavirenz', 'etravirine'], b: ['clopidogrel'] },
  DDI035: { a: BOOSTERS, b: ['dexamethasone', 'methylprednisolone'],
    note_es: 'La regla se refiere a uso sistémico prolongado; la duración no se verifica en la nota.',
    note_en: 'The rule refers to prolonged systemic use; duration is not verified from the note.' },
  DDI036: { a: NON_NRTI_ARVS, b: ['hypericum'] },
  DDI037: { a: BOOSTERS, b: ['alprazolam', 'clonazepam', 'diazepam'] },
  DDI038: { a: ['atazanavir'], b: ['irinotecan'] },
  DDI039: { a: ['nevirapine'], b: HORMONAL_CONTRACEPTIVES.concat(['etonogestrel']) },
  DDI040: { a: BOOSTERS, b: ['ibrutinib'] },
  DDI041: { a: ['atazanavir'], b: ['tenofovir disoproxil fumarate'] },
  DDI042: { a: BOOSTERS, b: ['itraconazole', 'ketoconazole', 'voriconazole'] },
  DDI043: { a: ['raltegravir'], b: ['rifampicin'] },
  DDI044: { a: ['cobicistat'], b: ['ethinylestradiol', 'norgestimate'] },
  DDI045: { a: BOOSTERS, b: ['dabigatran'] },
  DDI046: { a: BOOSTERS, b: ['rivaroxaban', 'apixaban'] },
  DDI047: { a: ['dolutegravir'], b: ['dofetilide'] },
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
    note_es: 'Contraindicada solo a dosis de hipertensión arterial pulmonar (>20 mg); la dosis no se verifica. Para uso en disfunción eréctil véase DDI002.',
    note_en: 'Contraindicated only at pulmonary arterial hypertension doses (>20 mg); dose is not verified. For erectile dysfunction use see DDI002.' },
  DDI055: { a: ['dolutegravir'], b: ['riluzole'] },
  DDI056: { a: BOOSTERS, b: ['venetoclax'] },
  DDI057: { a: ['efavirenz', 'etravirine'], b: ['imatinib', 'dasatinib', 'nilotinib'] },
  DDI058: { a: BOOSTERS, b: ['bedaquiline'] },
  DDI059: { a: ['dolutegravir', 'bictegravir'], b: ['sevelamer', 'calcium acetate', 'lanthanum'] },
  DDI060: { a: BOOSTERS, b: ['digoxin'] }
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
    reason_es: 'Duplicada a nivel de pauta con DDI002 (lopinavir/ritonavir + sildenafilo); la contraindicación a dosis de HAP se conserva como nota de aplicabilidad de DDI002.',
    reason_en: 'Regimen-level duplicate of DDI002 (lopinavir/ritonavir + sildenafil); the PAH-dose contraindication is kept as a DDI002 applicability note.' }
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
  DDI018: {
    drug_b: 'Proton pump inhibitors',
    drug_b_class: 'Proton pump inhibitor',
    management_es: 'Contraindicado con IBP. Considerar cambiar a régimen alternativo. Para anti-H2 véase DDI061.',
    management_en: 'Contraindicated with PPIs. Consider switching to alternative regimen. For H2 blockers see DDI061.'
  },
  DDI004: { drug_b: 'Warfarin / Acenocoumarol / Direct oral anticoagulants' },
  DDI031: { drug_b: 'Warfarin / Acenocoumarol' },
  DDI012: { drug_a: 'Efavirenz / Etravirine (nevirapine: see DDI039)' }
};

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
    kb.version = '1.7.0';
    kb.last_updated = '2026-12-28';
    fs.writeFileSync(file, JSON.stringify(kb, null, 2) + '\n');
    console.log('updated ' + path.relative(process.cwd(), file) + ' (' + kb.interactions.length + ' rules)');
  });
}
