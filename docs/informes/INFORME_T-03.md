# Informe de ejecución — [T-03] Autenticación (sesiones + CSRF), usuarios, grupos y matriz de autorización

| Campo | Contenido |
|---|---|
| Tarea | T-03 |
| Módulo | Seguridad / Usuarios (Sprint 6) |
| Fecha | 2026-12-09 |
| Estado | Completada |
| Commit | Commits de cierre del Sprint 6 (`T-03`…`T-10`) |

## 1. Contexto y alcance

Implementar el acceso al sistema conforme a **D-06** (sesiones persistidas en PostgreSQL con cookie `HttpOnly` y protección CSRF) y **D-15** (`argon2id`), además de la gestión de usuarios/grupos y la matriz de autorización por rol (28 operaciones).

**Incluye:** login/logout/me/cambio de contraseña, hashing `argon2id`, rate limit de login, CSRF (`SameSite=Lax` + `X-CSRF-Token`), CRUD de usuarios, alta/listado de grupos y asignación de alumnos, política de autorización (`OPERATION_ROLES`) y alcance por rol en servicios.

**Fuera de alcance:** parámetros (T-05), dominio de solicitudes/préstamos (T-06…T-10) y frontend (T-11+).

## 2. Cambios realizados

| Archivo | Acción | Descripción |
|---|---|---|
| `shared/contracts/src/{common,auth,users}.ts` | Creado | DTO Zod de autenticación, usuarios y grupos |
| `backend/src/shared/auth/{password,session,context}.ts` | Creado | `argon2id`, sesiones (crear/cargar/borrar), contexto `req.auth` |
| `backend/src/shared/http/{cookies,validate,async-handler}.ts` | Creado | Cookies, validación Zod y `asyncHandler` |
| `backend/src/shared/middleware/{authenticate,csrf,operation,rate-limit}.ts` | Creado | Autenticación, CSRF, autorización y rate limit |
| `backend/src/shared/authorization/{matrix,policy}.ts` | Creado | Matriz de 28 operaciones y denegación por defecto |
| `backend/src/modules/auth/*` | Creado | Servicio y rutas de autenticación |
| `backend/src/modules/users/*` | Creado | Servicio y rutas de usuarios/grupos |
| `backend/prisma/seed-helpers.ts` | Modificado | Hash `argon2id` real y contraseña conocida `Labcontrol123!` |

## 3. Pruebas ejecutadas

| Caso | Resultado |
|---|---|
| Login correcto devuelve cookie `labcontrol_sid` y `csrfToken` | OK |
| `/auth/me` devuelve el usuario autenticado | OK |
| Login con contraseña inválida → `401 UNAUTHORIZED` | OK |
| Mutación sin `X-CSRF-Token` → `403 CSRF_INVALID` | OK |
| `GET /users` como ALUMNO → `403 FORBIDDEN` | OK |
| Hash `argon2id` verifica correctamente | OK |

## 4. Verificación de regresión

- [x] `npm run typecheck`, `npm run build` y `npm test` en verde.
- [x] Sesiones se eliminan al desactivar un usuario o cerrar sesión.
- [x] Rate limit de login activo (20 fallos / 15 min).

## 5. Errores y advertencias

| Tipo | Descripción | Acción |
|---|---|---|
| Inconsistencia documental | El commit `06c82c0` menciona JWT en `PROPUESTA_STACK.md`, pero **D-06** y `PLAN_DESARROLLO.md` definen sesiones `HttpOnly` + CSRF, y el esquema solo tiene `sesiones` | Prevalece D-06; corregir `PROPUESTA_STACK.md` en el cierre documental |
| Dependencia | `argon2`/`bcrypt` requieren compilación en Windows | Se usa `@node-rs/argon2` (binarios precompilados) |

## 6. Criterios de terminación

- [x] Login/logout/me y cambio de contraseña funcionando con sesión y CSRF.
- [x] Matriz de autorización con denegación por defecto y alcance en servicios.
- [x] Contraseñas con `argon2id`; sembradores con credenciales utilizables.
- [x] Pruebas de T-03 en verde e informe registrado.
