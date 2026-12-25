# Corrección del reconocimiento y conciliación de medicación (HIVPC)
Fecha: 2026-12-25. Base de main: 828aa6b221389a4d8cdd84e6d7fdf45605bc91f1. Evidencia diagnóstica: PR #75, commit 7d6ab52b376cbc81377e141c1d59282baa00c535. Rama independiente desde main; no requiere integrar el PR de auditoría para ejecutar la suite añadida.

## Alcance e impacto
Cambio del motor de razonamiento, con impacto clínico potencial. No cambia ninguna regla de la KB: los blobs prod/dev DDI siguen siendo cc058c78ae6321e3c9e1c642952c9c617569151c; el diccionario conserva fcf00f2b745d262c47b25d34b8dff44d69aec67a. No cambia ningún participante, exclusión de pares, gravedad, mecanismo o recomendación clínica. Sin dependencias ni servicios externos.

### Resolución
- S01/S02: distinguir negar una suspensión y proponer una retirada con continuidad explícita de negar la toma.
- S03/S08: propagar el alcance de una suspensión coordinada a medicamentos contiguos; nueva prescripción y adversativas abren un ámbito independiente.
- S05/S10: una retirada posterior explícita, sin calificación histórica, desactiva la exposición previamente mencionada del mismo ingrediente/producto. Se preserva el estado original de la mención y se añade current_status=superseded, exclusion_reason, flag de razonamiento y evidencia de la transición. Un reinicio vuelve a considerar la exposición activa y utiliza su mención actual para posología/estado.
- S11: reconocer on hold/held. S13/S24: negaciones EN y alcance coordinado, sin arrastre de negación al siguiente predicado.
- S18/S19: hacer efectiva la aplicabilidad oral ya escrita en DDI018/061. Solo excluir ante RPV exclusivamente IM documentada por Rekambys o ruta explícita contigua. Si vía desconocida, dudosa o mixta, mantener alerta. Las restantes reglas NO se ven filtradas por esta vía. Registrar exclusión con ID, participantes, vía, evidencia y nota de la regla; exportación JSON aditiva. Una corrección profesional de ingrediente no hereda la vía anterior.
- Exposiciones simultáneas de distinto producto conocido o vía no se anulan por una suspensión del otro. Cuando persisten menciones contradictorias o con fecha histórica dudosa, mantener evaluación de exposición activa y mostrar necesidad de conciliación; no asumir que la posición textual refleja la cronología real.

## Evidencia reproducible
Node 24.24.0, local: 30 suites, 8.247 aserciones, 0 fallos (incluidas las 200 nuevas aserciones de 48 escenarios, trazabilidad y revisión profesional). La suite original de 29 suites/8.047 aserciones también pass. La prueba independiente del PR #75 (sin editar los objetivos ni su huella original) pasó de 615/626 a 626/626. Comparadas las salidas exactas de los 615 casos que ya pasaban, 0 alteraciones en los campos auditados (IDs, participantes activos, trazas inactivas). Los 11 que fallaban ahora pasan. 300 pares × ES/EN = 600/600.
Huella SHA256 de JSON.stringify(results) de la nueva ejecución: bbbe55aba15b0257ee674dfbabacd0c665d0eb7b4b31f961e840b6e5c7ec59c1.
- npm test
- node tests/medication-state-reconciliation.test.js
- Prueba histórica independiente: obtener tests/ddi-audit-2026-12.js del commit 7d6ab52b376cbc81377e141c1d59282baa00c535 sin modificar el motor de esta rama. Ejecutar node tests/ddi-audit-2026-12.js > ddi-results.json en modo estricto, salida 0. No usar --baseline, que conserva intencionadamente la huella de la versión antigua y ahora debe devolver 1.
- CI Node 22: comprobar workflow Clinical regression del PR antes de merge.

## Límites / puerta clínica
Los patrones ES/EN no constituyen una comprensión exhaustiva de lenguaje clínico libre. Fechas ambiguas, indicaciones futuras sin confirmación, listas de puntuación ambigua, registros copiados y efecto residual posretirada/depósito requieren conciliación. No se resuelve la farmacocinética de la fase de cola de los inyectables. El estado actual no implica ausencia de exposición residual. No se cambian las decisiones farmacológicas de fondo de #75 ni se cierra esa auditoría: la revisión CIMA y firma por regla continúan pendientes. El filtro RPV implementa la aplicabilidad explícita de la KB, pero requiere revisión clínica antes de publicar junto con el resto del motor.
**No fusionar por automatismo:** revisar diffs, comprobar CI y recibir aprobación expresa farmacéutica/ingeniería. No usar la batería como estimador de sensibilidad clínica.
Rollback por reversión del commit de integración (git revert SHA si squash, git revert -m 1 SHA si merge commit) mediante PR y npm test; no reset ni force push. Si no se integra, cerrar el borrador sin afectar main.
