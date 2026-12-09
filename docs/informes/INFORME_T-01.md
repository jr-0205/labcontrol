# Informe de ejecución — [T-01] Configuración del proyecto, verificación de PostgreSQL y base transversal

| Campo | Contenido |
|---|---|
| Tarea | T-01 |
| Módulo | Infraestructura / Base transversal (Sprint 6) |
| Fecha | 2026-12-09 |
| Estado | Completada |
| Commit | Pendiente de registrar tras commit de `T-01` |

## 1. Contexto y alcance

**Qué pedía la tarea (`docs/PLAN_DESARROLLO.md` §7):**
- Inicializar los espacios de trabajo (`shared/contracts`, `backend`) con TypeScript estricto y Vitest.
- Validar variables de entorno al arrancar mediante Zod (`shared/config/env.ts`) sin exponer secretos.
- Configurar logger estructurado (`pino` + `X-Request-Id`), manejo central de errores tipados (`shared/errors`) y servidor Express mínimo con `GET /api/health`.
- Verificar o instalar PostgreSQL, crear bases de desarrollo y pruebas y confirmar que `.env` permanece fuera de Git.

**Fuera de alcance en T-01:** esquema Prisma y migraciones (`T-02`), autenticación/sesiones/usuarios (`T-03`) y módulos de dominio (`T-04`…`T-10`).

## 2. Revisión previa

- **Estructura revisada:** solo existían `docs/`, `README.md`, `.gitignore` y `.git/`.
- **Dependencias comprobadas:** Node.js `v24.19.0`, npm `11.17.0`, Git `2.55.0`. PostgreSQL no estaba instalado al iniciar `T-01`.
- **Enfoque de implementación:** monorepo con npm workspaces (`shared/contracts` y `backend`), Express 4 + Zod + `pino` + `pg` para el health check real contra PostgreSQL, más instalación nativa de PostgreSQL 16.16 y script idempotente `scripts/postgres/setup-native.sql` (además de `docker-compose.yml` como alternativa opcional según D-07).

## 3. Cambios realizados

| Archivo | Acción | Descripción |
|---|---|---|
| `package.json` | Creado | Workspaces `@labcontrol/contracts` y `@labcontrol/backend`, scripts `build`, `typecheck`, `test`, `dev:backend` |
| `package-lock.json` | Creado | Archivo de bloqueo de dependencias tras `npm install` |
| `tsconfig.base.json` | Creado | Configuración estricta de TypeScript (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) |
| `.env.example` | Creado | Plantilla de variables de entorno sin valores reales |
| `docker-compose.yml` | Creado | Servicio opcional `postgres:16-alpine` (D-07) |
| `scripts/postgres/init-dbs.sql` | Creado | Inicialización de roles y bases para contenedor Docker |
| `scripts/postgres/setup-native.sql` | Creado | Inicialización idempotente de `labcontrol_migrator`, `labcontrol_app`, `labcontrol_dev` y `labcontrol_test` en PostgreSQL nativo |
| `shared/contracts/package.json`, `tsconfig.json`, `src/{index,roles,errors}.ts` | Creado | Contrato compartido de roles, alcances, códigos y estructura estándar de error |
| `backend/package.json`, `tsconfig.json`, `vitest.config.ts` | Creado | Configuración de compilación y pruebas del backend |
| `backend/src/shared/config/env.ts` | Creado | Validación Zod de variables de entorno al arranque |
| `backend/src/shared/logging/logger.ts` | Creado | Logger `pino` con redacción de secretos y middleware `X-Request-Id` |
| `backend/src/shared/errors/app-error.ts` | Creado | Jerarquía `AppError` (`400/401/403/404/409/422`) y manejador central |
| `backend/src/shared/database/health.ts` | Creado | Comprobación `SELECT 1` sobre PostgreSQL con `pg.Pool` |
| `backend/src/app/create-app.ts`, `backend/src/server/index.ts` | Creado | App Express, `GET /api/health`, `404` bajo `/api` y apagado ordenado |
| `backend/tests/unit/env.test.ts` | Creado | Pruebas unitarias de `parseEnv` |
| `backend/tests/integration/health.test.ts` | Creado | Pruebas Supertest de `/api/health` (`200`/`503`), `404` y JSON mal formado (`400`) |
| `docs/GUIA_ENTORNO.md`, `docs/BITACORA.md` | Modificado | Registro de PostgreSQL 16.16 verificado y avance de `T-01` |

