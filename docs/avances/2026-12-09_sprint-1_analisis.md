# Avance — Sprint 1 · Análisis del problema

| Campo | Contenido |
|---|---|
| Fecha | 2026-12-09 |
| Duración | — |
| Integrantes | — |
| Sprint | 1 — Análisis del problema |
| Tarea(s) | Redacción y revisión de `ANALISIS_PROBLEMA.md` |
| Estado al cerrar | Hecho — pendiente de aprobación del equipo/profesor |

## 1. Objetivo de la sesión

Producir el análisis formal del problema de LabControl (sin código ni decisiones de stack)
y someterlo a revisión crítica antes de aprobarlo.

## 2. Qué se hizo

- Se encargó la redacción a un subagente de OpenCode con alcance cerrado.
- Se generó `docs/ANALISIS_PROBLEMA.md` con 13 secciones, 20 RF, 12 RNF y 16 reglas de negocio.
- Se revisó el documento con criterios de realismo (tiempo, equipo, alcance) y trazabilidad.
- Se aplicaron 5 correcciones: criterios no funcionales proporcionados a un piloto académico,
  usabilidad con 5 participantes, puntero a RN-11…RN-16 en el plan maestro, RF recortables
  marcados y traslado de las preguntas abiertas al Sprint 2.
- Se actualizaron `DECISIONES.md` (D-08 aceptada, D-09 y G-07 propuestas) y `BITACORA.md`.

## 3. Archivos creados o modificados

| Archivo | Tipo de cambio |
|---|---|
| `docs/ANALISIS_PROBLEMA.md` | Creado y revisado (versión 1.1) |
| `docs/interacciones_ia.md` | Actualizado — entrada IC-001 |
| `docs/DECISIONES.md` | Actualizado — D-08, D-09 y G-07 |
| `docs/PLAN_PROYECTO.md` | Actualizado — puntero a RN-11…RN-16 |
| `docs/BITACORA.md` | Actualizado — avance del Sprint 1 |

## 4. Prompt enviado al subagente

```text
Actúa como analista de sistemas y arquitecto de software con experiencia en aplicaciones web administrativas. Trabajas en el proyecto LabControl y tu única tarea es el Sprint 1: análisis del problema. No escribas código, no propongas tecnologías, no diseñes base de datos ni arquitectura.

## Contexto

LabControl es una aplicación web para administrar el inventario de los laboratorios y controlar el préstamo de equipos (laptops, proyectores, cables, herramientas). Hoy el control es informal (papel, Excel, mensajes): no se sabe con certeza qué está disponible, quién tiene cada equipo, quién autorizó el préstamo, cuándo toca devolverlo ni quién devolvió algo dañado.

Flujo central: Solicitud (alumno) → Autorización (docente) → Entrega (encargado) → Devolución (encargado) → Equipo disponible o dañado.

Actores: alumno, docente, encargado de laboratorio, administrador.

Restricciones reales del equipo:
- 1 o 2 estudiantes, aproximadamente 12 semanas.
- Los sprints 1 a 5 son solo documentación y planeación; el código empieza en el sprint 6.
- Prioridad: entregar una aplicación funcional con el flujo central bien resuelto, no un sistema empresarial completo.

Reglas de negocio ya acordadas (debes incluirlas con estos mismos IDs, sin renumerar; puedes añadir más con IDs nuevos):
- RN-01: un equipo solo se presta si está DISPONIBLE.
- RN-02: el alumno solo ve y cancela SUS solicitudes, y solo si están PENDIENTE.
- RN-03: solo el docente asignado (o admin con permiso) autoriza; nadie se autoriza a sí mismo.
- RN-04: solo el encargado registra entregas y devoluciones.
- RN-05: una devolución dañada pasa el equipo a EN_REVISION y no se puede prestar.
- RN-06: un equipo con préstamo activo no se puede eliminar (baja lógica).
- RN-07: todo cambio de estado genera un registro en el historial (quién, cuándo, de qué estado a cuál, observación).
- RN-08: máximo 3 equipos por solicitud (configurable) y fecha de devolución obligatoria y futura.
- RN-09: una solicitud no puede tener equipos repetidos.
- RN-10: una solicitud PENDIENTE caduca a las 48 h hábiles sin respuesta (configurable).

Fuera de alcance de la versión 1 (debe quedar explícito): notificaciones por correo/SMS/push, códigos QR o barras, app móvil, firma digital, integración con el sistema académico, reportería avanzada con gráficos, microservicios/Kubernetes, alta disponibilidad.

## Entregable

Crea el archivo `C:\Users\CARLOS_JR\Desktop\PROYECTO\docs\ANALISIS_PROBLEMA.md` en español, en Markdown, con esta estructura:

1. Resumen ejecutivo (5-8 líneas).
2. Descripción formal del problema: situación actual, causas, consecuencias, quiénes se ven afectados.
3. Objetivo general.
4. Objetivos específicos: 5 a 7, medibles y verificables.
5. Alcance inicial: qué incluye, qué NO incluye, supuestos y restricciones.
6. Actores y necesidades: una línea por actor.
7. Requerimientos funcionales: tabla con ID RF-01…, nombre, descripción y prioridad (Alta/Media/Baja). Entre 15 y 20, agrupados por módulo.
8. Requerimientos no funcionales: tabla con ID RNF-01…, categoría, requisito y criterio medible. Cubre seguridad, rendimiento, usabilidad, disponibilidad, mantenibilidad, portabilidad y respaldo de datos.
9. Reglas de negocio: tabla con RN-01 a RN-10 más las necesarias, con criterio de verificación.
10. Flujo principal y estados: descripción y diagrama Mermaid.
11. Riesgos: tabla con riesgo, probabilidad, impacto y mitigación.
12. Criterios de éxito del proyecto: medibles.
13. Preguntas abiertas para el equipo: máximo 8.

## Reglas estrictas

- NO inventes funcionalidades fuera del alcance.
- NO hables de frameworks, lenguajes, base de datos, ORM ni arquitectura.
- NO generes código.
- Usa los IDs RF-xx, RNF-xx y RN-xx de forma consistente y trazable.
- Tono profesional, sin emojis, sin relleno.
- El documento debe ser realista para 1-2 estudiantes en 12 semanas.
- Solo puedes crear o modificar `docs/ANALISIS_PROBLEMA.md`.
```

