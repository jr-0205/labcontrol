# Informe de ejecución — [T-11] Frontend base, router, layout, login y guardas por rol

| Campo | Contenido |
|---|---|
| Tarea | T-11 |
| Módulo | Frontend base / Autenticación (Sprint 7) |
| Fecha | 2026-12-09 |
| Estado | Completada |
| Commit | Commits de cierre del Sprint 7 (`T-11`…`T-16`) |

## 1. Contexto y alcance

Inicializar `frontend/` con Vite + React + TypeScript y dejar la base de la aplicación: router, cliente HTTP tipado con CSRF, contexto de autenticación, layout con navegación por rol, login, cambio de contraseña y pantallas de error.

**Incluye:** arranque de Vite con proxy `/api`, `GET /api/auth/me` para restaurar sesión, guardas de ruta por rol, `HttpOnly` + `X-CSRF-Token` (D-06), manejo central de errores `401/403/404/409/422/500` y `prefers-reduced-motion`.
**Fuera de alcance:** pantallas funcionales por rol (T-12…T-15) y servicio de estáticos en producción (T-16).

## 2. Revisión previa

- Contratos y endpoints de auth revisados en `shared/contracts` y backend (`T-03`).
- Dependencias comprobadas: React 18.3, Router 6.30, Vite 6.2, Vitest 3.0.9, RTL 16.2, jsdom 26.
- Enfoque: features por dominio, estado de sesión en contexto, cliente `fetch` con `credentials: 'same-origin'` y token CSRF en memoria.

## 3. Cambios realizados

| Archivo | Acción | Descripción |
|---|---|---|
| `frontend/package.json`, `tsconfig.json`, `vite.config.ts` | Creado | Workspace, TS estricto, proxy `/api` y configuración de Vitest |
| `frontend/src/main.tsx`, `app/{App,routes}.tsx` | Creado | Bootstrap, providers y rutas por rol |
| `frontend/src/shared/api/http-client.ts`, `auth.api.ts` | Creado | Cliente tipado, `ApiError`, CSRF y errores traducidos |
| `frontend/src/shared/auth/{AuthContext,ProtectedRoute}.tsx`, `role-home.ts` | Creado | Sesión, guardas y redirección por rol |
| `frontend/src/shared/components/{Layout,Modal,ConfirmDialog,Toast,Tabs,Field,Button,...}.tsx` | Creado | Sistema de UI reutilizable en español |
| `frontend/src/features/auth/{LoginPage,ForbiddenPage,NotFoundPage}.tsx` | Creado | Login, acceso denegado y 404 |
| `frontend/src/shared/components/ChangePasswordDialog.tsx` | Creado | Cambio de contraseña (RF-03) |
| `frontend/src/styles/global.css` | Creado | Tokens, responsive y motion accesible |

## 4. Pruebas ejecutadas

| # | Caso | Resultado esperado | Resultado obtenido | OK |
|---|---|---|---|---|
| 1 | Usuario sin sesión visita ruta protegida | Redirige a `/login` | Redirección correcta | ✅ |
| 2 | Rol sin permiso visita ruta ajena | Muestra `/sin-permiso` | Bloqueo correcto | ✅ |
| 3 | Cliente HTTP envía CSRF y traduce errores | Cabecera y `ApiError` correctos | 5 casos en verde | ✅ |
| 4 | Sesión real con cookie `HttpOnly` | `me` restaura usuario | Verificado contra API | ✅ |

**Reglas de negocio cubiertas:** RNF-06 (mensajes en español), RNF-10 (mismo origen), D-06.

## 5. Verificación de regresión

- [x] `npm run typecheck` y `npm run build` en verde.
- [x] `auth-guard.test.tsx` y `http-client.test.ts` en verde.
- [x] Login real contra backend con cookie `HttpOnly`.
- [x] Navegación condicionada al rol sin errores de consola.

## 6. Errores y advertencias

| Tipo | Descripción | Acción propuesta |
|---|---|---|
| Corrección | `RoleHome.tsx` tenía imports inconsistentes | Corregidos antes de continuar |
| Documental | `PROPUESTA_STACK.md` mencionaba JWT | Fe de erratas D-06 aplicada |

## 7. Criterios de terminación

- [x] Aplicación React arranca y autentica contra la API real.
- [x] Guardas por rol operativas.
- [x] Cliente HTTP centralizado con CSRF.
- [x] Pruebas RTL de guardas y cliente en verde.
