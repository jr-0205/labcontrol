# LabControl — Plan de desarrollo (Sprint 5)

## 1. Metadatos

| Campo | Contenido |
|---|---|
| Versión | 1.0 |
| Fecha | 2026-12-09 |
| Sprint | 5 — Plan de actuación |
| Estado | Aprobado para ejecución desde el Sprint 6 |
| Depende de | `docs/ANALISIS_PROBLEMA.md` (v1.2), `docs/matriz_actores.md` (v1.1), `docs/PROPUESTA_ARQUITECTURA.md` (v1.1, D-01), `docs/PROPUESTA_STACK.md` (v1.1, D-02…D-07, D-12…D-15), `docs/DECISIONES.md`, `docs/PLAN_PROYECTO.md` (v0.3) |
| Restricción | **Este documento no ejecuta código.** Toda tarea `T-XX` requiere revisión previa, pruebas, informe `docs/informes/INFORME_T-XX.md`, commit y autorización antes de pasar a la siguiente. |

---

## 2. Resumen ejecutivo y estrategia de construcción

Este plan convierte la arquitectura aprobada (**monolito modular por dominio con capas internas**, D-01) y el stack aprobado (**Node.js 24 + Express + TypeScript, PostgreSQL, Prisma, React + Vite + TypeScript, Zod, sesiones con cookie `HttpOnly` + CSRF, `argon2id`, Vitest + Supertest + React Testing Library + Playwright**) en **18 tareas pequeñas y verificables (`T-01` a `T-18`)** distribuidas en tres fases de ejecución:

- **Sprint 6 (`T-01` a `T-10`):** Backend completo por módulos, comenzando por infraestructura/BD/autorización y avanzando sobre inventario, solicitudes, autorizaciones, entregas, devoluciones, daños, incidencias, historial y reportes.
- **Sprint 7 (`T-11` a `T-16`):** Frontend por features y guardas por rol, más integración mismo-origen (proxy en desarrollo, estáticos desde Express en producción, cliente HTTP tipado con CSRF y manejo central de errores).
- **Sprint 8 (`T-17` a `T-18`):** Pruebas integrales (matriz de 28 operaciones, `RN-01`…`RN-21`, concurrencia, E2E, colección Postman/Bruno, rendimiento básico `RNF-04`), respaldo/restauración (`RNF-11` / `RNF-07`), `README.md` final y demo.

**Regla de prioridad y recorte:** si el calendario se ajusta, los requerimientos de prioridad **Baja** (`RF-03` cambio de contraseña, `RF-20` reporte consolidado) y las pruebas E2E secundarias se relegan al final o se recortan antes de comprometer el flujo central (`Solicitud → Autorización → Entrega → Devolución → Disponible / En revisión`).

---

## 3. Modelo de datos detallado (PostgreSQL + Prisma)

### 3.1 Convenciones físicas

- **Identificadores:** `UUID` (`@id @default(uuid())`) en todas las entidades para evitar enumeración secuencial trivial y facilitar sembradores deterministas en pruebas.
- **Marcas temporales:** `created_at` (`timestamptz`, `@default(now())`) y `updated_at` (`timestamptz`, `@updatedAt`) en tablas mutables; `Movimiento` solo usa `created_at` (append-only).
- **Nombres físicos:** tablas y columnas en `snake_case` en PostgreSQL mediante `@@map` / `@map`; modelos Prisma en `PascalCase`.
- **Enums de PostgreSQL:** se usan enums nativos para conjuntos cerrados (`RolUsuario`, `EstadoEquipo`, `EstadoSolicitud`, `EstadoPrestamo`, `EstadoDevolucionEquipo`, `SeveridadIncidencia`, `TipoParametro`, `EntidadMovimiento`).

### 3.2 Tablas, columnas y restricciones

| Tabla (`@@map`) | Columnas clave y tipo | Restricciones e invariantes en BD |
|---|---|---|
| `usuarios` | `id` (UUID PK), `nombre` (varchar 120), `email` (varchar 160), `password_hash` (text), `rol` (`RolUsuario`), `activo` (boolean default true), `created_at`, `updated_at` | `UNIQUE(email)` (normalizado en minúsculas); `CHECK (char_length(trim(nombre)) > 0)` |
| `sesiones` | `id` (varchar 128 PK — hash/id opaco), `usuario_id` (UUID FK → `usuarios.id`), `csrf_token` (varchar 128), `creado_en` (`timestamptz`), `ultima_actividad` (`timestamptz`), `expira_en` (`timestamptz`) | `INDEX(usuario_id)`, `INDEX(expira_en)`; `ON DELETE CASCADE` al borrar usuario (en operación se desactiva con `activo=false`, no se borra) |
| `grupos` | `id` (UUID PK), `nombre` (varchar 80), `docente_id` (UUID FK → `usuarios.id`), `activo` (boolean default true), `created_at`, `updated_at` | `UNIQUE(nombre)`, `INDEX(docente_id)`; el dominio valida que `docente_id` tenga rol `DOCENTE` |
| `matriculas` | `grupo_id` (UUID FK → `grupos.id`), `alumno_id` (UUID FK → `usuarios.id`), `created_at` | `PK(grupo_id, alumno_id)`, `INDEX(alumno_id)`; el dominio valida que `alumno_id` tenga rol `ALUMNO` |
| `categorias` | `id` (UUID PK), `nombre` (varchar 80), `descripcion` (text null), `activo` (boolean default true), `created_at`, `updated_at` | `UNIQUE(nombre)` |
| `equipos` | `id` (UUID PK), `codigo_inventario` (varchar 50), `nombre` (varchar 120), `descripcion` (text null), `categoria_id` (UUID FK → `categorias.id`), `estado` (`EstadoEquipo` default `DISPONIBLE`), `activo` (boolean default true), `motivo_baja` (text null), `created_at`, `updated_at` | `UNIQUE(codigo_inventario)`, `INDEX(categoria_id, estado)`; `CHECK ((estado = 'BAJA' AND activo = false) OR (estado <> 'BAJA' AND activo = true))` |
| `solicitudes` | `id` (UUID PK), `alumno_id` (UUID FK → `usuarios.id`), `grupo_id` (UUID FK → `grupos.id`), `docente_id` (UUID FK → `usuarios.id`), `estado` (`EstadoSolicitud` default `PENDIENTE`), `motivo` (text), `fecha_solicitud` (`timestamptz`), `fecha_devolucion_prevista` (`timestamptz`), `observacion_decision` (text null), `decidido_en` (`timestamptz` null), `created_at`, `updated_at` | `INDEX(alumno_id, estado)`, `INDEX(docente_id, estado)`, `INDEX(estado, fecha_solicitud)`; `CHECK (alumno_id <> docente_id)` (**RN-03**); `CHECK (fecha_devolucion_prevista > fecha_solicitud)` (**RN-08**) |
| `solicitud_detalles` | `solicitud_id` (UUID FK → `solicitudes.id`), `equipo_id` (UUID FK → `equipos.id`) | `PK(solicitud_id, equipo_id)` (**RN-09**: impide equipos repetidos en la misma solicitud a nivel de BD) |
| `prestamos` | `id` (UUID PK), `solicitud_id` (UUID FK → `solicitudes.id`), `encargado_entrega_id` (UUID FK → `usuarios.id`), `encargado_devolucion_id` (UUID FK → `usuarios.id` null), `fecha_entrega` (`timestamptz`), `fecha_devolucion_real` (`timestamptz` null), `estado` (`EstadoPrestamo` default `ACTIVO`), `atrasado` (boolean default false), `observacion_devolucion` (text null), `created_at`, `updated_at` | `UNIQUE(solicitud_id)` (**RN-16**: una solicitud solo tiene un préstamo); `INDEX(estado)` |
| `prestamo_detalles` | `prestamo_id` (UUID FK → `prestamos.id`), `equipo_id` (UUID FK → `equipos.id`), `estado_devolucion` (`EstadoDevolucionEquipo` null: `CONFORME` \| `DANADO`), `observacion` (text null), `activo` (boolean default true) | `PK(prestamo_id, equipo_id)`; **índice parcial único en migración SQL:** `CREATE UNIQUE INDEX uq_equipo_prestamo_activo ON prestamo_detalles(equipo_id) WHERE activo = true;` (**RN-16**: impide que un equipo participe en dos préstamos activos simultáneos) |
| `movimientos` | `id` (UUID PK), `entidad` (`EntidadMovimiento`: `SOLICITUD` \| `EQUIPO` \| `PRESTAMO` \| `PARAMETRO`), `entidad_id` (UUID o varchar para clave), `estado_anterior` (varchar 60 null), `estado_nuevo` (varchar 60), `usuario_id` (UUID FK → `usuarios.id` null para sistema), `es_sistema` (boolean default false), `fecha` (`timestamptz`), `observacion` (text null), `movimiento_anterior_id` (UUID FK → `movimientos.id` null) | `INDEX(entidad, entidad_id, fecha)`, `INDEX(usuario_id, fecha)`; **sin `updated_at`**. Usuario de aplicación en PostgreSQL **sin permisos `UPDATE` ni `DELETE`** sobre `movimientos` (**RN-15**) |
| `incidencias` | `id` (UUID PK), `equipo_id` (UUID FK → `equipos.id`), `prestamo_id` (UUID FK → `prestamos.id` null), `reportado_por_id` (UUID FK → `usuarios.id`), `validada_por_id` (UUID FK → `usuarios.id` null), `descripcion` (text), `severidad` (`SeveridadIncidencia`: `BAJA` \| `MEDIA` \| `ALTA`), `validada` (boolean default false), `observacion_validacion` (text null), `fecha` (`timestamptz`), `created_at`, `updated_at` | `INDEX(equipo_id, validada)`, `INDEX(reportado_por_id)` |
| `parametros` | `clave` (varchar 60 PK), `valor` (varchar 120), `tipo` (`TipoParametro`: `INT` \| `BOOLEAN` \| `STRING`), `descripcion` (text), `actualizado_por_id` (UUID FK → `usuarios.id`), `actualizado_en` (`timestamptz`) | Valores iniciales sembrados obligatorios: `MAX_EQUIPOS_POR_SOLICITUD=3`, `MAX_SOLICITUDES_ACTIVAS_ALUMNO=2`, `HORAS_HABILES_CADUCIDAD=48`, `DIAS_HABILES_LUN_VIE=true` |

