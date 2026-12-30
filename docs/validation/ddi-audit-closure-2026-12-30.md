# HIVPC — cierre documental de la auditoría DDI y puerta de validación independiente

**30-12-2026. Estado: NO VALIDADO CLÍNICAMENTE.** Base inmutable de referencia: [main 79a58e4](https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/commit/79a58e4c2a01bea34b16d347487ce63afca16b70) (PR101 integrado). Rama documental independiente `audit/ddi-validation-register-2026-12-30`. No se altera motor, diccionario, KB, comportamiento clínico, informes de paciente, interfaz, despliegue ni CI de producción.

## 1. Evolución y trazabilidad

| Indicador | Auditoría inicial PR75 (25/12) | Base actual (30/12) |
|---|---:|---:|
| Reglas DDI activas | 59 | 65 |
| Entradas totales | 61 | 67 |
| Pares únicos activos, sin excluidos | 300 | 348 |
| Auditoría estricta histórica, incluyendo 26 controles | 615/626 | 722/722 |
| Fallos de los 26 controles iniciales | 11 | 0 |
| Suites de regresión | 29 | 41 |
| Aserciones locales reportadas | 8.047 | 48.778 |

No sumar medidas (los conjuntos se solapan); el inventario ha cambiado por aprobaciones explícitas. Fuente: [informe inicial](../audit/ddi-audit-2026-12-report.md), [matriz inicial](../audit/ddi-audit-2026-12-matrix.md), expedientes de bloques 1–8 y fases 9A/9B, [implementación 9B.3](ddi-phase9b3-implementation-2026-12-30.md). Las dos reglas fusionadas DDI007→DDI024 y DDI054→DDI002 no se contabilizan como activas. No se diagnostica sensibilidad, especificidad ni seguridad clínica real.

### Verificación de la base

- CI PR101: [Clinical regression, ejecución 52721553289](https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/actions/runs/52721553289), completed/success.
- CI posterior al merge en main: [Clinical regression, ejecución 52722128864](https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/actions/runs/52722128864), completed/success.
- Versiones KB 1.15.0; diccionario 1.6.0; blobs locales y remotos iguales: prod/dev `c60097b6dbff59f4af233d255c3e55820ccf00c1`; diccionario `260279bc44413b08ca49e63f41bd1b84990d8779`; motor `6a846416a1577e210c20632931bed99b86326eac`.
- SHA256 del fichero KB PROD: `81e522e4e41b941ddf75c016b0affef38d07b23d258ef824c44545ffc4da496b`.
- Consulta de revisiones formales de PR78, 80, 81, 83, 85, 87, 89, 92, 93, 95, 97, 100 y 101: **cero revisiones encontradas** a 30/12/2026. Puede existir una revisión externa aún no aportada; no se presume realizada. Fusión y CI verde no equivalen a revisión farmacéutica firmada.

## 2. Registro de validación exhaustivo

[Registro TSV v1.15.0](ddi-review-register-v1.15.0.tsv): 348 filas de parejas no excluidas, una clave canónica no dirigida por pareja, propietario DDI único, gravedad de base y, solo si están definidos, gravedad/prioridad/estatus por pareja, texto de manejo/mecanismo ES/EN, fuente y origen, enlace de propuesta, extensión DDI030, variantes y condiciones cuando estén registradas. Todas las filas conservan el estado pendiente y la decisión PENDING. SHA256 `d8b70f1768ece277ce2400321d85c1e06dfe83896b600029d8a4e0f84efbc6bf`.

| Origen de la evidencia registrada | Pares | Interpretación |
|---|---:|---|
| PAIR_KB | 289 | Enlace(s) de orientación aplicable al par en KB; no prueba de validación ni ensayo directo. |
| CONTEXT_RULE_KB | 3 | Variantes de contexto a nivel de regla (DDI063/064); verificar qué variante aplica al producto exacto. |
| RULE_KB | 46 | Referencias a nivel de regla, no asignadas individualmente al par. |
| DOSSIER_RULE_ONLY | 10 | Enlaces recuperados del expediente original del bloque 1; DDI010 (4), DDI020 (4), DDI034 (2). No están en los objetos KB. |
| TOTAL | 348 | Registro completo de procedencia documental, **no 348 adjudicaciones clínicas**. |

El registro se deriva de la KB y de los enlaces existentes en el [expediente bloque 1 fijado al commit](https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/blob/79a58e4c2a01bea34b16d347487ce63afca16b70/docs/audit/ddi-block1-approval-2026-12-25.md); no se ha repetido el contraste de la versión vigente de las 348 fichas, ni se afirma que todas las fuentes soporten todos los pares. Priorizar el cierre de los 10 pares sin enlace directo, los 46 de alcance agregado y los casos contextuales. No añadir enlaces ni modificar contenido clínico de KB sin autorización y PR de revisión separados.

Cola **operativa provisional**, orientada por los niveles configurados (no una nueva escala clínica): Q1 máxima prioridad o CI en la base/guía/variantes: 117; Q2 MAJOR: 165; Q3 restante: 66. En DDI014, por ejemplo, la severidad de regla no se interpreta como contraindicación uniforme. Revisar los casos dependientes de producto, vía, pauta, duración y jurisdicción incluso en otras colas.

### Cómo completar el registro (farmacéutico independiente)

