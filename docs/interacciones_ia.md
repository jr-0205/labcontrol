# Interacciones con la IA — LabControl

Registro de **todas** las conversaciones relevantes con el asistente de IA. Es la evidencia
nº 1 del proyecto: demuestra el proceso de análisis, las correcciones y la justificación de
decisiones.

**Reglas**
- Registrar el mismo día, no al final del proyecto.
- Guardar el prompt literal y un resumen fiel de la respuesta (o el enlace al chat exportado).
- Anotar siempre qué se aceptó, qué se corrigió y por qué.
- Numerar las entradas: `IC-001`, `IC-002`, …
- Indicar la herramienta usada: subagente de OpenCode, Cline, otro.

**Nota de alcance:** el equipo decidió dejar de usar Cline a partir del Sprint 1 y trabajar
con un subagente de OpenCode. La evidencia se conserva igual; solo cambia la herramienta.

---

## Índice

| ID | Fecha | Sprint | Tema | Herramienta | Resultado |
|---|---|---|---|---|---|
| IC-001 | 2026-12-09 | 1 | Análisis del problema | Subagente OpenCode | Ver entrada |
| IC-002 | 2026-12-09 | 2 | Matriz de actores y permisos | Subagente OpenCode | Ver entrada |
| IC-003 | 2026-12-09 | 3 | Propuesta de arquitectura | Subagente OpenCode | Ver entrada |
| IC-004 | 2026-12-09 | 4 | Propuesta de stack tecnológico | Subagente OpenCode / Antigravity | Ver entrada |
| IC-005 | 2026-12-09 | 5 | Plan de desarrollo (Sprint 5) | Antigravity | Ver entrada |
| IC-006 | 2026-12-09 | 6 · T-02 | Modelo de datos, migraciones y sembradores | Subagente OpenCode | Ver entrada |

---

## IC-001 · Análisis del problema de LabControl

| Campo | Contenido |
|---|---|
| Fecha | 2026-12-09 |
| Sprint / tarea | Sprint 1 |
| Herramienta | Subagente de OpenCode (`general`) |
| Archivo generado | `docs/ANALISIS_PROBLEMA.md` |

**Prompt enviado**

```text
[ver prompt completo en docs/avances/2026-12-09_sprint-1_analisis.md]
```

**Resumen de la respuesta**

- Documento de 13 secciones: problema, objetivos, alcance, actores, 20 RF, 12 RNF, 16 RN, flujo con diagramas, riesgos, criterios de éxito y 8 preguntas abiertas.
- Conservó RN-01…RN-10 y añadió RN-11…RN-16 (baja lógica, salida de revisión, parámetros, usuario desactivado, historial inmutable, exclusividad de préstamo).
- No inventó funcionalidades ni propuso stack, arquitectura o base de datos.

**Evaluación propia**

| Aspecto | Valoración | Comentario |
|---|---|---|
| ¿Responde al pedido? | Sí | Estructura completa y con IDs trazables |
| ¿Inventa alcance? | No | Respetó la lista de fuera de alcance |
| ¿Es realista para el tiempo? | Parcial | Los RNF eran de producción; se ajustaron |
| ¿Respeta las reglas RN-xx? | Sí | Conservó las 10 reglas y amplió con justificación |
| ¿Los requisitos son verificables? | Sí | Criterios medibles en RF, RNF y RN |

**Correcciones solicitadas a la IA**

1. Reducir RNF-04, 05, 07, 10 y 11 a un piloto académico (10 usuarios, p95 1,5 s, un SO, restauración en 30 min).
2. Bajar la prueba de usabilidad de 10 a 5 participantes.
3. Reflejar RN-11…RN-16 en el plan maestro.
4. Marcar los RF de prioridad Baja como recortables.
5. Trasladar Q-06 y Q-07 al Sprint 2 como G-07 y D-09.

**Decisión del equipo**

- Aceptado con cambios. El documento queda en versión 1.1 y se usa como base del Sprint 2, a reserva de la aprobación final del profesor.