### 3.3 Transacciones críticas y permisos de base de datos

1. **Dos roles de conexión PostgreSQL:**
   - `labcontrol_migrator`: ejecuta `prisma migrate` (DDL).
   - `labcontrol_app`: usado por Express en tiempo de ejecución; tiene `SELECT, INSERT, UPDATE` en tablas operativas, **`SELECT, INSERT` solamente** en `movimientos` (revocados `UPDATE` y `DELETE` para blindar **RN-15**) y `DELETE` permitido solo en `sesiones` para expiración/cierre.
2. **Transacciones interactivas obligatorias (`prisma.$transaction`):**
   - **Entrega (`T-08`):** lee solicitud (`AUTORIZADA`), revalida cada equipo con actualización condicionada `WHERE id = $1 AND estado = 'DISPONIBLE'`, crea `prestamo` y `prestamo_detalles` (protegido además por `uq_equipo_prestamo_activo`), actualiza solicitud a `EN_PRESTAMO` y escribe movimientos en `movimientos`. Si falla un equipo o gana otra sesión, revierte todo y devuelve **409**.
   - **Devolución (`T-09`):** valida devolución total (**RN-18**), calcula atraso respecto a `fecha_devolucion_prevista` (**RN-19**), marca `prestamo_detalles.activo = false` y su resultado (`CONFORME`/`DANADO`), pasa cada equipo a `DISPONIBLE` o `EN_REVISION`, pasa la solicitud a `DEVUELTA` o `DEVUELTA_CON_DANO` y escribe movimientos en `movimientos`.

---

## 4. Catálogo de endpoints y contrato de errores

### 4.1 Convenciones de API y seguridad

- **Prefijo:** `/api` (mismo origen en producción y mediante proxy Vite `/api → http://localhost:PORT` en desarrollo).
- **Autenticación:** cookie `labcontrol_sid` (`HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` en producción).
- **CSRF:** al autenticar o en `GET /api/auth/me`, el backend entrega un `csrfToken` ligado a la sesión; todo método mutador (`POST`, `PUT`, `PATCH`, `DELETE` bajo `/api`, excepto `POST /api/auth/login`) exige cabecera `X-CSRF-Token`.
- **Formato estándar de respuesta de error:**
  ```json
  {
    "error": {
      "code": "CONFLICT_ACTIVE_REQUEST_LIMIT",
      "message": "Has alcanzado el máximo de 2 solicitudes activas permitidas.",
      "requestId": "req-9f2a...",
      "details": []
    }
  }
  ```
- **Códigos HTTP fijos (D-11 y §9.3 de `PROPUESTA_STACK.md`):**
  - `400`: error de forma / esquema Zod en entrada (`VALIDATION_FORMAT_ERROR`).
  - `401`: sin sesión, sesión expirada (8 h o 30 min inactividad), usuario desactivado o credenciales inválidas (`UNAUTHORIZED` / `USER_INACTIVE` / `SESSION_EXPIRED`).
  - `403`: rol sin operación en matriz, registro existente fuera de alcance (`own`/`grupo`), autoautorización, CSRF inválido (`FORBIDDEN` / `CSRF_INVALID`).
  - `404`: recurso o ruta inexistente (`NOT_FOUND`).
  - `409`: conflicto de estado, límite (`RN-17`), duplicidad (`codigo_inventario`, `email`), préstamo activo (`RN-06`), concurrencia (`RN-16`) (`CONFLICT_*`).
  - `422`: datos sintácticamente válidos pero inválidos para regla de negocio (fecha pasada `RN-08`, equipo repetido `RN-09`, falta observación obligatoria, parámetro fuera de rango) (`BUSINESS_RULE_VIOLATION`).

### 4.2 Endpoints por módulo

