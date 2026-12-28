# Bloque 4 — implementación aprobada y regresión (28/12/2026)

Base main c896a42f74fb7153e410672564225b95143c548d (PR85 fusionado). Expediente: [PR85](https://github.com/ramonmorillo/hiv-prescribing-cascade-auditor/pull/85), ddi-block4-approval-2026-12-28.md y TSV baseline. El responsable solicitó continuar expresamente tras la pregunta de aprobación de las ocho propuestas; se implementa únicamente ese alcance. No equivale a validación clínica independiente ni aprobación de tratamiento individual. Fuentes CIMA/EMA, secciones y fecha consultadas en el expediente y trazadas en cada regla.

## Alcance
- DDI001: 4 pares, mismo nivel CI; no sustitución ni dosis universal.
- DDI002: 6 pares; RTV/vardenafilo CI, COBI/vardenafilo y ambos tadalafil MAJOR; ambos sildenafilo MAJOR con prioridad MAXIMUM y etiqueta de contraindicación condicionada a indicación; no inferir HAP por mención/dosis. DDI054 sigue merged; se corrigen nota y referencia histórica sin reactivar regla. La salida contiene solo mensajes de los pares activos.
- DDI003: DTG específico, MODERATE; elimina umbral general <45 y la hipoglucemia como consecuencia directa universal. BIC-metformina queda fuera de esta implementación, con caso de cobertura pendiente explícitamente registrado.
- DDI008: 11 AINE MODERATE y 3 aminoglucósidos MAJOR; gravedad base MAJOR como alternativa conservadora si faltaran detalles del par. No se infiere vía ni exposición reciente; contraste no detectado por esta regla, y la suspensión no implica ausencia de riesgo residual.
- DDI011: ambos potenciadores MAJOR; no CI universal, no límite genérico de 10 mg, advertencias por régimen.
- DDI013: MAJOR para 6 pares con MAXIMUM por estrecho margen terapéutico, etiqueta de revisión prioritaria, no de contraindicación condicionada. Sin pauta fija ni intervención automática.
- DDI017: MAJOR para 5 IBP; no recomendación, manejo según producto y régimen, no inferir potenciador ni proponer separación como solución universal.
- DDI028: MODERATE; añade DRV y ATV a LPV, evidencia en regímenes potenciados, confirmación de potenciador/información profesional, sin extrapolar a otros regímenes. El nivel de ATV requiere revisión independiente.
- La prioridad/estatus por par conserva la máxima gravedad y prioridad de los pares activos, no altera otros mecanismos ni reactiva medicaciones suspendidas. Mantener el requisito de revisión farmacéutica en todas las reglas modificadas.
- 59 reglas activas, 314 pares únicos; 61 entradas contando dos fusionadas. Gravedad base 12 CI, 32 MAJOR, 15 MODERATE. El recuento por caso usa gravedad efectiva. Únicas reglas activas modificadas: las ocho anteriores, más anotación histórica DDI054.

## Verificación reproducible
- `npm test`: 34 suites, 15 068 comprobaciones, 0 fallos (incluye 3 123 comprobaciones nuevas de bloque 4).
- `node tests/ddi-audit-2026-12.js`: 654/654, 59 reglas, 314 pares únicos.
- `node tests/ddi-block4.test.js`: 588 escenarios de baseline reproducidos (546 existentes, 28 expansión DRV/ATV, 14 BIC diferidos), estados activo/inactivo exactos, alertas únicas y severidad por par; marcas, contexto HAP/dosis, mezcla de pares, negación/suspensión/reinicio, no falsa CI, preservación de presentación (pasos 4/6, texto y CSV). BIC permanece sin alertar DDI003 por decisión de alcance, no es evidencia de ausencia de interacción.
- `node kb/dev/ddi_participants.js`: regeneración idempotente y DEV/PROD idénticas. SHA de blob de ambas KB: ca3cdf34a7e3dc93663d3daaa0d92b1ddfe98dc7; motor 43d098da310dcdf37f16b15945e1b3bc10696b33.
- Pruebas sintéticas no certifican validez clínica ni detección exhaustiva; se requiere revisión humana independiente. No uso de datos personales ni despliegue directo.

## Rollback
Rama clinical/ddi-block4-2026-12-28. Una vez fusionado el PR, revertir el merge con GitHub Revert o git revert -m 1 del merge (o revertir el squash si se usa squash), y ejecutar de nuevo las suites para la versión restaurada; nunca reescribir historial. Antes de fusión, basta cerrar el PR. La CI remota y la revisión farmacéutica independiente son puertas de aceptación, no se afirma que estén completadas hasta su confirmación.
