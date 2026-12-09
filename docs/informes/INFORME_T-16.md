# Informe de ejecución — [T-16] Integración mismo-origen y endurecimiento HTTP

| Campo | Contenido |
|---|---|
| Tarea | T-16 |
| Módulo | Integración / Seguridad (Sprint 7) |
| Fecha | 2026-12-09 |
| Estado | Completada |
| Commit | Commits de cierre del Sprint 7 (`T-11`…`T-16`) |

## 1. Contexto y alcance

Servir el frontend compilado desde Express en producción (mismo origen), aplicar cabeceras de seguridad con CSP compatible con React/Vite, habilitar CORS solo con origen explícito y verificar el flujo de errores en navegador.

**Incluye:** `helmet` con CSP, `X-Frame-Options`/`nosniff`/`Referrer-Policy`, CORS opcional estricto con credenciales, SPA fallback a `index.html`, caché de estáticos y prueba de cabeceras.
**Fuera de alcance:** pruebas E2E, colección Postman/Bruno y rendimiento (T-17).

## 2. Revisión previa

- `backend/src/app/create-app.ts` y `backend/src/server/index.ts` revisados.
- Configuración de entorno (`allowedOrigin`, `staticDir`) y modo producción.
- Enfoque: mismo origen por defecto (sin CORS), activación controlada por variable de entorno.

## 3. Cambios realizados

| Archivo | Acción | Descripción |
|---|---|---|
| `backend/src/app/create-app.ts` | Modificado | `helmet` + CSP, CORS opcional estricto, estáticos y SPA fallback |
| `backend/src/server/index.ts` | Modificado | Resolución de `frontend/dist` y modo producción |
| `backend/tests/integration/static-security-headers.test.ts` | Creado | 6 pruebas de cabeceras y SPA |
| `docs/PROPUESTA_STACK.md` | Actualizado | Fe de erratas D-06 (cookie + CSRF) |

## 4. Pruebas ejecutadas

| # | Caso | Resultado esperado | Resultado obtenido | OK |
|---|---|---|---|---|
| 1 | `Content-Security-Policy` presente | CSP restrictiva | Cabecera correcta | ✅ |
| 2 | `X-Content-Type-Options` | `nosniff` | Cabecera correcta | ✅ |
| 3 | `X-Frame-Options` | Bloqueo de framing | Cabecera correcta | ✅ |
| 4 | Ruta SPA desconocida | Devuelve `index.html` | Fallback correcto | ✅ |
| 5 | Estático servido | Asset con caché | Cacheado correctamente | ✅ |
| 6 | Sin `allowedOrigin` | Sin cabeceras CORS | Mismo origen | ✅ |

**Reglas de negocio cubiertas:** RNF-10, D-06.

## 5. Verificación de regresión

- [x] `npm run typecheck` en verde (contracts, backend, frontend).
- [x] `npm run build` en verde (contracts, backend, frontend).
- [x] Backend 30/30 pruebas en verde (incluye 6 de cabeceras).
- [x] Frontend 22/22 pruebas en verde.
- [x] Vite dev con proxy `/api` operativo.

## 6. Errores y advertencias

| Tipo | Descripción | Acción propuesta |
|---|---|---|
| Nota | CSP debe permitir los assets de Vite en producción | Verificado con build real |
| Nota | CORS desactivado por defecto | Se activa solo con `allowedOrigin` |

## 7. Criterios de terminación

- [x] Build exitoso en los tres workspaces.
- [x] Flujo autenticado funcional en dev (proxy) y prod (Express + `dist`).
- [x] Cabeceras de seguridad verificadas por prueba automatizada.
- [x] Documentación de decisiones actualizada.
