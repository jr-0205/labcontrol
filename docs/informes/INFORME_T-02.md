# Informe de ejecución — [T-02] Modelo de datos, migraciones reproducibles y sembradores

| Campo | Contenido |
|---|---|
| Tarea | T-02 |
| Módulo | Base de datos / Persistencia (Sprint 6) |
| Fecha | 2026-12-09 |
| Estado | Completada |
| Commit | Pendiente de registrar tras el commit de `T-02` |

## 1. Contexto y alcance

**Qué pedía la tarea (`docs/PLAN_DESARROLLO.md` §7, `T-02`):**
- Traducir el modelo de datos de §3 a `backend/prisma/schema.prisma`.
- Generar la migración inicial con el SQL adicional: índice parcial único `uq_equipo_prestamo_activo` (**RN-16**), restricciones `CHECK` y permisos del rol `labcontrol_app` (sin `UPDATE`/`DELETE` en `movimientos`, **RN-15**).
- Crear la capa `shared/database` (cliente Prisma + `UnitOfWork` transaccional).
- Sembradores idempotentes `seed-demo` y `seed-test`.

**Fuera de alcance en T-02:** autenticación/sesiones/usuarios (`T-03`), módulos de dominio (`T-04`…`T-10`), hashing real de contraseñas (`T-03`) y frontend (`T-11`+).

## 2. Revisión previa

- **Estructura revisada:** monorepo npm workspaces (`shared/contracts`, `backend`) de `T-01`; `backend/dist` compilado; PostgreSQL 16.16 activo en `localhost:5432` con roles `labcontrol_migrator` y `labcontrol_app` y bases `labcontrol_dev` / `labcontrol_test`.
- **Dependencias comprobadas:** Node.js `v24.19.0`, npm `11.17.0`, `prisma` y `@prisma/client` `6.19.3`; motores de Prisma disponibles en Windows.
- **Decisiones aplicadas:** `D-03` (PostgreSQL), `D-04` (Prisma), `D-13` (Zod), `D-14` (Vitest) y el modelo de `PLAN_DESARROLLO.md` §3.
- **Enfoque:** esquema Prisma declarativo + migración SQL generada con `prisma migrate diff` y ampliada a mano con los invariantes no expresables en Prisma; despliegue con `prisma migrate deploy` (sin shadow DB) tanto en `labcontrol_dev` como en `labcontrol_test`.

## 3. Cambios realizados

| Archivo | Acción | Descripción |
|---|---|---|
| `backend/package.json` | Modificado | Dependencias `@prisma/client` y `prisma`; scripts `db:generate`, `db:migrate`, `db:migrate:test`, `db:reset:test`, `db:seed:demo`, `db:seed:test` |
| `package-lock.json` | Modificado | Bloqueo de dependencias tras `npm install` |
| `backend/prisma/schema.prisma` | Creado | 13 modelos + 8 enums, tablas/columnas `snake_case`, UUID con `gen_random_uuid()`, índices y relaciones |
| `backend/prisma/migrations/20261209000000_init/migration.sql` | Creado | Migración inicial generada por Prisma + `CHECK` (`RN-03`, `RN-08`, `RN-11`, email), índice parcial `uq_equipo_prestamo_activo` (`RN-16`) y permisos de `labcontrol_app` (`RN-15`) |
| `backend/prisma/seed-helpers.ts` | Creado | Carga de `.env` y sembrador idempotente compartido |
| `backend/prisma/seed-demo.ts` | Creado | Datos de demostración (5 usuarios, grupo, matrícula, 4 categorías, 5 equipos, 4 parámetros) |
| `backend/prisma/seed-test.ts` | Creado | Dataset determinista para la base `labcontrol_test` |
| `backend/src/shared/database/prisma.ts` | Creado | Cliente Prisma reutilizable (`createPrismaClient`, `getPrismaClient`, `disconnectPrisma`) |
| `backend/src/shared/database/unit-of-work.ts` | Creado | Puerto transaccional `UnitOfWork` sobre `prisma.$transaction` |
| `backend/scripts/run-prisma.mjs` | Creado | Lanzador de Prisma que carga `.env`, usa migrador en `migrate` y permite `--test` |
| `backend/tests/setup/load-env.ts` | Creado | Carga `.env` en la suite de Vitest |
| `backend/vitest.config.ts` | Modificado | `setupFiles` para cargar entorno de pruebas |
| `backend/tests/integration/db-constraints.test.ts` | Creado | 6 pruebas de integración contra PostgreSQL real |
| `.env.example` | Modificado | Variables `TEST_DATABASE_URL` y `TEST_MIGRATION_DATABASE_URL` (sin valores reales) |
| `.gitignore` | Modificado | Ignora artefactos locales `.aider*` |

## 4. Pruebas ejecutadas

