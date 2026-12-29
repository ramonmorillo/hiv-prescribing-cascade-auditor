# DDI phase 9A — conservative implementation and verification

Date: 2026-12-29. Base: `408188ec1e41603a2fc6fa824608a79ce63c7d48` (main, after PR #93). Implementation branch: `fix/ddi-phase9a-2026-12-29`.

## Authorization and scope

Project owner authorized implementation of the conservative phase 9A in the conversation on 29 December 2026. This is authorization to implement the documented corrections, not independent pharmaceutical adjudication. Source audits: [block 7](ddi-block7-approval-2026-12-28.md), [block 8](ddi-block8-approval-2026-12-28.md), [PR 92](https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/92), [PR 93](https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/93). The source documents contain pair-level official references and qualifications; source metadata is retained in the KB. Evidence from a component's product information is not equivalent to direct clinical evidence for every combination.

KB 1.12.0: 59 active rules, 320 expanded pairs, identical participant sets, statuses and exclusions to the pre-change baseline. Base rule labels: 13 contraindicated, 35 major, 11 moderate (not counts of pair-level outcomes). No new pairs, removals, new exclusions, matching logic changes or new product/route inference. Pair-level guidance is implemented for the 15 audited IDs; only the pairs present in a case contribute to displayed guidance, mechanism, consequences and maximum applicable review priority/severity. Existing alert coverage and medication-state behavior are retained. Clinical uncertainty is not converted into certainty.

## Rule-by-rule implementation decisions

| ID | Conservative correction / limitation |
|---|---|
| DDI009 | Distinguish historical SQV/r information, LPV/r and concomitant-specific QT/PK evidence. Do not equate all azoles or attribute direct QT effects uniformly. LPV/voriconazole: not recommended, major; conditional highest review priority where appropriate. |
| DDI024 | Replace fixed methadone titration with clinical review. EFV/methadone remains major with conditional maximum review priority; EFV product information can explicitly contraindicate this combination, so verify the relevant product and jurisdiction rather than silently downgrading that statement. |
| DDI027 | Distinguish ritonavir and cobicistat; clarify clarithromycin exposure and limitations of extrapolation. |
| DDI030 | Use pair-specific guidance for calcium-channel blockers; preserve clinical monitoring and avoid uniform dose advice. |
| DDI033 | Clarify lamotrigine exposure with LPV/r and reassessment when the interacting agent is withdrawn. |
| DDI036 | Distinguish RAL (moderate, contextual; label permits usual dose), DTG/CAB (major), ETR (provisional major with maximum review priority) and documented contraindications; distinguish CAB/RPV product context. |
| DDI038 | ATV/irinotecan: major; highlight monitoring and clinical adjudication rather than universal management. |
| DDI042 | Differentiate azoles, boosters and direction of exposure change; RTV/voriconazole major with conditional maximum priority, COBI/voriconazole not recommended; avoid blanket azole contraindication. |
| DDI047 | DTG/dofetilide is supported by US labeling; do not imply a CIMA source or add BIC outside approved scope. |
| DDI048 | Preserve EFV/antineoplastic alerts with explicit evidence uncertainty. |
| DDI050 | EFV/citalopram or escitalopram: contraindicated; sertraline moderate; NVP contextual. |
| DDI055 | Retain DTG/riluzole as moderate and provisional; avoid presenting an uncorroborated OCT/MATE mechanism as established or omitting CYP1A2 uncertainty. |
| DDI057 | TKI-specific uncertainty; conditional maximum review priority for EFV/nilotinib with QT context. |
| DDI058 | Bedaquiline: quantified PK only where supported (LPV/r); no universal weekly ECG or fixed dose recommendation. |
| DDI059 | Distinguish sevelamer from mineral-containing phosphate binders; do not apply a blanket fixed two-hour separation. |

## Technical verification

- `node kb/dev/ddi_participants.js`: deterministic generation of production and development JSON from the reviewed generator; identical JSON blobs `51ccd84e50d5f89bcc56dcd0effc65b2f9be8634`. Generator blob `b7bb3e2a2a8c0ffe95cbe2d3734c00270d0cde17`; engine blob `7c4eac97232d40641a2ba4fe51046c3d2f553553`. Baseline KB blob `59949c4c51770f62bb8d56783e09acef39817e7f`.
- `npm test`: 37 suites, 42,573 passing assertions, zero failures (includes 18,013 phase-9A assertions).
- `node tests/ddi-phase9a.test.js`: 18,013 passing assertions, zero failures. 2,380 synthetic baseline rows (1,568 existing, 182 candidate, 630 product contexts), exact active/inactive states and alert IDs, pair-level guidance/status/priority/severity, exports and 12 mixed contexts; candidate coverage unchanged.
- `node tests/ddi-audit-2026-12.js --strict`: 666/666 checks, no failures; 59 rules, 320 pairs, KB 1.12.0.
- Comparison of generated KB with pre-phase JSON confirms unchanged participants, statuses and exclusions across all 59 IDs. No known regression in the checked scenarios; this is not proof of exhaustive sensitivity or clinical validity.

## Release gates and rollback

Independent pharmacist review remains required (`pending_independent_clinical_validation`). Record reviewer, date, source/section, decision and rationale for each pair-level discrepancy. Especially resolve historical SQV, EFV/methadone product-specific contraindication, provisional ETR and riluzole, and uncertain oncology combinations. Await GitHub CI before considering integration. Do not treat this implementation as clinical certification or a substitute for review of an individual patient's therapy.

Phase 9B is separate and not authorized by phase 9A: candidate false negatives, new combinations, potential removals/exclusions and additional coverage require documented evidence and explicit approval. No production merge is performed by this branch author. Rollback: revert the phase 9A PR merge/squash commit on a separate revert branch, run the full suite and strict audit, then integrate the revert through a reviewed PR; no history rewriting.