> Nota: el prompt original completo incluía además la lista detallada de secciones y ejemplos de criterios medibles; aquí se conserva el contenido íntegro de las instrucciones.

## 5. Evaluación de la respuesta

| Aspecto | Valoración | Comentario |
|---|---|---|
| ¿Responde al pedido? | Sí | 13 secciones, 20 RF, 12 RNF, 16 RN, 2 diagramas y 8 preguntas abiertas |
| ¿Inventa alcance? | No | Respetó la lista de fuera de alcance y las reglas dadas |
| ¿Es realista para el tiempo? | Parcial | Los requisitos técnicos eran de producción; se ajustaron |
| ¿Respeta las reglas RN-xx? | Sí | Conservó RN-01…RN-10 y amplió con RN-11…RN-16 justificadas |
| ¿Los requisitos son verificables? | Sí | Cada RF y RNF tiene criterio de aceptación observable |

## 6. Correcciones aplicadas

| # | Problema detectado | Corrección |
|---|---|---|
| 1 | RNF-04, RNF-05, RNF-07, RNF-10 y RNF-11 exigían condiciones de producción | Criterios reducidos a un piloto académico (10 usuarios, p95 1,5 s, un SO) |
| 2 | OE-06 pedía 10 participantes de prueba | Ajustado a 5 participantes (4 de 5 correctos) |
| 3 | RN-11…RN-16 no aparecían en el plan maestro | Puntero añadido en `PLAN_PROYECTO.md` §3.4 |
| 4 | RF de prioridad Baja sin criterio de recorte | Nota explícita de recorte; el flujo central no se negocia |
| 5 | Preguntas Q-06 y Q-07 quedaban sin dueño | Trasladadas al Sprint 2 como G-07 y D-09 |

## 7. Evidencias

- Documento: `docs/ANALISIS_PROBLEMA.md` v1.1
- Interacción registrada: `docs/interacciones_ia.md` IC-001
- Herramienta: subagente `general` de OpenCode
- Commit: `2d83373`

## 8. Pendientes

- [ ] Aprobación explícita del análisis por el equipo (y el profesor).
- [ ] Cerrar Q-01 a Q-08 en el Sprint 2 (`matriz_actores.md`).
- [ ] Decidir G-07 y D-09 antes de la arquitectura.

## 9. Próximo paso

Sprint 2: matriz de actores, permisos por módulo y resolución de los conflictos de
gobernanza (G-01…G-07).
