# Fase 9B — expediente de ampliación de cobertura para aprobación farmacéutica

Fecha 2026-12-29; base main `323ad780ce9a4bd595146cebc8b461956303de9e` (PR #94 fusionado). KB 1.12.0, 59 reglas, 320 parejas; blobs KB `51ccd84e50d5f89bcc56dcd0effc65b2f9be8634`, motor `7c4eac97232d40641a2ba4fe51046c3d2f553553`. **Documento de propuesta, no aprobación clínica ni cambios de reglas.** Referencias previas: [bloque 7](ddi-block7-approval-2026-12-28.md), [bloque 8](ddi-block8-approval-2026-12-28.md), [fase 9A](ddi-phase9a-implementation-2026-12-29.md). Reevaluación de fuentes oficiales a 29/12/2026. Evidencia por ficha y jurisdicción, no necesariamente ensayo directo de cada pareja.

## Reproducción de brechas sobre main tras 9A

Ejecutar desde raíz `node docs/validation/ddi-block7-probe-2026-12-28.js > /tmp/9b7.tsv` y `node docs/validation/ddi-block8-probe-2026-12-28.js > /tmp/9b8.tsv`. Comparar con los TSV versionados: 2.380 filas, mismas columnas no relacionadas con gravedad en todas las filas; 80 cambios de gravedad esperados de 9A. Auditoría estricta `node tests/ddi-audit-2026-12.js --strict`: 666/666. Los casos son sintéticos ES/EN, concurrente, suspensión, negación, negación de suspensión, reinicio, repetición y suspensión futura. Ningún duplicado de ID/nombre activo en esta matriz.

| Alcance | Filas | Coexistencias | Coexistencias sin alerta objetivo | No coexistencias con alerta objetivo | Estado incorrecto |
|---|---:|---:|---:|---:|---:|
| 112 parejas vigentes | 1568 | 1120 | 0 | 0 | 0 |
| 13 parejas propuestas | 182 | 130 | 130 | 0 | 28 |
| 45 contextos producto/sustancia | 630 | 450 | 400 | 0 | 140 |

Las 400 coexistencias sin alerta en productos incluyen 300 correspondientes a seis inductores × cinco productos × diez positivos; 50 rifabutina; 50 dexametasona (incluye 20 en CAB sin RPV, que no justifican una CI de RPV). Las 50 restantes sí detectan hipérico. No son 530 falsos negativos clínicos confirmados: escenarios repetidos, contextos sin vía/dosis y algunas asociaciones permitidas. Las 168 filas con estado incorrecto corresponden a tres sustancias no reconocidas (nicardipino, rifapentina, oxcarbazepina); no equivalen a 168 pacientes. Reinicios legítimamente conservan antecedente histórico no activo. No modificar la aserción de estado en fase posterior para esconder errores.

## 9B.1 — primera propuesta para autorización: parejas CI explícitas y alcance acotado

- Nueva regla candidata para CAB y RPV × seis inductores: rifampicina/rifampin/rifampicin, rifapentina/rifapentine, carbamazepina/carbamazepine, oxcarbazepina/oxcarbazepine, fenitoína/phenytoin, fenobarbital/phenobarbital. Doce parejas de ingredientes, CI de ficha, prioridad máxima. Fuente [Vocabria oral 4.3/4.5](https://cima.aemps.es/cima/dochtml/ft/1201481001/FT_1201481001.html), [Vocabria IM 4.3/4.5](https://cima.aemps.es/cima/dochtml/ft/1201481003/FT_1201481003.html), [Apretude oral 4.3/4.5](https://cima.aemps.es/cima/dochtml/ft/1231760001/FT_1231760001.html), [Apretude IM 4.3/4.5](https://cima.aemps.es/cima/dochtml/ft/1231760002/FT_1231760002.html), [Rekambys 4.3/4.5](https://cima.aemps.es/cima/dochtml/ft/1201482002/FT_1201482002.html), [Edurant 4.3/4.5](https://cima.aemps.es/cima/dochtml/ft/11736001/FT_11736001.html), [Cabenuva FDA 4/7](https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/212888Orig1s017lbl.pdf). Disminución de exposición por inducción UGT/CYP3A; pérdida de efecto y riesgo de resistencias. No añadir hipérico (DDI036 ya cubre), ni rifabutina/dexametasona de forma genérica. Alias rifapentina y oxcarbazepina: verificar todas las reglas para evitar activaciones incidentales; declarar cualquier solapamiento antes de implementar. Una sola alerta para CAB+RPV de la misma regla con ambas parejas/evidencias, no dos por marca/ingrediente.
- DDI047: añadir exclusivamente bictegravir–dofetilida, CI en [FDA Biktarvy 4/7, revisión 07/2025](https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/210251s023lbl.pdf). [Biktarvy AEMPS 4.3](https://cima.aemps.es/cima/dochtml/ft/1181289001/FT_1181289001.html) no enumera dofetilida; expresar jurisdicción, no convertir en CI española por inferencia. Prioridad máxima; no contraindicar el grupo INI entero.
- Recuento previsto únicamente si se aprueba y se verifica el diff: 60 reglas, 333 parejas (13 nuevas). Sin modificaciones de otras reglas ni cambios de terapéutica automática. Estado de validación independiente pendiente.
- Texto ES propuesto CAB/RPV: «La combinación con este inductor está contraindicada en las fichas citadas por el riesgo de pérdida de exposición al antirretroviral. Verificar producto y medicación actual; revisión prioritaria con el equipo asistencial. No ajustar ni suspender automáticamente». EN: “Co-administration with this inducer is contraindicated in the cited product labeling because antiretroviral exposure may decrease. Verify the product and current medications; priority specialist review. Do not automatically adjust or discontinue.”

## 9B.2 — no incluir todavía: interacciones condicionadas por contexto

| Contexto | Rifabutina | Dexametasona |
|---|---|---|
| Cabenuva / Rekambys IM o CAB+RPV IM confirmado | CI por RPV (FDA/EMA) | CI si sistémica y repetida; dosis única exceptuada |
| Edurant oral confirmado | revisión de pauta según ficha; no CI universal, no extrapolar a FDC | misma excepción sistémica/dosis única |
| Vocabria oral | no ajuste por CAB oral solo, comprobar plan IM/RPV | no inferir CI por CAB solo |
| Vocabria IM | no recomendado | no inferir CI por CAB solo |
| Apretude oral | no ajuste por CAB oral solo | no inferir CI por CAB solo |
| Apretude IM | pauta específica según ficha, no automatizar | no inferir CI por CAB solo |
| Vía/indicación desconocida | revisión condicionada, no CI automática ni garantía de seguridad | RPV: revisión condicionada máxima si no se puede descartar exposición sistémica repetida |

Fuentes enlazadas en 9B.1, secciones 4.3/4.4/4.5. Casos puntuales sobre la base: `Vocabria oral. Rifabutina.` y `Vocabria intramuscular. Rifabutina.` producen CAB con `route:null` en ambos; `Apretude IM. Rifabutin.` produce CAB con `route:null`. `Edurant. Dexametasona dosis única.` y `Rekambys. Dexamethasone systemic daily.` no distinguen vía del corticoide (`route:null`). Esta limitación impide una clasificación contextual fiable, aunque se reconoce la marca Edurant oral y Rekambys IM. No inferir rutas ambiguas ni utilizar una sola expresión regular para acreditar duración. `Se suspendió Cabenuva. Toma rifampicina.` mantiene CAB/RPV inactivos correctamente; la exposición residual de depot puede persistir tras suspensión (Apretude IM 4.4; Rekambys/Vocabria 4.4). Requiere aviso contextual separado si fecha/vía permiten sospecha de exposición residual, no reactivar una medicación histórica ni garantizar ausencia de exposición. Antes de reglas nuevas exigir representación de producto/vía/indicación, dosis repetida/sistémica y fechas con estado desconocido explícito, pruebas de ambigüedad y contrapruebas. Aprobación separada.

## 9B.3 — otras 12 candidatas originales (aprobación separada)

| Parejas | Propuesta | Evidencia y limitaciones |
|---|---|---|
| EFV–moxifloxacino, EFV–haloperidol, EFV–ziprasidona | Prioridad máxima; adjudicar CI específica según producto/vía, riesgo QT; no añadir a toda la matriz DDI009 | [EFV 4.3/4.5](https://cima.aemps.es/cima/dochtml/ft/79191/FichaTecnica_79191.html); [moxifloxacino 4.3](https://cima.aemps.es/cima/dochtml/ft/78062/FichaTecnica_78062.html), [haloperidol 4.3/4.5](https://cima.aemps.es/cima/dochtml/ft/58343/FichaTecnica_58343.html), [ziprasidona 4.3/4.5](https://cima.aemps.es/cima/dochtml/ft/80958/FT_80958.html). Advertencias respaldadas, no evidencia clínica directa de cada pareja. |
| EFV/ETR–bedaquilina | MAJOR, evitar, mecanismo inducción distinto de DDI058 inhibición | [Sirturo 4.5](https://cima.aemps.es/cima/dochtml/ft/113901001/FT_113901001.html) enumera EFV/ETR; no extrapolar porcentaje de rifampicina a ellos. |
| EFV–bupropión | MODERATE, revisión de respuesta, sin ajuste automático | [EFV 4.5](https://cima.aemps.es/cima/dochtml/ft/79191/FichaTecnica_79191.html) cuantifica descenso AUC de bupropión del 55% en estudio específico. |
| COBI–diltiazem/verapamilo/nicardipino; RTV–diltiazem | MODERATE vigilancia, diferenciar conducción de efectos vasculares, verificar vía | [Tybost 4.5](https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html) cita los tres, predicción; [Norvir 4.5](https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html) cita diltiazem. |
| RTV–verapamilo/nicardipino | Pendientes de confirmar ficha del régimen/producto y vía, no activar solo por analogía | Norvir no los enumera en su tabla BCC consultada. No asumir equivalencia Tybost/Norvir; para nicardipino también falta alias. |

Hallazgo adicional fuera de los 13 pares originales: EFV–diltiazem sin alerta en prueba puntual; ficha EFV 4.5 demuestra descenso AUC de diltiazem (69% en estudio). Registrar para próxima adjudicación, no incorporarlo ni mezclarlo con la dirección opuesta de interacciones por potenciadores. La ficha Biktarvy también enumera otros inductores no recomendados; la posible cobertura y solapamientos requieren revisión aparte, no se presume ausencia de alerta sin pruebas. No ampliar 9B.1 por estos hallazgos.

## Puertas de aprobación, regresión y rollback

- [ ] Aprobar o rechazar por separado 9B.1 (12 parejas CAB/RPV y una BIC), 9B.2 (diseño contextual y exposición residual), 9B.3 (QT, bedaquilina, bupropión, BCC). Registrar farmacéutico independiente, fecha, fuente/sección y conclusión por pareja/contexto; ninguna fusión documental implica aprobación.
- [ ] Tras aprobación 9B.1: rama propia; test positivo ES/EN de cada pareja e identificación marca/principio activo, suspensión/negación/reinicio de cualquiera de ambos, repetición, negación de suspensión, futuro, cronología y combinaciones; no activar otras parejas nuevas. Casos negativos explícitos rifabutina/dexametasona permanecen como brechas pendientes de adjudicación, no «seguras». Preservar todos los resultados positivos y negativos preexistentes no afectados, verificar estados, cobertura, deduplicación, exportación y referencias. Versionar KB y actualizar auditoría estricta, contadores y pruebas de 9A solo según delta aprobado. Ejecutar suite completa, comparar exactamente parejas y verificar CI de GitHub. Revisar la regla original hipérico aparte si las fichas discrepan; no eliminar RAL–hipérico/DTG–riluzol sin decisión explícita.
- [ ] Rollback por reversión del commit de integración desde rama independiente, suite íntegra y auditoría estricta; no reset/force push. Revertir este expediente documental no cambia producción.
