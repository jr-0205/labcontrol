# Informe de ejecución — [T-06] Solicitudes del alumno

| Campo | Contenido |
|---|---|
| Tarea | T-06 |
| Módulo | Solicitudes (Sprint 6) |
| Fecha | 2026-12-09 |
| Estado | Completada |
| Commit | Commits de cierre del Sprint 6 (`T-03`…`T-10`) |

## 1. Contexto y alcance

Permitir que el alumno cree, liste, consulte y cancele sus solicitudes aplicando las reglas de negocio de creación y alcance.

**Incluye:** `POST /requests`, `GET /requests`, `GET /requests/:id`, `POST /requests/:id/cancel`; validación de motivo, máximo de equipos, equipos duplicados, fecha futura, disponibilidad de equipos, grupo activo, límite de solicitudes activas y cancelación solo en estado `PENDIENTE` (RN-08, RN-09, RN-17, RN-02). El docente/autoridades ven por alcance.

## 2. Cambios realizados

| Archivo | Acción | Descripción |
|---|---|---|
| `shared/contracts/src/requests.ts` | Creado | DTO, estados y filtros de solicitudes |
| `backend/src/modules/requests/requests.service.ts` | Creado | Creación, listado con alcance, detalle, cancelación y decisión docente |
| `backend/src/modules/requests/requests.routes.ts` | Creado | Rutas protegidas por operación |
| `backend/src/modules/history/record-movement.ts` | Reutilizado | Movimiento `SOLICITUD` en la misma transacción |

## 3. Pruebas ejecutadas

| Caso | Resultado |
|---|---|
| Creación válida de solicitud | OK |
| Equipo repetido en la misma solicitud → `422` | OK |
| Fecha de devolución pasada → `422` | OK |
| Tercera solicitud activa → `409 CONFLICT_ACTIVE_REQUEST_LIMIT` | OK |
| Cancelación de solicitud `PENDIENTE` → `CANCELADA` | OK |
| Alumno no ve solicitudes de otros | OK (filtro por `alumnoId`) |

## 4. Verificación de regresión

- [x] `typecheck`, `build` y suite en verde.
- [x] Cada creación/cancelación registra movimiento.

## 5. Criterios de terminación

- [x] Flujo de solicitud del alumno completo con validaciones.
- [x] Alcance por rol aplicado en listado y detalle.
- [x] Informe registrado.
