# Auditoría DDI y suspensión de medicamentos — HIVPC
Fecha: 25-12-2026. **NO APTO para cerrar la validación clínica. NO MERGE sin revisión farmacéutica.**
Base main: 828aa6b221389a4d8cdd84e6d7fdf45605bc91f1. KB DDI v1.5.0 (61 registros, 59 activos, 2 fusionados); blob prod/dev cc058c78ae6321e3c9e1c642952c9c617569151c; motor 263b60a766be331b23c8b7094a9d1bb3325bf2b5. Rama audit/ddi-suspensions-2026-12-25. Sin cambios en motor, diccionario, reglas, gravedad, traducciones clínicas, UI o CI de producción.
 
## Resultados y límites
- Suite preexistente: 29 suites, 8.047 aserciones, 0 fallos, Node 24.24.0. Ejecutada localmente sobre 98 archivos recuperados del commit y verificados contra sus Git blob SHA; no se clonó por error TLS. Los archivos omitidos (p. ej. fotografías de documentación) no intervienen en tests. CI Node 22 pendiente hasta que GitHub la ejecute.
- Auditoría independiente: 300 pares no excluidos × ES/EN = 600/600; comprobación exacta de IDs, ingredientes activos, no duplicación de IDs ni ingredientes. Se usan variantes ES cuando el diccionario las contiene, canónicos como alternativa. Esto prueba la implementación de la lista, NO su exhaustividad farmacológica.
- 26 escenarios adicionales: 15 pasan, 11 incumplen el objetivo. Total 615/626; 100% alcance de reglas activas por diseño, no estimador de sensibilidad clínica.
- Matriz de contraste: 59/59 inventariadas con fuente o fuente candidata, gravedad actual, participantes y decisión pendiente: 33 prioridad alta de revisión, 14 parciales, 5 concordancia preliminar, 7 contraste específico insuficiente. No son recategorizaciones clínicas ni prevalencias; los 59 requieren firma.
- El contraste es preliminar: se consultaron tablas NIH y extractos de fichas EMA; algunas páginas completas no fueron accesibles y no se verificó cada pareja clínica en CIMA. Antes de aprobación, contrastar sección 4.3/4.4/4.5 vigente del producto concreto en España (CIMA), más fuentes secundarias especializadas si procede. No sustituir ficha técnica por recomendaciones NIH de EE. UU. Se requiere validación par a par cuando la regla agrupa fármacos; dosis/indicación/vía no son sistemáticamente identificadas.
- Datos exclusivamente sintéticos, sin paciente real. No se modifica la KB ni se pretende dar recomendaciones terapéuticas a pacientes.

## Bloqueantes técnicos reproducidos
| ID | Hallazgo | Riesgo |
|---|---|---|
| S01 | ES «No se suspendió metformina» clasificada como suspensión | Falso negativo DDI003 |
| S02 | ES futuro de suspensión con continuidad explícita se interpreta como tratamiento no activo | Falso negativo DDI003 |
| S03/S08 | ES/EN suspensión coordinada de dos medicamentos solo afecta al primero | Falso positivo DDI003 |
| S05/S10 | ES/EN mención activa anterior a suspensión explícita posterior sigue activa | Falso positivo DDI003, reconciliación temporal |
| S11 | EN on hold sigue activo | Falso positivo DDI003 |
| S13 | EN No simvastatin or lovastatin no interpreta negación coordinada | Falso positivo DDI001 |
| S18/S19 | Rekambys IM activa DDI018/061 de absorción oral | Falso positivo, discrepancia D2 anterior |
| S24 | EN denies taking no se interpreta como negación | Falso positivo DDI003 |

S04/S09 comprueban reinicio posterior, S06 suspensión temporal ES, S12/S23 negación ES, S14/15/20 duplicidades, S16/17 alcance de sustitución, S21/22 reglas fusionadas, S25/26 combinación fija suspendida. Estos casos deben mantenerse al corregir. En textos ambiguos, no deducir automáticamente cronología ni excluir una interacción sin reconciliación profesional. Analizar también el periodo residual de inducción/inhibición o formulaciones depot tras suspensión: inactivo no equivale siempre a ausencia de riesgo.

## Observaciones de alcance fuera de los 300 pares actuales (sondeos, no nuevos criterios clínicos aprobados)
Sondeo manual por buildCaseModel, todos los ingredientes reconocidos:
- Darunavir/cobicistat + amiodarona: ninguna alerta. DDI020 excluye COBI; EMA Tybost recoge amiodarona como contraindicación. Prioridad alta.
- Ritonavir + fluticasona: ninguna alerta. DDI010 solo COBI; NIH PI y ficha Reyataz respaldan el riesgo con RTV. Prioridad alta.
- Biktarvy + sulfato ferroso: ninguna alerta. DDI014 no enumera hierro a pesar de su reconocimiento. Revisar pauta/formulación.
- Biktarvy + metformina: ninguna alerta. DDI003 es específico DTG conforme a decisión anterior; revisar si crear regla BIC independiente con evidencia y severidad propia, no extrapolar DDI003. 
- Biktarvy + rifampin: DDI026 y DDI053, no duplicidad del mismo par: BIC y TAF son ingredientes distintos. Evaluar agrupación visual sin ocultar mecanismos.
 
## Registro de fuentes oficiales consultadas (25-12-2026)
Códigos de la matriz; localizar las secciones de interacción/contraindicaciones, no asumir que la fuente valida toda la regla. Para filas PENDIENTE, el enlace es punto de partida explícitamente insuficiente.