| # | Caso | Pasos | Resultado esperado | Resultado obtenido | OK |
|---|---|---|---|---|---|
| 1 | Validación del esquema | `prisma format` y `prisma validate` | Esquema válido | Esquema válido | ✅ |
| 2 | Migración en desarrollo | `npm run db:migrate` | Aplica `20261209000000_init` | Migración aplicada | ✅ |
| 3 | Migración en pruebas | `npm run db:migrate:test` | Aplica en `labcontrol_test` | Migración aplicada | ✅ |
| 4 | Reproducibilidad desde cero | `npm run db:reset:test` | Recrea la base y reaplica la migración | "Database reset successful" | ✅ |
| 5 | Sembrador demo idempotente | `npm run db:seed:demo` dos veces | Sin duplicados (mismo `encargado.id`) | 2ª ejecución idéntica | ✅ |
| 6 | Sembrador test idempotente | `npm run db:seed:test` dos veces | Sin duplicados | 2ª ejecución idéntica | ✅ |
| 7 | Restricciones de BD (`vitest`) | `npm test` | 6 pruebas nuevas + 8 previas en verde | 14/14 en verde | ✅ |
| 8 | Health check en vivo | Arrancar `dist/server/index.js` y `GET /api/health` | `200` con `database: "up"` | `{"status":"ok","version":"0.1.0","database":"up"}` | ✅ |
| 9 | Verificación física en PostgreSQL | `psql` sobre `labcontrol_dev` | Índice, `CHECK` y privilegios correctos | 14 tablas; índice parcial presente; 5 `CHECK`; `movimientos` solo `INSERT/SELECT`; `usuarios` `SELECT/INSERT/UPDATE` | ✅ |

**Detalle de las 6 pruebas de integración (`tests/integration/db-constraints.test.ts`):**

| Prueba | Regla | Verificación |
|---|---|---|
| Autoasignación alumno = docente | RN-03 | Error `23514` / constraint `solicitudes_alumno_distinto_docente` |
| Devolución no posterior | RN-08 | Error `23514` / constraint `solicitudes_devolucion_posterior` |
| Equipo repetido en solicitud | RN-09 | Error `23505` / constraint `solicitud_detalles_pkey` |
| Dos préstamos activos del mismo equipo | RN-16 | Error `23505` / constraint `uq_equipo_prestamo_activo` |
| Movimientos append-only | RN-15 | `INSERT` permitido; `UPDATE`/`DELETE` fallan con `42501`; fila intacta |
| Incoherencia `BAJA` + `activo=true` | RN-11 | Error `23514` / constraint `equipos_estado_activo_coherente` |

**Reglas de negocio cubiertas:** RN-03, RN-08, RN-09, RN-11, RN-15, RN-16 (base física preparada para RN-07, RN-14 y RN-21).

## 5. Verificación de regresión

- [x] Compila (`npm run build`) y pasa `npm run typecheck` sin errores.
- [x] Pruebas anteriores siguen pasando (8/8 de `T-01` + 6 nuevas = 14/14).
- [x] `GET /api/health` sigue respondiendo `200` con PostgreSQL real.
- [x] No se modificó funcionalidad ajena sin justificar.
- [x] Datos y migraciones reproducibles desde cero en base limpia.

## 6. Errores y advertencias

| Tipo | Descripción | Acción propuesta |
|---|---|---|
| Advertencia npm | `npm install` reporta vulnerabilidades en dependencias de desarrollo | Revisar `npm audit` en `T-18`; no afectan la lógica de la tarea |
| Advertencia npm | Modelo *allow-scripts* bloquea postinstall de `prisma`/`esbuild`, pero los motores están presentes y funcionan | Documentado; si fallara, ejecutar `npm approve-scripts` |
| Desviación menor | La carpeta de migración usa el formato con marca de tiempo `20261209000000_init` (el plan decía `0001_init`, no válido para Prisma) | Registrado como decisión `D-16` |
| Desviación menor | `id` usa `gen_random_uuid()` en BD en lugar de `uuid()` del cliente Prisma | Registrado como `D-16`; permite inserciones SQL y siembra determinista |
| Temporal | `password_hash` de los sembradores es un marcador (`PENDIENTE_T03...`) | Se reemplaza por `argon2id` real en `T-03` |

## 7. Criterios de terminación

- [x] `prisma migrate reset` / `deploy` reproducible desde cero en BD limpia.
- [x] Restricción `uq_equipo_prestamo_activo` y permisos append-only de `movimientos` comprobados contra PostgreSQL real.
- [x] Sembrador de demo ejecutable dos veces sin duplicar registros.
- [x] Cliente Prisma y `UnitOfWork` disponibles para `T-03`+.
- [x] Documentación actualizada (`INFORME_T-02.md`, `BITACORA.md`, `DECISIONES.md` D-16, `interacciones_ia.md`, `README.md`).
- [ ] Commit realizado (se ejecuta al cerrar el informe).

## 8. Riesgos y pendientes

- La migración otorga privilegios al rol `labcontrol_app`; **debe existir antes** de aplicar migraciones (lo crea `scripts/postgres/setup-native.sql`). Documentar en el README final (`T-18`).
- Las pruebas de integración requieren `labcontrol_test` migrada (`npm run db:migrate:test`) y las variables `TEST_*` en `.env`; la suite de `T-17` debe automatizar este prerrequisito.
- Los sembradores no crean contraseñas utilizables; el login real llega en `T-03`.

## 9. Solicitud de autorización

Se solicita autorización para iniciar **`T-03` (autenticación con sesiones `HttpOnly` + CSRF, gestión de usuarios y grupos, y política de autorización por rol y alcance)**, incluyendo el hashing real con `argon2id` y la sustitución del hash marcador de los sembradores.

---

> **No continuar con la siguiente tarea sin autorización del equipo.**