**Evidencia**

- Documento: `docs/ANALISIS_PROBLEMA.md` v1.1
- Prompt completo: `docs/avances/2026-12-09_sprint-1_analisis.md` §4
- Commit: `c252bd9`

---

## IC-002 · Matriz de actores y permisos

| Campo | Contenido |
|---|---|
| Fecha | 2026-12-09 |
| Sprint / tarea | Sprint 2 |
| Herramienta | Subagente de OpenCode (`general`) |
| Archivo generado | `docs/matriz_actores.md` |

**Prompt enviado**

```text
Actúa como analista de sistemas y diseñador de permisos. Sprint 2 de LabControl: matriz de
actores, responsabilidades y permisos. Sin código, stack ni arquitectura. Contexto en
ANALISIS_PROBLEMA.md, PLAN_PROYECTO.md y DECISIONES.md.

Decisiones cerradas que debía documentar sin cambiar: G-01 (solo el docente del grupo
autoriza; el admin reasigna), G-02 (solo docente o admin anulan una AUTORIZADA), G-03 (baja
administrativa solo admin; baja por revisión encargado/admin), G-04 (daño lo marca el
encargado), G-05 (48 h hábiles), G-06 (sin auditor separado), G-07 (encargado/admin liberan
EN_REVISION), Q-03 (devolución total), Q-04 (atraso sin bloqueo), Q-05 (incidencias de
cualquier autenticado), Q-07 (lunes a viernes), Q-08 (máximo 2 solicitudes activas, RN-17)
y roles excluyentes.

Entregable: docs/matriz_actores.md con actores, responsabilidades, decisiones cerradas,
matriz de operaciones por rol, matriz actor × módulo, visibilidad own/grupo/global,
criterios 401/403/404/409, al menos 6 conflictos resueltos, trazabilidad RF-01…RF-20 y
pendientes. Cada permiso debía ser verificable. Solo podía crear ese archivo.
```

**Resumen de la respuesta**

- 11 secciones, 28 operaciones × 4 roles, matriz actor × módulo y reglas de visibilidad.
- 11 conflictos resueltos (docente-alumno, admin autorizando, doble entrega, IDOR, etc.).
- Detectó 9 inconsistencias en los documentos anteriores: G-02 contradictoria, RN-03
  ambiguo, RN-10 "opcional", roles "por definir", Q-01…Q-08 abiertas, entre otras.

**Evaluación propia**

| Aspecto | Valoración | Comentario |
|---|---|---|
| ¿Responde al pedido? | Sí | Cobertura completa y verificable |
| ¿Inventa alcance? | No | Respetó decisiones y reglas |
| ¿Detecta contradicciones? | Sí | 9 hallazgos útiles |
| ¿Mantiene separación de funciones? | Sí | Docente no entrega, admin no autoriza |
| ¿Los permisos son comprobables? | Sí | Códigos esperados por operación |

**Correcciones solicitadas a la IA**

1. Añadir activar usuario, gestionar grupos y reasignar solicitud.
2. Eliminar autorreferencias en la tabla de trazabilidad.
3. Corregir el origen de RN-14 (citaba G-05).
4. Reducir la auditoría de intentos denegados a log del servidor.
5. Incorporar RN-18…RN-21 al análisis, no dejarlas como propuesta.

**Decisión del equipo**

- Aceptado con cambios. Se cerraron G-01…G-11 y D-09 en `DECISIONES.md`, se incorporaron
  RN-17…RN-21 al análisis y se corrigieron las contradicciones detectadas.

**Evidencia**

- Documento: `docs/matriz_actores.md` v1.1
- Avance: `docs/avances/2026-12-09_sprint-2_actores.md`
- Commit: `8bd752a`

---

## IC-003 · Propuesta de arquitectura