| Código | Fuente | Localizador |
|---|---|---|
| PI | [NIH tabla 24a](https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-protease-inhibitors) | revisión 12-09-2024; filas por concomitante; incluye ATV/DRV potenciados, no LPV/r ni ATV sin potenciar |
| NN | [NIH tabla 24b](https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-nnrti?view=full) | extractos indexados; NVP fuera del alcance; [PDF clopidogrel p.10](https://clinicalinfo.hiv.gov/sites/clinicalinfo/files/guidelines/documents/adult-adolescent-arv/drug-interactions-nnrti-adult-adolescent-arv.pdf#page=10) |
| INSTI | [NIH tabla 24d](https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/drug-interactions-insti?view=full) | revisión 12-09-2024; extractos: rifamicinas, cationes, BIC/DTG/EVG/RAL |
| NOR | [EMA Norvir](https://www.ema.europa.eu/es/documents/product-information/norvir-epar-product-information_es.pdf) | 4.3/4.5; p.36, 85, 102 |
| TYB | [EMA Tybost](https://www.ema.europa.eu/en/documents/product-information/tybost-epar-product-information_en.pdf) | 4.3/4.5, p.3 |
| REY | [EMA Reyataz](https://www.ema.europa.eu/en/documents/product-information/reyataz-epar-product-information_en.pdf) | 4.3/4.5; p.8, 19, 52 |
| KAL | [EMA Kaletra](https://www.ema.europa.eu/es/documents/product-information/kaletra-epar-product-information_es.pdf) | 4.5; p.70 (rosuvastatina); lamotrigina/QT pendiente |
| GEN | [EMA Genvoya](https://www.ema.europa.eu/en/documents/product-information/genvoya-epar-product-information_en.pdf) | 4.5, p.9 rifabutina |
| DTG | [EMA Tivicay](https://www.ema.europa.eu/en/documents/product-information/tivicay-epar-product-information_en.pdf) | p.10 metformina/rifampicina |
| RAL | [EMA Isentress](https://www.ema.europa.eu/en/documents/product-information/isentress-epar-product-information_en.pdf) | p.27, 31, 126 |
| BIC | [EMA Biktarvy](https://www.ema.europa.eu/es/documents/product-information/biktarvy-epar-product-information_es.pdf) | 4.4/4.5 y p.52; cationes e inductores |
| RPV | [EMA Edurant](https://www.ema.europa.eu/es/documents/product-information/edurant-epar-product-information_es.pdf) | 4.5 y prospecto p.65; H2/antiácidos |
| IM | [EMA Rekambys](https://www.ema.europa.eu/es/documents/product-information/rekambys-epar-product-information_es.pdf) | 4.2/4.5; p.6 vía IM y p.66 |
| SUS | [EMA Sustiva](https://www.ema.europa.eu/en/documents/product-information/sustiva-epar-product-information_en.pdf) | 4.5 y prospecto p.89, 97 |
| NVP | [EMA Viramune](https://www.ema.europa.eu/en/documents/product-information/viramune-epar-product-information_en.pdf) | p.15, 105, 116 |
| TDF | [EMA Viread](https://www.ema.europa.eu/en/documents/product-information/viread-epar-product-information_en.pdf) | p.84, nefrotoxicidad |
| TAF | [EMA Vemlidy](https://www.ema.europa.eu/en/documents/product-information/vemlidy-epar-product-information_en.pdf) | p.5, P-gp (indicación VHB; extrapolación a pauta VIH requiere ficha del producto) |
| IBR | [EMA Imbruvica](https://www.ema.europa.eu/en/documents/product-information/imbruvica-epar-product-information_en.pdf) | 4.5 p.52 |
| VEN | [EMA Venclyxto](https://www.ema.europa.eu/es/documents/product-information/venclyxto-epar-product-information_es.pdf) | 4.3/4.5 p.10–13; LLC/LMA |
| CIMA | [AEMPS CIMA](https://cima.aemps.es/cima/publico/home.html) | contraste final pendiente por medicamento comercializado en España |

## Reproducción y puertas
1. npm test (suite existente).
2. node tests/ddi-audit-2026-12.js > ddi-results.json (modo estricto, salida 1 si un objetivo incumplido; esperado 1 en base).
3. node tests/ddi-audit-2026-12.js --baseline > ddi-results.json (modo huella SHA256 de TODOS los resultados; esperado 0 si no cambia comportamiento; NO significa validación). El JSON versionado conserva los 11 casos fallidos y huella del conjunto; el comando reproduce los 626.
4. El revisor farmacéutico debe completar por regla: identificación exacta del producto/vía/indicación, enlace a ficha vigente y versión/fecha, sección, evidencia de cada pareja expandida, decisión (mantener/cambiar/retirar/posponer), razonamiento, nombre/fecha/firma. Requiere revisión de los casos negativos y de las decisiones D1/D2 y demás pendientes previas. Ninguna firma registrada.
5. Correcciones de NLP y de KB en PR independientes tras aprobación explícita. Para cerrar: 59 revisadas y firmadas, cero objetivos técnicos fallidos, npm test verde local y CI, diff clínico autorizado; nunca actualizar la huella para ocultar un fallo.
6. Rollback: este PR solo añade documentos y prueba no incorporada a runtime ni suite principal. Si se integra mediante squash, revertir el commit de integración con git revert <SHA>; si mediante merge commit, git revert -m 1 <SHA-merge>; abrir PR de reversión y ejecutar npm test. No reset, force push ni borrado de historia. Si no se integra, cerrar borrador dejando evidencia.

**Decisión: auditoría diagnóstica trazable, cierre clínico bloqueado.** No declarar ausencia de falsos negativos ni usar la puntuación como validación clínica. 
