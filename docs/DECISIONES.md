# Registro de decisiones — LabControl

Toda decisión técnica o de gobernanza se documenta aquí antes de implementarse.
Formato tipo ADR ligero: contexto → opciones → decisión → justificación → consecuencias.

**Estados:** `Propuesta` · `Aceptada` · `Rechazada` · `Reemplazada por D-xx`

---

## 1. Decisiones técnicas

### D-01 · Arquitectura

| Campo | Contenido |
|---|---|
| Estado | Aceptada (2026-12-09) |
| Contexto | Equipo de 1–2 estudiantes, ~12 semanas, aplicación con flujo de estados y operaciones atómicas |
| Opciones | (a) Monolito modular por dominio, con capas internas · (b) Cliente-servidor por capas técnicas · (c) Microservicios |
| Decisión | (a) Monolito modular por dominio, con capas internas: un despliegue, una base de datos y módulos con interfaz pública |
| Justificación | Permite transacciones locales para entrega y devolución, y escritura atómica del historial; concentra la autorización y mantiene el costo operativo manejable. Comparación ponderada: A 4,20 · B 3,80 · C 1,60 |
| Consecuencias | Se sacrifica escalabilidad horizontal y se acepta un punto único de fallo; los límites entre módulos exigen disciplina. Microservicios queda descartado para la v1 |
| Evidencia | `docs/PROPUESTA_ARQUITECTURA.md` §8, §9 y §12 |

### D-02 · Backend

| Campo | Contenido |
|---|---|
| Estado | Aceptada (2026-12-09) |
| Contexto | Aplicación web con monolito modular por dominio, capas internas, transacciones locales y autorización en dos niveles. Equipo de 1 o 2 estudiantes, 12 semanas, sprints 1 a 5 de documentación y código desde el Sprint 6. |
| Opciones | (a) Node.js + Express + TypeScript · (b) NestJS · (c) Spring Boot |
| Decisión | (a) Node.js + Express + TypeScript, con estructura por módulos y capas internas explícitas. |
| Justificación | Express ofrece la curva más baja y el arranque más rápido para llegar al flujo central; comparte lenguaje con el frontend y tiene ecosistema maduro para sesiones, validación, pruebas y logs. La comparación ponderada dio 4,00 frente a 3,80 de NestJS y 3,20 de Spring Boot. |
| Consecuencias | La separación por dominio y capas se impone con estructura, reglas de importación y revisión, no con el framework. Hay que construir a mano la autorización de rol, la validación y el manejo de errores, aunque se apoyan en una política y en Zod. NestJS queda como alternativa si el equipo ya lo domina o si los límites se erosionan. |
| Evidencia | `docs/PROPUESTA_STACK.md` §4 y §14.2; `docs/PROPUESTA_ARQUITECTURA.md` §10.1, §10.4 y §10.6. |

### D-03 · Base de datos

| Campo | Contenido |
|---|---|
| Estado | Aceptada (2026-12-09) |
| Contexto | Se necesita una base relacional única, con transacciones locales, restricciones de integridad y buen soporte del ORM. No hay PostgreSQL ni MySQL instalados; la instalación es un prerrequisito del Sprint 6. |
| Opciones | (a) PostgreSQL · (b) MySQL |
| Decisión | (a) PostgreSQL, en su última versión estable al instalar. |
| Justificación | Ofrece transacciones confiables, tipos ricos y restricciones que ayudan a RN-09 y RN-16: `CHECK`, `UNIQUE`, claves foráneas, índices parciales y restricciones de exclusión. Prisma lo soporta bien y hay opciones de hosting gratuito. La comparación ponderada dio 4,55 frente a 4,35 de MySQL. |
| Consecuencias | La instalación en Windows es más pesada que MySQL y debe documentarse. Se requiere crear base, usuario y variables de entorno, y probar el health check antes del modelo. Docker Compose para la base queda como opción, no como requisito. |
| Evidencia | `docs/PROPUESTA_STACK.md` §5 y §14.3; `docs/ANALISIS_PROBLEMA.md` RN-09, RN-16 y RNF-11. |

### D-04 · ORM

