# Informe de ejecución — [T-09] Devoluciones, daños, revisión e incidencias

| Campo | Contenido |
|---|---|
| Tarea | T-09 |
| Módulo | Préstamos / Incidencias (Sprint 6) |
| Fecha | 2026-12-09 |
| Estado | Completada |
| Commit | Commits de cierre del Sprint 6 (`T-03`…`T-10`) |

## 1. Contexto y alcance

Registrar la devolución completa de un préstamo, distinguir equipos conformes y dañados, exigir observación en daños y atrasos, y enviar los equipos dañados a revisión. Registrar incidencias sin alterar por sí mismas el estado del equipo.

**Incluye:** `POST /loans/:id/return` con cobertura total obligatoria (RN-18) y observación para atrasos (RN-19) y daños (RN-05); `POST /equipment/:id/review` (`DISPONIBLE`/`BAJA`); `GET/POST /incidents` y `POST /incidents/:id/validate`.

## 2. Cambios realizados

| Archivo | Acción | Descripción |
|---|---|---|
| `backend/src/modules/loans/loans.service.ts` | Ampliado | `returnLoan` (RN-18/RN-19) y `reviewEquipment` (RN-12) |
| `backend/src/modules/incidents/{incidents.service,incidents.routes}.ts` | Creado | Creación, listado y validación de incidencias |
| `shared/contracts/src/incidents.ts` | Creado | DTO de incidencias |
| `backend/src/modules/history/record-movement.ts` | Reutilizado | Movimientos de `EQUIPO` y `SOLICITUD` |

## 3. Pruebas ejecutadas

| Caso | Resultado |
|---|---|
| Devolución parcial → `422` | OK |
| Equipo dañado sin observación → `422` | OK |
| Devolución completa con daño → solicitud `DEVUELTA_CON_DANO` | OK |
| Equipo dañado pasa a `EN_REVISION` | OK |
| Revisión `DISPONIBLE` → equipo disponible | OK |
| Incidencia no cambia el estado del equipo | OK |
| Validación de incidencia por ENCARGADO | OK |

## 4. Verificación de regresión

- [x] Cierre del préstamo y liberación de equipos conforme.
- [x] `typecheck`, `build` y suite en verde.

## 5. Criterios de terminación

- [x] Devolución completa y coherente con daños/atrasos.
- [x] Revisión de equipos e incidencias operativas.
- [x] Informe registrado.
