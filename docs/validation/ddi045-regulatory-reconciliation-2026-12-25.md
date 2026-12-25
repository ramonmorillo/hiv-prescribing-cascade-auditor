# DDI045 — adenda de reconciliación regulatoria (25/12/2026)

**Pendiente de revisión y aprobación farmacéutica.** Base: PR80 integrado 4990f6544029fceec36310507ece2252eee9eade; Clinical regression completada con éxito en el head 0596500d39a5772238b1d6e084ca997fd6854b3e. Esta adenda rectifica, solo a nivel documental, la propuesta preliminar de DDI045 en [bloque 2](ddi-block2-approval-2026-12-25.md). No altera reglas, código, UI, taxonomía, severidades ni datos activos. Las otras siete propuestas del bloque siguen pendientes de aprobación explícita. No es una autorización clínica ni un protocolo posológico.

## Hallazgo: divergencia documental CIMA/EMA para Rezolsta

El registro oficial EMA de variaciones posteriores a autorización, página 5, identifica una modificación C.I.4 con fechas 19/05/2022 y 20/10/2022 que retira dabigatrán de las contraindicaciones de la ficha y armoniza el tratamiento de la interacción con darunavir potenciado, Rezolsta y Symtuza. La información de producto EMA de Rezolsta, sección 4.5, recoge un manejo condicionado a monitorización clínica y reducción posológica. Sin embargo, la versión HTML de CIMA consultada sigue reflejando contraindicación para dabigatrán, y su apartado 10 no indica fecha concreta de revisión. No se puede afirmar que ambas fuentes estén sincronizadas o confirmar qué versión HTML corresponde al último acto de actualización. No se debe trasladar una autorización de uso de la EMA al usuario como permiso automático mientras exista discrepancia documental. El revisor debe confirmar la ficha aplicable en España (documento vigente, fecha de revisión y/o consulta oficial AEMPS), documentar decisión y conservar fuente archivada/referencia estable.

## Matriz de contraste y propuesta conservadora (sin implementación)

| Producto/contexto confirmado | Resultado de contraste oficial | Clasificación propuesta, pendiente |
|---|---|---|
| Tybost | EMA 4.3/4.5 y CIMA: contraindicación | CONTRAINDICATED |
| Evotaz | EMA 4.3 y CIMA: contraindicación | CONTRAINDICATED |
| Genvoya | EMA 4.3/4.5 y CIMA: contraindicación | CONTRAINDICATED |
| Stribild | EMA 4.5 y CIMA: contraindicación | CONTRAINDICATED |
| Rezolsta | EMA 4.5 y variación 2022: manejo condicionado; CIMA HTML 4.5: contraindicación | Prioridad máxima, estatus conflicto de fuentes; sin clasificar como MAJOR solamente hasta resolución farmacéutica específica |
| Symtuza | EMA y CIMA 4.5: manejo condicionado, requiere especialista | MAJOR únicamente si producto exacto y contexto verificados, tras aprobación explícita |
| Ritonavir / demás combinaciones no verificadas | Pradaxa EMA 4.5: coadministración con inhibidores de proteasa como RTV no recomendada; EMA variación 2022 recoge manejo condicionado para DRV/RTV | MAJOR mínimo, revisar producto concreto y ficha, no inferir ausencia de riesgo |
| COBI sin identidad de producto, ambigüedad, más de un producto o conflicto | No puede asignarse estatus regulatorio único | Prioridad máxima y verificación manual; no inferir seguridad |

Propuesta transversal: elevar DDI045 MODERATE → MAJOR mínimo; separar prioridad de alerta de estatus regulatorio; no reducir prioridad de Rezolsta ni COBI ambiguo. Los dos pares canónicos se mantienen. No recomendar sustitución por otro ACOD, ajuste de dosis ni cambio de TAR automático. Si el motor no dispone de mecanismo fiable para reconocer producto activo exacto (distinto de mención histórica o mera coincidencia de ingredientes), mantener alerta prioritaria sin estimación de estatus por producto. La decisión de resolver el conflicto y cambiar la etiqueta de Rezolsta requerirá aprobación adicional identificada.

