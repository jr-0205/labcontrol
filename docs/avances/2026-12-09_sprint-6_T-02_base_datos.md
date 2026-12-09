# Avance — Sprint 6 · T-02 Modelo de datos y migraciones

| Campo | Contenido |
|---|---|
| Fecha | 2026-12-09 |
| Duración | — |
| Integrantes | — |
| Sprint | 6 — Backend modular (fase de construcción) |
| Tarea(s) | `T-02` — Modelo Prisma, migración inicial, permisos y sembradores |
| Estado al cerrar | Hecho — migraciones reproducibles y 14/14 pruebas en verde |

## 1. Objetivo de la sesión

Traducir el modelo de datos aprobado (`PLAN_DESARROLLO.md` §3) a PostgreSQL con Prisma, añadir los invariantes físicos que protegen las reglas de negocio y dejar la base lista para los módulos de dominio.

## 2. Qué se hizo

- Se creó `backend/prisma/schema.prisma` con 13 modelos y 8 enums (`Usuarios`, `Sesion`, `Grupo`, `Matricula`, `Categoria`, `Equipo`, `Solicitud`, `SolicitudDetalle`, `Prestamo`, `PrestamoDetalle`, `Movimiento`, `Incidencia`, `Parametro`).
- Se generó la migración `20261209000000_init` y se amplió con:
  - `uq_equipo_prestamo_activo` (índice parcial único) para **RN-16**.
  - `CHECK` de autoasignación (**RN-03**), fecha de devolución (**RN-08**), coherencia `BAJA`/`activo` (**RN-11**) y email en minúsculas.
  - Privilegios de `labcontrol_app` con `movimientos` append-only (**RN-15**) y `DELETE` solo en `sesiones`.
- Se creó la capa `shared/database` (cliente Prisma + `UnitOfWork`).
- Se implementaron sembradores idempotentes `seed-demo` y `seed-test` con parámetros configurables (`MAX_EQUIPOS_POR_SOLICITUD`, etc.).
- Se añadió la suite `tests/integration/db-constraints.test.ts` contra PostgreSQL real (6 casos) y se actualizó `vitest.config.ts` para cargar `.env`.
- Se documentó la decisión `D-16` (UUID en base de datos y migración con SQL personalizado).

## 3. Archivos creados o modificados

| Archivo | Tipo de cambio |
|---|---|
| `backend/prisma/schema.prisma` | Creado |
| `backend/prisma/migrations/20261209000000_init/migration.sql` | Creado |
| `backend/prisma/seed-helpers.ts`, `seed-demo.ts`, `seed-test.ts` | Creados |
| `backend/src/shared/database/prisma.ts`, `unit-of-work.ts` | Creados |
| `backend/scripts/run-prisma.mjs` | Creado |
| `backend/tests/integration/db-constraints.test.ts`, `backend/tests/setup/load-env.ts` | Creados |
| `backend/package.json`, `backend/vitest.config.ts`, `.env.example`, `.gitignore` | Modificados |
| `package-lock.json` | Modificado |
| `docs/informes/INFORME_T-02.md`, `docs/DECISIONES.md`, `docs/BITACORA.md`, `docs/interacciones_ia.md`, `README.md` | Actualizados |

## 4. Evidencias

- Informe: `docs/informes/INFORME_T-02.md`
- Migraciones reproducibles: `npm run db:reset:test` → "Database reset successful".
- Pruebas: `npm test` → 14/14 en verde.
- Health real: `GET /api/health` → `{"status":"ok","version":"0.1.0","database":"up"}`.

## 5. Pendientes

- [x] Commit de `T-02` (`a76c55c`); push pendiente de autorización.
- [ ] Autorización del equipo para iniciar `T-03` (auth, sesiones/CSRF, usuarios y grupos).

## 6. Próximo paso

Sprint 6 — **`T-03`**: autenticación con `argon2id`, cookie `HttpOnly` + CSRF, expiración absoluta/inactividad, CRUD de usuarios y grupos, y política única de autorización por rol y alcance.
