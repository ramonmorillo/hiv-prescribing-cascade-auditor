# Fase 9B.2a — estado y contexto de exposición (implementación técnica)

29/12/2026. Base main `dc6bfba7ab3dd05b1a02e4bd3a0a59c6cccd44ef` (PR97 integrado). Rama `fix/ddi-phase9b2a-2026-12-29`. Autorización explícita del responsable en conversación para 9B.2a, no para 9B.2b. **No equivale a validación farmacéutica independiente.** Expediente de fuentes oficiales, discrepancias y alcance aprobado: [fase 9B.2](ddi-phase9b2-approval-2026-12-29.md).

## Invariantes y cambios

- KB DDI 1.13.0, 60 IDs activos, 333 pares y propietarios exactamente iguales (blob `af1db66e1e4502263fda8b4e24a99ed627f698d0`). Diccionario idéntico: `c27cb86e57d029a9e0d5d3392e8aca5c7b9b6243`. Sin cambio de regla, par, severidad, mecanismo, consejo, ni de la vía usada por las reglas antiguas. No se integra una nueva regla para rifabutina, dexametasona o exposición residual.
- CAB/RPV/dexametasona: última administración afirmada constituye un evento histórico independiente; no reactiva el tratamiento. Pregunta o administración incierta se conserva como mención no activa sin afirmar la administración. Próxima inyección y planes de inicio EN son futuros; retirada EN con calificador de vía se reconoce. No se suprime otra exposición actual inequívoca. No se usa un historial como prueba de riesgo residual ni como prueba de seguridad.
- Contexto por mención de los tres trazadores: producto de la lista, vía, indicación explícita, dosis, frecuencia, curso, última administración. Cada campo conserva valor, fragmento y posición sobre el **texto corregido del motor**, origen y confianza. No se garantiza coincidencia literal ni offsets sobre el texto original antes de corrección ortográfica. Valores inciertos quedan desconocidos o contradictorios; vía inyectable no especificada no se presume IM. No se deduce indicación solo de la marca. Se mantienen fechas literales completas, relativas o parciales (patrones acotados, no calendario ni concentración).
- Posología general: límites por oración, punto y coma, mención siguiente y algunos predicados; dosis contigua y frecuencia/PRN acotadas. En D01/D02/D13 no se atribuyen al fármaco anterior cifras del siguiente. Extracción conservadora, no un parser computable de pautas ni universal de notas libres.
- Paso 2: edición explícita de los episodios de trazadores activos; cambio de principio activo/clase invalida el contexto; cambio de producto limpia los demás campos del episodio para revisión; no se inventa contexto para un alta manual. La edición confirmada conserva valor original y origen profesional; no altera la vía histórica de las reglas DDI. La firma de contexto invalida revisiones desactualizadas; es una huella no criptográfica, no autenticación.
- Informe: JSON `medication_exposure_context`, columna CSV añadida al final `medication_exposure_context_json`, apartado en texto clínico. Se mantiene la versión de contrato 3 y las demás columnas (extensión aditiva; consumidores CSV posicionales deben admitir la columna adicional). Eventos activos y no activos separados. Evidencia histórica visible en la lista de menciones inactivas y exportación; no incorpora editor específico de episodios históricos. El contexto es auxiliar y no modifica las reglas ni la aplicabilidad actual.

## Pruebas y delta esperado

Snapshot de 78 notas ficticias (39 escenarios ES/EN) conservado sin editar, SHA-256 `bc78cbd8b6da08850597f279ba2b270fa31ac003508f79e8231797e1ab52e961`. Prueba `node tests/ddi-phase9b2a.test.js`:

| Objetivo | Base PR97 | Resultado 9B.2a |
|---|---:|---:|
| Conjunto exacto de medicamentos activos | 70/78 | 78/78 |
| Vía contextual objetivo (solo 52 notas preespecificadas) | 30/52 (campo antiguo) | 52/52 (nuevo contexto por episodio) |
| Alertas IDs/gravedad exactos según delta preespecificado | 2 discordancias H02 | 78/78 |
| Duplicados de ingrediente activo | 0 | 0 |

H02/H03/H08 ES/EN, H05 EN, H06 EN: ocho correcciones del estado. Único delta de alertas de las 78 notas: retirar DDI062 **como interacción actual** en H02 ES y EN; se conserva fecha y episodio histórico. No se resuelve riesgo residual. R14 Odefsey/rifabutina, R07/R08 CAB/RPV IM/rifabutina y D02/D03 RPV/dexametasona siguen pendientes de adjudicación clínica; ausencia de alerta no excluye riesgo.

Pruebas adicionales: dosis/frecuencia D13, duración documentada, indicación explícita, vía previa al nombre, inyectable inespecífico, PRN, fechas parciales, pregunta, negación de contexto, futuro, historial coexistente con pauta actual, edición profesional, obsolescencia de revisión, cambio de producto/identidad y exportación. 1.133 aserciones nuevas; sin fallos en la prueba aislada. Auditoría estricta repetida: 692/692 en 60/333, sin fallos. La ejecución completa detectó una referencia ajena al contexto en el adaptador de problemas; corregida y comprobada con las 11 suites finales (335 aserciones; cero fallos). Las 28 suites anteriores (46.536 aserciones) pasaron. Repetición integral final `npm test`: 39 suites, 46.871 aserciones, 0 fallos; ALL TEST SUITES PASSED. CI de GitHub y revisión independiente obligatorias antes de integrar.

## Gate y límites

- Verificación técnica de patrones sintéticos, no validación de sensibilidad/especificidad clínica en historias reales. No se afirma cobertura exhaustiva de expresiones, fechas, cambios de producto, ni conflictos de cronología. La frase clínica original debe comprobarse cuando haya discordancia con extracción.
- Revisor farmacéutico independiente: **pendiente**. Debe revisar evidencia normalizada vs texto original, clasificación de H02–H08, deltas DDI062, conservación de incertidumbre/alertas y límites de extracción; registrar nombre, fecha, fuente/sección y adjudicación. Probar interfaz real ES/EN; pruebas automatizadas no equivalen a revisión humana de usabilidad. No declarar validación clínica ni fusionar/desplegar automáticamente.
- 9B.2b requiere aprobación separada, después de revisión de 9B.2a. Ningún ajuste de dosis ni cambio de tratamiento automático.
- Rollback: revertir el commit de integración del PR en rama revisada; repetir suite y auditoría estricta sobre la revisión restaurada. No reset ni force push.