| Campo | Contenido |
|---|---|
| Estado | Aceptada (2026-12-09) |
| Contexto | Se necesitan migraciones versionadas, transacciones que abarquen varios repositorios, tipado para TypeScript y pruebas contra PostgreSQL real. |
| Opciones | (a) Prisma · (b) Sequelize · (c) SQL directo |
| Decisión | (a) Prisma, con SQL parametrizado aislado en infraestructura para consultas complejas o bloqueos finos. |
| Justificación | Prisma da esquema único, migraciones versionadas, cliente tipado y transacciones interactivas; reduce el código de CRUD y se integra bien con TypeScript y PostgreSQL. La comparación ponderada dio 4,25 frente a 3,70 de SQL directo y 3,50 de Sequelize. |
| Consecuencias | Hay una capa de abstracción que puede ocultar SQL; las consultas de reportes o los bloqueos pesimistas pueden requerir SQL nativo. El motor y el cliente generado agregan un paso de construcción y posibles roces con antivirus en Windows. |
| Evidencia | `docs/PROPUESTA_STACK.md` §6 y §14.4; `docs/PROPUESTA_ARQUITECTURA.md` §10.5. |

### D-05 · Frontend

| Campo | Contenido |
|---|---|
| Estado | Aceptada (2026-12-09) |
| Contexto | Se necesitan pantallas mínimas por rol, rutas con guardas por rol, formularios, consumo de API y una estructura que no se degrade con el tiempo. |
| Opciones | (a) React + Vite + TypeScript · (b) Vue 3 + Vite · (c) JavaScript puro |
| Decisión | (a) React + Vite + TypeScript, con React Router, React Hook Form y Zod. |
| Justificación | Es la opción con más ecosistema y ejemplos; React Router resuelve las guardas por rol; Vite es simple y rápido; React Hook Form y Zod cubren los formularios. La comparación ponderada dio 4,10 frente a 3,95 de Vue y 2,95 de JavaScript puro. |
| Consecuencias | Se mantiene el estado global al mínimo (autenticación) y no se usa Redux ni renderizado en servidor. Vue es una alternativa válida de bajo riesgo si el equipo lo prefiere; las guardas del cliente no sustituyen la validación del servidor. |
| Evidencia | `docs/PROPUESTA_STACK.md` §7 y §14.5; `docs/matriz_actores.md` §5 y §7. |

### D-06 · Seguridad

| Campo | Contenido |
|---|---|
| Estado | Aceptada (2026-12-09) — reemplaza la decisión preliminar de JWT |
| Contexto | Aplicación web de un solo origen, un solo despliegue y navegador. RNF-03 exige 8 horas absolutas y 30 minutos de inactividad; RN-14 exige que un usuario desactivado pierda acceso en su siguiente operación. La autorización debe validar rol y alcance en cada operación. |
| Opciones | (a) Sesiones con cookie HttpOnly y autorización en dos niveles · (b) JWT con autorización en dos niveles |
| Decisión | (a) Sesiones del lado del servidor con cookie `HttpOnly`, almacén en PostgreSQL y política única de autorización por rol y alcance (`own`/`grupo`/`global`). |
| Justificación | Las sesiones revocan de inmediato, aplican expiración absoluta e inactividad sin piezas adicionales, validan al usuario activo en cada petición y evitan almacenar tokens en el navegador. JWT solo gana en statelessness, innecesaria en un solo origen y un solo despliegue. La comparación ponderada dio 4,55 frente a 3,40. |
| Consecuencias | Se debe proteger CSRF con `SameSite=Lax` y un token CSRF, mantener una tabla de sesiones y limpiar las expiradas; la cookie debe ser `HttpOnly`, `Secure` en producción y `SameSite=Lax`. Las transiciones con observación obligatoria se validan en el dominio. Si una autoridad académica exigiera JWT, se aplica el modo de respaldo de `PROPUESTA_STACK.md` §8.8. |
| Evidencia | `docs/PROPUESTA_STACK.md` §8 y §14.6; `docs/matriz_actores.md` §5 y §7.3; `docs/PROPUESTA_ARQUITECTURA.md` §10.6 y §10.7. |

### D-07 · Infraestructura

