# Fase 9B.3 — implementación aprobada, 30/12/2026

Base exacta: main 2e2831ae6da7ef438e6035cf9d2dba3db8e89b1a (PR100). Autorización expresa del titular tras expediente [9B.3](ddi-phase9b3-approval-2026-12-30.md); la validación independiente sigue pendiente. Rama audit/ddi-phase9b3-implementation. No modificar main directamente. Rollback: revertir el commit de integración completo de este PR, con CI y comprobación de recuperación de KB 1.14.0/diccionario 1.5.0; no reset ni force push.

## Delta autorizado y fuentes

- DDI065 EFV × moxifloxacino, haloperidol, ziprasidona: CI/prioridad máxima para exposición sistémica documentada, MAJOR/prioridad máxima si no se verifica vía. Excepción trazada solo para moxifloxacino exclusivamente oftálmico inequívoco; no acredita ausencia de otras interacciones. AEMPS fichas EFV 79191, moxifloxacino 78062, haloperidol 58343, ziprasidona 80958 (4.3/4.5), Vigamox 71576 (4.5/5.2). Riesgo QT por advertencias de clase, no estudios directos de pares.
- DDI066 EFV/ETR–bedaquilina: MAJOR, evitar asociación y revisión VIH/TB; Sirturo 113901001 §4.5 enumera ambos inductores. No extrapolar el 52% de rifampicina ni cancelar DDI058.
- DDI067 EFV–bupropión: MODERATE; EFV 79191 §4.5, AUC bupropión −55%, AUC hidroxibupropión sin cambio; revisar respuesta sin automatizar dosis.
- DDI030 seis parejas RTV/COBI × diltiazem/verapamilo/nicardipino. MODERATE. Norvir 96016005 y Tybost 113872001 §4.5, EMA Prezista §4.5, Vasonase oral 56305 e IV 60975. Distinguir conducción/hemodinámica y evidencia específica DRV/r vs régimen RTV no verificado; no extrapolar magnitudes. Vínculo actual requiere combinación reconocida, no mera coexistencia.
- Diccionario 1.6.0: nicardipine/nicardipino/Vasonase; Vigamox alias y contexto ocular. Vasonase no implica vía. Sin alta EFV–diltiazem ni cambios DDI009/024/050. Las fuentes y adjudicación por pareja están en el expediente y en la KB; fuentes oficiales reconsultadas el 30/12/2026.

## Evidencia técnica

- KB 1.15.0, 67 entradas (65 activas, 348 parejas únicas); 323 entradas de diccionario. PROD/DEV sincronizados; generador reproducible. Hash de proyección de las 64 reglas anteriores (solo se deshace el delta explícito DDI030): f7d6ceafc5f9fe78cf60cd282529a33a281458a2c3b2b00adf3cc2ca46100004. Proyección del diccionario previo: 4717a6342798c88590e71df6173e2dd2c7c7086407e487c2a66990ef69237254. No se modifican las matrices históricas.
- Baseline 306 notas inmutable, SHA-256 1717205ea17ab18d40fe88d99c74f47d15f804a71a3037ebbfc460700f7b3506. Suite nueva: 1574 aserciones, 0 fallos; estados y alertas exactos en 306 notas ES/EN, incluidas 22 de EFV–diltiazem que sigue sin regla, 20 contextuales, negaciones, suspensión/reinicio, duplicidad, exposición mixta, exclusión ocular trazada, contexto confirmado y exportación. 306/306 estado objetivo.
- Auditoría estricta: 722/722 (348 parejas en ES/EN + 26 controles).
- Suite completa: 41 suites, 48.778 aserciones reportadas, 0 fallos. Las pruebas históricas conservan los hashes mediante proyección explícita del delta autorizado, y solo actualizan expectativas para esas 12 parejas y alias. No se han medido sensibilidad/especificidad clínicas ni validado cohortes reales. CI remota pendiente al abrir el PR.

## Gate farmacéutico independiente antes de uso clínico

Documentar para cada una de las 12 parejas y sus contextos: revisor independiente, fecha, fuente/sección/jurisdicción, veredicto (aceptar/ajustar/rechazar), justificación y firma/registro. Pendiente para todas. La autorización del titular permite implementar en rama; no sustituye la revisión independiente. No fusionar si CI falla, no desplegar como herramienta clínicamente validada sin adjudicación, ni aplicar cambios de tratamiento automáticos. Si surge discrepancia clínica, nuevo expediente y aprobación explícita. 
