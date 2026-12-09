# Informe de ejecución — [T-10] Historial, reportes y matriz de 28 operaciones

| Campo | Contenido |
|---|---|
| Tarea | T-10 |
| Módulo | Historial / Reportes (Sprint 6) |
| Fecha | 2026-12-09 |
| Estado | Completada |
| Commit | Commits de cierre del Sprint 6 (`T-03`…`T-10`) |

## 1. Contexto y alcance

Exponer el historial con **alcance por rol**, permitir correcciones auditables sin alterar el registro original (RN-07/RN-15) y ofrecer un reporte resumido. Consolidar la matriz de autorización de las **28 operaciones**.

**Incluye:** `GET /history` (filtros por entidad, entidadId, fechas y paginación), `POST /history/:id/correction` (crea un movimiento enlazado mediante `movimiento_anterior_id`) y `GET /reports/summary` (totales por entidad, estado y día). Historial global solo para ADMIN/ENCARGADO; ALUMNO/DOCENTE ven su alcance.

## 2. Cambios realizados

| Archivo | Acción | Descripción |
|---|---|---|
| `shared/contracts/src/history.ts` | Creado | Esquemas de historial, corrección y reporte |
| `backend/src/modules/history/{history.service,history.routes}.ts` | Creado | Listado con alcance, corrección enlazada y resumen |
| `backend/src/shared/authorization/matrix.ts` | Consolidado | 28 operaciones con denegación por defecto |

## 3. Pruebas ejecutadas

| Caso | Resultado |
|---|---|
| `GET /history` como ADMIN devuelve movimientos | OK |
| Corrección crea movimiento con `correctsMovementId` | OK |
| Movimiento original permanece intacto | OK |
| `GET /reports/summary` agrega totales | OK |
| Suite completa (auth, solicitudes, préstamos, incidencias) | 24/24 en verde |

## 4. Matriz de operaciones

La matriz `OPERATION_ROLES` cubre las 28 operaciones del plan (auth, usuarios, grupos, catálogo, equipos, parámetros, solicitudes, préstamos, incidencias, historial y reportes). Cualquier operación no declarada se deniega (`DEFAULT DENY`).

## 5. Verificación de regresión

- [x] `npm run typecheck`, `npm run build` y `npm test` (24/24) en verde.
- [x] Sembradores ejecutables con `argon2id` real.
- [x] Endpoints de backend completos para iniciar el Sprint 7.

## 6. Criterios de terminación

- [x] Historial inmutable, auditable y con alcance por rol.
- [x] Reporte resumido operativo.
- [x] Matriz de autorización completa.
- [x] Informe registrado y backend listo para el frontend.