| Campo | Contenido |
|---|---|
| Fecha | 2026-12-09 |
| Sprint / tarea | Sprint 3 |
| Herramienta | Subagente de OpenCode (`general`) |
| Archivo generado | `docs/PROPUESTA_ARQUITECTURA.md` |

**Prompt enviado**

```text
Arquitecto de software. Sprint 3: comparar monolito modular, cliente-servidor por capas y
microservicios para LabControl, con drivers de transacciones atómicas, historial inmutable,
autorización por rol y alcance, parámetros configurables, 1-2 estudiantes y 12 semanas.
Contra-preguntas obligatorias para microservicios y sección "por qué acepto / rechazo" cada
opción. Criterios con pesos que sumen 100 %, matriz de puntuación, arquitectura detallada de
la elegida (capas, módulos, secuencia de entrega, transacciones, autorización, errores,
pruebas, despliegue, riesgos) y ADR listo para DECISIONES.md. Sin código ni stack. Solo crear
docs/PROPUESTA_ARQUITECTURA.md.
```

**Resumen de la respuesta**

- A (monolito modular por dominio): 4,20 · B (capas técnicas): 3,80 · C (microservicios): 1,60.
- Recomendó A por transacciones locales, historial atómico, autorización central y operación simple.
- Respondió las seis contra-preguntas de microservicios y documentó 9 inconsistencias previas.

**Evaluación propia**

| Aspecto | Valoración | Comentario |
|---|---|---|
| ¿Responde al pedido? | Sí | Comparación completa y arquitectura detallada |
| ¿Puntuación coherente? | Sí | Pesos 100 % y totales verificados |
| ¿Rechazo de C justificado? | Sí | No es una preferencia: argumenta costo y consistencia |
| ¿Realismo del plazo? | Sí | Sin gateway, bus ni múltiples bases |
| ¿Detecta contradicciones? | Sí | 9 hallazgos corregidos |

**Correcciones solicitadas a la IA**

1. Precisar D-01 como monolito modular por dominio, con capas internas.
2. Aclarar que RN-09 es invariante y no parámetro.
3. Separar restauración del servicio (30 min) de restauración del respaldo (2 h).
4. Ampliar D-06 a autorización por rol y por alcance.
5. Ajustar el modelo preliminar (parámetros, matrícula y movimiento anterior).

**Decisión del equipo**

- Aceptado con cambios. Se aprueba la alternativa A y D-01 pasa a "Aceptada".

**Evidencia**

- Documento: `docs/PROPUESTA_ARQUITECTURA.md` v1.1
- Avance: `docs/avances/2026-12-09_sprint-3_arquitectura.md`
- Commit: `1b294a5`

---

## IC-004 · Propuesta de stack tecnológico

| Campo | Contenido |
|---|---|
| Fecha | 2026-12-09 |
| Sprint / tarea | Sprint 4 |
| Herramienta | Subagente de OpenCode (borrador v1.0) + Antigravity (revisión, cierre y conciliación v1.1) |
| Archivo generado | `docs/PROPUESTA_STACK.md` |

**Prompt enviado**

```text
Con base en la arquitectura aprobada (D-01: monolito modular por dominio con capas internas),
propón un stack completo para LabControl (backend, base de datos, ORM, frontend, seguridad,
lenguaje/validación, pruebas e infraestructura), comparando alternativas con pesos que sumen 100 %,
evaluando riesgos en Windows 11, tabla final, integración y decisiones listas para DECISIONES.md.
Sin código hasta aprobar el stack. Guarda en docs/PROPUESTA_STACK.md.
```

**Resumen de la respuesta**

