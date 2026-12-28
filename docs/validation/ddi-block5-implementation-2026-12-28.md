# Bloque 5 — implementación aprobada y regresión (28/12/2026)

Base main b9375af3514d8408c44981aecae597711da8a82c (PR87 fusionado). Expediente: [PR87](https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/87), ddi-block5-approval-2026-12-28.md y TSV baseline. El responsable autorizó expresamente las ocho propuestas, incluida la ampliación DDI032, en conversación. No equivale a validación clínica independiente ni aprobación de tratamiento individual. Fuentes verificadas y trazadas en cada regla.

## Alcance
- DDI005: 4 pares, triazolam CI formal, midazolam MAJOR/MAXIMUM con CI condicionada a vía; ni una mención oral ni IV confirma por sí sola la vía para clasificar el estatus individual, no suprimir parenteral. CI formal por triazolam prevalece cuando coexiste.
- DDI021: MAJOR para 2 pares, not_recommended; no CI formal ni alternativa automática; alertas paralelas de corticosteroides preservadas.
- DDI029: MAJOR para 2 pares, vigilancia de tolerabilidad, efectos centrales y CV, no ajuste o sustitución automáticos.
- DDI032: MAJOR para 10 pares, +4 oxicodona/tramadol con RTV/COBI, orientación diferenciada por opioide y formulación; no asumir vía, tolerancia ni indicación, no modificar tratamiento automáticamente.
- DDI035: MAJOR para 4 pares, mecanismo y consecuencias por molécula; dexametasona bidireccional, metilprednisolona sistémica/local requiere valoración. Sin retirada brusca ni restricción de detección por duración o vía.
- DDI037: 6 pares; RTV/diazepam CI formal, COBI/diazepam MAJOR, alprazolam/clonazepam MODERATE; máxima gravedad efectiva si coexisten, sin retirar bruscamente. Gravedad base MAJOR conservadora, no CI universal.
- DDI051: CI ambos pares, retirar sustitutos y cirugía automática.
- DDI060: MODERATE ambos, diferenciar potenciador y cronología, monitorización individual.
- Ocho únicas reglas modificadas. 59 activas, 318 pares únicos, 61 entradas contando dos merged; gravedad base 12 CI, 33 MAJOR, 14 MODERATE. El recuento por caso usa los pares activos.
- BIC/COBI–metformina quedan pendientes de aprobación específica, ni se añaden ni extrapolan. No se calcula exposición residual a medicamentos suspendidos.

## Hallazgo técnico durante pruebas de marca
Los casos Seretide/Advair no reconocían ninguno de los dos ingredientes antes de esta corrección; se reprodujo el defecto en las pruebas adicionales de DDI021 + DDI010. Se incluye corrección limitada de reconocimiento comercial (no cambia reglas clínicas ni añade pares): drug_combinations.json 1.4.0, Seretide/Accuhaler y Advair/Diskus/HFA → fluticasona + salmeterol. Composición verificada en [CIMA Seretide 4.1/2](https://cima.aemps.es/cima/dochtml/ft/63796/FT_63796.html), [CIMA Accuhaler 2](https://cima.aemps.es/cima/pdfs/es/ft/62668/62668_ft.pdf#page=1), [DailyMed Advair Diskus, composición](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=cf306656-0d4c-4edd-9d6a-3471f99484e6) y [DailyMed Advair HFA, composición](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=dfaca6f9-3277-47b2-319d-1377917cb54c), consultadas 28/12/2026. Dos alertas independientes cuando activos con potenciador; si negado/suspendido, ambos inactivos; reinicio y duplicidad verificados. No se modifica la ficha clínica de DDI010 ni la lógica de reconciliación.

## Verificación reproducible
- `npm test`: 35 suites, 18 273 comprobaciones, 0 fallos tras corregir el hallazgo de marcas; la ejecución inicial reveló 4 fallos de reconocimiento de Seretide, ahora corregidos.
- `node tests/ddi-audit-2026-12.js`: 662/662, 59 reglas, 318 pares únicos.
- `node tests/ddi-block5.test.js`: 3 197 comprobaciones, 0 fallos; 462 escenarios del TSV (392 existentes, 56 ampliaciones, 14 candidato diferido). Estado activo/inactivo exacto, reconocimiento, alerta por par, gravedad y estatus, marcas, vía de midazolam, mezcla y máxima gravedad, negación/suspensión/reinicio/duplicidad, alertas independientes, pasos 4/6, texto y CSV.
- `node kb/dev/ddi_participants.js`: idempotencia, DEV/PROD idénticas. Blob KB 8934cfdb880c57451bac611ce235df382df54b79; motor d761752f47752d08fdbc077452591e9b3d4e2d08; combinaciones c9842b10c7437715f5bd88af64aaa640eb3f06d6.
- Pruebas sintéticas no certifican validez clínica ni detección exhaustiva; revisión farmacéutica independiente pendiente. No datos personales ni despliegue directo.

## Rollback
Rama clinical/ddi-block5-2026-12-28. Una vez fusionado, revertir merge (o squash si se usa squash) y repetir suite para versión restaurada; nunca reescribir historial. Antes de fusión, cerrar PR. CI remota y validación farmacéutica independiente son puertas de aceptación; no se afirma que estén completas hasta confirmación.