| Módulo | Método y ruta | Roles permitidos (alcance) | Descripción y códigos esperados |
|---|---|---|---|
| **Salud** | `GET /api/health` | Público | Verifica proceso y consulta `SELECT 1` en PostgreSQL (`200` / `503`) |
| **Auth** | `POST /api/auth/login` | Público (rate-limited) | Valida email/password (`argon2id`), verifica `activo=true`, regenera sesión (`200` / `400` / `401`) |
| **Auth** | `POST /api/auth/logout` | Autenticado | Destruye sesión y limpia cookie (`200` / `401` / `403` CSRF) |
| **Auth** | `GET /api/auth/me` | Autenticado | Devuelve usuario actual, rol, permisos visibles y `csrfToken` (`200` / `401`) |
| **Auth** | `PATCH /api/auth/password` | Todos (propia, `RF-03`) | Cambia contraseña propia validando contraseña actual (`200` / `400` / `401` / `422`) |
| **Users** | `GET /api/users` | `ADMIN` | Lista usuarios con filtro por rol/activo/texto (`200` / `401` / `403`) |
| **Users** | `POST /api/users` | `ADMIN` | Crea usuario con rol y contraseña temporal (`201` / `400` / `403` / `409` email) |
| **Users** | `PATCH /api/users/:id` | `ADMIN` | Edita nombre, rol o estado `activo` (`RN-14`) (`200` / `403` / `404` / `409`) |
| **Users** | `GET /api/groups` | `ADMIN`, `DOCENTE` (`grupo`) | Lista grupos con docente y conteo de alumnos (`200` / `403`) |
| **Users** | `POST /api/groups` | `ADMIN` | Crea grupo y asigna docente (`G-01`) (`201` / `403` / `409` / `422`) |
| **Users** | `PUT /api/groups/:id/students` | `ADMIN` | Actualiza matrícula de alumnos del grupo (`P-04`) (`200` / `403` / `404` / `422`) |
| **Inventory** | `GET /api/categories` | Todos | Lista categorías activas (`200` / `401`) |
| **Inventory** | `POST /api/categories` | `ADMIN` | Crea categoría (`201` / `403` / `409`) |
| **Inventory** | `PATCH /api/categories/:id` | `ADMIN` | Edita categoría (`200` / `403` / `404` / `409`) |
| **Inventory** | `GET /api/equipment` | Todos | Consulta catálogo; filtro `onlyAvailable=true` excluye `BAJA`, `PRESTADO`, `EN_REVISION` (`RN-01`, `RN-11`) (`200`) |
| **Inventory** | `GET /api/equipment/:id` | Todos | Detalle de equipo (`200` / `404`) |
| **Inventory** | `POST /api/equipment` | `ADMIN` | Registra equipo en estado `DISPONIBLE` y movimiento inicial (`201` / `403` / `409`) |
| **Inventory** | `PATCH /api/equipment/:id` | `ADMIN` | Edita metadatos (no cambia libremente estado operativo) (`200` / `403` / `404` / `409`) |
| **Inventory** | `POST /api/equipment/:id/decommission` | `ADMIN` | Baja lógica administrativa con motivo; bloquea si `PRESTADO` (`RN-06` → `409`) (`200` / `403` / `404` / `409` / `422`) |
| **Parameters** | `GET /api/parameters` | `ADMIN` (y lectura pública interna de límites en `GET /api/parameters/limits` para UI alumno) | Lista parámetros configurables (`RN-13`) (`200` / `403`) |
| **Parameters** | `PATCH /api/parameters/:clave` | `ADMIN` | Actualiza valor validado y registra movimiento en historial (`RN-13`) (`200` / `403` / `404` / `422`) |
| **Requests** | `GET /api/requests` | Todos (`ALUMNO`: `own`; `DOCENTE`: `grupo`; `ENCARGADO`/`ADMIN`: global) | Lista solicitudes filtradas por alcance y estado (`200`) |
| **Requests** | `GET /api/requests/:id` | Todos (revalidando alcance) | Detalle de solicitud; ajena existente → `403`, inexistente → `404` (`D-11`) |
| **Requests** | `POST /api/requests` | `ALUMNO` | Crea solicitud `PENDIENTE`; valida `RN-01`, `RN-08`, `RN-09`, `RN-17` (`201` / `403` / `409` / `422`) |
| **Requests** | `POST /api/requests/:id/cancel` | `ALUMNO` (`own`) | Cancela solicitud `PENDIENTE` con observación (`RN-02`) (`200` / `403` / `404` / `409` / `422`) |
| **Requests** | `POST /api/requests/:id/authorize` | `DOCENTE` (`grupo`) | Autoriza solicitud `PENDIENTE` con observación (`RN-03`, `G-01`) (`200` / `403` / `404` / `409` / `422`) |
| **Requests** | `POST /api/requests/:id/reject` | `DOCENTE` (`grupo`) | Rechaza solicitud `PENDIENTE` con observación obligatoria (`RN-03`, `RN-07`) (`200` / `403` / `404` / `409` / `422`) |
| **Requests** | `POST /api/requests/:id/annul` | `DOCENTE` (`grupo`), `ADMIN` | Anula solicitud `AUTORIZADA` antes de entrega con motivo obligatorio (`RN-21`, `G-02`) (`200` / `403` / `404` / `409` / `422`) |
| **Requests** | `POST /api/requests/:id/reassign` | `ADMIN` | Reasigna solicitud `PENDIENTE` a otro docente (`G-01`) (`200` / `403` / `404` / `409` / `422`) |
| **Loans** | `GET /api/loans` | `ENCARGADO`, `ADMIN` (lectura) | Lista préstamos activos/históricos con indicador `atrasado` (`RN-19`) (`200` / `403`) |
| **Loans** | `POST /api/loans/deliver` | `ENCARGADO` | Entrega atómica de solicitud `AUTORIZADA` (`RN-01`, `RN-04`, `RN-16`) (`201` / `403` / `404` / `409`) |
| **Loans** | `POST /api/loans/:id/return` | `ENCARGADO` | Devolución total por solicitud (`CONFORME` / `DANADO` por equipo, atraso, observación obligatoria en daño o atraso) (`200` / `403` / `404` / `409` / `422`) |
| **Loans** | `POST /api/equipment/:id/review` | `ENCARGADO`, `ADMIN` | Resuelve equipo `EN_REVISION` → `DISPONIBLE` o `BAJA` con observación (`RN-12`, `G-07`) (`200` / `403` / `404` / `409` / `422`) |
| **Incidents** | `GET /api/incidents` | Todos (`ALUMNO`: propias; resto según alcance) | Lista incidencias (`200`) |
| **Incidents** | `POST /api/incidents` | Todos (`RN-20`) | Reporta incidencia sin cambiar estado del equipo (`201` / `404` / `422`) |
| **Incidents** | `POST /api/incidents/:id/validate` | `ENCARGADO` | Valida/cierra incidencia con observación (`G-10`) (`200` / `403` / `404` / `409`) |
| **History** | `GET /api/history` | Todos (`own` / `grupo` / `global`) | Consulta historial inmutable filtrado por entidad, fechas y alcance (`RF-19`, `RN-15`) (`200`) |
| **History** | `POST /api/history/:id/correction` | `ADMIN` | Registra movimiento aclaratorio enlazado (`movimiento_anterior_id`) sin alterar el original (`RN-15`) (`201` / `403` / `404` / `422`) |
| **Reports** | `GET /api/reports/summary` | `ENCARGADO`, `ADMIN` | Reporte consolidado filtrable por rango de fechas, estado, categoría y responsable (`RF-20`) (`200` / `403`) |

---

## 5. Diseño funcional de pantallas mínimas y guardas por rol

Todas las rutas privadas envuelven el contenido en `<ProtectedRoute allowedRoles={[...]} />`, que redirige a `/login` si no hay sesión y a `/sin-permiso` si el rol no corresponde. Ninguna acción destructiva (cancelar, anular, rechazar, baja lógica, devolución con daño, desactivar usuario) se ejecuta sin diálogo de confirmación explícito (`RNF-06`).

