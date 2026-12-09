# Informe de ejecución — [T-07] Decisión docente, reasignación, anulación y caducidad

| Campo | Contenido |
|---|---|
| Tarea | T-07 |
| Módulo | Solicitudes (Sprint 6) |
| Fecha | 2026-12-09 |
| Estado | Completada |
| Commit | Commits de cierre del Sprint 6 (`T-03`…`T-10`) |

## 1. Contexto y alcance

Gestionar la decisión sobre solicitudes pendientes y su ciclo administrativo.

**Incluye:** `POST /requests/:id/authorize`, `/reject`, `/annul`, `/reassign`; autorización/rechazo solo por el docente del grupo, rechazo con observación obligatoria (RN-05), anulación de `AUTORIZADA` antes de entrega (RN-21), reasignación a un docente activo y **job de caducidad** con horas hábiles lun–vie (RN-10, D-09).

## 2. Cambios realizados

| Archivo | Acción | Descripción |
|---|---|---|
| `backend/src/modules/requests/requests.service.ts` | Ampliado | `authorizeRequest`, `rejectRequest`, `annulRequest`, `reassignRequest`, `expirePendingRequests` |
| `backend/src/modules/requests/business-hours.ts` | Creado | `addBusinessHours` con exclusión de fines de semana |
| `backend/src/server/index.ts` | Modificado | Scheduler de caducidad cada 5 min + ejecución al arrancar |

## 3. Pruebas ejecutadas

| Caso | Resultado |
|---|---|
| Docente ajeno intenta autorizar → `403` | OK |
| Rechazo sin observación → `400 VALIDATION_FORMAT_ERROR` | OK |
| Autorización por docente del grupo → `AUTORIZADA` | OK |
| Job de caducidad tras 30 días → solicitud `VENCIDA` | OK (1 expirada) |
| Anulación solo de `AUTORIZADA` | Implementado (`CONFLICT_STATE` en otros estados) |
| Reasignación valida rol/activo del docente destino | Implementado |

## 4. Verificación de regresión

- [x] La caducidad es idempotente: `updateMany` condicionado a `PENDIENTE` + movimiento solo si cambia.
- [x] `typecheck`, `build` y suite en verde.

## 5. Criterios de terminación

- [x] Decisiones docentes con control de propiedad del grupo.
- [x] Anulación, reasignación y caducidad operativas.
- [x] Informe registrado.
