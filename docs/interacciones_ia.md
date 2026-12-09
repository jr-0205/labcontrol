# Interacciones con la IA — LabControl

Registro de **todas** las conversaciones relevantes con el asistente de IA. Es la evidencia
nº 1 del proyecto: demuestra el proceso de análisis, las correcciones y la justificación de
decisiones.

**Reglas**
- Registrar el mismo día, no al final del proyecto.
- Guardar el prompt literal y un resumen fiel de la respuesta (o el enlace al chat exportado).
- Anotar siempre qué se aceptó, qué se corrigió y por qué.
- Numerar las entradas: `IC-001`, `IC-002`, …
- Indicar la herramienta usada: subagente de OpenCode, Cline, otro.

**Nota de alcance:** el equipo decidió dejar de usar Cline a partir del Sprint 1 y trabajar
con un subagente de OpenCode. La evidencia se conserva igual; solo cambia la herramienta.

---

## Índice

| ID | Fecha | Sprint | Tema | Herramienta | Resultado |
|---|---|---|---|---|---|
| IC-001 | 2026-12-09 | 1 | Análisis del problema | Subagente OpenCode | Ver entrada |

---

## IC-001 · Análisis del problema de LabControl

| Campo | Contenido |
|---|---|
| Fecha | 2026-12-09 |
| Sprint / tarea | Sprint 1 |
| Herramienta | Subagente de OpenCode (`general`) |
| Archivo generado | `docs/ANALISIS_PROBLEMA.md` |

**Prompt enviado**

```text
[ver prompt completo en docs/avances/2026-12-09_sprint-1_analisis.md]
```

**Resumen de la respuesta**

- Documento de 13 secciones: problema, objetivos, alcance, actores, 20 RF, 12 RNF, 16 RN, flujo con diagramas, riesgos, criterios de éxito y 8 preguntas abiertas.
- Conservó RN-01…RN-10 y añadió RN-11…RN-16 (baja lógica, salida de revisión, parámetros, usuario desactivado, historial inmutable, exclusividad de préstamo).
- No inventó funcionalidades ni propuso stack, arquitectura o base de datos.

**Evaluación propia**

| Aspecto | Valoración | Comentario |
|---|---|---|
| ¿Responde al pedido? | Sí | Estructura completa y con IDs trazables |
| ¿Inventa alcance? | No | Respetó la lista de fuera de alcance |
| ¿Es realista para el tiempo? | Parcial | Los RNF eran de producción; se ajustaron |
| ¿Respeta las reglas RN-xx? | Sí | Conservó las 10 reglas y amplió con justificación |
| ¿Los requisitos son verificables? | Sí | Criterios medibles en RF, RNF y RN |

**Correcciones solicitadas a la IA**

1. Reducir RNF-04, 05, 07, 10 y 11 a un piloto académico (10 usuarios, p95 1,5 s, un SO, restauración en 30 min).
2. Bajar la prueba de usabilidad de 10 a 5 participantes.
3. Reflejar RN-11…RN-16 en el plan maestro.
4. Marcar los RF de prioridad Baja como recortables.
5. Trasladar Q-06 y Q-07 al Sprint 2 como G-07 y D-09.

**Decisión del equipo**

- Aceptado con cambios. El documento queda en versión 1.1 y se usa como base del Sprint 2, a reserva de la aprobación final del profesor.

**Evidencia**

- Documento: `docs/ANALISIS_PROBLEMA.md` v1.1
- Prompt completo: `docs/avances/2026-12-09_sprint-1_analisis.md` §4
- Commit: `2d83373`

---

## Plantilla de entrada

```markdown
## IC-XXX · Título

| Campo | Contenido |
|---|---|
| Fecha | |
| Sprint / tarea | |
| Herramienta | |
| Archivo generado | |

**Prompt enviado**
```text
...
```

**Resumen de la respuesta**
- ...

**Evaluación propia**
...

**Correcciones solicitadas a la IA**
1. ...

**Decisión del equipo**
...

**Evidencia**
- ...
```
