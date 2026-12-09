# Informe de ejecución — [T-08] Entrega de equipos y concurrencia

| Campo | Contenido |
|---|---|
| Tarea | T-08 |
| Módulo | Préstamos (Sprint 6) |
| Fecha | 2026-12-09 |
| Estado | Completada |
| Commit | Commits de cierre del Sprint 6 (`T-03`…`T-10`) |

## 1. Contexto y alcance

Registrar la entrega de una solicitud autorizada de forma **atómica** y segura ante concurrencia: o se entregan todos los equipos, o no se entrega ninguno, y un equipo no puede quedar en dos préstamos activos (RN-16).

**Incluye:** `POST /loans/deliver`, `GET /loans`; transición `AUTORIZADA → EN_PRESTAMO`, `equipo → PRESTADO`, creación de `prestamo` + `prestamo_detalles` y movimientos de `SOLICITUD`, `PRESTAMO` y `EQUIPO` en una sola transacción.

## 2. Cambios realizados

| Archivo | Acción | Descripción |
|---|---|---|
| `shared/contracts/src/loans.ts` | Creado | DTO de entrega, devolución y revisión |
| `backend/src/modules/loans/{loans.service,loans.routes}.ts` | Creado | Entrega, devolución, revisión y listado |
| `backend/src/shared/database/unit-of-work.ts` | Reutilizado | Transacción interactiva de Prisma |

## 3. Estrategia de concurrencia

- Cada equipo se actualiza con `updateMany({ where: { id, estado: 'DISPONIBLE', activo: true }, data: { estado: 'PRESTADO' } })`.
- Si el conteo es `0`, se lanza `409 CONFLICT_CONCURRENCY` y la transacción revierte.
- El índice parcial único `uq_equipo_prestamo_activo` actúa como salvaguarda a nivel BD.

## 4. Pruebas ejecutadas

| Caso | Resultado |
|---|---|
| Entrega de solicitud autorizada → `201`, préstamo `ACTIVO` | OK |
| Equipos quedan en `PRESTADO` | OK |
| Reintentar entrega de la misma solicitud → `409` | OK |
| Rollback ante equipo no disponible | Cubierto por transacción + índice |
| Dos préstamos activos del mismo equipo | Rechazado por `uq_equipo_prestamo_activo` (T-02) |

## 5. Criterios de terminación

- [x] Entrega atómica y resistente a concurrencia.
- [x] Historial completo de la entrega.
- [x] Informe registrado.
