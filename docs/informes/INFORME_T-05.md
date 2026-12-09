# Informe de ejecución — [T-05] Disponibilidad de catálogo y parámetros del sistema

| Campo | Contenido |
|---|---|
| Tarea | T-05 |
| Módulo | Catálogo / Configuración (Sprint 6) |
| Fecha | 2026-12-09 |
| Estado | Completada |
| Commit | Commits de cierre del Sprint 6 (`T-03`…`T-10`) |

## 1. Contexto y alcance

Exponer la disponibilidad real de equipos y los parámetros configurables que gobiernan las reglas (máximo por solicitud, solicitudes activas, horas hábiles de caducidad y días hábiles). El ALUMNO solo debe ver equipos disponibles y no seleccionables los dados de baja (RN-01, RN-04).

**Incluye:** filtro `?disponible=true` (estado `DISPONIBLE` y `activo=true`), búsqueda y filtro por categoría; `GET /parameters`, `GET /parameters/limits` y `PATCH /parameters/:clave` con validación por tipo y movimiento `PARAMETRO`.

## 2. Cambios realizados

| Archivo | Acción | Descripción |
|---|---|---|
| `shared/contracts/src/parameters.ts` | Creado | Esquemas `Parameter`, `ParameterLimits` y actualización |
| `backend/src/modules/parameters/{parameters.service,parameters.routes}.ts` | Creado | Lectura de límites con valores por defecto, validación por tipo y actualización auditada |
| `backend/src/modules/inventory/inventory.service.ts` | Ampliado | Filtros de disponibilidad, categoría y búsqueda textual |

## 3. Pruebas ejecutadas

| Caso | Resultado |
|---|---|
| `GET /parameters/limits` devuelve límites efectivos | OK |
| ADMIN actualiza `MAX_EQUIPOS_POR_SOLICITUD=1` y se refleja | OK |
| Valor no entero (`0`) → `422 BUSINESS_RULE_VIOLATION` | OK |
| ALUMNO intenta actualizar parámetros → `403` | OK |

## 4. Verificación de regresión

- [x] Cambios de parámetros afectan a las validaciones de solicitudes (máximo por solicitud y límite activo).
- [x] `typecheck`, `build` y suite en verde.

## 5. Criterios de terminación

- [x] Disponibilidad de equipos correcta.
- [x] Parámetros legibles/actualizables con auditoría en historial.
- [x] Informe registrado.
