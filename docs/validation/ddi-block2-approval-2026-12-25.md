# Bloque 2 — expediente de decisión farmacéutica DDI (2026-12-25)

**Estado: PROPUESTA, NO APROBADA.** Revisor farmacéutico: pendiente de identificación, firma/fecha y decisión por ID. No modifica KB, taxonomía, motor ni interfaz. No constituye protocolo de prescripción. Aprobación del PR documental no equivale por sí misma a aceptación clínica. Base main 57a8be238ca14fb947bed1b47275ed0c997f93c8 (PR79 integrado, CI clínica exitosa); KB v1.6.0, blob bf0ee1566c052924783cc410dbb3f5922b779b0a, motor blob e587a8eaf1c19ea37c5c0ce9d33ab95456520303. Inventario: 59 reglas / 308 pares. Fuentes: fichas técnicas CIMA/AEMPS consultadas 25/12/2026, apartados indicados. Prevalece ficha aplicable a producto/indicación en España; contrastar versiones y discrepancias al firmar; las guías de otras jurisdicciones no sustituyen la ficha técnica. No se asigna evidencia de seguridad a combinaciones no estudiadas.

## Decisiones propuestas (ocho IDs, 25 pares existentes)

### DDI019 — RTV/COBI + quetiapina, pimozida, lurasidona (6 pares)
Actual: CONTRAINDICATED, pero ofrece inicio de quetiapina 12,5–25 mg. Discrepancia: ficha UE de quetiapina contraindica inhibidores CYP3A4; Norvir incluye quetiapina y pimozida; Latuda explicita RTV/COBI; Evotaz documenta las contraindicaciones. Para COBI/quetiapina la base es también inferencia de clase por inhibición CYP3A, no estudio directo de todas las pautas.
Propuesta: mantener 6 pares, gravedad y mecanismo; eliminar pauta de inicio y cualquier permiso implícito.
- ES: «Combinación contraindicada con inhibidores potentes del CYP3A según las fichas técnicas aplicables. Riesgo de toxicidad antipsicótica grave. Revisión farmacéutica y del equipo prescriptor; no iniciar ni ajustar automáticamente.»
- EN: “Combination contraindicated with strong CYP3A inhibitors according to applicable product information. Risk of serious antipsychotic toxicity. Pharmacist and prescribing-team review; do not initiate or adjust automatically.”
Fuentes: [Seroquel 4.3/4.5](https://cima.aemps.es/cima/dochtml/ft/63054/FichaTecnica_63054.html), [Norvir 4.3/4.5](https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html), [Latuda 4.3/4.5](https://cima.aemps.es/cima/dochtml/ft/114913002/FT_114913002.html), [Evotaz 4.3/4.5](https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html).

### DDI022 — efavirenz/nevirapina + voriconazol (2 pares)
Actual: CONTRAINDICATED para ambos; mecanismo, toxicidad y pauta de duplicar voriconazol extrapolados desde EFV. La ficha de voriconazol contraindica dosis estándar con EFV ≥400 mg/día; excepción regulada exige modificar ambos fármacos; NVP carece de estudio específico y requiere evaluación de concentraciones/eficacia. No extrapolar cifras de EFV a NVP.
Propuesta: EFV: riesgo/orden de alerta máximo, etiqueta de contraindicación condicionada a dosis/pauta; verificar manualmente incluso si el texto menciona dosis. NVP: MAJOR/no contraindicación formal demostrada por estas fuentes, mantener detección; no automatizar dosis ni suponer que la ausencia de contraindicación equivale a seguridad. Separar mecanismo/consecuencia por par, EFV bidireccional y NVP posible reducción de exposición antifúngica por inducción, sin magnitud cuantificada.
- ES EFV: «Contraindicación dependiente de pauta y dosis. La excepción de ficha técnica requiere ajuste coordinado de ambos medicamentos y supervisión especializada. Verificar la pauta completa; no ajustar automáticamente.»
- EN EFV: “Contraindication depends on regimen and dose. The product-label exception requires coordinated adjustment of both drugs and specialist oversight. Verify the full regimen; do not adjust automatically.”
- ES NVP: «Posible reducción de la exposición a voriconazol; interacción clínica no caracterizada. Revisar eficacia antifúngica, toxicidad y necesidad de monitorización farmacocinética con el equipo especialista.»
- EN NVP: “Possible reduction in voriconazole exposure; clinical interaction not characterized. Review antifungal efficacy, toxicity and need for therapeutic drug monitoring with the specialist team.”
Fuentes: [voriconazol 4.3/4.5](https://cima.aemps.es/cima/dochtml/ft/90690/FT_90690.html), [voriconazol 4.5](https://cima.aemps.es/cima/dochtml/ft/81100/FT_81100.html), [Viramune EMA, 4.5](https://www.ema.europa.eu/es/documents/product-information/viramune-epar-product-information_es.pdf).

### DDI040 — RTV/COBI + ibrutinib (2 pares)
Actual: MAJOR; recomienda 140 mg para inhibidores moderados, llama contraindicación a los fuertes y afirma ×10 con COBI. Imbruvica distingue moderados (280 mg en el contexto de la ficha) y fuertes (evitar; si excepcional, ajuste o interrupción breve según ficha). No extrapolar magnitud de estudios con otros inhibidores.
Propuesta: conservar MAJOR y ambos pares; quitar multiplicador específico no fundamentado y pauta automática.
- ES: «Evitar la asociación con inhibidores potentes de CYP3A. Si resulta imprescindible, el especialista en hematología debe valorar la modificación o interrupción temporal conforme a la ficha técnica y a la situación clínica.»
- EN: “Avoid coadministration with strong CYP3A inhibitors. If unavoidable, the hematology specialist must assess dose modification or temporary interruption according to product information and clinical context.”
Fuentes: [Imbruvica 4.2/4.5](https://cima.aemps.es/cima/dochtml/ft/114945010/FT_114945010.html).

### DDI045 — RTV/COBI + dabigatrán (2 pares)
Actual: MODERATE; propone reducción y otros ACOD. Hallazgo crítico: Tybost, Evotaz, Genvoya, Stribild y Rezolsta contraindican dabigatrán; Symtuza documenta monitorización y reducción de dosis en 4.5. Pradaxa no recomienda el uso con inhibidores de proteasa VIH como ritonavir; la ficha del producto exacto, indicación y función renal importan. No se pudo cotejar directamente la última revisión PDF EMA de Rezolsta y Symtuza; reconciliar discrepancia CIMA con versiones vigentes antes de aprobar el mapeo. No inferir Symtuza partiendo solo de DRV/COBI ni generalizar entre productos.
Propuesta: elevar gravedad base MODERATE→MAJOR como mínimo, COBI sin producto confirmado: prioridad máxima, etiqueta «Posible contraindicación: verificar producto», sin reclasificación a bajo riesgo; producto verificado de la lista de contraindicación: CONTRAINDICATED tras validación de ficha; Symtuza verificado: MAJOR y manejo condicionado por especialista, no declarar permitido ni extrapolar; RTV: MAJOR y revisión de no recomendación. Si ambigüedad, conflicto de fichas o información incompleta, conservar prioridad máxima en COBI y requerir verificación manual. No cambiar anticoagulante automáticamente. Mantener dos pares canónicos.
- ES: «Riesgo hemorrágico grave por interacción con P-gp. Verificar el producto antirretroviral exacto, ficha técnica vigente, indicación, función renal y tratamiento anticoagulante. Algunas combinaciones con cobicistat están contraindicadas; no sustituir ni ajustar el anticoagulante automáticamente. Revisión farmacéutica y del equipo prescriptor.»
- EN: “Serious bleeding risk from P-gp interaction. Verify the exact antiretroviral product, current product information, indication, renal function and anticoagulant regimen. Some cobicistat combinations are contraindicated; do not automatically substitute or adjust anticoagulation. Pharmacist and prescribing-team review.”
Fuentes (4.3/4.5): [Tybost](https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html), [Evotaz](https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html), [Genvoya](https://cima.aemps.es/cima/dochtml/ft/1151061001/FT_1151061001.html), [Stribild](https://cima.aemps.es/cima/dochtml/ft/113830001/FT_113830001.html), [Rezolsta](https://cima.aemps.es/cima/dochtml/ft/114967001/FT_114967001.html), [Symtuza](https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html), [Pradaxa](https://cima.aemps.es/cima/dochtml/ft/08442011/FT_08442011.html). Contraste complementario [NIH](https://clinicalinfo.hiv.gov/es/node/9220), no sustituye ficha UE.

### DDI046 — RTV/COBI + rivaroxabán/apixabán (4 pares)
Actual: MAJOR; afirma contraindicación y ofrece warfarina/cambio TAR. Xarelto y Eliquis no recomiendan coadministración con inhibidores potentes duales CYP3A/P-gp; no equiparar automáticamente no recomendado y contraindicación formal.
Propuesta: MAJOR, 4 pares sin cambios; alinear estatus regulatorio y suprimir recomendación automática. Corregir discrepancia de traducción FA/ETV vs AF/stroke a AF/VTE.
- ES: «Coadministración no recomendada con inhibidores potentes de CYP3A4/P-gp por riesgo hemorrágico. Revisión individualizada de indicación, función renal, riesgo hemorrágico y opciones terapéuticas junto con el equipo prescriptor; sin sustitución ni ajuste automático.»
- EN: “Coadministration with strong CYP3A4/P-gp inhibitors is not recommended due to bleeding risk. Individually review indication, renal function, bleeding risk and therapeutic options with the prescribing team; no automatic substitution or dose adjustment.”
Fuentes: [Xarelto 4.4/4.5](https://cima.aemps.es/cima/dochtml/ft/08472007/FT_08472007.html), [Eliquis 4.4/4.5](https://cima.aemps.es/cima/dochtml/ft/111691014/), [Tybost 4.5](https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html).

### DDI049 — RTV/COBI + ergotamina/dihidroergotamina (4 pares)
Actual: CONTRAINDICATED; sugiere triptanes genéricamente. Eletriptán también tiene contraindicación con inhibidores potentes CYP3A.
Propuesta: mantener gravedad/pares; eliminar alternativa automática; eletriptán no se incorpora en este bloque.
- ES: «Combinación contraindicada por riesgo de ergotismo e isquemia grave. Revisar el tratamiento de la migraña con el equipo prescriptor y verificar las interacciones de cada alternativa específica.»
- EN: “Combination contraindicated due to risk of ergotism and severe ischemia. Review migraine therapy with the prescribing team and verify interactions for each specific alternative.”
Fuentes: [Norvir 4.3/4.5](https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html), [Tybost 4.3/4.5](https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html), [eletriptán 4.3/4.5](https://cima.aemps.es/cima/pdfs/es/ft/83611/83611_ft.pdf).

### DDI053 — TAF + inductores (3 pares actuales + 3 propuestos)
Actual: MAJOR; rifampicina, carbamazepina, Hypericum. Recomienda «cambiar TDF a TDF» y TAF+DTG ajustado; comparación de efecto con TDF no sustentada. Descovy desaconseja coadministración con otros inductores. Biktarvy contraindica rifampicina e Hypericum por el régimen; preservar alertas independientes de BIC y no asumir indicaciones VIH/VHB equivalentes.
Propuesta: conservar MAJOR y los 3 pares actuales; ampliar participants_b solo con IDs canónicos existentes rifabutin, phenobarbital, phenytoin (+3 pares, total previsto 311 global); actualizar drug_b. Rifapentina y oxcarbazepina ausentes del diccionario: pendiente de alcance taxonómico separado, no declarar cobertura. Eliminar comparaciones y sugerencias de sustitución.
- ES: «Evitar la coadministración de TAF con los inductores identificados por riesgo de reducción de exposición y pérdida de eficacia antiviral. Revisar régimen completo, indicación y alternativas con el equipo especialista; no cambiar el régimen automáticamente.»
- EN: “Avoid coadministration of TAF with the identified inducers due to reduced exposure and potential loss of antiviral efficacy. Review the full regimen, indication and alternatives with the specialist team; do not automatically change the regimen.”
Fuentes: [Descovy 4.4/4.5](https://cima.aemps.es/cima/dochtml/ft/1161099001/FT_1161099001.html), [Biktarvy 4.3/4.5](https://cima.aemps.es/cima/dochtml/ft/1181289001/FT_1181289001.html), [Vemlidy 4.5](https://cima.aemps.es/cima/dochtml/ft/1161154001/FT_1161154001.html).

### DDI056 — RTV/COBI + venetoclax (2 pares)
Actual: CONTRAINDICATED de forma general, y recomienda cambio TAR. Venclyxto contraindica inhibidores potentes durante inicio/escalado de LLC; en LMA y tras escalado LLC hay rutas de ajuste bajo especialista. No extrapolar cifras PK sin contexto ni asumir fase/indicación.
Propuesta: conservar pares y prioridad máxima si contexto desconocido; etiqueta «Contraindicación condicionada, verificar indicación y fase»; LLC inicio/escalado confirmados: CONTRAINDICATED; otros contextos verificados: MAJOR solo tras revisión y aprobación del especialista (si el motor no tiene datos estructurados verificables, mantener prioridad máxima sin reclasificar). No automatizar ajuste/cambio TAR.
- ES: «Riesgo de toxicidad grave y síndrome de lisis tumoral. Contraindicado con inhibidores potentes durante inicio/escalado de LLC. En otros contextos la ficha contempla manejo específico por hematología. Verificar indicación, fase y pauta; no ajustar automáticamente.»
- EN: “Risk of serious toxicity and tumor lysis syndrome. Contraindicated with strong inhibitors during CLL initiation/ramp-up. Other contexts have hematology-directed management in the product information. Verify indication, phase and regimen; do not adjust automatically.”
Fuente: [Venclyxto 4.2 (tabla 7), 4.3/4.5](https://cima.aemps.es/cima/dochtml/ft/161138002/FT_161138002.html).

## Evidencia sintética previa a modificación
El archivo adjunto ddi-block2-baseline-2026-12-25.tsv registra los resultados observados (no una suite de regresión nueva): par, lengua, texto, estado esperado, medicamentos detectados activos e inactivos, IDs de alerta. 25 pares vigentes × 7 escenarios × 2 lenguas = 350/350 reconocimiento de ambos fármacos y concordancia de presencia/ausencia del ID esperado; 3 candidatos TAF × 14 = 42/42 reconocidos, 12 ausencias esperadas por suspensión/negación y 30 ausencias de DDI053 cuando la combinación está activa (déficit de cobertura, no fallo de reconocimiento). Escenarios: activo, suspensión, negación, negación de suspensión, reinicio, repetición, suspensión futura. El registro inactivo puede conservar menciones históricas tras reinicio; la detección usa estado activo y la alerta se conserva. Resultados no prueban todas las formas de lenguaje ni equivalen a validación clínica. Duplicados evaluados por unicidad del ID para cada par, no por el número de tarjetas UI.

Sondas de producto observadas: Genvoya/quetiapina → DDI019 CI con texto problemático; Viramune/voriconazol → DDI022 CI incondicionada; Tybost, Genvoya y Symtuza/dabigatrán → DDI045 MODERATE sin distinción; Genvoya/Xarelto, Norvir/Eliquis → DDI046 MAJOR; Descovy + rifabutina/fenobarbital/fenitoína → fármacos detectados sin DDI053; rifapentina y oxcarbazepina no reconocidas; Symtuza/Venclyxto → DDI056 CI tanto con contexto LLC escalado como LMA.

## Condiciones de implementación y aceptación (futura, solo tras aprobación)
Separar prioridad de alerta de estatus regulatorio; no reducir prioridad de casos ambiguos. DDI022/045/056 requieren semántica por par/contexto; si no existe dato verificable en el motor, mostrar alerta conservadora con etiqueta de incertidumbre, sin inferir producto/indicación/fase/dosis a partir de texto libre no validado. Si diversos pares activan el mismo ID, una alerta agregada conserva detalles de cada par y máxima prioridad; no ocultar mecanismos independientes; misma semántica en ES/EN, filtros, importaciones y exportación. Si no es posible con garantías, separar subfase técnica y pedir revisión antes de desplegar.

Reejecutar suite completa existente y casos de este documento. Mantener 59 IDs; 308 pares existentes sin pérdida, 311 previstos si se aprueban tres adiciones; 350 casos anteriores sin regresión conocida, nuevas 42/42 concordantes (30 positivos, 12 negativos), deduplicación y trazabilidad por par. Probar sin producto/indicación, dosis desconocida, marcas/esquemas exactos y ambiguos, coexistencia EFV/NVP o RTV/COBI, varios anticoagulantes, cambio de marca, negación de contexto, inicio/escalado LLC vs LMA, texto contradicho, estado histórico y reinicio; verificar prioridad/estatus/gestión ES/EN, exportación y UI. Auditar que ningún tratamiento se cambie automáticamente y que ninguna alerta quede suprimida por una inferencia de contexto. Pruebas exclusivamente sintéticas. Registrar evidencias, resultados y commits exactos; CI completa verde antes de merge, revisión farmacéutica explícita y rollback por revert del PR implementador, sin reset. No liberar con discrepancias de ficha o baselines pendientes.

Hallazgo adicional fuera de bloque: Tybost/Symtuza con clopidogrel figura como no recomendado en 4.5; revisar cobertura en siguiente expediente, sin modificar DDI034 ni ampliar aquí. Rifapentina/oxcarbazepina, eletriptán: taxonomía/cobertura futura.

## Acta de decisión
Cada fila pendiente; aprobar/rechazar/solicitar cambios individualmente, incluyendo cambios de severidad y altas de pares. Registrar revisor farmacéutico, fecha, fuente/versión clínica confirmada y excepciones. El merge de este documento no autoriza implementación.
| ID | Cambio sometido a aprobación | Decisión |
|---|---|---|
| DDI019 | retirar pauta quetiapina | Pendiente |
| DDI022 | EFV condicionado; NVP MAJOR; texto por par | Pendiente |
| DDI040 | corregir manejo, no pauta ni multiplicador | Pendiente |
| DDI045 | MAJOR mínimo; mapeo por producto tras reconciliar fichas; máxima prioridad si COBI ambiguo | Pendiente |
| DDI046 | mantener MAJOR; no recomendación en vez de CI general | Pendiente |
| DDI049 | retirar alternativa de clase | Pendiente |
| DDI053 | mantener MAJOR; incorporar 3 pares; corregir texto | Pendiente |
| DDI056 | alerta máxima si contexto desconocido; estatus según indicación/fase verificada | Pendiente |