| Ruta | Roles | Componentes y capacidades clave | Estados obligatorios |
|---|---|---|---|
| `/login` | Pública | Formulario email/contraseña (Zod), redirección al inicio del rol; muestra mensaje claro en 401 sin detalles internos | Carga, error de credenciales, bloqueo por rate limit |
| `/catalogo` | Todos | Buscador por texto, filtro por categoría y estado, insignia visual de estado (`DISPONIBLE`, `PRESTADO`, `EN_REVISION`), botón "Reportar incidencia" (`RF-18`) y selección para alumno | Carga, vacío, error |
| `/solicitudes` | `ALUMNO` | Lista de solicitudes propias con estado vigente, detalle por solicitud, botón "Cancelar" solo en `PENDIENTE` (`RN-02`) con confirmación | Carga, vacío, error, 409/422 |
| `/solicitudes/nueva` | `ALUMNO` | Selector de 1 a `MAX_EQUIPOS_POR_SOLICITUD` equipos `DISPONIBLE` (sin duplicados), motivo, fecha devolución futura; muestra cupo activo (`RN-17`) | Validación por campo (422), conflicto de cupo (409) |
| `/docente/bandeja` | `DOCENTE` | Solicitudes `PENDIENTE` de sus grupos ordenadas por antigüedad con indicador de vencimiento próximo (`RN-10`); acciones Autorizar / Rechazar (observación obligatoria) y Anular sobre `AUTORIZADA` (`RN-21`) | Carga, vacío, confirmación, 403/409 |
| `/prestamos` | `ENCARGADO` | Pestañas: (1) Solicitudes `AUTORIZADA` listas para entrega, (2) Préstamos `EN_PRESTAMO` con marca "Atrasado" (`RN-19`) y formulario de devolución total equipo por equipo (`CONFORME`/`DANADO`), (3) Equipos `EN_REVISION` y validación de incidencias (`G-07`, `G-10`) | Carga, vacío, confirmación de daño/baja, 409 doble entrega |
| `/admin` | `ADMIN` | Pestañas: (1) Usuarios y activación/desactivación (`RF-02`, `RN-14`), (2) Grupos y matrícula alumno-docente (`G-01`, `P-04`), (3) Categorías, equipos y baja lógica (`RN-06`), (4) Reasignación y anulación de solicitudes (`G-01`, `RN-21`), (5) Parámetros del sistema (`RN-13`), (6) Revisión de `EN_REVISION` (`G-07`) | Confirmación en baja/desactivación/anulación, 409/422 |
| `/historial` | Todos (según alcance) | Tabla de movimientos inmutables filtrable por fecha, entidad y estado; para `ENCARGADO`/`ADMIN` incluye pestaña de Reporte consolidado (`RF-20`) y para `ADMIN` acción de movimiento aclaratorio (`RN-15`) | Carga, vacío, error |
| `/sin-permiso`, `/no-encontrado` | Autenticado / Pública | Pantallas claras en español para 403 y 404 con retorno seguro según rol | — |

---

## 6. Matriz de cobertura de pruebas (`RN-01`…`RN-21` y 28 operaciones)

Para cumplir **RNF-08** y **RNF-01**, ninguna tarea de dominio se da por terminada sin sus casos automatizados trazables:

| Regla / Criterio | Nivel de prueba | Caso verificable mínimo | Tarea donde se prueba |
|---|---|---|---|
| **RN-01** | Dominio + API | Intento de solicitar o entregar equipo en `PRESTADO`, `EN_REVISION` o `BAJA` → `409`/`422` | `T-06`, `T-08` |
| **RN-02** | API permisos | Alumno B consulta o cancela solicitud de A → `403` (si existe) / `404` (si no); alumno cancela `AUTORIZADA` → `403` | `T-06`, `T-10` |
| **RN-03** | API + BD | Docente de otro grupo autoriza → `403`; admin autoriza → `403`; autoautorización bloqueada por dominio y `CHECK` | `T-07`, `T-10` |
| **RN-04** | API permisos | Alumno, docente o admin intentan entregar o devolver → `403` | `T-08`, `T-09` |
| **RN-05** | Dominio + API | Devolución con daño deja equipo en `EN_REVISION` y nueva entrega se rechaza con `409` | `T-09` |
| **RN-06** | API + BD | Baja lógica de equipo `PRESTADO` → `409`; equipo conserva historial | `T-04` |
| **RN-07** | Integración | 100 % de transiciones crean `Movimiento`; fallo forzado en historial revierte transacción completa | `T-04`…`T-10` |
| **RN-08** | Dominio + API | 4 equipos, sin fecha o fecha pasada → `422`; al cambiar parámetro a 2, rechaza 3 sin cambiar código | `T-05`, `T-06` |
| **RN-09** | Dominio + API + BD | Equipo repetido en una solicitud → `422` y restricción `PK(solicitud_id, equipo_id)` | `T-02`, `T-06` |
| **RN-10** | Dominio + Job | Con reloj falso >48 h hábiles (lun-vie), `PENDIENTE` pasa a `VENCIDA` una sola vez (idempotente) | `T-07` |
| **RN-11** | API | Equipo `BAJA` no aparece en `onlyAvailable=true`, falla al solicitarse y conserva historial | `T-04`, `T-06` |
| **RN-12** | Dominio + API | `EN_REVISION` → `PRESTADO` rechazado (`409`); solo encargado/admin pasan a `DISPONIBLE` o `BAJA` con observación | `T-09` |
| **RN-13** | API | Solo `ADMIN` edita parámetros (`403` otros); cada cambio escribe movimiento con valor anterior y nuevo | `T-05`, `T-10` |
| **RN-14** | API seguridad | Usuario desactivado no inicia sesión y sesión abierta recibe `401` en su siguiente petición; historial intacto | `T-03` |
| **RN-15** | API + BD | Sin rutas PUT/PATCH/DELETE de historial; rol `labcontrol_app` falla si intenta `UPDATE`/`DELETE` en `movimientos`; corrección crea movimiento enlazado | `T-02`, `T-10` |
| **RN-16** | Concurrencia API + BD | Dos peticiones simultáneas de entrega sobre el mismo equipo: una `201`, la otra `409`; `uq_equipo_prestamo_activo` protege BD | `T-08`, `T-17` |
| **RN-17** | Dominio + API | Alumno con 2 activas intenta crear tercera → `409`; al cerrar una recupera cupo; configurable | `T-06` |
| **RN-18** | Dominio + API | Devolución sin todos los equipos del préstamo → `400`/`422` | `T-09` |
| **RN-19** | Dominio + API | Préstamo vencido muestra `atrasado=true`, no bloquea alumno y exige observación al devolver | `T-09` |
| **RN-20** | API | Cualquier rol reporta incidencia sin cambiar estado; encargado la valida | `T-09` |
| **RN-21** | API permisos | Docente asignado o admin anulan `AUTORIZADA` con motivo (`CANCELADA`, equipo `DISPONIBLE`); alumno/encargado → `403`; en `EN_PRESTAMO` → `409` | `T-07` |
| **Matriz 28 ops** | Integración | Suite dedicada que ejecuta cada una de las 28 operaciones de `matriz_actores.md` §5 por los 4 roles (`401/403/404/200`) | `T-10`, `T-17` |

---

## 7. Plan de tareas detalladas (Sprints 6, 7 y 8)

> **Regla de ejecución:** se ejecutan **1 o máximo 2 tareas por sesión**. Cada tarea concluye con pruebas en verde, informe en `docs/informes/INFORME_T-XX.md`, commit descriptivo y autorización explícita antes de continuar.

### Fase A — Sprint 6: Backend modular (módulos 1 a 6)

#### `T-01` · Configuración del proyecto, verificación de PostgreSQL y base transversal
- **Descripción:** Inicializar espacios de trabajo de npm (`backend`, `frontend`, `shared/contracts`), configurar TypeScript estricto, ESLint/reglas de límites, validación de entorno con Zod (`shared/config`), logger estructurado `pino` con `requestId` (`shared/logging`), errores tipados (`shared/errors`), servidor Express mínimo con `GET /api/health` y **verificar/instalar PostgreSQL** (vía instalador nativo en Windows o Docker Compose opcional solo para BD si Docker Desktop está operativo).
- **Dependencias:** Sprint 5 aprobado.
- **Archivos a crear o modificar:**
  - `package.json`, `tsconfig.base.json`, `.env.example` (nunca `.env`)
  - `docker-compose.yml` (opcional, solo servicio `postgres` con base dev y test)
  - `shared/contracts/package.json`, `shared/contracts/src/errors.ts`, `shared/contracts/src/roles.ts`
  - `backend/package.json`, `backend/tsconfig.json`, `backend/vitest.config.ts`
  - `backend/src/shared/config/env.ts`, `backend/src/shared/logging/logger.ts`, `backend/src/shared/errors/app-error.ts`
  - `backend/src/app/create-app.ts`, `backend/src/server/index.ts`
  - `backend/tests/integration/health.test.ts`
