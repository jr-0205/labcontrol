# LabControl

Aplicación web para administrar el inventario de los laboratorios y controlar el préstamo
de equipos (laptops, proyectores, cables, herramientas).

**Repositorio:** <https://github.com/jr-0205/labcontrol>
**Estado:** Sprints 0–5 completados y Sprint 6 en curso (`T-01` y `T-02` hechos) — siguiente: `T-03`.

> Este README se reescribirá en el Sprint 8 con la instalación definitiva, variables de
> entorno y usuarios de prueba. La versión actual describe el proyecto y cómo se documenta.

## Problema

El préstamo de equipos se controla de forma informal (papel, Excel, mensajes). No se sabe
con certeza qué hay disponible, quién tiene cada equipo, quién autorizó el préstamo, cuándo
vence la devolución ni quién devolvió un equipo dañado.

## Flujo central

`Solicitud (alumno) → Autorización (docente) → Entrega (encargado) → Devolución (encargado) → Equipo disponible o dañado`

## Actores

- **Alumno:** solicita préstamos y consulta sus solicitudes.
- **Docente:** autoriza o rechaza las solicitudes de sus alumnos.
- **Encargado de laboratorio:** entrega y recibe equipos, registra daños.
- **Administrador:** gestiona inventario, usuarios y configuración.

## Documentación

Toda la planeación y la evidencia del proceso vive en `docs/`.

| Documento | Contenido |
|---|---|
| [`docs/PLAN_PROYECTO.md`](docs/PLAN_PROYECTO.md) | Plan maestro: sprints, reglas, prompts, checklist |
| [`docs/BITACORA.md`](docs/BITACORA.md) | Índice de avances e informes |
| [`docs/DECISIONES.md`](docs/DECISIONES.md) | Registro de decisiones técnicas y de gobernanza |
| [`docs/interacciones_ia.md`](docs/interacciones_ia.md) | Evidencia de prompts y respuestas de la IA |
| [`docs/ANALISIS_PROBLEMA.md`](docs/ANALISIS_PROBLEMA.md) | Sprint 1: problema, RF, RNF y reglas de negocio |
| [`docs/matriz_actores.md`](docs/matriz_actores.md) | Sprint 2: actores, permisos y gobernanza |
| [`docs/PROPUESTA_ARQUITECTURA.md`](docs/PROPUESTA_ARQUITECTURA.md) | Sprint 3: alternativas y arquitectura elegida |
| [`docs/PROPUESTA_STACK.md`](docs/PROPUESTA_STACK.md) | Sprint 4: stack tecnológico y decisiones de implementación |
| [`docs/PLAN_DESARROLLO.md`](docs/PLAN_DESARROLLO.md) | Sprint 5: modelo BD, endpoints, pantallas y tareas T-01…T-18 |
| [`docs/GUIA_ENTORNO.md`](docs/GUIA_ENTORNO.md) | Entorno verificado y flujo de trabajo con IA |
| [`docs/avances/`](docs/avances/) | Bitácora fina por sesión |
| [`docs/informes/`](docs/informes/) | Informes de ejecución por tarea |

## Cómo ejecutar (estado actual: Sprint 6 · T-02)

> Por ahora solo existen backend y base de datos. Todavía no hay login ni interfaz: llegan en `T-03` y `T-11`.

**Requisitos:** Node.js 24, npm 11 y PostgreSQL 16 en `localhost:5432` con los roles `labcontrol_migrator` / `labcontrol_app` y las bases `labcontrol_dev` / `labcontrol_test` (ver `scripts/postgres/setup-native.sql`).

**Instalación y base de datos**

```powershell
npm install                                             # raíz del repo
Copy-Item .env.example .env                             # solo si no existe; completar claves reales
npm run db:generate   --workspace=@labcontrol/backend
npm run db:migrate    --workspace=@labcontrol/backend
npm run db:migrate:test --workspace=@labcontrol/backend
npm run db:seed:demo  --workspace=@labcontrol/backend
```

`npm run db:reset:test --workspace=@labcontrol/backend` recrea la base de pruebas desde cero.

**Arrancar y probar**

```powershell
npm run dev:backend
# En otra terminal:
Invoke-RestMethod http://localhost:3000/api/health
```

**Pruebas y verificación**

```powershell
npm test
npm run typecheck
npm run build
```

**Datos de ejemplo (`db:seed:demo`)**

| Rol | Email |
|---|---|
| Administrador | `admin@labcontrol.edu` |
| Docente | `docente@labcontrol.edu` |
| Encargado | `encargado@labcontrol.edu` |
| Alumno | `alumno@labcontrol.edu` |
| Alumna | `alumna@labcontrol.edu` |

> Las contraseñas son marcadores hasta `T-03`; todavía no se puede iniciar sesión.

**Endpoints disponibles hoy**

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/health` | Estado del proceso y de PostgreSQL (`200` / `503`) |

## Estructura prevista

```text
labcontrol/
├── docs/         # planeación y evidencias
├── backend/      # API (desde Sprint 6)
└── frontend/     # interfaz (desde Sprint 7)
```

## Reglas del equipo

1. Los sprints 1–5 son solo documentación, sin código.
2. Ninguna decisión técnica se toma sin justificarla en `docs/DECISIONES.md`.
3. `.env` y credenciales **nunca** se suben al repositorio.
4. Cada tarea termina con prueba, informe y commit antes de autorizar la siguiente.
5. Toda conversación con la IA se registra el mismo día.

## Próximos pasos

1. Ejecutar `T-03` (auth con `argon2id`, sesiones `HttpOnly` + CSRF, usuarios y grupos) y continuar `T-04`…`T-10`.
2. Completar el Sprint 7 (frontend e integración) y el Sprint 8 (pruebas E2E, Postman y entrega final).
3. Mantener la base de datos con `npm run db:migrate` (dev) y `npm run db:migrate:test` (pruebas); sembrar con `npm run db:seed:demo`.
