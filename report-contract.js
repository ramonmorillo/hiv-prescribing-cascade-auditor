'use strict';

/* Versioned, DOM-free report contract shared by screen, clinical text, JSON
 * and CSV. It never performs clinical reasoning; it only presents the final
 * CaseModel and the professional audit trail consistently. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ReportContract = api;
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  var VERSION = 3; /* 3: drug_interactions (screen, text, JSON, CSV) — Fase 0 */
  var CSV_COLUMNS = [
    'report_schema_version', 'software_version', 'language',
    'patient_id', 'generated_at', 'kb_version', 'kb_mode',
    'medication_review_applied', 'problem_review_applied',
    'medication_changes', 'problem_changes', 'professionally_discarded_count',
    'candidate_id', 'cascade_id', 'cascade_name', 'index_drug', 'cascade_drug', 'ade',
    'potential_clinical_relevance', 'knowledge_validation_status',
    'automated_classification', 'professional_validation',
    'classification_reason', 'temporal_support', 'clinical_recommendation',
    'input_provenance_json', 'clinical_problems_json', 'drug_interactions_json', 'limitations_json', 'medication_exposure_context_json'
  ];

  var SEVERITY_LABELS = {
    CONTRAINDICATED: { es: 'Contraindicada', en: 'Contraindicated' },
    MAJOR: { es: 'Grave', en: 'Major' },
    MODERATE: { es: 'Moderada', en: 'Moderate' },
    MINOR: { es: 'Leve', en: 'Minor' }
  };

  /* Stated wherever interactions are listed, including when none fired: the
     absence of an alert only means no KB rule matched the medicines that
     were recognised. */
  var INTERACTION_SCOPE_NOTE = {
    es: 'Solo se evalúan las reglas de interacción incluidas en la base de conocimiento y los medicamentos reconocidos. La ausencia de alerta no descarta otras interacciones: verifique en una fuente de referencia actualizada.',
    en: 'Only the interaction rules included in the knowledge base and the recognised medicines are evaluated. The absence of an alert does not rule out other interactions: check an up-to-date reference source.'
  };

  /* Presentation-only view of one activated ddi_watchlist rule. */
  function interactionView(rule, lang) {
    var en = lang === 'en';
    var pick = function (field) { return (en ? rule[field + '_en'] : rule[field + '_es']) || rule[field + '_es'] || rule[field + '_en'] || ''; };
    var severity = rule.severity || 'UNKNOWN';
    var view = {
      id: rule.id,
      severity: severity,
      severity_label: pick('severity_label') || (SEVERITY_LABELS[severity] || { es: severity, en: severity })[en ? 'en' : 'es'],
      drugs_a: list(rule.active_participants_a),
      drugs_b: list(rule.active_participants_b),
      drugs_involved: list(rule.active_participants),
      mechanism: pick('mechanism'),
      consequence: pick('consequence'),
      management: pick('management'),
      applicability_note: pick('applicability_note')
    };
    if (rule.supporting_interactions) view.supporting_interactions = clone(rule.supporting_interactions);
    if (rule.alert_priority) view.alert_priority = rule.alert_priority;
    if (rule.regulatory_statuses) view.regulatory_statuses = list(rule.regulatory_statuses);
    if (rule.review_sources) view.review_sources = list(rule.review_sources);
    if (rule.ddi_kb_version) view.ddi_kb_version = rule.ddi_kb_version;
    if (rule.review_proposal) {
      view.review_status = rule.review_status;
      view.review_proposal = rule.review_proposal;
    }
    if (Array.isArray(rule.active_pair_guidance)) view.active_pair_guidance = rule.active_pair_guidance.map(function (g) {
      var pair = { a: g.a, b: list(g.b), guidance: en ? g.en : g.es, sources: list(g.sources) };
      if (g.context_evidence) { pair.context_evidence = clone(g.context_evidence); pair.context_decisions = list(g.context_decisions); pair.regulatory_statuses = list(g.regulatory_statuses); }
      if (g.alert_priority) pair.alert_priority = g.alert_priority;
      if (g.severity) pair.severity = g.severity;
      if (g.regulatory_status) pair.regulatory_status = g.regulatory_status;
      if (g.mechanism_es) pair.mechanism = en ? g.mechanism_en : g.mechanism_es;
      if (g.consequence_es) pair.consequence = en ? g.consequence_en : g.consequence_es;
      return pair;
    });
    return view;
  }

  /* Compact, presentation-only view of the EFFECTIVE problem list (the
     confirmed professional review when applied, otherwise the extraction):
     the same records the cascade engine reasoned on. */
  function clinicalProblemSummary(problem, lang) {
    var meds = list(problem.related_medications).map(function (m) {
      return { drug: m.drug, relation: m.relation, start_date: m.start_date || null };
    });
    var first = problem.first_active_date && problem.first_active_date.raw ? problem.first_active_date : null;
    return {
      id: problem.id || null,
      concept_id: problem.concept_id || null,
      concept: problem.problem || (lang === 'en' ? problem.concept_en : problem.concept_es) || problem.concept_es || '',
      status: problem.status || 'unknown',
      temporality: problem.temporality || 'undetermined',
      evidence_types: list(problem.evidence_types),
      certainty_level: problem.certainty_level || null,
      validation_status: problem.validation_status || 'pending_professional_validation',
      documented_onset: problem.documented_onset && problem.documented_onset.raw ? problem.documented_onset.raw
        : (problem.review_provenance && problem.first_active_date && problem.first_active_date.source === 'professional_review'
          ? problem.first_active_date.raw : null),
      first_documented: first ? { raw: first.raw, semantics: first.semantics || first.source || null } : null,
      related_medications: meds,
      code: problem.code && problem.code.code ? problem.code.system + ' ' + problem.code.code : null,
      source: problem.source || null
    };
  }

  function clone(value) {
    return value == null ? value : JSON.parse(JSON.stringify(value));
  }

  function list(value) { return Array.isArray(value) ? value : []; }

  function localized(value, lang) {
    if (!value) return '';
    return (lang === 'en' ? value.message_en : value.message_es) || value.message_es || value.message_en || '';
  }

  function auditCounts(audit) {
    audit = audit || {};
    return {
      changed: list(audit.changed).length,
      added: list(audit.added).length,
      excluded: list(audit.excluded).length,
      total: list(audit.changed).length + list(audit.added).length + list(audit.excluded).length
    };
  }

  function reviewState(report, domain) {
    var review = report[domain + '_review'];
    var application = report.reviewed_input_application && report.reviewed_input_application[domain === 'medication' ? 'medications' : 'problems'];
    return {
      status: review ? review.status : 'not_started',
      confirmed_at: review ? review.confirmed_at : null,
      applied: !!(application && application.applied),
      reason: application ? application.reason : 'review_not_available'
    };
  }

  function medicationProvenance(signal, side) {
    var resolution = signal && signal.drug_resolution && signal.drug_resolution[side];
    var review = resolution && resolution.review_provenance;
    if (review) return clone(review);
    return {
      source: resolution && resolution.match_type === 'professional_review' ? 'manual' : 'extracted',
      changed: false,
      review_item_id: null
    };
  }

  function buildLimitations(report, summary) {
    var out = [];
    if (summary.unreviewed > 0) {
      out.push({
        code: 'professional_validation_pending', count: summary.unreviewed,
        message_es: summary.unreviewed + ' hallazgo(s) continúan sin validación profesional.',
        message_en: summary.unreviewed + ' finding(s) remain without professional validation.'
      });
    }
    list(report.missingInformation).forEach(function (item) {
      out.push({
        code: item.type || 'missing_information', count: 1,
        message_es: item.message_es || '', message_en: item.message_en || item.message_es || '',
        evidence: item.type === 'possible_residual_exposure' ? clone(item.historical_exposure) : ['ddi064_documented_exception','ddi065_documented_exception'].includes(item.type) ? clone(item.context_evidence) : undefined, sources: item.sources ? list(item.sources) : undefined
      });
    });
    ['medication', 'problem'].forEach(function (domain) {
      var state = reviewState(report, domain);
      if (state.status === 'draft') {
        out.push({
          code: domain + '_review_draft', count: 1,
          message_es: domain === 'medication'
            ? 'La revisión de medicamentos está en borrador y no se ha aplicado al motor.'
            : 'La revisión de problemas clínicos está en borrador y no se ha aplicado al motor.',
          message_en: domain === 'medication'
            ? 'The medication review is a draft and was not applied to the engine.'
            : 'The clinical-problem review is a draft and was not applied to the engine.'
        });
      }
    });
    return out;
  }

  function enrich(baseReport, context) {
    var report = clone(baseReport || {});
    context = context || {};
    var verdicts = context.professionalVerdicts || {};
    var allCandidates = list(context.allCandidates);
    var lang = context.language === 'en' ? 'en' : 'es';
    var sourceInput = context.extractedClinicalInput || {};
    var medicationAudit = report.review_audit && report.review_audit.medications;
    var problemAudit = report.review_audit && report.review_audit.problems;

    report.report_schema_version = VERSION;
    report.software_version = context.softwareVersion || '1.0.0';
    report.language = lang;
    report.input_provenance = {
      source_medications: list(sourceInput.medications).map(function (item) { return item.normalized_name; }),
      effective_medications: list(report.drugs_detected),
      source_problems: list(sourceInput.activeProblems).map(function (item) { return item.id || item.problem; }),
      effective_problems: list(report.activeProblems).map(function (item) { return item.id || item.problem; }),
      medication_review: reviewState(report, 'medication'),
      problem_review: reviewState(report, 'problem')
    };
    report.clinical_problems = list(report.activeProblems).map(function (problem) { return clinicalProblemSummary(problem, lang); });
    report.drug_interactions = list(report.current_interactions).map(function (rule) { return interactionView(rule, lang); });
    report.interaction_summary = {
      total: report.drug_interactions.length,
      contraindicated: report.drug_interactions.filter(function (i) { return i.severity === 'CONTRAINDICATED'; }).length,
      major: report.drug_interactions.filter(function (i) { return i.severity === 'MAJOR'; }).length,
      maximum_priority_unconfirmed: report.drug_interactions.filter(function (i) { return i.alert_priority === 'MAXIMUM' && i.severity !== 'CONTRAINDICATED'; }).length,
      scope_note: INTERACTION_SCOPE_NOTE[lang]
    };
    report.professional_changes = {
      medications: { counts: auditCounts(medicationAudit), items: clone(medicationAudit || { changed: [], added: [], excluded: [] }) },
      problems: { counts: auditCounts(problemAudit), items: clone(problemAudit || { changed: [], added: [], excluded: [] }) }
    };
    report.cascades = list(report.cascades).map(function (candidate) {
      var next = clone(candidate);
      next.input_provenance = {
        index_drug: medicationProvenance(candidate, 'index'),
        cascade_drug: medicationProvenance(candidate, 'cascade'),
        intermediate_problem: candidate.evidence && candidate.evidence.intermediate_problem
          ? candidate.evidence.intermediate_problem.source || 'unknown' : 'unknown'
      };
      return next;
    });

    report.discarded_findings = allCandidates.filter(function (candidate) {
      return verdicts[candidate.candidate_id] === 'not_cascade';
    }).map(function (candidate) {
      return {
        candidate_id: candidate.candidate_id,
        cascade_id: candidate.cascade_id,
        sequence: candidate.index_drug + ' → ' + ((lang === 'es' ? candidate.ade_es : candidate.ade_en) || '') + ' → ' + candidate.cascade_drug,
        automated_classification: candidate.classification,
        professional_decision: 'not_cascade',
        automated_reason: (lang === 'es' ? candidate.classification_reason_es : candidate.classification_reason_en) || ''
      };
    });

    var summary = {
      total_candidates: allCandidates.length,
      included_findings: report.cascades.length,
      professionally_confirmed: report.cascades.filter(function (c) { return c.verification_status === 'confirmed'; }).length,
      professionally_possible: report.cascades.filter(function (c) { return c.verification_status === 'possible'; }).length,
      unreviewed: report.cascades.filter(function (c) { return c.verification_status === 'unreviewed'; }).length,
      professionally_discarded: report.discarded_findings.length
    };
    report.professional_review_summary = summary;
    report.limitations = buildLimitations(report, summary);
    report.manual_information_modified =
      report.professional_changes.medications.counts.total + report.professional_changes.problems.counts.total > 0;
    return report;
  }

  function csvCell(value) {
    var text = value === null || value === undefined ? '' : String(value);
    return '"' + text.replace(/"/g, '""') + '"';
  }

  function toCsv(report, language) {
    var lang = language === 'en' ? 'en' : 'es';
    var changes = report.professional_changes || {};
    var medicationChanges = changes.medications && changes.medications.counts ? changes.medications.counts.total : 0;
    var problemChanges = changes.problems && changes.problems.counts ? changes.problems.counts.total : 0;
    var application = report.input_provenance || {};
    var common = [
      report.report_schema_version, report.software_version, report.language,
      report.patient_id, report.generated_at, report.kb_version, report.kb_mode,
      application.medication_review && application.medication_review.applied,
      application.problem_review && application.problem_review.applied,
      medicationChanges, problemChanges,
      report.professional_review_summary && report.professional_review_summary.professionally_discarded
    ];
    var candidates = list(report.cascades);
    if (!candidates.length) candidates = [null];
    var rows = [CSV_COLUMNS.join(',')];
    candidates.forEach(function (candidate) {
      var specific = candidate ? [
        candidate.candidate_id, candidate.cascade_id, candidate.cascade_name,
        candidate.index_drug, candidate.cascade_drug,
        (lang === 'en' ? candidate.ade_en : candidate.ade_es) || candidate.ade_en || candidate.ade_es || '',
        candidate.potential_clinical_relevance, candidate.knowledge_validation_status,
        candidate.classification, candidate.verification_status,
        (lang === 'en' ? candidate.classification_reason_en : candidate.classification_reason_es) || '',
        candidate.temporal_support, candidate.clinical_recommendation,
        JSON.stringify(candidate.input_provenance || {})
      ] : ['', '', '', '', '', '', '', '', '', '', '', '', '', ''];
      rows.push(common.concat(specific, [JSON.stringify(report.clinical_problems || []), JSON.stringify(report.drug_interactions || []), JSON.stringify(report.limitations || []), JSON.stringify(report.medication_exposure_context || [])]).map(csvCell).join(','));
    });
    return rows.join('\r\n');
  }

  function toClinicalText(report, language) {
    var lang = language === 'en' ? 'en' : 'es';
    var en = lang === 'en';
    var lines = [];
    var summary = report.professional_review_summary || {};
    var provenance = report.input_provenance || {};
    var changes = report.professional_changes || {};
    lines.push(en ? 'PRESCRIBING CASCADE AUDIT REPORT' : 'INFORME DE AUDITORÍA DE CASCADAS TERAPÉUTICAS');
    lines.push((en ? 'Patient ID: ' : 'ID de paciente: ') + (report.patient_id || (en ? 'Not set' : 'No establecido')));
    lines.push((en ? 'Generated: ' : 'Generado: ') + (report.generated_at || ''));
    lines.push((en ? 'Software / KB: ' : 'Software / KB: ') + (report.software_version || '') + ' / ' + (report.kb_version || '') + ' (' + (report.kb_mode || '') + ')');
    lines.push((en ? 'Language: English' : 'Idioma: español'));
    lines.push('');
    lines.push(en ? 'EXECUTIVE SUMMARY' : 'RESUMEN EJECUTIVO');
    lines.push((en ? '- Findings included: ' : '- Hallazgos incluidos: ') + (summary.included_findings || 0));
    lines.push((en ? '- Professionally validated: ' : '- Validados profesionalmente: ') + (summary.professionally_confirmed || 0));
    lines.push((en ? '- Pending professional review: ' : '- Pendientes de revisión profesional: ') + (summary.unreviewed || 0));
    lines.push((en ? '- Professionally discarded: ' : '- Descartados profesionalmente: ') + (summary.professionally_discarded || 0));
    lines.push((en ? '- Effective medications: ' : '- Medicación efectiva: ') + (list(report.drugs_detected).join(', ') || (en ? 'None' : 'Ninguna')));
    if (list(report.medication_exposure_context).length) {
      lines.push(en ? 'EXPOSURE CONTEXT (review only, not applied to interaction rules)' : 'CONTEXTO DE EXPOSICIÓN (solo revisión, no aplicado a reglas de interacción)');
      list(report.medication_exposure_context).forEach(function (m) {
        list(m.episodes).forEach(function (ep) {
          var fields = ['product','route','indication','dose','frequency','duration','last_administration'];
          lines.push('- ' + m.medication + (m.current === false ? (en ? ' [non-current mention]' : ' [mención no activa]') : '') + ': ' + fields.map(function (f) { var v=ep[f]; return f + '=' + (v && v.value != null ? v.value : '—') + (v && v.source === 'professional_review' ? (en ? ' [professional review]' : ' [revisión profesional]') : ''); }).join('; '));
        });
      });
    }
    var interactionSummary = report.interaction_summary || { total: 0, contraindicated: 0 };
    lines.push((en ? '- Drug-drug interaction alerts: ' : '- Alertas de interacción: ') + interactionSummary.total +
      (en ? ' (contraindicated: ' : ' (contraindicadas: ') + interactionSummary.contraindicated + ')' + ((interactionSummary.maximum_priority_unconfirmed || 0) ? (en ? ' — maximum priority requiring verification: ' : ' — prioridad máxima que requiere verificación: ') + interactionSummary.maximum_priority_unconfirmed : ''));
    lines.push((en ? '- Medication review applied: ' : '- Revisión de medicamentos aplicada: ') + ((provenance.medication_review && provenance.medication_review.applied) ? (en ? 'Yes' : 'Sí') : 'No'));
    lines.push((en ? '- Problem review applied: ' : '- Revisión de problemas aplicada: ') + ((provenance.problem_review && provenance.problem_review.applied) ? (en ? 'Yes' : 'Sí') : 'No'));
    lines.push('');

    lines.push(en ? 'CLINICAL PROBLEMS (input used by the analysis)' : 'PROBLEMAS CLÍNICOS (entrada utilizada por el análisis)');
    lines.push((provenance.problem_review && provenance.problem_review.applied)
      ? (en ? '- Source: confirmed professional review' : '- Fuente: revisión profesional confirmada')
      : (en ? '- Source: automated extraction pending professional validation' : '- Fuente: extracción automática pendiente de validación profesional'));
    if (!list(report.clinical_problems).length) lines.push(en ? 'No clinical problems recorded.' : 'No se registran problemas clínicos.');
    list(report.clinical_problems).forEach(function (p, index) {
      var meds = list(p.related_medications).map(function (m) { return m.drug + (m.start_date ? ' (' + m.start_date + ')' : ''); }).join('; ');
      lines.push((index + 1) + '. ' + p.concept + ' — ' + p.status + ' / ' + p.temporality +
        (p.evidence_types.length ? ' [' + p.evidence_types.join(', ') + ']' : '') +
        (p.documented_onset ? (en ? ' — onset: ' : ' — inicio: ') + p.documented_onset : '') +
        (!p.documented_onset && p.first_documented ? (en ? ' — documented since: ' : ' — documentado desde: ') + p.first_documented.raw +
          (p.first_documented.semantics === 'treatment_start' ? (en ? ' (treatment start)' : ' (inicio de tratamiento)') : '') : '') +
        (meds ? (en ? ' — medicines: ' : ' — medicamentos: ') + meds : ''));
    });
    lines.push('');

    lines.push(en ? 'DRUG-DRUG INTERACTIONS (knowledge-base rules)' : 'INTERACCIONES FÁRMACO-FÁRMACO (reglas de la base de conocimiento)');
    if (!list(report.drug_interactions).length) {
      lines.push(en ? 'No interaction rule was activated.' : 'No se ha activado ninguna regla de interacción.');
    }
    list(report.drug_interactions).forEach(function (ddi, index) {
      lines.push((index + 1) + '. [' + ddi.severity_label.toUpperCase() + '] ' + ddi.drugs_a.join(', ') + ' + ' + ddi.drugs_b.join(', ') + ' [' + ddi.id + ']');
      if (ddi.consequence) lines.push((en ? '   Consequence: ' : '   Consecuencia: ') + ddi.consequence);
      if (ddi.mechanism) lines.push((en ? '   Mechanism: ' : '   Mecanismo: ') + ddi.mechanism);
      if (ddi.management) lines.push((en ? '   Management: ' : '   Manejo: ') + ddi.management);
      if (ddi.applicability_note) lines.push((en ? '   Applicability: ' : '   Aplicabilidad: ') + ddi.applicability_note);
    });
    lines.push(INTERACTION_SCOPE_NOTE[lang]);
    lines.push('');

    lines.push(en ? 'CLINICAL FINDINGS' : 'HALLAZGOS CLÍNICOS');
    if (!list(report.cascades).length) lines.push(en ? 'No cascade signals included.' : 'No se incluyen señales de cascada.');
    list(report.cascades).forEach(function (candidate, index) {
      lines.push((index + 1) + '. ' + candidate.sequence + ' [' + candidate.candidate_id + ']');
      lines.push((en ? '   Automated assessment: ' : '   Evaluación automática: ') + candidate.classification);
      lines.push((en ? '   Professional decision: ' : '   Decisión profesional: ') + candidate.verification_status);
      lines.push((en ? '   Rationale: ' : '   Justificación: ') + ((en ? candidate.classification_reason_en : candidate.classification_reason_es) || ''));
      lines.push((en ? '   Temporal support: ' : '   Soporte temporal: ') + (candidate.temporal_support || 'unknown'));
      lines.push((en ? '   Suggested action: ' : '   Actuación sugerida: ') + (candidate.clinical_recommendation || (en ? 'None' : 'Ninguna')));
    });
    lines.push('');

    if (list(report.globalMedicationAlerts).length) {
      lines.push(en ? 'OTHER MEDICATION FINDINGS' : 'OTROS HALLAZGOS DE MEDICACIÓN');
      list(report.globalMedicationAlerts).forEach(function (alert, index) {
        lines.push((index + 1) + '. ' + ((en ? alert.message_en : alert.message_es) || alert.message_es || ''));
      });
      lines.push('');
    }

    lines.push(en ? 'PROFESSIONAL AUDIT TRAIL' : 'TRAZABILIDAD PROFESIONAL');
    lines.push((en ? '- Medication changes/additions/exclusions: ' : '- Cambios/altas/exclusiones de medicamentos: ') +
      ((changes.medications && changes.medications.counts && changes.medications.counts.total) || 0));
    lines.push((en ? '- Problem changes/additions/exclusions: ' : '- Cambios/altas/exclusiones de problemas: ') +
      ((changes.problems && changes.problems.counts && changes.problems.counts.total) || 0));
    list(report.discarded_findings).forEach(function (item) {
      lines.push((en ? '- Excluded from clinical findings: ' : '- Excluido de los hallazgos clínicos: ') + item.candidate_id);
    });
    lines.push('');

    lines.push(en ? 'LIMITATIONS / MISSING INFORMATION' : 'LIMITACIONES / INFORMACIÓN AUSENTE');
    if (!list(report.limitations).length) lines.push(en ? 'No structured limitations recorded.' : 'Sin limitaciones estructuradas registradas.');
    list(report.limitations).forEach(function (item) { lines.push('- ' + localized(item, lang)); });
    lines.push('');
    lines.push(en
      ? 'Decision-support output. It does not replace individual clinical judgement.'
      : 'Resultado de apoyo a la decisión. No sustituye el juicio clínico individual.');
    return lines.join('\n');
  }

  return { VERSION: VERSION, CSV_COLUMNS: CSV_COLUMNS.slice(), SEVERITY_LABELS: SEVERITY_LABELS, INTERACTION_SCOPE_NOTE: INTERACTION_SCOPE_NOTE,
    interactionView: interactionView, enrich: enrich, toCsv: toCsv, toClinicalText: toClinicalText };
}));