## 4. Pruebas ejecutadas

| # | Caso | Pasos | Resultado esperado | Resultado obtenido | OK |
|---|---|---|---|---|---|
| 1 | Compilación y tipos (`npm run build`, `npm run typecheck`) | Compilar `@labcontrol/contracts` y `@labcontrol/backend` | 0 errores de TypeScript | 0 errores en ambos paquetes | ✅ |
| 2 | Validación de entorno (`tests/unit/env.test.ts`) | Ejecutar 4 casos (`parseEnv` válido, falta `DATABASE_URL`, `SESSION_SECRET` corto sin fuga del valor, esquema no PostgreSQL) | 4 pruebas en verde | 4/4 pruebas en verde | ✅ |
| 3 | Endpoints base (`tests/integration/health.test.ts`) | Ejecutar Supertest sobre `/api/health` (`200` y `503`), ruta inexistente (`404`) y JSON inválido (`400`) | 4 pruebas en verde | 4/4 pruebas en verde | ✅ |
| 4 | Conexión e inicialización PostgreSQL 16.16 | Ejecutar `psql` con `SELECT version()` y `scripts/postgres/setup-native.sql` | Roles y bases `labcontrol_dev` y `labcontrol_test` creados | PostgreSQL 16.16 conectado; roles y bases creados | ✅ |
| 5 | Prueba en vivo de `GET /api/health` | Arrancar `node --env-file=.env backend/dist/server/index.js` y consultar `http://localhost:3000/api/health` | HTTP `200` con `{"status":"ok","version":"0.1.0","database":"up"}` | HTTP `200`, `database: "up"`, log estructurado con `requestId` | ✅ |
| 6 | Seguridad de `.env` en Git | Ejecutar `git check-ignore -v .env` y revisar `git status` | `.env` ignorado por `.gitignore` | `.gitignore:8:.env` y `.env` ausente en `git status` | ✅ |

**Reglas de negocio cubiertas:** base de infraestructura para RNF-04, RNF-09, RNF-10 y RNF-12.

## 5. Verificación de regresión

- [x] Arranca el servidor / compila (`npm run build` y arranque real en puerto `3000`)
- [x] Pruebas anteriores siguen pasando (8/8 en Vitest)
- [x] No se modificó funcionalidad ajena sin justificar
- [x] Datos existentes siguen siendo válidos (sin tablas operativas aún; se crean en `T-02`)

## 6. Errores y advertencias

| Tipo | Descripción | Acción propuesta |
|---|---|---|
| Advertencia npm | `npm warn allow-scripts` para `esbuild@0.28.2` | Vitest ejecutó sin bloqueos; revisar con `npm approve-scripts` solo si es necesario en el entorno local |
| Entorno | Las pruebas Supertest que abren sockets locales requieren ejecución fuera del sandbox de red | Documentar para siguientes tareas en Windows |

## 7. Criterios de terminación

- [x] Funcionalidad implementada
- [x] Prueba en vivo contra PostgreSQL (`GET /api/health`)
- [x] Verificaciones de `env` y manejo de errores ejecutadas
- [x] Documentación actualizada (`GUIA_ENTORNO.md`, `BITACORA.md`, `INFORME_T-01.md`)
- [ ] Commit y push realizados (se ejecutan al cerrar el informe)

## 8. Riesgos y pendientes

- El usuario `labcontrol_app` aún no tiene tablas creadas; en `T-02` se ejecutarán las migraciones con `labcontrol_migrator` y se otorgarán permisos explícitos (`SELECT, INSERT, UPDATE` en tablas operativas y solo `SELECT, INSERT` en `movimientos`).

## 9. Solicitud de autorización

Se solicita autorización para iniciar **`T-02` (Modelo de datos Prisma, migraciones iniciales desde cero, restricción `uq_equipo_prestamo_activo`, permisos append-only en `movimientos` y sembradores `seed-demo` / `seed-test`)**.

---

> **No continuar con la siguiente tarea sin autorización del equipo.**
