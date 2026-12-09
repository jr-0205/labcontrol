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
| 2026-12-09 | 5 | Plan de actuación detallado (modelo BD, endpoints, pantallas, matriz pruebas, T-01…T-18) | `docs/PLAN_DESARROLLO.md` | Hecho |

## 2. Informes de ejecución (Sprints 6–8)

| Fecha | Tarea | Módulo | Informe | Estado |
|---|---|---|---|---|
| 2026-12-09 | T-01 | Configuración y verificación PostgreSQL | `docs/informes/INFORME_T-01.md` | Hecho |
| 2026-12-09 | T-02 | Base de datos y migraciones | `docs/informes/INFORME_T-02.md` | Hecho |
| — | T-03 | Auth (sesiones/CSRF), usuarios y grupos | `docs/informes/INFORME_T-03.md` | Hecho |
| — | T-04 | Inventario y puerto de historial | `docs/informes/INFORME_T-04.md` | Hecho |
| — | T-05 | Disponibilidad y parámetros | `docs/informes/INFORME_T-05.md` | Hecho |
| — | T-06 | Solicitudes (alumno) | `docs/informes/INFORME_T-06.md` | Hecho |
| — | T-07 | Autorización, reasignación, anulación y caducidad | `docs/informes/INFORME_T-07.md` | Hecho |
| — | T-08 | Entregas atómicas y concurrencia | `docs/informes/INFORME_T-08.md` | Hecho |
| — | T-09 | Devoluciones, daños, revisión e incidencias | `docs/informes/INFORME_T-09.md` | Hecho |
| — | T-10 | Historial, reportes y matriz 28 operaciones | `docs/informes/INFORME_T-10.md` | Hecho |
| — | T-11 | Frontend base, login y guardas por rol | `docs/informes/INFORME_T-11.md` | Hecho |
| — | T-12 | Catálogo, solicitudes del alumno e incidencias | `docs/informes/INFORME_T-12.md` | Hecho |
| — | T-13 | Bandeja del docente | `docs/informes/INFORME_T-13.md` | Hecho |
| — | T-14 | Panel del encargado | `docs/informes/INFORME_T-14.md` | Hecho |
| — | T-15 | Panel de administrador e historial/reportes | `docs/informes/INFORME_T-15.md` | Hecho |
| — | T-16 | Integración mismo-origen y endurecimiento HTTP | `docs/informes/INFORME_T-16.md` | Hecho |
| — | T-17 | Pruebas E2E, Postman/Bruno, RNF-04 y reporte | `docs/informes/INFORME_T-17.md` | Pendiente |
| — | T-18 | Respaldo/restauración, README final y demo | `docs/informes/INFORME_T-18.md` | Pendiente |

## 3. Sesiones de trabajo

| Fecha | Duración | Integrantes | Qué se hizo | Próximo paso |
|---|---|---|---|---|
| 2026-12-09 | — | — | Planificación, estructura de `docs/`, repo en GitHub y entorno verificado | Lanzar Sprint 1 |
| 2026-12-09 | — | — | Sprint 1: análisis del problema generado y revisado | Cerrar preguntas abiertas en Sprint 2 |
| 2026-12-09 | — | — | Sprint 2: matriz de actores, 13 decisiones cerradas y documentos reconciliados | Diseñar la arquitectura (Sprint 3) |
| 2026-12-09 | — | — | Sprint 3: arquitectura comparada (A 4,20 · B 3,80 · C 1,60) y D-01 aceptada | Elegir el stack (Sprint 4) |
| 2026-12-09 | — | — | Sprint 4: stack aprobado (D-02…D-07, D-12…D-15), JWT refutado a favor de sesiones HttpOnly y 8 inconsistencias corregidas | Elaborar plan de desarrollo (Sprint 5) |
| 2026-12-09 | — | — | Sprint 5: plan de desarrollo cerrado (`PLAN_DESARROLLO.md`: modelo BD, 37 endpoints, pantallas, matriz RN-01…RN-21 y tareas T-01…T-18) | Iniciar Sprint 6 con T-01 tras autorización |
| 2026-12-09 | — | — | Sprint 6 (`T-01`): monorepo configurado, PostgreSQL 16.16 instalado y `/api/health` verificado en vivo | Ejecutar `T-02` (modelo Prisma y migraciones) tras autorización |
| 2026-12-09 | — | — | Sprint 6 (`T-02`): esquema Prisma (13 modelos), migración con `CHECK` e índice `uq_equipo_prestamo_activo`, permisos append-only, `UnitOfWork`, sembradores idempotentes y 14/14 pruebas en verde | Ejecutar `T-03` (auth, sesiones/CSRF, usuarios y grupos) tras autorización |
| 2026-12-09 | - | - | Sprint 6 (`T-03`-`T-05`): sesiones `HttpOnly` + CSRF, `argon2id`, usuarios/grupos, matriz de autorización, inventario y parámetros | Ejecutar `T-06` (solicitudes del alumno) |
| 2026-12-09 | - | - | Sprint 6 (`T-06`-`T-07`): solicitudes, decisión docente, anulación, reasignación y caducidad por horas hábiles | Ejecutar `T-08` (entregas atómicas) |
| 2026-12-09 | - | - | Sprint 6 (`T-08`-`T-10`): entregas atómicas, devoluciones/daños, revisión, incidencias, historial, reportes y matriz de 28 operaciones; 24/24 pruebas en verde | Iniciar Sprint 7 (`T-11`, frontend) tras autorización |
| 2026-12-09 | - | - | Sprint 7 (`T-11`-`T-16`): frontend React completo por rol, integración mismo-origen con CSRF, pruebas RTL (22/22) y cabeceras de seguridad (backend 30/30); bug de foco en `Modal` corregido | Cerrar Sprint 8 (`T-17` y `T-18`, E2E, rendimiento y respaldo) tras autorización |

---

> **Nota:** no borrar filas. Si algo se descarta, marcar `Bloqueado` o `Hecho` con una nota.
> El historial completo es parte de la evidencia de entrega.
