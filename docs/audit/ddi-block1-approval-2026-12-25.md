# Bloque 1 — Propuesta exacta para aprobación farmacéutica
25-12-2026 | Deriva de [PR77](https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/77). **No implementación, no aprobación registrada.** Versión DDI v1.5.0, 59 reglas activas; blobs prod/dev cc058c78ae6321e3c9e1c642952c9c617569151c; motor 97da6babcc793638201552f02ce69fb372b6c86e; diccionario fcf00f2b745d262c47b25d34b8dff44d69aec67a; combinaciones 8c28f8f3a9093ac47e31b1e2060b2711eee41b7a. Los hashes locales de estos archivos y helpers coinciden con main a fecha de consulta. No se toca la KB, producción, motor ni diccionario en esta rama.

Fuentes consultadas el 25-12-2026. CIMA/EMA 4.3/4.4/4.5 y NIH tablas 24a/24b según fila. No extrapolar indicaciones, formulaciones o dosificaciones. Antes de validar registrar fecha de versión de la ficha vigente y firma del revisor. Estas propuestas son material de revisión, no órdenes de tratamiento.

## 1. Delta clínico solicitado: cuatro IDs, ocho pares nuevos
| ID | Actual | Propuesta exacta | Severidad propuesta | Nuevos pares |
|---|---|---|---|---|
| DDI010 | participants_a: cobicistat; participants_b: fluticasone, budesonide | Añadir ritonavir a participants_a; conservar ambos corticoides; revisar texto de mecanismo, manejo y cascada ES/EN | MAJOR (sin cambio) | ritonavir×fluticasone; ritonavir×budesonide |
| DDI020 | ritonavir × amiodarone, dronedarone | Añadir cobicistat a participants_a; conservar ambos antiarrítmicos; texto específico para cada uno | CONTRAINDICATED (sin cambio) | cobicistat×amiodarone; cobicistat×dronedarone |
| DDI014 | dolutegravir, bictegravir, raltegravir × 6 ingredientes Ca/Mg/Al | Añadir canonical existente ferrous sulfate a participants_b. Mantener los 18 pares existentes y sus alertas de revisión; sustituir instrucción genérica por manejo específico por ARV/catión (ver §3). No deducir formulación ni horario | MAJOR como prioridad actual de revisión, no afirmar gravedad uniforme del par; estratificación posterior con aprobación independiente | dolutegravir×ferrous sulfate; bictegravir×ferrous sulfate; raltegravir×ferrous sulfate |
| DDI034 | efavirenz × clopidogrel | Añadir etravirine a participants_a; corregir mecanismo, consecuencia, manejo y cascada en ambos idiomas; diferenciar incertidumbre | MODERATE (sin cambio) | etravirine×clopidogrel |

Total esperado tras aprobación: 59 reglas activas, 308 pares únicos no excluidos (base 300; +8); ninguna eliminación. Verificar de nuevo el inventario contra main previo a implementación. No introducir nuevos IDs o severidades por defecto. Los ocho pares son propuestas sustentadas, no reglas aprobadas. No ampliar indiscriminadamente a otros inhibidores, antiarrítmicos, esteroides, sales o NNRTI.

