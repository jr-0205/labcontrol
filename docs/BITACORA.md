# Bitácora del proyecto — LabControl

Índice cronológico de avances, decisiones y entregables. Cada fila debe apuntar a un
archivo dentro de `docs/`. Se actualiza al cerrar cada sesión de trabajo.

**Leyenda de estado:** `Pendiente` · `En curso` · `Bloqueado` · `Hecho` · `Aprobado`

---

## 1. Avances por sprint

| Fecha | Sprint | Avance | Archivo | Estado |
|---|---|---|---|---|
| 2026-12-09 | 0 | Estructura documental y plan maestro creados | `docs/PLAN_PROYECTO.md` | Hecho |
| 2026-12-09 | 0 | Repositorio en GitHub + primer commit | [github.com/jr-0205/labcontrol](https://github.com/jr-0205/labcontrol) | Hecho |
| 2026-12-09 | 0 | Entorno verificado y asistente IA definido (Cline descartado) | `docs/GUIA_ENTORNO.md` | Hecho |
| 2026-12-09 | 1 | Análisis del problema (21 RF, 12 RNF, 21 RN) | `docs/ANALISIS_PROBLEMA.md` | Hecho |
| 2026-12-09 | 2 | Matriz de actores, permisos y gobernanza cerrada | `docs/matriz_actores.md` | Hecho |
| 2026-12-09 | 3 | Arquitectura: A 4,20 · B 3,80 · C 1,60; se elige el monolito modular | `docs/PROPUESTA_ARQUITECTURA.md` | Hecho |
| 2026-12-09 | 4 | Stack aprobado: Express + TS, PostgreSQL, Prisma, React + Vite, Zod, sesiones HttpOnly | `docs/PROPUESTA_STACK.md` | Hecho |
| — | 5 | Plan de actuación detallado | `docs/PLAN_DESARROLLO.md` | Pendiente |

## 2. Informes de ejecución (Sprints 6–8)

| Fecha | Tarea | Módulo | Informe | Estado |
|---|---|---|---|---|
| — | T-01 | Configuración | `docs/informes/INFORME_T-01.md` | Pendiente |
| — | T-02 | Base de datos | `docs/informes/INFORME_T-02.md` | Pendiente |
| — | T-03 | Usuarios y roles | `docs/informes/INFORME_T-03.md` | Pendiente |
| — | T-04 | Inventario | `docs/informes/INFORME_T-04.md` | Pendiente |
| — | T-05 | Disponibilidad | `docs/informes/INFORME_T-05.md` | Pendiente |
| — | T-06 | Solicitudes | `docs/informes/INFORME_T-06.md` | Pendiente |
| — | T-07 | Autorización | `docs/informes/INFORME_T-07.md` | Pendiente |
| — | T-08 | Entregas | `docs/informes/INFORME_T-08.md` | Pendiente |
| — | T-09 | Devoluciones y daños | `docs/informes/INFORME_T-09.md` | Pendiente |
| — | T-10 | Historial | `docs/informes/INFORME_T-10.md` | Pendiente |

## 3. Sesiones de trabajo

| Fecha | Duración | Integrantes | Qué se hizo | Próximo paso |
|---|---|---|---|---|
| 2026-12-09 | — | — | Planificación, estructura de `docs/`, repo en GitHub y entorno verificado | Lanzar Sprint 1 |
| 2026-12-09 | — | — | Sprint 1: análisis del problema generado y revisado | Cerrar preguntas abiertas en Sprint 2 |
| 2026-12-09 | — | — | Sprint 2: matriz de actores, 13 decisiones cerradas y documentos reconciliados | Diseñar la arquitectura (Sprint 3) |
| 2026-12-09 | — | — | Sprint 3: arquitectura comparada (A 4,20 · B 3,80 · C 1,60) y D-01 aceptada | Elegir el stack (Sprint 4) |
| 2026-12-09 | — | — | Sprint 4: stack aprobado (D-02…D-07, D-12…D-15), JWT refutado a favor de sesiones HttpOnly y 8 inconsistencias corregidas | Elaborar plan de desarrollo (Sprint 5) |

---

> **Nota:** no borrar filas. Si algo se descarta, marcar `Bloqueado` o `Hecho` con una nota.
> El historial completo es parte de la evidencia de entrega.
