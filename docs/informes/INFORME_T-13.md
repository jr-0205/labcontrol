# Informe de ejecución — [T-13] Bandeja del docente (autorizar, rechazar y anular)

| Campo | Contenido |
|---|---|
| Tarea | T-13 |
| Módulo | Docente (Sprint 7) |
| Fecha | 2026-12-09 |
| Estado | Completada |
| Commit | Commits de cierre del Sprint 7 (`T-11`…`T-16`) |

## 1. Contexto y alcance

Construir la bandeja del docente con solicitudes de sus grupos ordenadas por antigüedad, indicador de vencimiento próximo (RN-10), detalle de equipos y acciones Autorizar, Rechazar y Anular solicitud `AUTORIZADA` con validaciones y trazabilidad.

**Incluye:** pestañas `Pendientes`/`Autorizadas`/`Todas`, acciones válidas según estado, rechazo con observación obligatoria y anulación con motivo obligatorio (RN-21).
**Fuera de alcance:** reasignación administrativa (T-15) y entrega de equipos (T-14).

## 2. Revisión previa

- Endpoints `POST /api/requests/:id/{authorize,reject,annul}` y estados `PENDIENTE`, `AUTORIZADA`, `VENCIDA`, `EN_PRESTAMO`.
- Reglas RN-10 y RN-21 verificadas en backend (`T-07`).
- Enfoque: un único `DecisionDialog` por modo, con validación previa y confirmación explícita.

## 3. Cambios realizados

| Archivo | Acción | Descripción |
|---|---|---|
| `frontend/src/features/teacher/TeacherInboxPage.tsx` | Creado | Tabs por estado, tarjetas y acciones por rol |
| `frontend/src/features/teacher/DecisionDialog.tsx` | Creado | Diálogo autorizar/rechazar/anular con validación |
| `frontend/src/features/requests/requests.api.ts` | Ampliado | `list`, `authorize`, `reject`, `annul` |
| `frontend/tests/teacher-inbox.test.tsx` | Creado | 3 pruebas de validación y estados |
| `frontend/src/shared/components/Modal.tsx` | Corregido | Evita robar el foco al escribir (ver §6) |

## 4. Pruebas ejecutadas

| # | Caso | Pasos | Resultado esperado | Resultado obtenido | OK |
|---|---|---|---|---|---|
| 1 | Rechazo sin observación | Enviar rechazo vacío | Error y sin llamada a API | Mensaje y bloqueo correctos | ✅ |
| 2 | Rechazo con observación | Escribir y confirmar | `reject` con observación | Llamada correcta | ✅ |
| 3 | Anulación sin motivo | Enviar anulación vacía | Error y sin llamada a API | Mensaje y bloqueo correctos | ✅ |
| 4 | Acciones por estado | Revisar `VENCIDA`/`EN_PRESTAMO` | Sin acciones inválidas | Solo acciones válidas | ✅ |

**Reglas de negocio cubiertas:** RN-10, RN-21, RNF-06.

## 5. Verificación de regresión

- [x] `npm run test:frontend` → 3/3 de bandeja docente en verde.
- [x] Tabs y estados renderizados correctamente.
- [x] Solicitudes `VENCIDA`/`EN_PRESTAMO` sin acciones inválidas.
- [x] Rechazo y anulación exigen observación/motivo.

## 6. Errores y advertencias

| Tipo | Descripción | Acción propuesta |
|---|---|---|
| Bug real | `Modal` dependía de `onClose`, que cambia en cada render; cada tecla reenfocaba el primer elemento y un espacio activaba el botón “Cerrar”, cerrando el diálogo | Se guarda `onClose` en un `ref` y el efecto depende solo de `open` |
| Copy | El error de anulación decía “La motivo es obligatoria.” | `requiredError` por modo en `DecisionDialog` |

## 7. Criterios de terminación

- [x] Bandeja operativa con orden y vencimiento.
- [x] Rechazo/anulación con observación obligatoria.
- [x] Acciones coherentes con el estado.
- [x] Pruebas RTL en verde y bug de foco corregido.
