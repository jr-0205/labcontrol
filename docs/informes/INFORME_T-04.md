# Informe de ejecución — [T-04] Inventario y puerto de historial

| Campo | Contenido |
|---|---|
| Tarea | T-04 |
| Módulo | Inventario / Historial (Sprint 6) |
| Fecha | 2026-12-09 |
| Estado | Completada |
| Commit | Commits de cierre del Sprint 6 (`T-03`…`T-10`) |

## 1. Contexto y alcance

Gestionar categorías y equipos, dar de baja equipos y disponer del **puerto transaccional de historial** (`recordMovement`) que garantiza el registro de movimientos dentro de la misma transacción del cambio de dominio (RN-07/RN-15).

**Incluye:** CRUD de categorías (alta/listado/actualización), alta/listado/detalle/actualización de equipos, baja lógica (`BAJA` + `activo=false`), validación de equipos prestados y registro append-only de movimientos.

**Fuera de alcance:** disponibilidad/filtros de catálogo (T-05) y flujos de solicitud/préstamo (T-06…T-09).

## 2. Cambios realizados

| Archivo | Acción | Descripción |
|---|---|---|
| `shared/contracts/src/{inventory,common}.ts` | Creado | DTO Zod de categorías y equipos |
| `backend/src/modules/inventory/{inventory.service,inventory.routes}.ts` | Creado | Casos de uso y rutas de inventario |
| `backend/src/modules/history/record-movement.ts` | Creado | Puerto transaccional append-only (devuelve id del movimiento) |
| `backend/src/shared/errors/prisma.ts` | Creado | Mapeo de errores Prisma a códigos HTTP |

## 3. Pruebas ejecutadas

| Caso | Resultado |
|---|---|
| Alta de categoría y equipo (ADMIN) | OK (cubierto por flujo y pruebas de integración) |
| Baja de equipo prestado rechazada | Implementado (`CONFLICT_STATE`) |
| Movimiento `EQUIPO` registrado en cada transición | OK (verificado en entrega/devolución) |
| `movimientos` inmutable a nivel BD (RN-15) | OK (`db-constraints`) |

## 4. Verificación de regresión

- [x] `typecheck`, `build` y suite completa en verde.
- [x] Baja coherente con `activo=false` respetando el `CHECK` de RN-11.

## 5. Criterios de terminación

- [x] Inventario operativo con validaciones de estado.
- [x] Historial append-only invocado dentro de transacciones de dominio.
- [x] Informe registrado.