1. Descargar el TSV; importar a Excel/LibreOffice como UTF-8 y delimitador tabulador, conservando claves y columnas como texto. Trabajar en una copia de revisión, no editar la plantilla de referencia.
2. Para cada pareja y cada contexto aplicable: comprobar sección y versión/fecha vigente de ficha CIMA/EMA del producto exacto, jurisdicción, mecanismo, relevancia, severidad/estatus y manejo bilingüe; usar otras fuentes oficiales con jurisdicción explícita. Si hay discrepancia, documentar el razonamiento, no cambiar reglas.
3. Decisiones permitidas en la copia: PENDING, ACCEPT, ADJUST, REJECT, DEFER. ACCEPT únicamente con revisión real, producto/jurisdicción, enlace/sección/versión, fecha, justificación, revisor y referencia de firma. Una pareja con variantes no se cierra con una aceptación genérica: adjuntar acta por variante aplicable, excepciones y contexto incierto. ADJUST/REJECT requiere expediente y aprobación explícita para cambiar la base.
4. Adjudicar independientemente las 348 parejas (o documentar qué queda pendiente, sin declarar cierre); conservar la copia firmada vinculada al hash de la KB. Revalidar cuando cambie el contenido relevante.
5. El estado PENDING no debe cambiarse automáticamente tras un merge, tests verdes o revisión técnica. No usar la herramienta como guía autónoma de prescripción.

Reproducir la plantilla: `node scripts/qa/ddi-review-register.js --check`. `--write` solo regenera la plantilla inmutable de esta versión, nunca una copia firmada. Los campos vacíos de revisión son deliberados.

## 3. Barrido global técnico de estados

[Informe reproducible JSON](ddi-global-state-audit-v1.15.0.json). Prueba independiente de solo lectura ejecutada sobre Node 24, con nombres canónicos EN y alias ES del diccionario cuando están disponibles (si no, canónico). 348 parejas × 2 idiomas × 13 escenarios = **9.048 notas sintéticas**.

| Criterio | Resultado |
|---|---:|
| Casos conformes con el oráculo técnico | 9.048/9.048 |
| Objetivos de alertas activas (7 escenarios × 696) | 4.872/4.872 |
| Objetivos sin alerta activa (6 escenarios × 696) | 4.176/4.176 |
| Alertas esperadas ausentes / IDs inesperados | 0 / 0 |
| Estado activo/inactivo distinto del objetivo | 0 |
| Duplicidades de ingrediente activo o ID | 0 |

Los 13 escenarios de cada idioma comprenden ambas exposiciones activas; suspensión de A y B; negación de A y B; negación de la suspensión de A y B; reinicio de A y B; repetición de ambos; suspensión propuesta de B con continuidad explícita; y suspensión posterior de A y B. El oráculo exige el conjunto exacto de ingredientes activos y de IDs, y presencia de los medicamentos suspendidos/negados en el historial cuando el objetivo lo requiere. No exige historial completo para todos los reinicios; estos tienen pruebas adicionales en suites anteriores. Se evalúan detección y reconciliación de textos diseñados, no exhaustividad del lenguaje natural, adjudicación de severidad, riesgo residual ni pacientes reales.

Reproducción desde un checkout de la versión: `node scripts/qa/ddi-global-state-audit.js > resultados.json` (0 si todos los objetivos pasan, 1 si alguno falla). Comparar hash del conjunto completo de resultados con `915928480f345ec80fbc49abec493a1c681c19cf478fd7052f48c716287bb3b3`; el informe conserva totales por escenario/idioma y todas las discrepancias, si aparecen. No se altera el oráculo histórico ni se cambia el motor para obtener este resultado. Este barrido no se añade a la CI normal en esta fase; se ejecuta manualmente para auditar el estado de referencia.

## 4. Riesgos y discrepancias pendientes

- Revisión clínica independiente no acreditada en ninguna pareja de la KB actual. Las autorizaciones del titular delimitan las implementaciones; no son firma independiente.
- Evidencia agregada en 56 pares (46 KB a nivel de regla + 10 expediente documental); 3 adicionales dependen de variantes de regla. Las fuentes agregadas no demuestran todos los pares; confirmar producto, sección, versión y jurisdicción.
- EFV–diltiazem permanece fuera de la KB de forma expresa (expediente 9B.3, apartado de hallazgo adicional). Cualquier nueva cobertura requiere aprobación independiente y cuantificación/criterios propios. No incorporarlo en este PR.
- Contextos de exposición residual: la retirada no acredita riesgo farmacológico cero; verificar historia reciente, semividas, formulaciones depot y persistencia de efectos según el producto. El motor no calcula lavado ni concentración, y no deben ampliarse automáticamente excepciones existentes.
- Faltan validación externa contra casos clínicos adjudicados, evaluación de falsas alarmas/omisiones con un estándar independiente y prueba prospectiva en el flujo real. No se usan historias de pacientes en esta auditoría.

## 5. Puerta de liberación y rollback

- [x] Inventario de KB y fuente documental identificada para todas las parejas, con alcance explícito.
- [x] Atestación de CI del PR101 y de main, y auditoría estricta previa 722/722.
- [x] Barrido global técnico: 9.048/9.048; cero discrepancias conocidas en los escenarios probados.
- [ ] Adjudicación farmacéutica independiente de las 348 parejas y contextos; ninguna registrada aquí.
- [ ] Validación independiente del desempeño en casos adjudicados y del uso clínico previsto; no inferirla de los datos sintéticos.
- [ ] Autorización explícita de cambios clínicos futuros; no merge automático ni declaración de seguridad universal.

Este PR se limita a añadir documentación, matriz y scripts QA manuales; no altera la KB ni runtime. Para revertirlo, abrir PR de reversión del commit de integración (`git revert SHA` en squash; `git revert -m 1 SHA` para merge), comprobar que main recupera el árbol previo salvo otros cambios legítimos y repetir CI y auditoría estricta. Sin reset, force push ni borrado de historia. Si no se integra, cerrar el PR conservando el expediente. Ninguna decisión clínica se implementa en este bloque.
