# Informe de ejecución — [T-12] Catálogo, solicitudes del alumno e incidencias

| Campo | Contenido |
|---|---|
| Tarea | T-12 |
| Módulo | Catálogo / Solicitudes (Sprint 7) |
| Fecha | 2026-12-09 |
| Estado | Completada |
| Commit | Commits de cierre del Sprint 7 (`T-11`…`T-16`) |

## 1. Contexto y alcance

Construir la consulta de catálogo con disponibilidad, el reporte de incidencias, la lista de solicitudes del alumno con detalle/cancelación y el formulario de nueva solicitud con React Hook Form + Zod y contratos compartidos.

**Incluye:** `/catalogo` con filtros y equipos `DISPONIBLE`, modal de incidencia (RF-18), `/solicitudes` con detalle y cancelación confirmada de `PENDIENTE`, `/solicitudes/nueva` con cupo activo (RN-17), máximo de equipos (RN-08), fecha futura y manejo de `409`.
**Fuera de alcance:** decisión docente (T-13) y gestión de préstamos (T-14).

## 2. Revisión previa

- Endpoints `GET /api/equipment`, `POST /api/requests`, `/cancel`, `/api/incidents` revisados.
- Límites configurables (`GET /api/parameters/limits`) y tipo `ParameterLimits` compartido.
- Enfoque: validación de cliente alineada con Zod del backend y errores de negocio visibles.

## 3. Cambios realizados

| Archivo | Acción | Descripción |
|---|---|---|
| `frontend/src/features/catalog/{CatalogPage,catalog.api.ts}` | Creado | Filtros, disponibilidad y modal de incidencia |
| `frontend/src/features/requests/NewRequestPage.tsx` | Creado | RHF + Zod, cupo activo, límite de equipos y fecha futura |
| `frontend/src/features/requests/MyRequestsPage.tsx` | Creado | Listado, detalle y cancelación confirmada |
| `frontend/src/features/requests/{RequestDetailModal,requests.api.ts}` | Creado | Detalle y llamadas a la API de solicitudes |
| `frontend/src/shared/lib/{business-hours,format,labels}.ts` | Creado | Horas hábiles, fechas y etiquetas en español |
| `frontend/tests/requests-form.test.tsx` | Creado | 4 pruebas del formulario de solicitud |

## 4. Pruebas ejecutadas

| # | Caso | Pasos | Resultado esperado | Resultado obtenido | OK |
|---|---|---|---|---|---|
| 1 | Nueva solicitud sin equipos | Enviar formulario vacío | Error de validación | Mensaje mostrado | ✅ |
| 2 | Fecha de devolución pasada | Introducir fecha anterior | Bloqueo de envío | Validación correcta | ✅ |
| 3 | Superar máximo de equipos | Seleccionar más del límite (RN-08) | Aviso y bloqueo | Validación correcta | ✅ |
| 4 | Conflicto de cupo activo | API responde `409` | Mensaje de negocio | Error mostrado | ✅ |

**Reglas de negocio cubiertas:** RN-01, RN-08, RN-11, RN-17, RNF-06.

## 5. Verificación de regresión

- [x] `npm run test:frontend` → 4/4 de solicitudes en verde.
- [x] Equipos en `BAJA` o no disponibles no seleccionables.
- [x] Cancelación exige confirmación explícita.
- [x] Horas hábiles (`business-hours.test.ts`) en verde.

## 6. Errores y advertencias

| Tipo | Descripción | Acción propuesta |
|---|---|---|
| Test | Los campos requeridos añaden `*` a la etiqueta | Consultar etiquetas con regex en RTL |
| UX | Cupo y límite deben recalcularse al cambiar equipos | Resuelto en el formulario |

## 7. Criterios de terminación

- [x] Catálogo y disponibilidad operativos.
- [x] Solicitudes válidas creadas con errores de negocio visibles.
- [x] Cancelación confirmada de `PENDIENTE`.
- [x] Pruebas RTL del formulario en verde.