Textos propuestos para rama futura:
- ES común: «Riesgo hemorrágico grave. Verificar producto antirretroviral exacto, ficha técnica vigente, indicación, función renal y pauta anticoagulante con el equipo prescriptor. No sustituir ni ajustar automáticamente.»
- EN común: “Serious bleeding risk. Verify the exact antiretroviral product, current product information, indication, renal function and anticoagulant regimen with the prescribing team. Do not automatically substitute or adjust therapy.”
- ES adicional Rezolsta: «Discrepancia entre fuentes regulatorias oficiales. Revisión farmacéutica prioritaria de la ficha vigente; no interpretar la alerta como autorización de coadministración.»
- EN additional Rezolsta: “Conflict between official regulatory sources. Priority pharmacist review of current product information; do not interpret this alert as authorization for coadministration.”

## Fuentes primarias consultadas 25/12/2026
- [EMA Rezolsta, historial de variaciones, p. 5](https://www.ema.europa.eu/en/documents/procedural-steps-after/rezolsta-epar-procedural-steps-taken-scientific-information-after-authorisation-archive_en.pdf#page=5)
- [EMA Rezolsta ES, 4.5, p.12](https://www.ema.europa.eu/es/documents/product-information/rezolsta-epar-product-information_es.pdf#page=12)
- [CIMA Rezolsta, 4.5 y 10](https://cima.aemps.es/cima/dochtml/ft/114967001/FT_114967001.html)
- [EMA Symtuza ES, 4.5, p.11](https://www.ema.europa.eu/es/documents/product-information/symtuza-epar-product-information_es.pdf#page=11); [CIMA Symtuza](https://cima.aemps.es/cima/dochtml/ft/1171225001/FT_1171225001.html)
- [EMA Tybost EN, 4.3, p.4](https://www.ema.europa.eu/en/documents/product-information/tybost-epar-product-information_en.pdf#page=4), [4.5, ES, p.13](https://www.ema.europa.eu/es/documents/product-information/tybost-epar-product-information_es.pdf#page=13)
- [EMA Evotaz ES, 4.3, p.4](https://www.ema.europa.eu/es/documents/product-information/evotaz-epar-product-information_es.pdf#page=4)
- [EMA Genvoya ES, 4.5, p.19](https://www.ema.europa.eu/es/documents/product-information/genvoya-epar-product-information_es.pdf#page=19)
- [EMA Stribild EN, 4.5, p.18](https://www.ema.europa.eu/en/documents/product-information/stribild-epar-product-information_en.pdf#page=18)
- [EMA Pradaxa ES, 4.5, p.48](https://www.ema.europa.eu/es/documents/product-information/pradaxa-epar-product-information_es.pdf#page=48)

## Pruebas de aceptación futuras, no ejecutadas en esta adenda
Para cada producto y ambos idiomas: activo, suspensión, negación, reinicio, repetición, plan futuro y cambio de marca; identidad del producto activo y no solo componentes, incluyendo texto contradictorio, COBI aislado, producto no identificado, histórico Rezolsta con Symtuza activo y viceversa. Si varios productos activos, mantener máxima prioridad y conservar cada detalle. Verificar estado regulatorio y prioridad por separado, UI, filtros, exportación, no pauta automática. Mantener todos los baselines vigentes, ausencia de regresiones conocidas y evidencia de CI. No usar datos de pacientes. Rollback por revert del PR implementador.

## Decisión pendiente
- Aprobación farmacéutica explícita de siete IDs DDI019, 022, 040, 046, 049, 053, 056 del PR80: pendiente.
- DDI045: aprobar o rechazar MAJOR mínimo/alerta máxima en ambigüedad y conservación de alerta prioritaria para Rezolsta con conflicto de fuentes; mapeo por producto solo si verificable: pendiente.
- Revisor, fecha, fuente/versión aplicable en España, resolución de la discrepancia y decisión final: pendientes.
- El merge del documento no equivale a aprobación de cambios clínicos.
