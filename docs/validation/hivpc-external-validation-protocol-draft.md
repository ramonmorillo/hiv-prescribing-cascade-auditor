# HIVPC-VALIDATE — Protocolo científico de validación (borrador 0.1)

**Estado: propuesta para revisión del equipo investigador, farmacia independiente, metodología/estadística y responsables institucionales. Fecha 30/12/2026. No constituye protocolo aprobado, autorización de investigación, registro de estudio, validación clínica, clasificación regulatoria, marcado CE ni permiso de despliegue.**

## 1. Pregunta y finalidad

En adultos con VIH en tratamiento antirretroviral, ¿con qué fiabilidad identifica HIV Prescribing Cascade Auditor señales de posibles cascadas que merecen revisión farmacéutica, comparado con un estándar clínico independiente? ¿Qué utilidad incremental, tiempo de revisión y carga de alertas aporta a la práctica habitual?

El sistema es apoyo profesional, no diagnóstico de causalidad ni prescripción automática. Su fundamento conceptual es la revisión de alcance de Solís-Martín et al., *Prescribing cascades in people living with HIV: A scoping review of the evidence and knowledge gaps*, BJCP, DOI [10.1002/bcp.70934](https://doi.org/10.1002/bcp.70934). Esta revisión sustenta el problema, no valida el software ni cada regla. Separar (a) reconciliación de medicamentos, (b) detección de cascadas, (c) interacciones, (d) utilidad clínica. Las pruebas sintéticas no estiman precisión clínica.

## 2. Programa de investigación secuencial

| Fase | Diseño y producto | Puerta de paso |
|---|---|---|
| A. Validación del conocimiento | Revisión estructurada, independiente, de 348 parejas de 65 DDI y de registros de cascadas (90 core y 33 VIH; inventario no implica 123 patrones únicos). Registro de fuentes, condiciones, incertidumbre, decisión y firma. | Adjudicación explícita de todo el alcance que vaya a evaluarse. Las discrepancias se resuelven mediante PR autorizado y nueva versión, nunca en el conjunto externo. |
| B. Precisión clínica | Multicéntrico, retrospectivo con selección consecutiva o prospectivo en modo silencioso, según viabilidad y aprobaciones. Conjunto externo fijo, sin modificar el motor. | Criterios de rendimiento y seguridad preespecificados, análisis de errores e intervalos. |
| C. Factibilidad y utilidad clínica | Piloto prospectivo posterior, inicialmente silencioso; solo si autorizado y tras superar B, comparación controlada de revisión habitual vs revisión asistida. | Aceptabilidad, carga, tiempo, utilidad incremental y seguridad; autorización institucional/regulatoria según proceda. |

El análisis Fase B se reportará conforme a STARD; valorar STARD-AI si se confirma aplicabilidad a su enfoque computacional. Para fase C, utilizar elementos pertinentes de DECIDE-AI sin afirmar que el sistema sea IA regulatoria o que esas guías impongan el diseño. No confundir factibilidad con beneficio clínico demostrado.

## 3. Congelación y control de versiones

Referencia técnica previa a candidatura: commit `e084d3afce20f5f8ae81c8cebebd80381fcba21b`, PR102, KB DDI 1.15.0, diccionario 1.6.0, 65 DDI/348 pares, KB core 2.1.0, VIH 1.3.0. Véase [manifiesto de referencia](hivpc-validation-reference-2026-12-30.json) y [auditoría DDI](ddi-audit-closure-2026-12-30.md): 9.048/9.048 casos sintéticos y CI verde, sin firma clínica independiente.

Antes de Fase B crear candidato de investigación inmutable (propuesta de etiqueta 2.0.0-rc.1, **no creada**): revisión firmada del conocimiento; commit exacto y manifest completo de distribución; modo PROD obligatorio, versión de motor, KB, diccionario, esquema, configuración, dependencias/navegador; hash de artefacto íntegro; captura de instrucciones y flujo; tests de cobertura/regresión, español e inglés, import/export, control de casos y privacidad. No depender de una URL que cambie en main. El estudio registrará candidato/commit, hash/versión y entrada/salida sellada por ejecución.

No cambiar reglas, alias, clasificaciones, thresholds o interfaz que altere la función evaluada una vez congelado el candidato. Incidencia crítica: detener evaluación o aislar el candidato, documentar, evaluar alcance; si hay corrección autorizada, nuevo candidato y nueva evaluación confirmatoria con datos no usados para corregir. Rollback por reversión del commit de integración y nueva CI, sin reset/force push. La aprobación documental del presente borrador no sustituye aprobaciones de cada puerta.

## 4. Fase A: estándar de conocimiento

- DDI: usar [registro por pareja](ddi-review-register-v1.15.0.tsv) y adjudicar fuente oficial vigente, producto, vía, pauta, jurisdicción, mecanismo, severidad/estatus, manejo, excepciones y contexto incierto. 289 tienen fuentes por pareja, 3 variantes de regla, 46 fuentes agregadas y 10 enlaces de expediente. Ninguna se declara aprobada por el titular ni por el CI.
- Cascadas: inventariar los 90 registros core CC y 33 registros VIH, identificar solapamientos, normalizar tripleta índice/problema intermedio/tratamiento posterior, tipo de efecto/interacción, secuencia temporal, diagnósticos alternativos, soporte de evidencia y aplicabilidad. No sumar registros como patrones independientes ni extrapolar evidencia de población general a VIH sin justificar. Revisar puente sintomático y modificadores clínicos como funciones distintas.
- Propuesta de 2 farmacéuticos de hospital con experiencia VIH/polifarmacia, sin participación en la autoría de la KB, independientes entre sí; un tercer adjudicador para divergencias o especialista pertinente. Formación y ejemplos sintéticos separados de la evaluación. Registrar ACCEPT, ADJUST, REJECT, DEFER y razón/fuente/fecha/firma. No computar DEFER ni PENDING como aprobado. Resolver dudas significativas antes de definir el alcance final.
- Discordancia clínica: no editar la base en la ficha de revisión. Elaborar expediente, aprobación explícita, nueva rama/versionado, pruebas y revisión independiente, dejando rastro de cambios. EFV–diltiazem queda fuera de la KB actual; no se añade por el presente documento.

## 5. Fase B: diseño de precisión clínica

### 5.1 Población y muestreo

Adultos (≥18 años) con VIH en TAR y visita de seguimiento farmacoterapéutico en centros participantes. Incluir con/sin polifarmacia y con/sin sospecha de cascadas según finalidad prevista; no seleccionar por resultado del motor. Propuesta: Valme como centro coordinador y ≥2 centros externos, confirmar recursos/acuerdos. Ventana de captación y fecha índice determinadas antes de extraer datos. Una primera visita elegible por participante para análisis principal; si se incorporan visitas repetidas, análisis secundario con agrupación por paciente. No excluir sin más notas incompletas: registrar motivo, falta de datos, no evaluabilidad y rendimiento por estratos.

**Separación de muestras:** los casos empleados previamente por el equipo son material potencial de desarrollo, no evidencia independiente por defecto. Identificar con custodios locales los casos o pacientes que contribuyeron a ajustes, demostraciones o selección de reglas. Excluirlos de evaluación confirmatoria, aunque su nota sea diferente. Si la procedencia no es demostrable, tratar como desarrollo o exploración; no asumir que es un conjunto externo. Conjunto separado por paciente, preferiblemente centros/periodos no utilizados; no emplearlo para tuning posterior.

Propuesta de cohorte consecutiva para prevalencia de señales y precisión en el espectro objetivo. Si se requiere enriquecimiento de casos infrecuentes, separarlo como challenge set; no combinar VPP/VPN ni prevalencia con la cohorte consecutiva sin diseño y ponderación justificados. No usar datos sintéticos como participantes clínicos.

### 5.2 Estándar de referencia e independencia

Referencia: evaluación estructurada de la **presencia de al menos una señal de posible cascada que merece revisión farmacéutica**, no demostración definitiva de causalidad. Definiciones y umbral se acuerdan y fijan antes del análisis. Dos farmacéuticos independientes, ciegos al resultado y a las reglas específicas mostradas por HIVPC, revisan los mismos datos predefinidos disponibles para el motor; acceso a fuentes independientes vigentes de farmacología y criterios acordados. Documentar fármaco índice, problema intermedio, tratamiento posterior, temporalidad (fecha o evidencia textual), alternativa de indicación, plausibilidad, nivel de certeza, relevancia y razón. Tercero adjudica desacuerdos sin salida del software. Conservar ambos juicios originales, el consenso y su fecha. No limitar la búsqueda a las reglas de la KB: registrar casos fuera de cobertura.

Referentes: POS si hay ≥1 señal que cumple los criterios de sospecha clínicamente fundamentada y amerita revisión (exposición, problema intermedio y tratamiento posterior documentados, temporalidad compatible o claramente sustentada, alternativas consideradas); NEG cuando los datos son suficientes y no se identifica dicha señal; IND cuando no es posible resolver falta de datos o alternativas relevantes. No convertir una coincidencia farmacológica, mera concomitancia o temporalidad aislada en cascada confirmada. Si la revisión ampliada de la historia ofrece datos que no recibe el motor, conservar un segundo estándar exploratorio diferenciado, no mezclar con referencia principal ni utilizar información futura para el mismo punto de decisión.

DDI: referencia independiente de exposiciones activas y contextos relevantes mediante documentación clínica y fichas CIMA/EMA, otras fuentes oficiales aplicables y recursos especializados (p. ej., Liverpool como complemento). Revisar todos los pares con criterios establecidos, sin ver alertas HIVPC. Clasificar relevancia clínica/urgencia y condiciones, documentar discrepancias de fuentes, distinguir DDI en cobertura, fuera de cobertura y de aplicabilidad incierta. No convertir interacción potencial en cascada automática.

### 5.3 Prueba índice y umbral propuesto

Ejecutar en candidato fijado, modo PROD, sin edición de entradas ni resultados tras conocer la referencia. Guardar resultado automatizado antes de revisión manual, estado de cobertura, errores y tiempo. Evaluar por separado:
- Principal (estricto): paciente POS si ≥1 `supported_possible_cascade`. Es un umbral de evaluación propuesto, no recategorización clínica. Sin POS, clasificar IND si hay `not_evaluable`, incertidumbre explícita, fallo de ejecución, medicación potencial no reconocida u otra limitación que impida valorar el caso según reglas predefinidas. Para evitar un falso NEG, `possible_but_incomplete` sin POS se registra IND. Si ninguna condición indeterminada y no POS, NEG; `pharmacological_match_only` no es POS. `discarded` no es POS.
- Secundario (cribado inclusivo): `supported_possible_cascade` o `possible_but_incomplete` como señal de revisión; el resto según las reglas de indeterminación acordadas. Reportar cómo cambia el equilibrio entre detección y carga de señales.
- Fase B compara el motor sin revisión profesional, no un operador que conozca la referencia. Una revisión de medicación estandarizada realizada a ciegas al motor puede evaluarse como análisis secundario separado, con resultados brutos y después de revisión.

El mapa de clasificación y reglas de IND se pilotarán con casos de entrenamiento independientes y se firmarán antes de usar el conjunto de evaluación. No se elige umbral por el ROC del conjunto de validación. No se modifica la herramienta para aplicar estos umbrales de estudio.

### 5.4 Variables y estimandos

**Primario:** sensibilidad a nivel de paciente para detectar una señal de cascada clínicamente relevante según referencia independiente. Co-criterio de rendimiento: especificidad. Denominadores: pacientes de referencia POS y NEG respectivamente. Tabla completa 3×3 con IND tanto en índice como referencia. Análisis principal conservador: índice IND cuenta como no acierto en sensibilidad/especificidad por separado (referencia POS o NEG); análisis secundario en casos determinables con tasas y causas de IND. Referencia IND no se reclasifica como NEG: excluir de denominadores principales, contabilizar y análisis de límites/sensibilidad para impacto de indeterminación. VPP/VPN únicamente con definiciones binarias y denominadores declarados en la cohorte consecutiva (no en muestra enriquecida); informar proporciones de resultados indeterminados y prevalencia de referencia. IC95% Wilson para proporciones, exacto cuando corresponda.

**Secundarios, no combinar en un índice único:** PPV de alertas de cascada a nivel de evento (coincidencia exacta de tripleta/episodio predefinida, uno a uno); sensibilidad por evento; señales no cubiertas; omisiones relacionadas con extracción, estado de medicación (presente/suspendida/negada/reinicio), evidencia intermedia o mapa KB; carga de alertas por paciente; concordancia entre evaluadores preadjudicación (acuerdo bruto + kappa/IC, interpretar prevalencia); reconocimiento de ingredientes activos/inactivos por referencia, precisión/recall; rendimiento separado de DDI por paciente y por par contextual adjudicado, con estratos de relevancia máxima y fuera de cobertura. Registrar gravedad o prioridad discordante, no solo el ID. No tratar cada pareja posible de forma independiente para el IC: bootstrap por paciente y, si factible, centro; análisis por centro, idioma, polifarmacia, TAR y calidad de nota de forma exploratoria con tamaños.

Eventos no coincidentes: almacenar el conjunto completo de señales referencia y motor, normalización, correspondencias uno-a-uno predeterminadas; el revisor de matching no altera referencia ni motor y adjudica discrepancias con reglas congeladas. Evitar el denominador artificial de todas las tripletas teóricas negativas. Véase [diccionario de captura](hivpc-validation-data-dictionary.md).

### 5.5 Tamaño muestral y criterios de éxito (propuestos, no aprobados)

Diseño de precisión por denominadores independientes. Como orientación: sensibilidad esperada 90%, precisión absoluta aproximada ±5 puntos, IC95%, cálculo normal 1,96²×0,90×0,10/0,05²≈139 positivos; proponer 150 pacientes de referencia POS, y al menos 150 NEG (si especificidad esperada 85%, aproximación para ±6 puntos: 137 negativos). Con 135/150 positivos correctos, IC Wilson aproximado 84–94%; con 128/150 negativos correctos, aprox. 79–90%. Estimaciones de diseño, **no rendimiento observado**. Ajustar por correlación entre centros, proporción IND, pérdidas y objetivo final con estadístico. Si la proporción real POS entre elegibles fuera 20%, 150 POS exigirían aproximadamente 750 evaluables consecutivos; a 10%, 1.500; a 30%, 500. No conocemos esa prevalencia. Usar pilotaje independiente para estimar factibilidad; fijar N, periodo y reglas de cierre antes de analizar la salida índice. Si no es viable una cohorte consecutiva suficiente, acordar estudio preliminar de precisión/cribado con CIs y límites, sin presentarlo como validación definitiva.

Criterios de aceptación para discusión clínica/estadística antes de congelar: sensibilidad punto ≥90%, límite inferior IC95% ≥80%; especificidad punto ≥85%, límite inferior ≥75%; proporción índice IND ≤10% en población representativa; revisión de todos los errores relevantes, ninguna discrepancia de seguridad crítica no resuelta para pasar a evaluación de impacto. Estos números son umbrales de investigación propuestos, no normas regulatorias ni garantía clínica. Preespecificar justificación basada en utilidad y riesgo, reglas de parada y qué significa crítico según comité (sin inventar clasificación automática). Si no se alcanza un criterio: no avanzar a fase C asistida, analizar y revisar en desarrollo separado; nueva evaluación externa con versión y datos independientes. Tener pocos o cero fallos graves en una muestra no demuestra riesgo cero.

### 5.6 Datos faltantes, reproducibilidad y análisis de errores

Diagrama de flujo: elegibles, excluidos con causa, incluidos, index/reference disponibles, IND, cada análisis. Evitar imputar una señal clínica cuando faltan datos determinantes. Estadístico bloquea plan y esquema antes de desenmascaramiento. Informe por caso codificado y evento dentro de entorno autorizado, con salida original y referencia original; publicar únicamente agregados y material sintético. Conservar registro de divergencias y análisis causal técnico vs cobertura vs ambigüedad clínica vs discrepancia de fuente. No modificar oráculo retrospectivamente para hacer pasar métricas; las rectificaciones de errores de captura se documentan ciegas al resultado y con versiones.

## 6. Fase C: utilidad en consulta (propuesta posterior)

Primero observación silenciosa sin intervenir sobre decisiones y sin retorno de alertas del estudio al profesional salvo protocolo institucional preaprobado de seguridad. Las revisiones habituales nunca se omiten. Tras validación de fase B y autorizaciones pertinentes, piloto prospectivo en centros externos: diseño controlado (p. ej., asignación por profesional/sesión o clúster/periodo, con washout y cautelas de aprendizaje/contaminación; elegir con metodólogo), revisión habitual frente a revisión asistida. Evaluar proporción de consultas con señal clínicamente relevante adicional confirmada, tiempo total de revisión, alertas por consulta, aceptación/descartes con causa, acciones acordadas, errores, carga, percepción de utilidad, completitud de informe y posibles efectos adversos/incidentes. Si asignación no aleatoria, controlar confusión y limitar inferencia. Estimar factibilidad y efecto con intervalos; no atribuir automáticamente menos hospitalizaciones, ahorro o mejora clínica. Estudiar costes de mantenimiento/actualización/soporte, no solo inferencia. Describir rol del profesional y discrepancias. Publicaciones B y C separadas si aportan preguntas/evidencias distintas.

## 7. Gobernanza, privacidad y seguridad

No iniciar captación o uso de historias hasta definir responsable institucional, centros, investigador principal, comité clínico, estadístico y plan de gestión de datos. Obtener evaluación CEIm/CEI y autorizaciones institucionales que correspondan, revisión por DPD/seguridad y asesoramiento regulatorio para la finalidad prevista, aplicabilidad MDR/IA y trámites ante autoridad competente según diseño. No asumir exención por funcionamiento local o datos seudonimizados. Solicitar dictamen de cualificación/clasificación antes de investigar uso asistencial; consultar [AEMPS investigaciones clínicas](https://www.aemps.gob.es/productos-sanitarios/investigacionclinica-productossanitarios/) y [MDCG 2020-1](https://health.ec.europa.eu/system/files/2020-09/md_mdcg_2020_1_guidance_clinic_eva_md_software_en_0.pdf); no equivale a asesoramiento regulatorio definitivo.

Conjunto de análisis mínimo seudonimizado, claves locales bajo custodio, sin nombres, identificadores sanitarios, fechas de nacimiento completas ni notas libres no necesarias en repositorio, nube personal o ChatGPT. En entorno autorizado, acceso por rol, registro de accesos, custodia, cifrado, retención/plazo y procedimientos de borrado y brechas aprobados; comprobar riesgos de localStorage/export y limpieza de equipos compartidos. Solo caso ficticio en QA público. Un incidente potencial crítico se comunica al responsable de seguridad y comité según protocolo; se conserva atención habitual y se suspenden actividades del estudio cuando el plan así lo exige. No usar herramienta como guía autónoma ni alterar farmacoterapia por el estudio sin fase y autorización apropiadas. Custodiar información de revisores y actas de firma fuera del repositorio público salvo autorización.

## 8. Decisiones que debe aprobar el equipo

- [ ] Autorizar finalidad de investigación, población y centros; definir procedencia de casos previos y muestra independiente.
- [ ] Designar dos revisores independientes y un adjudicador; aprobar inventario y reglas de referencia.
- [ ] Acordar umbral, IND, alfa/IC, denominadores, tamaño muestral y criterios de éxito/seguridad con estadístico antes de evaluar.
- [ ] Revisar gestión de datos y requisitos regulatorios/éticos; registrar protocolo y SAP aprobado.
- [ ] Completar revisión clínica y resolver discrepancias; generar candidato congelado y manifest completo; aprobar plan de monitorización.
- [ ] Ejecutar B y obtener resultados antes de autorizar C. No publicar métricas hipotéticas como resultados.

## Referencias metodológicas

1. Bossuyt PM et al. STARD 2015: updated reporting standards. BMJ 2015;351:h5527. https://doi.org/10.1136/bmj.h5527 ; [checklist EQUATOR](https://www.equator-network.org/reporting-guidelines/stard/).
2. STARD-AI reporting guideline, 2025, PMID 40954311. https://pubmed.ncbi.nlm.nih.gov/40954311/ (valorar aplicabilidad).
3. Vasey B et al. DECIDE-AI, Nat Med 2022. https://doi.org/10.1038/s41591-022-01772-9 (aplicabilidad según fase/tecnología).
4. European Commission, MDCG 2020-1, Clinical Evaluation/Performance Evaluation of Medical Device Software. https://health.ec.europa.eu/system/files/2020-09/md_mdcg_2020_1_guidance_clinic_eva_md_software_en_0.pdf .
5. AEMPS. Investigaciones clínicas con productos sanitarios. https://www.aemps.gob.es/productos-sanitarios/investigacionclinica-productossanitarios/ .

**Este documento no incluye datos de pacientes ni reproduce evaluaciones privadas. Es un borrador de trabajo metodológico.**
