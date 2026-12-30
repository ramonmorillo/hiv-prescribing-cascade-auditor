# HIVPC-VALIDATE — Diccionario de captura y adjudicación (borrador 0.1)

Propuesta de esquema lógico para Fase B. **No es una base de pacientes, eCRF desplegado ni autorización de uso.** Los campos de captura se aprobarán por el equipo de investigación, estadística, CEIm/CEI y responsables de datos antes de crear almacenamiento o iniciar captación. Mantener tablas separadas con permisos distintos; la referencia no ve el resultado índice, el operador índice no ve referencia; el matching se abre tras bloquear ambos. Cualquier dato individual o texto clínico queda fuera del repositorio. La referencia de firma vive en el entorno de investigación autorizado.

| Tabla | Granularidad y clave | Contenido básico |
|---|---|---|
| candidate_manifest | candidate_id | Commit, hash de paquete completo, versiones KB/motor/diccionario/esquema, configuración, entorno, fecha de aprobación; referencia a revisiones. |
| screening | site_code + screening_id | Elegibilidad, motivo exclusión, fecha índice codificada según plan, pertenencia a desarrollo (SÍ/NO/DESCONOCIDA), inclusión consecutiva; no registrar salida del motor. |
| evaluation_case | case_id con patient_study_id y site_code | Caso elegible, primera visita principal, edad en categorías si basta, TAR, número fármacos, idioma, tipo de nota, calidad/completitud, fecha índice relativa, referencia a copia autorizada del input. |
| medication_reference | case_id + med_ref_id + episodio | Ingrediente normalizado, estado actual/histórico/suspendido/negado/indeterminado, vía/curso solo si documentados, evidencia local, tiempo relativo, revisor y certeza. |
| reference_review | case_id + reviewer_id | Evaluación independiente original POS/NEG/IND, razón, fecha, referencia de firma, confirmación de ciego, datos disponibles (igual input o ampliado). No mostrar salida HIVPC. |
| reference_event | case_id + reviewer_id + event_id | Señal propuesta: tipo CASCADE/DDI, fármaco índice y posterior o par, problema intermedio, secuencia/episodio, evidencia, indicación alternativa, plausibilidad, relevancia, aplicabilidad, fuentes, estado. |
| reference_consensus | case_id + reference_version | Dictamen POS/NEG/IND tras consenso/adjudicación, razón para discrepancia, fecha y referencia a firma; locales separados para base principal y ampliada. |
| consensus_event | case_id + ref_event_id | Conjunto de eventos finales, contexto, calificación de sospecha/no señal/indeterminado, relevancia, clasificación contextual DDI, cobertura solo anotada tras abrir matching. |
| index_run | case_id + candidate_id + run_id | Entrada exacta y salida originales bajo custodia, huella de entrada/salida en entorno autorizado, fecha/hora, resultado automatizado, limitaciones, cobertura, idioma, tiempo de ejecución, fallos e IND. Operador ciego. |
| index_medication | run_id + med_index_id + episodio | Ingredientes y estados extraídos por motor, sin reinterpretar salida, datos documentados/desconocidos, evidencia y error de extracción si adjudicado. |
| index_event | run_id + index_event_id | Conjunto completo de cascadas, clasificación automatizada original, IDs de regla/candidato, tripleta y episodio; DDI y pares activos, prioridad/contexto; no sustituir por juicio manual. |
| index_review_secondary | run_id + review_id | Revisión estandarizada opcional, ciega a referencia, cambios y tiempo; nivel y salida posterior. No usar para reemplazar el índice principal. |
| event_match | match_id + analysis_version | case_id, ref_event_id (nullable), index_event_id (nullable), scope CASCADE/DDI/MED, tipo TP/FN/FP/IND/OUT_OF_SCOPE, razón, versión reglas de matching, adjudicación de correspondencia. |
| analysis_case | case_id + analysis_version | Reference POS/NEG/IND, index strict POS/NEG/IND, index inclusive POS/NEG/IND, completitud, indicador análisis principal y causa de no inclusión; resultado de cálculo, no edición manual. |
| discrepancy_log | discrepancy_id | Tipo, alcance, posible relevancia, evidencia, versión, análisis causal, decisión de comité, estado, referencia de expediente/PR si procede. |
| deviation_log | deviation_id | Desviación de protocolo, fecha, medida, revisor, alcance, versión; no reemplazar dato original. |

## Convenciones

