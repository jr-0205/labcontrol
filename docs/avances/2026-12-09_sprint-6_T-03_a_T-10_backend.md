# Avance — Sprint 6: backend completo (T-03 a T-10)

**Fecha:** 2026-12-09
**Alcance:** autenticación, usuarios, inventario, parámetros, solicitudes, préstamos, incidencias, historial y reportes.

## Entregado

- **T-03:** sesiones persistidas con cookie `HttpOnly` (`labcontrol_sid`), CSRF `SameSite=Lax` + `X-CSRF-Token`, `argon2id`, rate limit de login, usuarios/grupos y matriz de 28 operaciones con denegación por defecto.
- **T-04:** categorías, equipos, baja lógica y puerto transaccional `recordMovement` (append-only).
- **T-05:** disponibilidad de catálogo (`?disponible=true`), parámetros y límites configurables con auditoría.
- **T-06:** creación/listado/detalle/cancelación de solicitudes con reglas RN-08, RN-09, RN-17 y cancelación solo `PENDIENTE`.
- **T-07:** autorización/rechazo por docente del grupo, anulación (RN-21), reasignación y caducidad por horas hábiles (RN-10).
- **T-08:** entrega atómica con `updateMany` condicional y `409` ante concurrencia (RN-16).
- **T-09:** devolución completa (RN-18), daños con observación (RN-05), atrasos (RN-19), revisión de equipos (RN-12) e incidencias sin cambiar estado.
- **T-10:** historial con alcance por rol, correcciones enlazadas (`movimiento_anterior_id`) y reporte resumido.

## Verificación

- `npm run typecheck` ✅
- `npm run build` ✅
- `npm test` → **24/24** ✅ (10 nuevas pruebas de API + 14 previas)
- `npm run db:seed:test` con `argon2id` real ✅
- Contraseña de sembradores: `Labcontrol123!`

## Decisiones y notas

- Se mantiene **D-06** (sesiones `HttpOnly` + CSRF) frente a la mención de JWT en `PROPUESTA_STACK.md` (commit `06c82c0`); el esquema solo soporta `sesiones`. Pendiente corregir ese documento.
- Se usa `@node-rs/argon2` (binarios precompilados) para evitar compilación nativa en Windows.
- Las pruebas de integración comparten `labcontrol_test` y truncan por caso; `fileParallelism: false` evita interferencias.
- Siguiente: Sprint 7 (`T-11`…`T-16`, frontend React + Vite).