| Campo | Contenido |
|---|---|
| Estado | Aceptada (2026-12-09) |
| Contexto | Windows 11, Node.js y npm verificados; PostgreSQL no instalado aún; Docker presente en CLI pero no verificado como servicio. Un solo despliegue, una sola base, sin personal de operaciones. RNF-09 pide instalar y ejecutar en 30 minutos; RNF-10 pide funcionar en Windows con Chrome o Edge. |
| Opciones | (a) Local + Docker Compose solo para la base · (b) Todo en Docker · (c) Kubernetes |
| Decisión | (a) Aplicación local con Node.js y PostgreSQL nativo; Docker Compose opcional solo para la base. Kubernetes rechazado. |
| Justificación | Es la vía de menor fricción y no depende de contenedores para la aplicación. Docker Compose para la base es útil si está disponible, pero no es requisito. Kubernetes agrega complejidad operativa incompatible con RNF-09 y RNF-10. La comparación ponderada dio 4,75 frente a 3,55 de todo Docker y 1,80 de Kubernetes. |
| Consecuencias | La instalación y verificación de PostgreSQL es prerrequisito del Sprint 6. La aplicación se ejecuta con Node.js y la demo principal es local; no hay alta disponibilidad y se mitiga con respaldo y recuperación. |
| Evidencia | `docs/PROPUESTA_STACK.md` §11 y §14.7; `docs/GUIA_ENTORNO.md` §1; `docs/PROPUESTA_ARQUITECTURA.md` §10.10. |

### D-08 · Alcance de la versión 1

| Campo | Contenido |
|---|---|
| Estado | Aceptada (2026-12-09) |
| Decisión propuesta | Excluir correo, QR, app móvil y reportería avanzada |
| Justificación | No son parte del problema central y consumen tiempo de sprints |
| Consecuencias | Se listan como "futuro" en el análisis |
| Evidencia | `docs/ANALISIS_PROBLEMA.md` §5.2 |

### D-09 · Cálculo del plazo de caducidad

| Campo | Contenido |
|---|---|
| Estado | Aceptada (2026-12-09) |
| Contexto | RN-10 define 48 h hábiles; falta precisar qué cuenta como día hábil |
| Opciones | (a) lunes a viernes sin feriados · (b) calendario institucional con feriados · (c) calendario totalmente configurable |
| Recomendación | (a) en v1, con el número de horas configurable |
| Justificación | Un calendario de feriados exige mantenimiento y no afecta el flujo central |
| Consecuencias | Si se exige considerar feriados, se agrega una tabla de días no laborables sin tocar la lógica |
| Evidencia | `docs/ANALISIS_PROBLEMA.md` Q-07; `docs/matriz_actores.md` §4 |

### D-10 · Roles excluyentes

| Campo | Contenido |
|---|---|
| Estado | Aceptada (2026-12-09) |
| Contexto | Una persona podría necesitar dos roles (por ejemplo, un docente que solicita equipos) |
| Opciones | (a) un rol por usuario, con cuentas separadas · (b) multirrol · (c) roles combinados |
| Decisión | (a) un rol por usuario en la v1 |
| Justificación | Evita la autoautorización, simplifica el middleware de permisos y hace verificables las pruebas |
| Consecuencias | Si alguien necesita dos roles, la institución le crea dos cuentas; el historial distingue cada identidad |
| Evidencia | `docs/matriz_actores.md` §8, conflicto 1 |

### D-11 · Política de respuestas de autorización

| Campo | Contenido |
|---|---|
| Estado | Aceptada (2026-12-09) |
| Contexto | Definir qué código devuelve el sistema ante accesos indebidos, para que las pruebas sean inequívocas |
| Opciones | (a) 404 para todo recurso ajeno · (b) 403 para recurso ajeno existente y 404 solo para inexistente |
| Decisión | (b), junto con 401 sin sesión, 409 para conflicto de estado o límite y 400/422 para datos inválidos |
| Justificación | Distingue autenticación de autorización y permite probar RNF-01 sin ambigüedad |
| Consecuencias | Un usuario autenticado puede inferir que un registro existe si no tiene permiso; se acepta por ser un sistema interno |
| Evidencia | `docs/matriz_actores.md` §5 y §7.3 |