- **Resultado esperado:** El servidor arranca en local, valida variables de entorno al iniciar, conecta con PostgreSQL y responde `GET /api/health` con estado `ok` y versión.
- **Criterios de terminación:**
  - `.env` ignorado por Git (`git check-ignore -v .env`) y `.env.example` documentado sin secretos reales.
  - Arranque falla de forma clara si falta una variable obligatoria.
  - `GET /api/health` verificado en prueba automatizada y manual.
- **Pruebas:** Test de arranque de `env.ts` (variables faltantes/inválidas) y test Supertest de `GET /api/health` (`200` y `503` con BD caída).

#### `T-02` · Modelo de datos, migraciones reproducibles y sembradores
- **Descripción:** Traducir la §3 a `backend/prisma/schema.prisma`, generar la migración inicial incluyendo el SQL adicional para `uq_equipo_prestamo_activo` (**RN-16**), `CHECK` constraints, creación/permisos del usuario `labcontrol_app` (sin `UPDATE`/`DELETE` en `movimientos`, **RN-15**), capa `shared/database` (cliente Prisma + `UnitOfWork` transaccional) y sembradores idempotentes (`seed-demo` y `seed-test`).
- **Dependencias:** `T-01` (PostgreSQL verificado).
- **Archivos a crear o modificar:**
  - `backend/prisma/schema.prisma`
  - `backend/prisma/migrations/0001_init/migration.sql`
  - `backend/prisma/seed-demo.ts`, `backend/prisma/seed-test.ts`
  - `backend/src/shared/database/prisma.ts`, `backend/src/shared/database/unit-of-work.ts`
  - `backend/tests/integration/db-constraints.test.ts`
- **Resultado esperado:** Migraciones corren desde cero tanto en BD de desarrollo como en BD de pruebas; las restricciones físicas bloquean duplicados, autoasignación y doble préstamo activo.
- **Criterios de terminación:**
  - `prisma migrate reset` / `deploy` reproducible desde cero en BD limpia.
  - Restricción `uq_equipo_prestamo_activo` y permisos append-only en `movimientos` comprobados contra PostgreSQL real.
  - Sembrador de demo ejecutable dos veces sin duplicar registros.
- **Pruebas:** Test de integración contra PostgreSQL verificando `CHECK (alumno_id <> docente_id)`, `PK` en `solicitud_detalles`, `uq_equipo_prestamo_activo` y rechazo de `UPDATE/DELETE` en `movimientos` por `labcontrol_app`.

#### `T-03` · Autenticación, sesiones (`HttpOnly` + CSRF), usuarios, grupos y política de autorización
- **Descripción:** Implementar `modules/auth`, `modules/users` y la política única `shared/authorization` (nivel rol + nivel alcance `own`/`grupo`/`global`). Incluye login/logout con `argon2id` (respaldo `bcrypt` 12 si aplica en Windows), cookie `HttpOnly` con expiración absoluta (8 h) e inactividad (30 min, **RNF-03**), validación de `activo` en cada petición (**RN-14**), protección CSRF, rate limiting en login, cambio de contraseña propia (`RF-03`), CRUD de usuarios (`RF-02`) y gestión de grupos/matrícula (`G-01`, `P-04`).
- **Dependencias:** `T-02`.
- **Archivos a crear o modificar:**
  - `shared/contracts/src/auth.ts`, `shared/contracts/src/users.ts`
  - `backend/src/shared/authorization/policy.ts`, `backend/src/shared/authorization/matrix.ts`
  - `backend/src/modules/auth/{domain,application,infrastructure,routes}/*`
  - `backend/src/modules/users/{domain,application,infrastructure,routes}/*`
  - `backend/tests/unit/auth-policy.test.ts`, `backend/tests/integration/auth-users.test.ts`
- **Resultado esperado:** Login funcional con cookie `HttpOnly`, protección CSRF operativa, usuario desactivado rechazado con `401` en la siguiente petición y administración de usuarios/grupos restringida a `ADMIN` (`403` a otros roles).
- **Criterios de terminación:**
  - Expiración absoluta (8 h), inactividad (30 min) y desactivación inmediata verificadas con reloj inyectado.
  - Matriz de autorización deniega por defecto cualquier operación no declarada.
  - Contraseñas nunca aparecen en respuestas ni en logs.
- **Pruebas:** Unitarias de política (rol + alcance + denegación por defecto) e integración Supertest (login válido/inválido, CSRF faltante → `403`, sesión expirada → `401`, usuario desactivado → `401`, alumno en `/api/users` → `403`, creación de grupo/matrícula).

#### `T-04` · Módulo de inventario y puerto base de historial
- **Descripción:** Implementar `modules/inventory` (categorías `RF-04`, alta y edición de equipos `RF-05`, baja lógica administrativa `RF-07` con motivo obligatorio y bloqueo `409` si está `PRESTADO` por **RN-06**) y el puerto transaccional interno `modules/history` (`recordMovement`) para que todo alta, edición relevante o baja de equipo escriba su movimiento en la misma transacción (**RN-07**).
- **Dependencias:** `T-03`.
- **Archivos a crear o modificar:**
  - `shared/contracts/src/inventory.ts`
  - `backend/src/modules/history/application/record-movement.port.ts`, `backend/src/modules/history/infrastructure/prisma-movement.repository.ts`
  - `backend/src/modules/inventory/{domain,application,infrastructure,routes}/*`
  - `backend/tests/unit/inventory-domain.test.ts`, `backend/tests/integration/inventory.test.ts`
- **Resultado esperado:** Categorías y equipos gestionables por `ADMIN`; baja lógica conserva el historial, excluye al equipo de futuros préstamos (**RN-11**) y falla si tiene préstamo activo (**RN-06**).
- **Criterios de terminación:**
  - Código de inventario duplicado responde `409`.
  - Baja lógica exige motivo (`422` si falta) y falla con `409` si estado es `PRESTADO`.
  - Cada alta o baja crea registro en `movimientos` dentro de la misma transacción.
- **Pruebas:** Unitarias de invariantes de inventario e integración Supertest (CRUD `ADMIN`, `403` para no-admin, `409` código duplicado, `409` baja de equipo `PRESTADO`, verificación de fila en `movimientos`).

#### `T-05` · Consulta de disponibilidad y módulo de parámetros configurables
- **Descripción:** Implementar consulta de catálogo y disponibilidad (`RF-06`, filtros por categoría, estado, texto y `onlyAvailable=true` que solo devuelve `DISPONIBLE` excluyendo `BAJA` por **RN-11**) e implementar `modules/parameters` (`RN-13`, `RNF-08`: lectura, actualización validada por `ADMIN` y auditoría automática en `movimientos` con valor anterior y nuevo).
- **Dependencias:** `T-04`.
- **Archivos a crear o modificar:**
  - `shared/contracts/src/parameters.ts`
  - `backend/src/modules/inventory/application/list-equipment.usecase.ts` (ampliación de filtros)
  - `backend/src/modules/parameters/{domain,application,infrastructure,routes}/*`
  - `backend/tests/unit/parameters.test.ts`, `backend/tests/integration/catalog-parameters.test.ts`
- **Resultado esperado:** Todos los roles consultan disponibilidad sin exponer equipos en `BAJA` como solicitables; `ADMIN` modifica parámetros configurables dejando rastro en el historial.
- **Criterios de terminación:**
  - Solo `ADMIN` modifica parámetros (`403` a otros roles); valores fuera de rango responden `422`.
  - Cambio de parámetro registra `estado_anterior` y `estado_nuevo` en `movimientos`.
- **Pruebas:** Integración de filtros del catálogo (`onlyAvailable=true` excluye `PRESTADO`, `EN_REVISION`, `BAJA`) y actualización de parámetros con verificación en `movimientos`.