- Documento de 16 secciones (v1.0) ampliado a 17 con el registro de revisión (v1.1).
- Evaluó y ponderó 8 dimensiones: Backend (Express 4,00 vs NestJS 3,80 vs Spring Boot 3,20), Base de datos (PostgreSQL 4,55 vs MySQL 4,35), ORM (Prisma 4,25 vs SQL directo 3,70 vs Sequelize 3,50), Frontend (React+Vite 4,10 vs Vue 3,95 vs JS puro 2,95), Seguridad (Sesiones `HttpOnly` 4,55 vs JWT 3,40), Lenguaje (TypeScript 4,25 vs JS 4,20), Validación (Zod 4,50 vs Joi 4,00 vs class-validator 3,60) e Infraestructura (Local + Docker BD opcional 4,75 vs Todo Docker 3,55 vs Kubernetes 1,80).
- Refutó la decisión preliminar de JWT en D-06 por los requisitos de revocación inmediata (RN-14) y caducidad por inactividad (RNF-03) en una aplicación de un solo origen.
- Detectó 8 inconsistencias en los documentos anteriores (§16.3).

**Evaluación propia**

| Aspecto | Valoración | Comentario |
|---|---|---|
| ¿Responde al pedido? | Sí | Cubre todas las capas, riesgos, integración y ADR |
| ¿Puntuación coherente? | Sí | Pesos 100 % y totales aritméticos verificados |
| ¿Justifica rechazar JWT y K8s? | Sí | Argumentado con RNF-03, RN-14, RNF-09 y RNF-10 |
| ¿Refleja el entorno real? | Parcial → Corregido | Se verificó además que `docker.exe` existe en el equipo y `C:\Program Files\PostgreSQL` sigue ausente |
| ¿Detecta contradicciones? | Sí | 8 hallazgos en `PLAN_PROYECTO.md`, `matriz_actores.md`, `DECISIONES.md` y `PROPUESTA_ARQUITECTURA.md` |

**Correcciones y conciliaciones aplicadas al cerrar**

1. Aprobación formal del documento (v1.1) y agregado del registro de revisión (§17).
2. Cierre de `D-02`…`D-07` y creación de `D-12`…`D-15` en `docs/DECISIONES.md` (actualizando `D-06` a sesiones con cookie `HttpOnly`).
3. Conciliación en `docs/PLAN_PROYECTO.md`: `Sesion` en modelo preliminar, `T-03` con sesión/CSRF, pantallas de historial y parámetros en Sprint 7, cobertura `RN-01`…`RN-21` y `401/403/404/409/422` en Sprint 8, y separación de ORM por backend en el prompt de Sprint 4.
4. Eliminación de la referencia errónea a `RN-21` en `RF-10` dentro de `docs/matriz_actores.md` §9.
5. Actualización de estado de hallazgos resueltos en `docs/PROPUESTA_ARQUITECTURA.md` §14.3 y registro de `PostgreSQL` pendiente / `docker.exe` presente en `docs/GUIA_ENTORNO.md`.

**Decisión del equipo**

- Aceptado y cerrado. El stack queda aprobado para diseñar el plan de desarrollo en el Sprint 5.

**Evidencia**

- Documento: `docs/PROPUESTA_STACK.md` v1.1
- Avance: `docs/avances/2026-12-09_sprint-4_stack.md`
- Decisiones: `docs/DECISIONES.md` D-02…D-07, D-12…D-15
- Commit: `4d49336`

---

## IC-005 · Plan de desarrollo y diseño técnico (Sprint 5)

| Campo | Contenido |
|---|---|
| Fecha | 2026-12-09 |
| Sprint / tarea | Sprint 5 |
| Herramienta | Antigravity |
| Archivo generado | `docs/PLAN_DESARROLLO.md` |

**Prompt enviado**

```text
Continúa con el Sprint 4 en adelante, cerrando la documentación de planeación según los
documentos aprobados (análisis, matriz de actores, arquitectura D-01 y stack D-02…D-07,
D-12…D-15). Genera docs/PLAN_DESARROLLO.md con modelo de datos detallado, catálogo de
endpoints y contrato de errores, pantallas mínimas con guardas por rol, matriz de pruebas
RN-01…RN-21 y 28 operaciones, y tareas pequeñas verificables (T-01…T-18) sin ejecutar código.
```

**Resumen de la respuesta**