### D-12 · Lenguaje

| Campo | Contenido |
|---|---|
| Estado | Aceptada (2026-12-09) |
| Contexto | Backend y frontend pueden usar JavaScript o TypeScript. El proyecto tiene ocho módulos, 21 reglas, Prisma y Zod. |
| Opciones | (a) TypeScript en backend y frontend · (b) JavaScript con JSDoc · (c) JavaScript sin tipos |
| Decisión | (a) TypeScript en backend y frontend, en modo estricto y sin `any` en los límites. |
| Justificación | Hace visibles los contratos, se integra con Prisma y Zod y reduce errores de refactorización (4,25 frente a 4,20 de JavaScript). |
| Consecuencias | Se limita a tipos básicos e inferencia sin genéricos avanzados ni decoradores; si el primer módulo se bloquea al inicio del Sprint 6, JavaScript con JSDoc y Zod es el respaldo documentado. |
| Evidencia | `docs/PROPUESTA_STACK.md` §9.1 y §14.8 |

### D-13 · Validación de entrada y contratos

| Campo | Contenido |
|---|---|
| Estado | Aceptada (2026-12-09) |
| Contexto | Se necesita validar cuerpos, rutas, consultas y variables de entorno con mensajes claros y tipos coherentes con TypeScript. |
| Opciones | (a) Zod · (b) Joi · (c) class-validator |
| Decisión | (a) Zod en transporte, configuración y `shared/contracts`; las reglas de negocio siguen en el dominio y las restricciones en la base. |
| Justificación | Zod infiere tipos, funciona en backend y frontend sin decoradores y evita deriva de contratos (4,50 frente a 4,00 de Joi y 3,60 de class-validator). |
| Consecuencias | No se comparten modelos de Prisma con el frontend; los DTO se derivan de Zod. |
| Evidencia | `docs/PROPUESTA_STACK.md` §9.2, §9.3 y §14.9 |

### D-14 · Estrategia de pruebas

| Campo | Contenido |
|---|---|
| Estado | Aceptada (2026-12-09) |
| Contexto | RNF-08 exige cobertura trazable de RN-01…RN-21, transacciones, permisos 401/403/404/409/422 y flujo completo. |
| Opciones | (a) Vitest + Supertest + React Testing Library + Playwright · (b) Jest + Supertest + RTL + Playwright · (c) solo pruebas manuales |
| Decisión | (a) Vitest + Supertest + React Testing Library + Playwright, usando PostgreSQL real en la suite de integración. |
| Justificación | Vitest comparte configuración con Vite, ejecuta TypeScript sin fricción y permite un único ejecutor para backend y frontend; Supertest conserva cookies de sesión. |
| Consecuencias | Requiere una base de pruebas dedicada y un sembrador determinista; Playwright se reserva para el flujo crítico y la demostración. |
| Evidencia | `docs/PROPUESTA_STACK.md` §10 y §14.10; `docs/PROPUESTA_ARQUITECTURA.md` §10.9 |

### D-15 · Hash de contraseñas

| Campo | Contenido |
|---|---|
| Estado | Aceptada (2026-12-09) |
| Contexto | RNF-02 exige almacenamiento con hash y sal; el entorno es Windows sin personal de operaciones. |
| Opciones | (a) argon2id · (b) bcrypt (costo 12) |
| Decisión | (a) argon2id con parámetros conservadores, y bcrypt costo 12 como respaldo documentado si los binarios nativos fallan en Windows. |
| Justificación | argon2id ofrece resistencia a memoria y hardware especializado frente al límite de 72 bytes de bcrypt. |
| Consecuencias | Debe verificarse la instalación nativa en Windows al iniciar el Sprint 6 (`T-01`/`T-03`). |
| Evidencia | `docs/PROPUESTA_STACK.md` §8.6 y §14.11; `docs/ANALISIS_PROBLEMA.md` RNF-02 |

### D-16 · UUID en base de datos y migración inicial con SQL personalizado