#### `T-06` · Solicitudes del alumno (creación, consulta propia y cancelación)
- **Descripción:** Implementar `modules/requests` para el ciclo del alumno (`RF-08`, `RF-09`, `RF-10`): crear solicitud `PENDIENTE` validando `DISPONIBLE` (**RN-01**), máximo de equipos configurable (**RN-08**), fecha de devolución obligatoria y futura (**RN-08**), sin equipos repetidos (**RN-09**), límite configurable de solicitudes activas (**RN-17**) y vinculación al docente del grupo del alumno; consultar solo propias (**RN-02**, detalle `403` ajena / `404` inexistente por **D-11**); cancelar propia solo en `PENDIENTE` con movimiento en historial.
- **Dependencias:** `T-05`.
- **Archivos a crear o modificar:**
  - `shared/contracts/src/requests.ts`
  - `backend/src/modules/requests/domain/*`
  - `backend/src/modules/requests/application/{create-request,list-requests,get-request,cancel-request}.usecase.ts`
  - `backend/src/modules/requests/infrastructure/*`, `backend/src/modules/requests/routes/*`
  - `backend/tests/unit/request-domain.test.ts`, `backend/tests/integration/requests-student.test.ts`
- **Resultado esperado:** El alumno crea, lista y cancela sus solicitudes respetando límites configurables y propiedad estricta.
- **Criterios de terminación:**
  - Cambiar `MAX_EQUIPOS_POR_SOLICITUD` o `MAX_SOLICITUDES_ACTIVAS_ALUMNO` vía `parameters` altera la validación sin tocar código (**RNF-08**).
  - Transacción atómica en creación/cancelación + `Movimiento`.
- **Pruebas:** Unitarias (`RN-08`, `RN-09`, `RN-17`) e integración Supertest (tercera solicitud → `409`, equipo repetido → `422`, fecha pasada → `422`, equipo no disponible → `409`/`422`, acceso de alumno B a solicitud de A → `403`, ID inexistente → `404`, cancelar `AUTORIZADA` → `403`).

#### `T-07` · Autorización docente, reasignación, anulación y caducidad automática
- **Descripción:** Completar `modules/requests` con bandeja del docente (`RF-11`), autorizar/rechazar (`RF-12`, solo docente del grupo, nunca autoautorización, observación obligatoria en rechazo por **RN-03** / **RN-07**), reasignar docente por `ADMIN` (`G-01`, no reinicia plazo por `P-01`), anulación de solicitud `AUTORIZADA` por docente asignado o `ADMIN` con motivo obligatorio (`RF-21`, **RN-21**, `G-02`), y job/servicio idempotente de caducidad de solicitudes `PENDIENTE` tras `HORAS_HABILES_CADUCIDAD` de lunes a viernes (`RF-13`, **RN-10**, `D-09`).
- **Dependencias:** `T-06`.
- **Archivos a crear o modificar:**
  - `backend/src/modules/requests/domain/business-hours.ts`
  - `backend/src/modules/requests/application/{authorize-request,reject-request,annul-request,reassign-request,expire-requests}.usecase.ts`
  - `backend/src/server/scheduler.ts`
  - `backend/tests/unit/business-hours.test.ts`, `backend/tests/integration/requests-teacher.test.ts`
- **Resultado esperado:** El docente autorizado decide sobre solicitudes de sus grupos; reasignación y anulación operan con trazabilidad; solicitudes sin respuesta caducan de forma idempotente.
- **Criterios de terminación:**
  - `ADMIN` recibe `403` al intentar autorizar o rechazar (**G-01**).
  - Docente de otro grupo recibe `403` en solicitud existente y `404` en inexistente.
  - El job de vencimiento ejecutado dos veces consecutivas solo transiciona una vez y crea un solo movimiento.
- **Pruebas:** Unitarias de cálculo de horas hábiles lun-vie y reloj falso (`RN-10`), e integración Supertest (`ADMIN` autoriza → `403`, docente otro grupo → `403`, anulación `AUTORIZADA` sin motivo → `422`, anulación en `EN_PRESTAMO` → `409`, vencimiento idempotente).

#### `T-08` · Entregas atómicas del encargado y control de concurrencia
- **Descripción:** Implementar `modules/loans` (parte 1: `RF-14`): entrega de una solicitud `AUTORIZADA` ejecutada exclusivamente por `ENCARGADO` (**RN-04**). Dentro de una sola transacción: revalida que todos los equipos sigan `DISPONIBLE` (**RN-01**), los actualiza de forma condicionada a `PRESTADO`, crea `Prestamo` y `PrestamoDetalle` (protegidos por **RN-16**), cambia solicitud a `EN_PRESTAMO` y escribe movimientos en `movimientos`.
- **Dependencias:** `T-07`.
- **Archivos a crear o modificar:**
  - `shared/contracts/src/loans.ts`
  - `backend/src/modules/loans/domain/*`
  - `backend/src/modules/loans/application/deliver-loan.usecase.ts`
  - `backend/src/modules/loans/infrastructure/*`, `backend/src/modules/loans/routes/*`
  - `backend/tests/integration/loans-delivery-concurrency.test.ts`
- **Resultado esperado:** Entrega atómica y resistente a condiciones de carrera; solo una de dos entregas concurrentes del mismo equipo tiene éxito.
- **Criterios de terminación:**
  - Dos peticiones concurrentes reales sobre el mismo equipo producen exactamente una `201` y una `409`.
  - Si falla la inserción de historial, se revierte toda la transacción (equipo permanece `DISPONIBLE` y solicitud `AUTORIZADA`).
- **Pruebas:** Integración Supertest de roles (`403` alumno/docente/admin), estado no `AUTORIZADA` (`409`), equipo `EN_REVISION`/`PRESTADO` (`409`), reversión forzada de historial y **prueba de concurrencia real** con `Promise.all` contra PostgreSQL.

#### `T-09` · Devoluciones totales, daños, revisión de equipos e incidencias
- **Descripción:** Completar `modules/loans` (parte 2) e implementar `modules/incidents`:
  - Devolución total por solicitud (`RF-15`, `RF-16`, **RN-18**): `ENCARGADO` registra por cada equipo `CONFORME` (→ `DISPONIBLE`) o `DANADO` (→ `EN_REVISION`, observación obligatoria, **RN-05**). Detecta atraso respecto a `fecha_devolucion_prevista` y exige observación en devolución tardía (**RN-19**). Actualiza `prestamo_detalles.activo = false`, solicitud a `DEVUELTA` o `DEVUELTA_CON_DANO` y escribe movimientos.
  - Revisión de equipo `EN_REVISION` (`RF-17`, **RN-12**, `G-07`): `ENCARGADO` o `ADMIN` pasan el equipo a `DISPONIBLE` o `BAJA` con observación obligatoria; bloqueado pasar directo a `PRESTADO`.
  - Incidencias (`RF-18`, **RN-20**, `G-10`): cualquier usuario autenticado reporta incidencia sin alterar estado; `ENCARGADO` la valida.
- **Dependencias:** `T-08`.
- **Archivos a crear o modificar:**
  - `shared/contracts/src/incidents.ts`
  - `backend/src/modules/loans/application/{return-loan,review-equipment,list-loans}.usecase.ts`
  - `backend/src/modules/incidents/{domain,application,infrastructure,routes}/*`
  - `backend/tests/unit/loan-return-domain.test.ts`, `backend/tests/integration/loans-return-incidents.test.ts`
- **Resultado esperado:** Ciclo completo de devolución, daño, revisión e incidencias operativo con atomicidad transaccional.
- **Criterios de terminación:**
  - Devolución parcial rechazada (**RN-18**).
  - Equipo devuelto dañado pasa a `EN_REVISION` y no puede entregarse en otro préstamo (**RN-05**).
  - Devolución tardía marca `atrasado=true` y exige observación (**RN-19**).
- **Pruebas:** Unitarias e integración Supertest cubriendo devolución conforme, devolución con daño, intento de devolución parcial, devolución tardía sin/con observación, revisión a `DISPONIBLE` y `BAJA`, e incidencias por distintos roles.