- Se generó `docs/PLAN_DESARROLLO.md` v1.0 con 8 secciones:
  1. Modelo de datos detallado (13 tablas, enums, `CHECK`, `PK`, índice parcial único `uq_equipo_prestamo_activo` para RN-16, usuario `labcontrol_app` sin `UPDATE`/`DELETE` en `movimientos` para RN-15, tabla `sesiones` y `parametros`).
  2. Catálogo completo de endpoints `/api` con roles/alcance, token CSRF y códigos fijos `400/401/403/404/409/422` (D-11).
  3. Diseño funcional de pantallas mínimas con guardas por rol y diálogos de confirmación (RNF-06).
  4. Matriz de cobertura `RN-01`…`RN-21` + suite de las 28 operaciones de `matriz_actores.md`.
  5. Desglose de 18 tareas verificables (`T-01`…`T-18`) para Sprints 6, 7 y 8, incluyendo verificación/instalación de PostgreSQL en `T-01` y estrategia de integración mismo-origen en `T-11`…`T-16`.

**Evaluación propia**

| Aspecto | Valoración | Comentario |
|---|---|---|
| ¿Respeta D-01 y el stack? | Sí | Mantiene los 8 módulos, capas internas, sesiones `HttpOnly` + CSRF, Prisma y Zod |
| ¿Cierra los 5 pendientes de `PROPUESTA_STACK.md` §16.2? | Sí | Cubre modelo, API, pantallas, matriz de pruebas y verificación de PostgreSQL |
| ¿Las tareas son pequeñas y verificables? | Sí | Cada `T-XX` define dependencias, archivos, criterios de terminación y pruebas |
| ¿Respeta la regla de no generar código en Sprint 5? | Sí | Ningún archivo de código ni configuración ejecutada todavía |

**Decisión del equipo**

- Aprobado para iniciar el Sprint 6 con la tarea `T-01` previa autorización.

**Evidencia**

- Documento: `docs/PLAN_DESARROLLO.md` v1.0
- Avance: `docs/avances/2026-12-09_sprint-5_plan_desarrollo.md`

---

## IC-006 · Modelo de datos, migraciones y sembradores (T-02)

| Campo | Contenido |
|---|---|
| Fecha | 2026-12-09 |
| Sprint / tarea | Sprint 6 · `T-02` |
| Herramienta | Subagente de OpenCode |
| Archivo generado | `backend/prisma/schema.prisma`, migración `20261209000000_init`, `backend/src/shared/database/*`, sembradores y pruebas |

**Prompt enviado**

```text
Ejecuta exclusivamente la tarea T-02 del plan (docs/PLAN_DESARROLLO.md §7):
traduce §3 a backend/prisma/schema.prisma, genera la migración inicial con
uq_equipo_prestamo_activo (RN-16), CHECK constraints y permisos append-only de
labcontrol_app en movimientos (RN-15); crea shared/database (cliente Prisma +
UnitOfWork) y sembradores idempotentes seed-demo / seed-test. Aplica migraciones
en labcontrol_dev y labcontrol_test, corre pruebas contra PostgreSQL real,
respeta las decisiones D-01…D-16 y no avances a T-03 sin autorización.
```

**Resumen de la respuesta**

- Esquema Prisma con 13 modelos y 8 enums, UUID con `gen_random_uuid()` y tablas/columnas en `snake_case`.
- Migración `20261209000000_init` con `CHECK` de RN-03, RN-08 y RN-11, índice parcial `uq_equipo_prestamo_activo` (RN-16) y privilegios de `labcontrol_app` (RN-15).
- Cliente Prisma, `UnitOfWork`, lanzador `run-prisma.mjs`, sembradores idempotentes y 6 pruebas de integración contra PostgreSQL real.

**Evaluación propia**

