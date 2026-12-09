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
| Estado | Propuesta (se cierra en Sprint 4) |
| Opciones | Node.js + Express · NestJS · Spring Boot |
| Recomendación | Node.js + Express |
| Justificación | Curva de aprendizaje baja, mismo lenguaje que el frontend, ecosistema maduro para JWT y pruebas. |
| Consecuencias | La estructura por capas debe imponerse manualmente (Express no la impone). |
| Evidencia | — (pendiente `PROPUESTA_STACK.md`) |

### D-03 · Base de datos

| Campo | Contenido |
|---|---|
| Estado | Propuesta (se cierra en Sprint 4) |
| Opciones | PostgreSQL · MySQL |
| Recomendación | PostgreSQL |
| Justificación | Integridad referencial sólida, transacciones confiables, buen soporte en Prisma. |
| Consecuencias | Requiere instancia local o contenedor. |
| Evidencia | — |

### D-04 · ORM

| Campo | Contenido |
|---|---|
| Estado | Propuesta (se cierra en Sprint 4) |
| Opciones | Prisma · Sequelize · SQL directo |
| Recomendación | Prisma |
| Justificación | Migraciones versionadas, tipado y consultas legibles. |
| Consecuencias | Curva inicial de aprendizaje de su CLI. |
| Evidencia | — |

### D-05 · Frontend

| Campo | Contenido |
|---|---|
| Estado | Propuesta (se cierra en Sprint 4) |
| Opciones | React (Vite) · Vue · JavaScript puro |
| Recomendación | React con Vite |
| Justificación | Componentes reutilizables, ruteo y guardas por rol, ecosistema amplio. |
| Consecuencias | Requiere conocer hooks y manejo de estado. |
| Evidencia | — |

### D-06 · Seguridad

| Campo | Contenido |
|---|---|
| Estado | Propuesta (se cierra en Sprint 4) |
| Opciones | JWT + autorización en dos niveles (rol y alcance own/grupo/global) · Sesiones con cookies |
| Decisión | JWT + política única de autorización que valida rol y alcance del registro en el servidor |
| Justificación | Además del rol hay que validar propiedad o grupo en cada operación (RNF-01, matriz §7); así las pruebas 401/403/404/409 son verificables. |
| Consecuencias | El token debe expirar y validarse contra el usuario activo; la interfaz solo oculta opciones. Las transiciones con observación obligatoria (rechazo, anulación, devolución con daño, atraso, revisión, baja) se validan en el dominio. |
| Evidencia | `docs/matriz_actores.md` §5 y §7.3; `docs/PROPUESTA_ARQUITECTURA.md` §10.6 |

### D-07 · Infraestructura

| Campo | Contenido |
|---|---|
| Estado | Propuesta (se cierra en Sprint 4) |
| Opciones | Local + docker-compose para BD · Todo en Docker · Kubernetes |
| Recomendación | Local + docker-compose para la base de datos (Docker opcional) |
| Justificación | Reduce fricción en equipos con poca RAM. Kubernetes no se justifica. |
| Consecuencias | El despliegue debe documentarse en el README. |
| Evidencia | — |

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
