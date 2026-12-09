# Registro de decisiones — LabControl

Toda decisión técnica o de gobernanza se documenta aquí antes de implementarse.
Formato tipo ADR ligero: contexto → opciones → decisión → justificación → consecuencias.

**Estados:** `Propuesta` · `Aceptada` · `Rechazada` · `Reemplazada por D-xx`

---

## 1. Decisiones técnicas

### D-01 · Arquitectura

| Campo | Contenido |
|---|---|
| Estado | Propuesta (se cierra en Sprint 3) |
| Contexto | Equipo de 1–2 estudiantes, ~12 semanas, aplicación CRUD con flujo de estados |
| Opciones | (a) Monolito modular por capas · (b) Cliente-servidor por capas · (c) Microservicios |
| Recomendación | (a) Monolito modular por capas |
| Justificación | Un solo despliegue, menor infraestructura, transacciones simples para las reglas de estado. Microservicios no se justifican. |
| Consecuencias | Si en el futuro se necesita escalar, los módulos ya están separados por dominio. |
| Evidencia | — (pendiente `PROPUESTA_ARQUITECTURA.md`) |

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
| Opciones | JWT + middleware de roles · Sesiones con cookies |
| Recomendación | JWT + middleware de autorización por rol |
| Justificación | Adecuado para SPA + API; permite probar permisos fácilmente en Postman. |
| Consecuencias | Hay que cuidar expiración y almacenamiento del token. |
| Evidencia | — |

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
| Estado | Propuesta (se cierra en Sprint 2) |
| Contexto | RN-10 define 48 h hábiles; falta precisar qué cuenta como día hábil |
| Opciones | (a) lunes a viernes sin feriados · (b) calendario institucional con feriados · (c) calendario totalmente configurable |
| Recomendación | (a) en v1, con el número de horas configurable |
| Justificación | Un calendario de feriados exige mantenimiento y no afecta el flujo central |
| Consecuencias | Si se exige considerar feriados, se agrega una tabla de días no laborables sin tocar la lógica |
| Evidencia | `docs/ANALISIS_PROBLEMA.md` Q-07 |

---

## 2. Decisiones de gobernanza (Sprint 2)

| ID | Pregunta | Decisión propuesta | Estado |
|---|---|---|---|
| G-01 | ¿Docente autoriza solicitudes de otros grupos? | Solo de sus grupos asignados; el admin puede delegar | Propuesta |
| G-02 | ¿Alumno cancela una solicitud autorizada? | No; solo docente/encargado puede anular | Propuesta |
| G-03 | ¿Quién da de baja un equipo? | Administrador, baja lógica | Propuesta |
| G-04 | ¿Quién marca un equipo como dañado? | Encargado al recibir; docente solo reporta incidencia | Propuesta |
| G-05 | ¿Qué pasa si el docente no responde? | Caduca a las 48 h hábiles (configurable) | Propuesta |
| G-06 | ¿Se necesita actor auditor/coordinador? | No en v1; el admin cumple esa función | Propuesta |
| G-07 | ¿Quién libera un equipo `EN_REVISION`? | El encargado registra la revisión; el admin también puede hacerlo | Propuesta |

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