| Campo | Contenido |
|---|---|
| Estado | Aceptada (2026-12-09) |
| Contexto | `T-02` requiere identificadores UUID, sembradores idempotentes, inserciones SQL directas en pruebas y restricciones que el esquema Prisma no expresa (`CHECK`, índice parcial único, permisos append-only). Un `@default(uuid())` del cliente obligaría a suministrar el `id` en cada inserción SQL. |
| Opciones | (a) `@default(uuid())` generado por Prisma + restricciones solo del lado de la aplicación · (b) `@default(dbgenerated("gen_random_uuid()"))` + migración SQL ampliada a mano |
| Decisión | (b). Los `id` UUID se generan en PostgreSQL con `gen_random_uuid()` (PG 13+); la migración `20261209000000_init` incorpora `CHECK`, el índice parcial `uq_equipo_prestamo_activo`, los permisos de `labcontrol_app` y conserva el nombre con marca de tiempo que exige Prisma. |
| Justificación | Permite inserciones directas y siembra determinista sin calcular UUID en el cliente, refuerza las reglas RN-03, RN-08, RN-11, RN-15 y RN-16 en la base y evita depender solo de validaciones de aplicación. |
| Consecuencias | Se requiere PostgreSQL 13 o superior. El SQL personalizado debe mantenerse a mano; para cambios futuros se usará `prisma migrate diff` más edición controlada, no `migrate dev` a ciegas, para no perder esas restricciones. |
| Evidencia | `backend/prisma/migrations/20261209000000_init/migration.sql`; `docs/informes/INFORME_T-02.md` §4 y §6 |

---

## 2. Decisiones de gobernanza (Sprint 2)

| ID | Pregunta | Decisión | Estado |
|---|---|---|---|
| G-01 | ¿Docente autoriza solicitudes de otros grupos? | Solo alumnos de sus grupos; el administrador reasigna, pero no autoriza | Aceptada (2026-12-09) |
| G-02 | ¿Alumno cancela una solicitud autorizada? | No; solo el docente asignado o el administrador, antes de la entrega y con motivo | Aceptada (2026-12-09) |
| G-03 | ¿Quién da de baja un equipo? | El administrador para la baja administrativa; el encargado o el administrador pueden dar de baja vía revisión de un equipo `EN_REVISION` | Aceptada (2026-12-09) |
| G-04 | ¿Quién marca un equipo como dañado? | El encargado al recibir; alumno y docente solo reportan una incidencia que no cambia el estado | Aceptada (2026-12-09) |
| G-05 | ¿Qué pasa si el docente no responde? | La solicitud pasa a `VENCIDA` a las 48 h hábiles (configurable) | Aceptada (2026-12-09) |
| G-06 | ¿Se necesita actor auditor/coordinador? | No en la v1; el administrador cumple la función de auditoría | Aceptada (2026-12-09) |
| G-07 | ¿Quién libera un equipo `EN_REVISION`? | El encargado o el administrador, con observación; pasa a `DISPONIBLE` o a `BAJA` | Aceptada (2026-12-09) |
| G-08 | ¿La devolución es total o parcial? (Q-03) | Total por solicitud en la v1; cada equipo se marca conforme o dañado; la parcial queda como futuro | Aceptada (2026-12-09) |
| G-09 | ¿Qué pasa si la devolución se atrasa? (Q-04) | Se marca "atrasado" y se registra; no bloquea ni cambia el estado; la devolución tardía exige observación | Aceptada (2026-12-09) |
| G-10 | ¿Quién reporta incidencias? (Q-05) | Cualquier usuario autenticado; la incidencia no cambia el estado; el encargado la valida y registra el daño | Aceptada (2026-12-09) |
| G-11 | ¿Límite de solicitudes activas? (Q-08) | Máximo 2 activas por alumno, configurable (RN-17) | Aceptada (2026-12-09) |

---

## 3. Plantilla para nuevas decisiones

```markdown
### D-XX · Título

| Campo | Contenido |
|---|---|
| Estado | Propuesta / Aceptada / Rechazada |
| Contexto | Qué problema resuelve y qué restricciones hay |
| Opciones | Alternativas evaluadas |
| Decisión | Opción elegida |
| Justificación | Por qué, con criterios comparables |
| Consecuencias | Qué se gana, qué se sacrifica, qué queda pendiente |
| Evidencia | Enlace al sprint, prompt o medición |
```
