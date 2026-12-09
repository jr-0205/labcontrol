# Avance — Sprint 5 · Plan de desarrollo

| Campo | Contenido |
|---|---|
| Fecha | 2026-12-09 |
| Duración | — |
| Integrantes | — |
| Sprint | 5 — Plan de actuación |
| Tarea(s) | Diseño técnico y desglose de tareas `T-01`…`T-18` |
| Estado al cerrar | Hecho — fase documental completada, listo para Sprint 6 |

## 1. Objetivo de la sesión

Convertir la arquitectura aprobada (D-01) y el stack aprobado (D-02…D-07, D-12…D-15) en un plan de desarrollo verificable sin escribir código todavía, cerrando los cinco pendientes definidos en `docs/PROPUESTA_STACK.md` §16.2.

## 2. Qué se hizo

- Se redactó `docs/PLAN_DESARROLLO.md` (v1.0) con:
  - Modelo de datos detallado (13 tablas en PostgreSQL/Prisma, enums, `CHECK`, índice parcial único `uq_equipo_prestamo_activo` para RN-16 y permisos append-only en `movimientos` para RN-15).
  - Catálogo completo de endpoints `/api` con roles/alcance, token CSRF y contrato fijo de errores `400/401/403/404/409/422` (D-11).
  - Diseño funcional de pantallas mínimas con guardas por rol y confirmaciones explícitas (RNF-06).
  - Matriz de pruebas trazable para `RN-01`…`RN-21` (RNF-08) y la matriz de 28 operaciones.
  - Desglose de 18 tareas pequeñas (`T-01`…`T-18`) para Sprints 6, 7 y 8 con dependencias, archivos, criterios de terminación, pruebas y estrategia de integración mismo-origen.
- Se actualizó `docs/BITACORA.md` (Sprint 5 marcado `Hecho` y tabla de informes ampliada hasta `T-18`).
- Se actualizó `docs/interacciones_ia.md` (`IC-005` y referencia al commit `4d49336` del Sprint 4).
- Se actualizaron `docs/PLAN_PROYECTO.md` (v0.4) y `README.md`.

## 3. Archivos creados o modificados

| Archivo | Tipo de cambio |
|---|---|
| `docs/PLAN_DESARROLLO.md` | Creado (v1.0) |
| `docs/BITACORA.md` | Actualizado — Sprint 5 `Hecho` e índice `T-01`…`T-18` |
| `docs/interacciones_ia.md` | Actualizado — commit Sprint 4 y entrada `IC-005` |
| `docs/PLAN_PROYECTO.md` | Actualizado (v0.4) — estado a Sprints 0–5 completados |
| `README.md` | Actualizado — estado y enlace a `PLAN_DESARROLLO.md` |
| `docs/avances/2026-12-09_sprint-5_plan_desarrollo.md` | Creado |

## 4. Evidencias

- Plan de desarrollo: `docs/PLAN_DESARROLLO.md` v1.0
- Interacción IA: `docs/interacciones_ia.md` IC-005
- Bitácora: `docs/BITACORA.md`

## 5. Pendientes

- [ ] Revisión y autorización del equipo/profesor para iniciar la fase de construcción (Sprint 6).
- [ ] Verificar o instalar PostgreSQL en Windows 11 (o validar Docker Desktop) al arrancar `T-01`.

## 6. Próximo paso

Sprint 6 — **`T-01`**: inicializar monorepo (`backend`, `frontend`, `shared/contracts`), validar variables de entorno con Zod, levantar servidor Express mínimo con `GET /api/health` y confirmar conexión a PostgreSQL.