| Aspecto | Valoración | Comentario |
|---|---|---|
| ¿Respeta `PLAN_DESARROLLO.md` §3? | Sí | 13 tablas, enums, índices y permisos coinciden |
| ¿Cubre las reglas? | Sí | RN-03, RN-08, RN-09, RN-11, RN-15 y RN-16 verificadas |
| ¿Es reproducible? | Sí | `db:reset:test` recrea la base desde cero |
| ¿Introduce supuestos? | Sí, documentados | UUID en BD y carpeta de migración con marca de tiempo (`D-16`) |

**Correcciones solicitadas a la IA**

1. Usar `gen_random_uuid()` en vez de `uuid()` de Prisma para permitir inserciones SQL y siembra determinista.
2. Nombrar la migración con el formato `YYYYMMDDHHMMSS` que exige Prisma.
3. Separar las pruebas por rol de conexión (migrador vs `labcontrol_app`) para probar los privilegios reales.

**Decisión del equipo**

- Aceptado con cambios. Se registra `D-16` y se deja `T-02` cerrada; se solicita autorización para `T-03`.

**Evidencia**

- Informe: `docs/informes/INFORME_T-02.md`
- Avance: `docs/avances/2026-12-09_sprint-6_T-02_base_datos.md`
- Migración: `backend/prisma/migrations/20261209000000_init/migration.sql`

---

## Plantilla de entrada

```markdown
## IC-XXX · Título

| Campo | Contenido |
|---|---|
| Fecha | |
| Sprint / tarea | |
| Herramienta | |
| Archivo generado | |

**Prompt enviado**
```text
...
```

**Resumen de la respuesta**
- ...

**Evaluación propia**
...

**Correcciones solicitadas a la IA**
1. ...

**Decisión del equipo**
...

**Evidencia**
- ...
```

## IC-007 — Backend completo T-03 a T-10

| Campo | Contenido |
|---|---|
| Fecha | 2026-12-09 |
| Sprint / tarea | Sprint 6 — `T-03` a `T-10` |
| Herramienta | OpenCode |
| Archivo generado | Contratos compartidos, `backend/src/shared/**`, `backend/src/modules/**`, `backend/tests/integration/api.test.ts` y documentación |

**Prompt enviado**

```text
Termina ya todo el back (T-03 a T-10) para poder comenzar con el frontend.
Implementa autenticación con sesiones HttpOnly + CSRF y argon2id, usuarios,
grupos, inventario, parámetros, solicitudes, préstamos, incidencias, historial
y reportes; cablea la app y el scheduler de caducidad; actualiza los sembradores
con hash real; escribe pruebas de integración y deja todo en verde.
```

**Resumen de la respuesta**

- Contratos Zod para todos los módulos y 28 operaciones de autorización.
- Middleware de sesión/CSRF, rate limit, autorización y validación.
- Servicios y rutas de auth, usuarios, inventario, parámetros, solicitudes, préstamos, incidencias e historial.
- Entrega atómica con `updateMany` condicional; devolución con cobertura total; historial append-only con correcciones enlazadas.
- Scheduler de caducidad por horas hábiles y cableado en `create-app`/`server`.
- 10 pruebas nuevas de API (24/24 en total) y sembradores con `argon2id`.

**Evaluación propia**

| Aspecto | Valoración | Comentario |
|---|---|---|
| Cubre T-03…T-10 | Sí | Ver informes individuales |
| Reglas de negocio | Sí | RN-01…RN-21 aplicadas en servicios y BD |
| Pruebas | Sí | Integración contra PostgreSQL real, 24/24 |
| Riesgos | Sí, documentados | Inconsistencia JWT en `PROPUESTA_STACK.md`; vulnerabilidades npm para T-18 |

**Correcciones solicitadas a la IA**

1. Alinear los nombres de campos con el esquema Prisma real (`fecha`, `validadaPor`).
2. Serializar las pruebas de integración para evitar truncados concurrentes.
3. Usar `@node-rs/argon2` en lugar de módulos con compilación nativa.

**Decisión del equipo**

- Aceptado. Backend listo para iniciar el Sprint 7 (frontend); pendiente autorización de `T-11`.