- IDs pseudónimos de estudio sin datos identificativos ni claves derivadas directamente del DNI/NUHSA; correspondencia custodiada localmente por institución. No guardar datos en GitHub.
- Estados POS/NEG/IND para caso; supported_possible_cascade, possible_but_incomplete, pharmacological_match_only, not_evaluable, discarded para clasificación original. No sobrescribir original con derivación analítica.
- UNKNOWN para dato no documentado; NOT_APPLICABLE cuando no procede; MISSING_TECHNICAL para fallo de adquisición/ejecución. No usar cero, texto vacío o NEG como sustitutos. Guardar criterio y motivo.
- En referencia, POS indica sospecha relevante que amerita revisión, no relación causal probada; el comité define evidencia mínima y consenso. En DDI distinguir nivel de relevancia y contexto, no inferir solo por par. Conservar evidencia mínima en entorno autorizado.
- Separar ámbito de detección de cascadas, DDI, reconciliación; no sumar métricas. Separar exactitud de extracción, regla, aplicabilidad y carga de alertas.
- reference_review debe registrar independencia, fecha y firma; almacenar a tercero y razón de resolución; congelar referencia antes de abrir índice. Si existe conflicto de intereses, declararlo y gestionar por comité.

## Correspondencia y conteos: especificación propuesta a ratificar

1. Hacer matching únicamente tras cerrar referencia e índice, con tabla de equivalencias y reglas de episodios fijadas antes de acceder al conjunto externo. Revisor de correspondencia no modifica los juicios originales.
2. Cascada: la unidad es señal clínica (case_id + ingrediente índice normalizado + concepto intermedio normalizado + ingrediente posterior + episodio). Mapear sinónimos y equivalencias de problema con diccionario congelado; no utilizar clase como sustituto automático de ingrediente. No asignar fechas o secuencia inexistentes. Si hay un producto combinado, documentar componentes y decidir correspondencia mediante reglas previas. Separar varias señales legítimas.
3. DDI: clave par no dirigido de ingredientes activos dentro de case_id y contexto/episodio. Confirmar equivalencia de exposición y aplicabilidad; si una alerta agrupa varios pares, desagregar solo si participantes y orientación realmente sustentan esos pares. No reconstruir pares no documentados; marcar indeterminación. No confundir alerta que identifica el par con concordancia clínica de gravedad.
4. Vinculación 1:1: priorizar equivalencias exactas y luego equivalencias permitidas documentadas; nunca escoger una asignación que maximice aciertos después de ver resultados. Con múltiples opciones no resolubles, comité de correspondencia documenta indeterminación. Duplicados reales del índice se registran como carga adicional y no aumentan TP. Cada positivo de referencia sin pareja es FN (también los fuera de cobertura en estimando global, y separados por alcance); cada alerta positiva índice sin positivo de referencia es FP si la referencia es evaluable. Casos IND se cuantifican por separado y se aplican reglas conservadoras a estimandos de paciente. Mantener resultados strict/inclusive separados. Cada evento se cuenta una vez.
5. A nivel paciente: tabla 3×3 con referencia/índice POS/NEG/IND. Si referencia POS y el índice detecta alguna señal distinta, el criterio binario de presencia puede dar TP; evaluar concordancia exacta a nivel evento y publicar una sensibilidad secundaria de pacientes con ≥1 señal concordante para evitar ocultar falsos matches. No inferir TN de todas las tripletas o pares teóricos. PPV/VPN para resultados binarios evaluables con denominadores transparentes, en cohorte consecutiva; IC y análisis de indeterminación según protocolo. No declarar certeza clínica a partir de coincidencia técnica.

## Control previo al desbloqueo

- Validar unicidad, pertenencia al conjunto externo, versiones, flujos de ciego, integridad de enlaces y motivo de faltantes. Revisar denominadores y auditoría de datos sin conocer salidas índice/referencia simultáneamente.
- Congelar plan estadístico, umbrales, equivalencias y candidatos antes de matching; conservar los artefactos originales de todas las ejecuciones, incluso errores.
- Correcciones de captura autorizadas con rastro (valor anterior/nuevo/motivo/fecha), sin editar resultados del motor ni adjudicar viendo la predicción. Cualquier cambio de criterios requiere documentación y análisis identificado como exploratorio.
- No se incluyen filas reales de ejemplo. Probar por separado con datos exclusivamente ficticios, previo a captación.