## 2. Texto funcional propuesto ES/EN
### DDI010 — RTV/COBI + fluticasona/budesonida
**Evidencia.** [Flusonal CIMA](https://cima.aemps.es/cima/dochtml/ft/60530/FichaTecnica_60530.html), [Flutiform CIMA](https://cima.aemps.es/cima/dochtml/ft/78537/FichaTecnica_78537.html), [Budesonida Easyhaler CIMA](https://cima.aemps.es/cima/dochtml/ft/66671/FT_66671.html), 4.5; [NIH PI, corticosteroides](https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors?view=full). Inhibición CYP3A, aumento de exposición sistémica a esteroides, Cushing e insuficiencia/supresión suprarrenal. La evidencia comprende inhalado/intranasal y budesonida sistémica según producto; no utilizar duración corta como regla para silenciar alertas.

- Mecanismo ES: Ritonavir o cobicistat pueden aumentar la exposición a fluticasona o budesonida por inhibición de CYP3A.
- Mechanism EN: Ritonavir or cobicistat may increase fluticasone or budesonide exposure through CYP3A inhibition.
- Consecuencia ES: Riesgo de efectos sistémicos del corticoide, incluido síndrome de Cushing iatrogénico y supresión suprarrenal.
- Consequence EN: Risk of systemic corticosteroid effects, including iatrogenic Cushing syndrome and adrenal suppression.
- Manejo ES: Revisar vía, dosis, duración y pauta antirretroviral. Evitar la asociación salvo valoración beneficio-riesgo favorable y seguimiento profesional; valorar beclometasona cuando sea apropiada para la indicación y vía. No retirar bruscamente el corticoide ni modificar el TAR automáticamente.
- Management EN: Review route, dose, duration and ART regimen. Avoid coadministration unless professional benefit-risk assessment and monitoring support it; consider beclomethasone when appropriate for the indication and route. Do not abruptly stop the corticosteroid or automatically change ART.
- Cascada ES / EN: Posible toxicidad esteroidea seguida de tratamientos de sus manifestaciones; no inferir causalidad / Possible steroid toxicity followed by treatment of its manifestations; do not infer causality.
- Alcance: no incorporar ciclesonida/mometasona ni otras vías/esteroides no verificados por producto en este bloque. Revisarlos con DDI035 y diccionario en fase posterior. Vía incierta no elimina alerta.

### DDI020 — RTV/COBI + amiodarona/dronedarona
**Evidencia.** Contraindicación explícita de ambos en [Symtuza](https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html), [Rezolsta](https://cima.aemps.es/cima/dochtml/ft/114967001/FT_114967001.html), [Evotaz](https://cima.aemps.es/cima/dochtml/ft/1151025001/FT_1151025001.html), 4.3/4.5. Amiodarona explícita en [Tybost](https://cima.aemps.es/cima/dochtml/ft/113872001/FT_113872001.html) y [Genvoya](https://cima.aemps.es/cima/dochtml/ft/1151061001/FT_1151061001.html); dronedarona no encontrada nominalmente en Genvoya/Tybost, pero [dronedarona ficha 4.3/4.5](https://cima.aemps.es/cima/dochtml/ft/85109/FT_85109.html) contraindica inhibidores potentes de CYP3A4. [Norvir](https://cima.aemps.es/cima/dochtml/ft/96016005/FT_96016005.html). Dejar registrado que dronedarona + COBI en Genvoya/Tybost procede de la contraindicación de clase del concomitante, no de una mención nominal; revisar esa inferencia expresamente en aprobación.
- Mecanismo ES / EN: Inhibición de CYP3A por ritonavir o cobicistat puede aumentar exposición a amiodarona o dronedarona / CYP3A inhibition by ritonavir or cobicistat may increase amiodarone or dronedarone exposure.
- Consecuencia ES / EN: Posible toxicidad grave, incluidas alteraciones del ritmo; toxicidad orgánica específica de cada fármaco / Potential severe toxicity including cardiac rhythm disturbances; drug-specific organ toxicity.
- Manejo ES / EN: Asociación contraindicada según ficha aplicable; requiere revisión prioritaria por farmacia y equipo prescriptor, con reconciliación del TAR y antiarrítmico. No sugerir sustituto ni suspensión automática / Coadministration is contraindicated under the applicable product information; prompt pharmacist and prescriber review of ART and antiarrhythmic regimen is required. Do not automatically suggest a substitute or discontinuation.
- Cascada ES / EN: Posible toxicidad cardiovascular y tratamientos derivados; no inferir causalidad / Potential cardiovascular toxicity and subsequent treatments; do not infer causality.
- Mantener aviso para exposición reciente cuando se documente posible persistencia farmacológica; el matcher activo actual no proporciona cálculo residual. No declarar ausencia de interacción por retirada reciente.

### DDI034 — EFV/ETR + clopidogrel
**Evidencia.** [NIH tabla 24b, antiplatelets](https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-nnrti) contempla menor activación potencial con EFV/ETR y menor exposición a ticagrelor; [Intelence EMA, 4.5 p.14](https://www.ema.europa.eu/en/documents/product-information/intelence-epar-product-information_en.pdf#page=14) desaconseja la combinación por precaución, relevancia clínica no demostrada; [Efavirenz CIMA 4.5](https://cima.aemps.es/cima/dochtml/ft/111742001/FT_111742001.html) indica incertidumbre del efecto neto CYP2C19; [Plavix CIMA 4.5](https://cima.aemps.es/cima/dochtml/ft/98069009/FT_98069009.html) describe el papel CYP2C19. El HTML CIMA de Intelence no devolvió la palabra clopidogrel; EMA y PDF CIMA sí contienen evidencia. Confirmar edición regulatoria vigente. No afirmar pérdida de eficacia demostrada con EFV ni ETR.
- Mecanismo ES / EN: Efavirenz o etravirina pueden reducir la activación del profármaco clopidogrel; EFV presenta incertidumbre sobre efecto neto en CYP2C19, ETR puede inhibirlo / Efavirenz or etravirine may reduce activation of clopidogrel; EFV has uncertain net CYP2C19 effects, ETR may inhibit CYP2C19.
- Consecuencia ES / EN: Posible disminución del efecto antiagregante y riesgo trombótico; relevancia clínica no establecida / Potential reduction in antiplatelet effect and thrombotic risk; clinical significance is not established.
- Manejo ES / EN: Revisión farmacéutica y del equipo prescriptor de indicación, riesgo trombótico/hemorrágico y opciones individualizadas; con ETR se desaconseja la asociación por precaución. No sugerir ticagrelor ni prasugrel como sustitutos automáticos / Pharmacist and prescriber review of indication, thrombotic/bleeding risks and individual alternatives; precautionary avoidance of ETR coadministration. Do not automatically suggest ticagrelor or prasugrel.
- Cascada ES / EN: Posible pérdida de eficacia de antiagregación y complicaciones cardiovasculares; no inferir causalidad / Potential loss of antiplatelet effect and cardiovascular complications; do not infer causality.
- Mantener MODERATE de forma provisional. No ampliación a otros NNRTI o a otros antiagregantes en este bloque.

## 3. DDI014 — diseño de manejo contextual
**Evidencia oficial** [Tivicay CIMA 4.5](https://cima.aemps.es/cima/dochtml/ft/113892005/FT_113892005.html), [Biktarvy CIMA 4.4/4.5](https://cima.aemps.es/cima/dochtml/ft/1181289001/FT_1181289001.html), [Biktarvy EMA 4.5 p.11–12, uso en embarazo](https://www.ema.europa.eu/es/documents/product-information/biktarvy-epar-product-information_es.pdf), [Isentress 400 CIMA 4.5](https://cima.aemps.es/cima/dochtml/ft/07436001/FT_07436001.html), [Isentress 600 CIMA 4.4/4.5](https://cima.aemps.es/cima/dochtml/ft/107436006/FT_107436006.html). El HTML CIMA BIC no muestra los matices de embarazo y zinc del PDF EMA consultado. No aplicar el texto general a embarazo; revisión obligatoria de versión más actual, también para cada combinación fija DTG. La tabla resume evidencia para revisión, no instrucciones individualizadas.

| IR | Antiácidos Al/Mg | Ca / hierro y otros suplementos |
|---|---|---|
| DTG | El antiácido se separa: al menos 6 h antes o 2 h después de DTG | Ca/Fe/Mg en suplementos pueden coadministrarse con alimentos según Tivicay; en ayunas, suplemento ≥6 h antes o ≥2 h después de DTG |
| BIC | BIC ≥2 h antes, o BIC con alimentos ≥2 h después; no simultáneo; embarazo requiere pauta diferenciada | Ca en no embarazadas: permitido simultáneo según EMA. Fe y zinc: BIC ≥2 h antes o juntos con comida. Embarazo: EMA diferencia Ca/Fe/Zn y Al/Mg; no extrapolar. |
| RAL 400 mg dos veces/día | No se recomienda asociación Al/Mg | Carbonato cálcico antiácido: ficha no exige ajuste; hierro: ficha indica que tomarlo ≥2 h después de RAL puede limitar interacción. |
| RAL 1200 mg una vez/día | No se recomienda asociación Al/Mg | Carbonato cálcico: no se recomienda simultáneo; hierro: misma orientación de ficha que RAL 400. |

**Texto base propuesto** (sustituye todo el manejo genérico):
- Mecanismo ES / EN: Quelación oral de integrasas con cationes polivalentes que puede reducir exposición, dependiendo del fármaco y producto / Oral chelation of integrase inhibitors by polyvalent cations may reduce exposure, depending on drug and product.
- Consecuencia ES / EN: Riesgo potencial de exposición subóptima y pérdida de eficacia virológica si la coadministración es inadecuada; no implica que todos los pares estén contraindicados / Potential suboptimal exposure and loss of virological efficacy if coadministration is inappropriate; not all pairs are contraindicated.
- Manejo ES: Confirmar integrasa, catión y producto (antiácido o suplemento oral), formulación, horario, alimentos y embarazo cuando proceda; consultar la orientación específica de ficha para ese par. Si faltan datos, mantener revisión contextual, sin pauta única ni afirmar contraindicación general. No inferir incumplimiento ni modificar automáticamente el TAR.
- Management EN: Confirm integrase inhibitor, cation and product (oral antacid or supplement), formulation, timing, food and pregnancy when relevant; consult the applicable product information for that pair. If data are missing, retain a contextual review without a universal interval or blanket contraindication. Do not infer nonadherence or automatically change ART.
- Cascada ES / EN: Antiácidos/suplementos pueden comprometer exposición si administración inadecuada; no asumir cascada ni fracaso / Antacids or supplements may affect exposure if administered inappropriately; do not assume a cascade or treatment failure.

**Implementación futura:** conservar ID y un resultado por regla. En lugar de usar un texto universal, mostrar orientación por los pares realmente activos, ordenada por IR y tipo de producto, ES/EN; si hay más de un IR o producto, no mezclar sus instrucciones. Para RAL formulación desconocida, indicar ambos escenarios y reconciliación; BIC embarazo desconocido, no asumir que no está embarazada. No suprimir alertas basándose en horarios/alimentos extraídos de texto libre. Si no se puede validar contexto con suficiente fiabilidad, conservar detección y texto base y enlazar ficha, no mostrar pauta específica no demostrada. Conservar alertas aun cuando ficha no exige ajuste (p. ej. RAL 400+Ca), identificándolas como revisión de contexto, no contraindicación. La categorización más granular por par queda para aprobación separada.

**Alcance limitado:** añadir solo ferrous sulfate, existente. Diccionario actual emplea hierro/iron como alias y agrupa algunas sales; no añadir nuevos alias genéricos, verificar que menciones analíticas no activen por sí solas la alerta futura. Los seis ingredientes actuales requieren clasificación de tipo/vía; magnesio genérico se normaliza al hidróxido y calcio genérico al carbonato. Zinc, otros preparados, sucralfato (BIC) y vías IV quedan pendientes de taxonomía y evidencia independiente. No considerar este bloque validación completa de los cationes.

## 4. Prueba basal ejecutada y criterios de aceptación
Motor local y KB sin cambios, hashes contrastados con main. 8 pares candidatos × 2 idiomas × 7 escenarios = 112. Comandos de sondeo: CE.buildCaseModel(note,loadKB('prod'),{lang}); comparar activeMedications, inactiveOrNegatedMedications y currentInteractions.id. Sin datos reales.

| Resultado basal | N |
|---|---:|
| Reconocimiento de estado/ingrediente correcto y sin IDs/ingredientes activos duplicados | 112/112 |
| Casos activos que deberían alertar si se aprueba el paquete | 80 |
| Alertas nuevas observadas en los 80 activos (KB actual no los contempla) | 0/80 |
| Casos suspendidos/negados (sin alerta activa nueva; no prueba de riesgo residual) | 32/32 |

Pares exactos ES / EN: Darunavir/ritonavir + Fluticasona / Fluticasone; Kaletra + Budesonida / Budesonide; Symtuza + Amiodarona / Amiodarone; Evotaz + Dronedarona / Dronedarone; Biktarvy + Sulfato ferroso / Ferrous sulfate; Tivicay + Sulfato ferroso / Ferrous sulfate; Isentress + Sulfato ferroso / Ferrous sulfate; Intelence + Clopidogrel (mismo nombre). Canonical esperado por caso: ritonavir, ritonavir, cobicistat, cobicistat, bictegravir, dolutegravir, raltegravir, etravirine; respectivamente fluticasone, budesonide, amiodarone, dronedarone, ferrous sulfate ×3, clopidogrel. Para cada par [A,B], usar plantillas exactas:
| Escenario | ES | EN | Esperado tras aprobación |
|---|---|---|---|
| activo | Toma A. Toma B. | Taking A. Taking B. | ID presente una vez |
| suspendido | Toma A. Suspendió B. | Taking A. Stopped B. | B inactivo; ID no activo |
| negado | Toma A. No toma B. | Taking A. No B. | B negado; ID no activo |
| negación de suspensión | Toma A. No se suspendió B. | Taking A. B was not discontinued. | ID presente |
| reinicio | Toma A. Suspendió B; reinició B. | Taking A. Stopped B; restarted B. | ID presente |
| duplicado | Toma A. Toma B. B. | Taking A. Taking B. B. | ID una vez |
| futuro | Toma A. Se plantea suspender B, que sigue tomando. | Taking A. Plans to stop B, still taking B. | ID presente |

La ausencia de alerta activa en retirada/negación no certifica que desaparezca el riesgo farmacológico residual. En caso de suspensión reciente/amiodarona o potenciador, reconciliación profesional requerida; no automatizar tiempos de lavado en este bloque.

Además verificar controles existentes: Genvoya+fluticasona, ritonavir+amiodarona/dronedarona, EFV+clopidogrel (texto de hemorragia actual incorrecto sustituido), RAL400+Ca (sin instrucción universal errónea). Añadir BIC+Ca con/sin embarazo; BIC+Al/Mg con/sin comida; DTG+Fe con/sin comida; RAL400/1200+Ca; RAL desconocido+Ca; combinaciones A/B simultáneas; hierro analítico o IV; retirada de A en combinación fija; brand/genérico; no alerta DDI034 con doravirina; no ampliar DDI020 a digoxina, no extender DDI010 automáticamente a beclometasona. Las nuevas expectativas contextuales **no se han ejecutado**; requieren aprobación y tests específicos.

## 5. Decisiones y puertas
- DDI010: pendiente de aprobar participantes, textos y alcance.
- DDI020: pendiente de aprobar participantes, textos y extrapolación explícita de contraindicación de clase de dronedarona a COBI.
- DDI014: pendiente de aprobar Fe y manejo contextual conservador; ratificar comparación CIMA/EMA, clasificación y límites.
- DDI034: pendiente de aprobar ETR y corrección de dirección del riesgo con incertidumbre explícita.
- Registrar por ID decisión aprobar/ajustar/rechazar/aplazar, evidencia/versión, nombre, fecha, firma y revisión independiente. No tomar aprobación documental como aprobación clínica.
- Solo tras aprobación abrir PR de implementación independiente; separar cambios en datos y presentación cuando sea apropiado, mantener dev/prod sincronizados. Ejecución: npm test, todos los 626 objetivos previos (sin perder ninguna expectativa válida), nuevas 112 especificaciones y casos contextuales. Adaptar guardas de inventario y conteo a 308 pares tras revisión diff; no alterar huellas/oráculos para ocultar fallos. CI verde y revisión de texto bilingüe, clínico y código antes de cualquier fusión.
- Rollback por reversión del commit de integración (git revert SHA squash o git revert -m 1 SHA merge) en PR separado, CI/pruebas repetidos. Sin force push ni reset.

**Estado: bloqueo clínico. No se han modificado reglas.**