#### `T-10` · Consulta de historial inmutable, reportes básicos y verificación de matriz de 28 operaciones
- **Descripción:** Exponer endpoints de lectura del módulo `history` (`RF-19`, filtrado estricto por alcance `own` / `grupo` / `global`), acción de movimiento aclaratorio encadenado (`movimiento_anterior_id`, **RN-15**) y reporte básico consolidado (`RF-20` para `ENCARGADO`/`ADMIN`). Ejecutar una suite dedicada que valide **las 28 operaciones de `matriz_actores.md` §5** frente a los cuatro roles.
- **Dependencias:** `T-09`.
- **Archivos a crear o modificar:**
  - `shared/contracts/src/history.ts`
  - `backend/src/modules/history/application/{list-history,create-correction,summary-report}.usecase.ts`
  - `backend/src/modules/history/routes/history.routes.ts`
  - `backend/tests/integration/history-reports.test.ts`, `backend/tests/integration/permissions-matrix-28.test.ts`
- **Resultado esperado:** Backend 100 % completo y verificado contra la matriz completa de permisos y trazabilidad de historial.
- **Criterios de terminación:**
  - Ningún rol puede editar ni borrar registros de `movimientos` (**RN-15**).
  - El docente solo ve historial de sus grupos (`P-02`); el alumno solo el de sus solicitudes.
  - Suite de las 28 operaciones × 4 roles pasando sin fallos.
- **Pruebas:** Integración Supertest de historial por alcance, corrección enlazada, reporte consolidado (`403` para alumno/docente) y matriz completa de 28 operaciones.

---

### Fase B — Sprint 7: Frontend e integración

> **Estrategia de integración frontend-backend:** en desarrollo, Vite proxea `/api/*` al backend en el mismo origen (`localhost`) evitando fricciones de cookies y CORS; en producción, Express sirve los archivos estáticos de `frontend/dist` desde el mismo origen. El cliente HTTP centralizado (`frontend/src/shared/api/http-client.ts`) envía credenciales (`credentials: 'include'`), adjunta `X-CSRF-Token` en métodos mutadores, lee el `code` de error del contrato `shared/contracts` y traduce `401` (cierre local + redirección a `/login`), `403` (aviso de permiso), `404`, `409` y `422` (errores de campo).

#### `T-11` · Frontend base, router, layout, login y guardas por rol
- **Descripción:** Inicializar `frontend/` con Vite + React + TypeScript, React Router, cliente HTTP centralizado con CSRF, contexto de autenticación (`GET /api/auth/me`), layout principal con navegación condicionada al rol, pantalla `/login`, cambio de contraseña (`RF-03` opcional o incluido) y pantallas `/sin-permiso` y `/no-encontrado`.
- **Dependencias:** `T-10` (backend completo).
- **Archivos a crear o modificar:**
  - `frontend/package.json`, `frontend/tsconfig.json`, `frontend/vite.config.ts` (con proxy `/api`)
  - `frontend/src/app/{App,routes}.tsx`
  - `frontend/src/shared/api/http-client.ts`
  - `frontend/src/shared/auth/{AuthContext,ProtectedRoute}.tsx`
  - `frontend/src/shared/components/{Layout,ConfirmDialog,StatusBadge,AlertMessage}.tsx`
  - `frontend/src/features/auth/{LoginPage,ForbiddenPage,NotFoundPage}.tsx`
  - `frontend/tests/auth-guard.test.tsx`
- **Resultado esperado:** Aplicación React arranca, autentica contra la API real con cookie `HttpOnly`, redirige según rol y bloquea vistas no permitidas.
- **Criterios de terminación:**
  - Toda la UI en español (`RNF-06`).
  - Redirección automática a `/login` ante `401` y menú adaptado estrictamente al rol.
- **Pruebas:** React Testing Library sobre `LoginPage` y `ProtectedRoute` (sin sesión, rol inválido, sesión válida).

#### `T-12` · Catálogo con disponibilidad, solicitudes del alumno e incidencias
- **Descripción:** Construir `features/catalog` (`/catalogo` con filtros, estado vigente y modal de reporte de incidencia `RF-18`) y `features/requests` (`/solicitudes` con detalle y cancelación confirmada de `PENDIENTE`, más `/solicitudes/nueva` con React Hook Form + Zod compartiendo `shared/contracts` y mostrando cupo activo `RN-17` y máximo de equipos `RN-08`).
- **Dependencias:** `T-11`.
- **Archivos a crear o modificar:**
  - `frontend/src/features/catalog/{CatalogPage,EquipmentDetailModal,IncidentModal,catalog.api.ts}`
  - `frontend/src/features/requests/{MyRequestsPage,NewRequestPage,RequestDetailModal,requests.api.ts}`
  - `frontend/tests/requests-form.test.tsx`
- **Resultado esperado:** El alumno consulta equipos `DISPONIBLE`, crea solicitudes válidas, visualiza errores de negocio (`409`/`422`) y cancela solicitudes `PENDIENTE`.
- **Criterios de terminación:**
  - Equipos en `BAJA` o no disponibles no son seleccionables para nueva solicitud (**RN-01**, **RN-11**).
  - Cancelación solicita confirmación explícita (`RNF-06`).
- **Pruebas:** RTL sobre formulario de solicitud (equipo duplicado, fecha pasada, mensaje de conflicto `409`).

#### `T-13` · Bandeja del docente (autorizar, rechazar y anular)
- **Descripción:** Construir `features/teacher` (`/docente/bandeja`): listado de solicitudes de sus grupos ordenadas por antigüedad con indicador de vencimiento próximo (`RN-10`), detalle de equipos, acciones Autorizar, Rechazar (observación obligatoria) y Anular solicitud `AUTORIZADA` (motivo obligatorio, **RN-21**) con diálogo de confirmación.
- **Dependencias:** `T-11`.
- **Archivos a crear o modificar:**
  - `frontend/src/features/teacher/{TeacherInboxPage,DecisionDialog,teacher.api.ts}`
  - `frontend/tests/teacher-inbox.test.tsx`
- **Resultado esperado:** El docente gestiona las solicitudes de sus grupos con trazabilidad y validaciones claras.
- **Criterios de terminación:**
  - Rechazo y anulación exigen observación en el formulario antes de enviar.
  - Solicitudes `VENCIDA` o `EN_PRESTAMO` no ofrecen acciones inválidas.
- **Pruebas:** RTL validando obligación de observación en rechazo/anulación y renderizado de estados.

#### `T-14` · Panel del encargado (entregas, devoluciones, daños, revisión e incidencias)
- **Descripción:** Construir `features/loans` (`/prestamos`): pestañas para solicitudes `AUTORIZADA` listas para entrega (`RF-14`), préstamos activos con indicador `ATRASADO` (`RN-19`) y formulario de devolución total (`RF-15`/`RF-16`, selección conforme/dañado por equipo + observación obligatoria en daño o atraso), equipos `EN_REVISION` (`RF-17` → `DISPONIBLE` o `BAJA`) y validación de incidencias (`G-10`).
- **Dependencias:** `T-11`.
- **Archivos a crear o modificar:**
  - `frontend/src/features/loans/{LoansDeskPage,ReturnModal,ReviewModal,IncidentsTab,loans.api.ts}`
  - `frontend/tests/loans-desk.test.tsx`
- **Resultado esperado:** El encargado ejecuta entrega, devolución total, registro de daño y resolución de revisión desde la interfaz.
- **Criterios de terminación:**
  - Confirmación explícita al registrar devolución con daño o baja por revisión (`RNF-06`).
  - Errores `409` (doble entrega) se muestran con mensaje claro y recarga del estado real.
- **Pruebas:** RTL sobre `ReturnModal` (validación de observación al marcar dañado o préstamo atrasado).

