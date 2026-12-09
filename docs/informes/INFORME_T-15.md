# Informe de ejecución — [T-15] Panel de administrador, historial por alcance y reportes

| Campo | Contenido |
|---|---|
| Tarea | T-15 |
| Módulo | Administración / Historial / Reportes (Sprint 7) |
| Fecha | 2026-12-09 |
| Estado | Completada |
| Commit | Commits de cierre del Sprint 7 (`T-11`…`T-16`) |

## 1. Contexto y alcance

Construir el panel de administración (usuarios, grupos, inventario, parámetros, solicitudes y revisión de equipos) y las pantallas de historial por rol con filtros, aclaraciones auditables y reporte consolidado.

**Incluye:** `/admin` con pestañas, activación/desactivación de usuarios, grupos y matrícula, categorías/equipos con baja lógica, reasignación/anulación, parámetros y límites; `/historial` con alcance por rol, sin edición ni borrado (RN-15), aclaración para `ADMIN` y reporte para `ENCARGADO`/`ADMIN` (RF-20).
**Fuera de alcance:** pruebas E2E y respaldo (Sprint 8).

## 2. Revisión previa

- Endpoints `/api/users`, `/api/groups`, `/api/categories`, `/api/equipment`, `/api/parameters`, `/api/history` y `/api/reports/summary`.
- Matriz de 28 operaciones y reglas RN-07/RN-15 del backend (`T-10`).
- Enfoque: pestañas por dominio, confirmación en acciones destructivas y auditoría inmutable.

## 3. Cambios realizados

| Archivo | Acción | Descripción |
|---|---|---|
| `frontend/src/features/admin/{AdminPage,UsersTab,GroupsTab}.tsx` | Creado | Usuarios, roles, activación y grupos |
| `frontend/src/features/admin/InventoryAdminTab.tsx` | Creado | Categorías, equipos y baja lógica |
| `frontend/src/features/admin/{ParametersTab,RequestsAdminTab}.tsx` | Creado | Parámetros/límites y solicitudes |
| `frontend/src/features/admin/admin.api.ts` | Creado | API tipada de administración |
| `frontend/src/features/history/{HistoryPage,ReportsTab,history.api.ts}` | Creado | Historial por alcance, aclaración y reporte |
| `frontend/tests/admin-history.test.tsx` | Creado | 4 pruebas de parámetros e historial |

## 4. Pruebas ejecutadas

| # | Caso | Pasos | Resultado esperado | Resultado obtenido | OK |
|---|---|---|---|---|---|
| 1 | Editar parámetro | Cambiar valor y guardar | `updateParameter` y toast | Actualización correcta | ✅ |
| 2 | Límites visibles | Abrir pestaña de parámetros | Valores desde `getLimits` | Renderizado correcto | ✅ |
| 3 | Historial inmutable | Revisar movimientos | Sin editar/eliminar (RN-15) | Sin acciones destructivas | ✅ |
| 4 | Aclaración sin observación | Enviar aclaración vacía | Error y sin llamada | Mensaje y bloqueo correctos | ✅ |
| 5 | Aclaración con observación | Escribir y confirmar | `correct` con observación | Llamada correcta | ✅ |

**Reglas de negocio cubiertas:** RN-07, RN-15, RNF-06, RF-20.

## 5. Verificación de regresión

- [x] `npm run test:frontend` → 4/4 de admin/historial en verde.
- [x] Desactivación, baja lógica y anulación piden confirmación.
- [x] Historial sin botones de edición ni borrado.
- [x] Reporte consolidado disponible para roles autorizados.

## 6. Errores y advertencias

| Tipo | Descripción | Acción propuesta |
|---|---|---|
| Test | `AuthContext` requerido por `HistoryPage` | Mock de `useAuth` con rol `ADMIN` |
| Test | Etiqueta “Observación” con asterisco | Búsqueda con regex |

## 7. Criterios de terminación

- [x] Administración completa por pestañas.
- [x] Historial inmutable con aclaraciones auditables.
- [x] Reporte consolidado operativo.
- [x] Pruebas RTL en verde.
