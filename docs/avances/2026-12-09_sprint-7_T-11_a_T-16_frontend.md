# Avance — Sprint 7: frontend completo (T-11 a T-16)

**Fecha:** 2026-12-09
**Alcance:** frontend React + Vite + TypeScript por features, integración con la API real y endurecimiento HTTP.

## Entregado

- **T-11:** Vite + React + TS, router por rol, layout, login, cambio de contraseña, guardas y cliente HTTP con CSRF; 9 pruebas base en verde.
- **T-12:** catálogo con disponibilidad e incidencias, solicitudes del alumno con detalle/cancelación y formulario RHF + Zod (cupo RN-17, límite RN-08, `409`).
- **T-13:** bandeja del docente con tabs por estado, autorizar, rechazar/anular con observación obligatoria (RN-21) y acciones según estado.
- **T-14:** panel del encargado con entregas, devoluciones totales, daños (RN-05), atrasos (RN-19), revisión (RN-12) e incidencias.
- **T-15:** panel de administración (usuarios, grupos, inventario, parámetros, solicitudes), historial por alcance con aclaraciones e informe consolidado.
- **T-16:** `helmet` + CSP, CORS opcional estricto, SPA servida desde Express en producción y 6 pruebas de cabeceras.

## Verificación

- `npm run typecheck` ✅ (contracts, backend, frontend)
- `npm run build` ✅ (contracts, backend, frontend)
- `npm run test:frontend` → **22/22** ✅ (7 archivos)
- `npm run test --workspace=@labcontrol/backend` → **30/30** ✅

## Pruebas RTL del Sprint 7

| Archivo | Pruebas | Cobertura |
|---|---|---|
| `auth-guard.test.tsx` | 2 | Guardas por rol |
| `http-client.test.ts` | 5 | CSRF, errores y `ApiError` |
| `business-hours.test.ts` | 2 | Horas hábiles |
| `requests-form.test.tsx` | 4 | Validaciones y `409` |
| `teacher-inbox.test.tsx` | 3 | Rechazo/anulación y estados |
| `loans-desk.test.tsx` | 2 | Daño y atraso |
| `admin-history.test.tsx` | 4 | Parámetros e historial inmutable |

## Decisiones y notas

- **Bug corregido en `Modal`:** el efecto dependía de `onClose` (nueva función por render), lo que reenfocaba el primer elemento en cada tecla; un espacio activaba el botón “Cerrar”. Ahora `onClose` vive en un `ref` y el efecto depende solo de `open`.
- **Copy:** `DecisionDialog` usa `requiredError` por modo (“La observación es obligatoria.” / “El motivo es obligatorio.”).
- Los tests consultan etiquetas con regex porque los campos requeridos añaden `*`.
- Siguiente: Sprint 8 (`T-17` y `T-18`, E2E, Postman/Bruno, rendimiento, respaldo y README final).