#### `T-15` · Panel de administrador, historial por alcance y reportes básicos
- **Descripción:** Construir `features/admin` (`/admin`: usuarios/roles/activación, grupos/matrícula, categorías/equipos/baja lógica, reasignación y anulación de solicitudes, parámetros configurables y revisión de equipos) y `features/history` (`/historial`: vista por alcance según rol, filtro de auditoría, acción de movimiento aclaratorio para `ADMIN` y pestaña de reporte consolidado `RF-20` para `ENCARGADO`/`ADMIN`).
- **Dependencias:** `T-11`.
- **Archivos a crear o modificar:**
  - `frontend/src/features/admin/{AdminPage,UsersTab,GroupsTab,InventoryAdminTab,ParametersTab,RequestsAdminTab,admin.api.ts}`
  - `frontend/src/features/history/{HistoryPage,ReportsTab,history.api.ts}`
  - `frontend/tests/admin-history.test.tsx`
- **Resultado esperado:** Gestión completa de administración, parámetros, historial inmutable y reporte consolidado.
- **Criterios de terminación:**
  - Desactivación de usuario, baja lógica de equipo y anulación piden confirmación explícita (`RNF-06`).
  - Historial no presenta botones de edición ni borrado (**RN-15**).
- **Pruebas:** RTL sobre `ParametersTab` y `HistoryPage` (sin acciones de edición/borrado).

#### `T-16` · Integración final mismo-origen, endurecimiento HTTP y manejo de errores
- **Descripción:** Configurar servicio de estáticos de `frontend/dist` desde Express en modo producción (mismo origen), middleware `Helmet` con CSP compatible con Vite/React, configuración opcional controlada de CORS solo si se habilita origen explícito por variable de entorno, pruebas integrales de flujo de errores (`401/403/404/409/422/500`) en navegador contra backend real, y revisión de enlaces y mensajes en español en las pantallas mínimas.
- **Dependencias:** `T-12`, `T-13`, `T-14`, `T-15`.
- **Archivos a crear o modificar:**
  - `backend/src/app/create-app.ts` (estáticos en prod, `helmet`, CSP, CORS opcional estricto)
  - `frontend/src/shared/api/http-client.ts` (ajustes finales de traducción de errores y CSRF)
  - `backend/tests/integration/static-security-headers.test.ts`
- **Resultado esperado:** Sistema completo compilado (`build`) y servido desde un único servidor Node/Express + PostgreSQL sin errores de cookies, CSRF ni CSP en Chrome/Edge (`RNF-10`).
- **Criterios de terminación:**
  - `npm run build` exitoso en `shared`, `backend` y `frontend`.
  - Flujo autenticado funcional tanto en modo dev (Vite proxy) como en modo prod (Express sirviendo `dist`).
- **Pruebas:** Test de cabeceras de seguridad y prueba manual verificada en Chrome/Edge en Windows 11.

---

### Fase C — Sprint 8: Pruebas integrales, operación y puesta en marcha

#### `T-17` · Suite E2E Playwright, colección Postman/Bruno, rendimiento básico y reporte de pruebas
- **Descripción:** Implementar la prueba E2E en `e2e/` con Playwright recorriendo el flujo crítico completo (`solicitar → autorizar → entregar → devolver conforme → devolver dañado → revisar → historial`), exportar/versionar la colección Postman o Bruno con casos positivos y negativos (`401/403/404/409/422`), verificar carga básica `RNF-04` (500 equipos, 1 000 solicitudes, 5 000 movimientos con p95 < 1,5 s) y ejecutar toda la suite reportando resultados y cualquier fallo encontrado **sin corregir sin aprobación** (`PLAN_PROYECTO.md` §5.10).
- **Dependencias:** `T-16`.
- **Archivos a crear o modificar:**
  - `e2e/playwright.config.ts`, `e2e/tests/critical-flow.spec.ts`
  - `docs/evidencias/postman/labcontrol.collection.json` (o carpeta Bruno)
  - `scripts/seed-perf.ts`, `docs/informes/INFORME_T-17.md`
- **Resultado esperado:** Evidencia completa de pruebas automatizadas, manuales, permisos, reglas `RN-01`…`RN-21` y rendimiento del piloto.
- **Criterios de terminación:**
  - 100 % de las reglas `RN-01`…`RN-21` mapeadas a pruebas ejecutadas en verde.
  - p95 < 1,5 s comprobado con volumen `RNF-04` y 0 errores críticos abiertos.
- **Pruebas:** Ejecución completa `vitest` + `playwright` + colección Postman/Bruno + medición `RNF-04`.

#### `T-18` · Scripts de respaldo/restauración, `README.md` final y ensayo de aceptación
- **Descripción:** Crear scripts de respaldo y restauración (`scripts/backup-db.ps1`, `scripts/restore-db.ps1`), probar una restauración completa cronometrada verificando **RNF-11** (≤ 2 h) y **RNF-07** (servicio ≤ 30 min), redactar el `README.md` final (requisitos, instalación en ≤ 30 min por **RNF-09**, variables de entorno sin secretos reales, migraciones, sembrado, ejecución, pruebas y usuarios de prueba por rol), completar los checklists finales de `PLAN_PROYECTO.md` §10 y preparar la demostración.
- **Dependencias:** `T-17` (y aprobación de correcciones si hubo fallos en `T-17`).
- **Archivos a crear o modificar:**
  - `scripts/backup-db.ps1`, `scripts/restore-db.ps1`
  - `README.md` (versión final)
  - `docs/informes/INFORME_T-18.md`, `docs/BITACORA.md`
- **Resultado esperado:** Sistema listo para entregar, instalar desde cero en otra máquina en ≤ 30 min y demostrar ante el profesor.
- **Criterios de terminación:**
  - Restauración de respaldo probada con datos íntegros y movimientos intactos.
  - Instalación limpia verificada siguiendo exclusivamente el `README.md` (`RNF-09`).
  - Los 10 ítems del checklist de entrega (`PLAN_PROYECTO.md` §10) completos.
- **Pruebas:** Prueba de instalación limpia (≤ 30 min) y prueba de respaldo/restauración completa.

---

## 8. Checklist de revisión del Sprint 5

| # | Pregunta de control (`PLAN_PROYECTO.md` §5.7) | Verificación |
|---|---|---|
| 1 | ¿Corresponde a la arquitectura aprobada (D-01)? | Sí: respeta los 8 módulos de dominio, capas internas (`routes → application → domain ← infrastructure`), un despliegue y una base relacional. |
| 2 | ¿Corresponde al stack aprobado (D-02…D-07, D-12…D-15)? | Sí: Express + TS, PostgreSQL, Prisma, React + Vite + TS, Zod, sesiones `HttpOnly` + CSRF, `argon2id`, Vitest + Supertest + RTL + Playwright. |
| 3 | ¿Hay tareas innecesarias o fuera de alcance? | No: excluye correo, QR, app móvil, gráficos avanzados y Kubernetes; marca `RF-03` y `RF-20` como recortables si falta tiempo. |
| 4 | ¿Son tareas pequeñas, ordenadas y verificables? | Sí: 18 tareas (`T-01`…`T-18`) en orden configuración → BD → auth/usuarios → inventario/parámetros → solicitudes/autorización → entregas/devoluciones/daños → historial → frontend → integración → pruebas/operación. |
| 5 | ¿Incluye estrategia de integración frontend-backend y pruebas? | Sí: §4, §5, §6 y `T-11`…`T-18` cubren contrato Zod compartido, mismo origen/CSRF, 28 operaciones y `RN-01`…`RN-21`. |
| 6 | ¿Queda claro que aún no se escribe código? | Sí: el Sprint 5 cierra la etapa documental; la ejecución de `T-01` inicia en el Sprint 6 tras aprobación del equipo/profesor. |
