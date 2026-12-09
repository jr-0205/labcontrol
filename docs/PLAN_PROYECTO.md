# LabControl — Plan del proyecto

> **Versión:** 0.4
> **Fecha:** 2026-12-09
> **Estado:** Sprints 0–5 completados — siguiente: Sprint 6 (`T-01`, configuración y PostgreSQL)
> **Referencia:** PDF de la asignatura (8 fases) + decisiones del equipo

---

## 0. Cómo usar este documento

Este archivo es el **mapa maestro** del proyecto. No sustituye a los entregables: cada sprint
produce su propio `.md` dentro de `docs/`.

| Quiero… | Voy a… |
|---|---|
| Saber qué toca ahora | Sección 5 (sprints) y `docs/BITACORA.md` |
| Registrar un avance del día | Crear `docs/avances/AAAA-MM-DD_sprint-X_tema.md` desde la plantilla |
| Registrar una conversación con la IA | Añadir entrada en `docs/interacciones_ia.md` |
| Justificar una decisión técnica | Añadir fila en `docs/DECISIONES.md` |
| Documentar la ejecución de una tarea | Crear `docs/informes/INFORME_T-XX.md` desde la plantilla |
| Revisar reglas de negocio | Sección 3.4 (RN-01 a RN-10) |

**Regla de oro:** ningún sprint avanza sin que su entregable esté escrito, revisado y commiteado.
La evidencia (prompts, correcciones, informes) vale tanto como el código.

---

## 1. Resumen ejecutivo

**LabControl** es una aplicación web para administrar el inventario de los laboratorios y
controlar el préstamo de equipos (laptops, proyectores, cables, herramientas).

**Problema:** el control actual es informal (papel, Excel, mensajes). No se sabe con certeza
qué hay disponible, quién tiene cada equipo, quién autorizó el préstamo, cuándo vence la
devolución ni quién devolvió un equipo dañado.

**Flujo central (corazón del sistema):**

```mermaid
flowchart LR
    A["Alumno\ncrea solicitud"] --> B["Docente\nautoriza"]
    B --> C["Encargado\nentrega"]
    C --> D["Encargado\nrecibe devolución"]
    D --> E{"¿Equipo\ndañado?"}
    E -- "No" --> F["Equipo\nDISPONIBLE"]
    E -- "Sí" --> G["Equipo\nEN_REVISION"]
```

Cada transición cambia el estado del préstamo y del equipo, y deja un registro en el historial.

**Actores:** alumno, docente, encargado de laboratorio y administrador.

**Restricción clave del curso:** los sprints 1 a 5 son **solo documentación y planeación**,
sin código. Del sprint 6 en adelante se construye. Toda decisión técnica debe estar
justificada (no elegida "porque sí") y respaldada por las interacciones con la IA.

---

## 2. Estado del proyecto y decisiones pendientes

### 2.1 Decisiones que el equipo debe aprobar (no la IA)

Estas decisiones están **abiertas** hasta que se cierren en `docs/DECISIONES.md`.

| ID | Tema | Decisión aprobada | Estado |
|---|---|---|---|
| D-01 | Arquitectura | Monolito modular por dominio, con capas internas | Cerrada (Sprint 3) |
| D-02 | Backend | Node.js + Express + TypeScript | Cerrada (Sprint 4) |
| D-03 | Base de datos | PostgreSQL | Cerrada (Sprint 4) |
| D-04 | ORM | Prisma (con SQL parametrizado en infraestructura si aplica) | Cerrada (Sprint 4) |
| D-05 | Frontend | React + Vite + TypeScript (React Router, React Hook Form + Zod) | Cerrada (Sprint 4) |
| D-06 | Seguridad | Sesiones con cookie `HttpOnly` en PostgreSQL + autorización en dos niveles (reemplaza JWT preliminar) | Cerrada (Sprint 4) |
| D-07 | Infraestructura | Local + Docker Compose opcional solo para la BD (Kubernetes rechazado) | Cerrada (Sprint 4) |
| D-08 | Alcance | Sin correo, sin QR, sin app móvil en v1 | Cerrada (Sprint 1) |
| D-12…D-15 | Lenguaje, validación, pruebas y hash | TypeScript estricto, Zod, Vitest + Supertest + RTL + Playwright, `argon2id` (respaldo `bcrypt` 12) | Cerradas (Sprint 4) |

> Las recomendaciones son un punto de partida para **evaluar** lo que proponga la IA,
> no una decisión tomada. Cada una se justifica por escrito antes de aceptarla.

### 2.2 Decisiones de gobernanza (Sprint 2)

| ID | Pregunta | Decisión (cerrada en Sprint 2) |
|---|---|---|
| G-01 | ¿Docente autoriza solicitudes de otros grupos? | Solo alumnos de sus grupos; el administrador reasigna, no autoriza |
| G-02 | ¿Alumno cancela una solicitud ya autorizada? | No; solo el docente asignado o el administrador, antes de la entrega y con motivo |
| G-03 | ¿Quién da de baja un equipo? | El administrador para la baja administrativa; vía revisión de `EN_REVISION`, también el encargado |
| G-04 | ¿Quién marca un equipo como dañado? | El encargado al recibir; alumno y docente solo reportan una incidencia |
| G-05 | ¿Qué pasa si el docente no responde? | La solicitud pasa a `VENCIDA` a las 48 h hábiles (configurable) |
| G-06 | ¿Actor auditor/coordinador? | No en la v1; el administrador cumple la auditoría |
| G-07 | ¿Quién libera un equipo `EN_REVISION`? | El encargado o el administrador, con observación |
| G-08 | ¿La devolución es total o parcial? | Total por solicitud en la v1 |
| G-09 | ¿Qué pasa si se atrasa la devolución? | Se marca "atrasado" y se registra; no bloquea ni cambia el estado |
| G-10 | ¿Quién reporta incidencias? | Cualquier usuario autenticado; el encargado valida |
| G-11 | ¿Límite de solicitudes activas? | Máximo 2 por alumno (configurable) |

Estas decisiones se cerraron en el Sprint 2; el detalle y su efecto en permisos están en `docs/matriz_actores.md` y en `docs/DECISIONES.md`.

---

## 3. Alcance y reglas de negocio

### 3.1 Alcance de la versión 1

**Dentro:**
- Autenticación con roles (alumno, docente, encargado, administrador).
- Catálogo de equipos con categoría, estado y disponibilidad.
- Solicitud de préstamo con uno o varios equipos y fecha de devolución.
- Autorización/rechazo por parte del docente.
- Registro de entrega y devolución por el encargado.
- Registro de equipos dañados y paso a "en revisión".
- Anulación de solicitudes autorizadas por el docente o el administrador, antes de la entrega.
- Límite configurable de 2 solicitudes activas por alumno.
- Incidencias reportables por cualquier usuario autenticado (sin cambiar el estado del equipo).
- Historial de movimientos y auditoría básica.
- Panel de administración de usuarios e inventario.

**Fuera (v1 — marcar como "futuro"):**
- Notificaciones por correo, SMS o push.
- Códigos QR / lectura de códigos de barras.
- Aplicación móvil nativa.
- Firma digital, integración con el sistema académico.
- Reportería avanzada / dashboard con gráficos complejos.
- Microservicios, Kubernetes, alta disponibilidad.

> **Criterio:** si la IA propone algo de esta lista, se recorta o se marca como "futuro".
> Si falta tiempo, se recorta funcionalidad, nunca la calidad del flujo central.

### 3.2 Actores y permisos (resumen)

| Módulo | Alumno | Docente | Encargado | Administrador |
|---|---|---|---|---|
| Usuarios | — | — | — | CRUD |
| Inventario | Ver | Ver | Ver + estado | CRUD + bajas |
| Solicitudes | Crear / ver / cancelar propias | Ver asignadas, autorizar/rechazar | Ver todas | Ver todas |
| Entregas / devoluciones | — | — | Registrar | Supervisar |
| Equipos dañados | — | Reportar incidencia | Marcar dañado | Supervisar |
| Historial | Ver propias | Ver de sus grupos | Ver todo | Ver todo |

La matriz detallada se construye en el Sprint 2 (`docs/matriz_actores.md`).

### 3.3 Máquinas de estado

**Solicitud**

```mermaid
stateDiagram-v2
    [*] --> PENDIENTE: alumno crea
    PENDIENTE --> AUTORIZADA: docente aprueba
    PENDIENTE --> RECHAZADA: docente rechaza
    PENDIENTE --> CANCELADA: alumno cancela
    PENDIENTE --> VENCIDA: caduca sin respuesta
    AUTORIZADA --> EN_PRESTAMO: encargado entrega
    AUTORIZADA --> CANCELADA: anulación autorizada
    EN_PRESTAMO --> DEVUELTA: devolución conforme
    EN_PRESTAMO --> DEVUELTA_CON_DANO: devolución con daño
    DEVUELTA --> [*]
    DEVUELTA_CON_DANO --> [*]
    RECHAZADA --> [*]
    CANCELADA --> [*]
    VENCIDA --> [*]
```

**Equipo**

```mermaid
stateDiagram-v2
    [*] --> DISPONIBLE
    DISPONIBLE --> PRESTADO: entrega
    PRESTADO --> DISPONIBLE: devolución OK
    PRESTADO --> EN_REVISION: devolución dañada
    EN_REVISION --> DISPONIBLE: reparado / revisado
    EN_REVISION --> BAJA: irreparable
    DISPONIBLE --> BAJA: baja administrativa
    BAJA --> [*]
```

### 3.4 Reglas de negocio (verificables)

| ID | Regla | Se valida en |
|---|---|---|
| **RN-01** | Un equipo solo se presta si está `DISPONIBLE` | Backend + frontend |
| **RN-02** | El alumno solo ve y cancela **sus** solicitudes, y solo si están `PENDIENTE` | Backend (ownership) + UI |
| **RN-03** | Solo el docente asignado del grupo autoriza o rechaza; el administrador solo reasigna, no autoriza; nadie se autoriza a sí mismo | Backend (rol + asignación) |
| **RN-04** | Solo el encargado registra entregas y devoluciones | Backend (rol) |
| **RN-05** | Devolución dañada ⇒ equipo pasa a `EN_REVISION` y no se puede prestar | Backend (transacción) |
| **RN-06** | Un equipo con préstamo activo no se puede eliminar (baja lógica) | Backend + BD |
| **RN-07** | Todo cambio de estado genera un `Movimiento` (quién, cuándo, de→a, observación) | Backend (servicio central) |
| **RN-08** | Máximo **3 equipos** por solicitud (configurable) y fecha de devolución obligatoria y futura | Backend (validación) + UI |
| **RN-09** | Una solicitud no puede tener equipos repetidos | Backend (validación) |
| **RN-10** | Una solicitud `PENDIENTE` caduca a las 48 h hábiles (lunes a viernes, sin feriados, configurable) | Job/consulta (obligatorio v1) |
| **RN-11…RN-21** | Ampliación definida en el análisis y el Sprint 2: baja lógica, salida controlada de `EN_REVISION`, parámetros, usuario desactivado, historial inmutable, exclusividad de préstamo, límite de solicitudes activas, devolución total, atraso, incidencias y anulación de autorizadas | `docs/ANALISIS_PROBLEMA.md` §9 y `docs/matriz_actores.md` §10 |

> RN-08, RN-10 y RN-17 son parámetros: si el profesor pide otro valor, se cambia sin tocar el código. RN-09 es una invariante fija.

---

## 4. Modelo de datos preliminar

Entidades mínimas (se confirman en el Sprint 5 y se implementan en T-02):

| Entidad | Campos clave |
|---|---|
| `Usuario` | id, nombre, email, password_hash, rol, activo |
| `Sesion` | id, usuario_id, csrf_token, creado_en, ultima_actividad, expira_en |
| `Grupo` | id, nombre, docente_id |
| `Matricula` | grupo_id, alumno_id (relación N:M alumno-grupo) |
| `Categoria` | id, nombre, descripción |
| `Equipo` | id, código/inventario, nombre, categoría, estado, activo |
| `Solicitud` | id, alumno_id, docente_id, estado, fecha_solicitud, fecha_devolucion, motivo |
| `SolicitudDetalle` | solicitud_id, equipo_id (sin duplicados) |
| `Prestamo` | id, solicitud_id, encargado_entrega_id, fecha_entrega, fecha_devolucion_real, estado |
| `PrestamoDetalle` | prestamo_id, equipo_id, estado_devolucion (OK/DAÑADO), observación |
| `Movimiento` | id, entidad, entidad_id, estado_anterior, estado_nuevo, usuario_id, fecha, observación, movimiento_anterior_id |
| `Incidencia` | id, equipo_id, prestamo_id, descripción, severidad, reportado_por, validada_por, fecha |
| `Parametro` | clave, valor, tipo, descripción, actualizado_por, actualizado_en |

Convenciones: `id` numérico o UUID (decidir), `created_at` / `updated_at` en todas las tablas,
borrado lógico (`activo`) donde aplique, y nombres en español consistentes.

---

## 5. Plan por sprints

### 5.1 Resumen

| Sprint | Fase | Entregable | Evidencia | Semana sugerida |
|---|---|---|---|---|
| 0 | Preparación | Repo + `docs/` + asistente IA listo | README, `.gitignore`, primer commit | 1 |
| 1 | Análisis del problema | `docs/ANALISIS_PROBLEMA.md` | Prompts y respuestas guardadas | 1–2 |
| 2 | Actores y permisos | `docs/matriz_actores.md` | Correcciones propias a la IA | 2 |
| 3 | Arquitectura | `docs/PROPUESTA_ARQUITECTURA.md` | Justificación aceptar/rechazar | 3 |
| 4 | Stack tecnológico | `docs/PROPUESTA_STACK.md` | Tabla de tecnologías | 3–4 |
| 5 | Plan de actuación | `docs/PLAN_DESARROLLO.md` | Plan aprobado con tareas T-XX | 4 |
| 6 | Backend (módulos 1–6) | API funcionando + pruebas | `docs/informes/INFORME_T-XX.md` | 5–8 |
| 7 | Frontend e integración | Interfaces conectadas | Informes T-11 a T-16 | 9–10 |
| 8 | Pruebas y puesta en marcha | Demo + `README.md` final | Colección Postman, evidencias | 11–12 |

### 5.2 Sprint 0 — Preparación

**Objetivo:** dejar el repositorio y el entorno listos, con la carpeta de documentación.

**Actividades**
1. Crear repositorio `labcontrol` en GitHub y clonarlo.
2. Primer commit con `README.md`, `.gitignore` y `docs/`.
3. Verificar el asistente IA: subagentes de OpenCode. Cline queda descartado por decisión del equipo.
4. Confirmar que `.env` está en `.gitignore` **desde el inicio**.

**Entregable:** repositorio con estructura y primer commit.
**Criterio de aceptación:** `git log` muestra el commit inicial; `docs/` existe; ningún archivo de credenciales está versionado.

### 5.3 Sprint 1 — Análisis del problema

**Objetivo:** describir formalmente el problema **antes** de proponer tecnología.

**Contenido mínimo de `ANALISIS_PROBLEMA.md`:**
- Descripción formal del problema
- Objetivo general y objetivos específicos (medibles)
- Alcance inicial y **fuera de alcance** explícito
- Requerimientos funcionales (RF-01…)
- Requerimientos no funcionales (RNF-01…)
- Reglas de negocio (referenciar RN-01…RN-10)
- Riesgos

**Revisión propia obligatoria:** ¿el alcance cabe en 12 semanas? ¿la IA inventó correos, QR, móvil?
Recortar o pasar a "futuro". Documentar la corrección en `interacciones_ia.md`.

**Entregable:** `docs/ANALISIS_PROBLEMA.md` aprobado.

### 5.4 Sprint 2 — Matriz de actores

**Objetivo:** definir quién puede hacer qué y resolver conflictos de permisos.

**Contenido mínimo de `matriz_actores.md`:**
- Actores principales y secundarios
- Responsabilidades y operaciones permitidas
- Matriz actor × módulo
- Conflictos detectados y **decisiones G-01…G-06** resueltas

**Preguntas de gobernanza a plantear a la IA:** ver sección 2.2.

**Entregable:** `docs/matriz_actores.md` con las decisiones del equipo incorporadas.

### 5.5 Sprint 3 — Arquitectura

**Objetivo:** comparar tres alternativas y **justificar** la elegida.

**Alternativas a evaluar:** monolito modular, cliente-servidor por capas, microservicios.

**Por cada alternativa:** funcionamiento, componentes, comunicación, ventajas, desventajas,
complejidad, crecimiento, infraestructura. Incluir diagrama Mermaid.

**Contra-preguntas obligatorias si la IA propone microservicios:** ¿qué servicios hacen falta
de verdad?, ¿qué datos administra cada uno?, ¿cómo se comunican?, ¿qué pasa si uno falla?,
¿hace falta API Gateway?, ¿vale la pena la complejidad para 1–2 estudiantes?

**Entregable:** `docs/PROPUESTA_ARQUITECTURA.md` con sección **"Decisión: por qué acepto/rechazo"**.

### 5.6 Sprint 4 — Stack tecnológico

**Objetivo:** elegir tecnologías que el equipo **pueda aprender y sostener**.

**Por cada tecnología:** función, ventajas, desventajas, justificación y riesgo de adopción.
Tabla final + explicación de cómo se integran.

**Revisión propia:** si el stack "ideal" no se domina, es un riesgo. Preferir lo conocido.
Cerrar D-02…D-07 en `DECISIONES.md`.

**Entregable:** `docs/PROPUESTA_STACK.md` aprobado. **Sin código hasta autorizar el stack.**

### 5.7 Sprint 5 — Plan de actuación

**Objetivo:** convertir la arquitectura y el stack en tareas pequeñas y verificables.

**Contenido mínimo de `PLAN_DESARROLLO.md`:**
- Tareas con ID (`T-01`…), descripción, archivos a crear/modificar, dependencias,
  resultado esperado, criterios de terminación y pruebas.
- Orden: configuración → BD → usuarios/roles → inventario → solicitudes/autorización →
  entregas/devoluciones/daños → historial → frontend → integración → pruebas.
- Estrategia de integración frontend-backend (CORS, variables de entorno, cliente HTTP).

**Checklist:** ¿coincide con la arquitectura aprobada? ¿hay tareas innecesarias?
¿son pequeñas y verificables? ¿están las pruebas contempladas?

**Entregable:** `docs/PLAN_DESARROLLO.md` aprobado. No se ejecuta nada aún.

### 5.8 Sprint 6 — Backend (módulos 1–6)

**Objetivo:** API funcional con las reglas de negocio y los permisos validados.

**Backlog sugerido** (el detalle final sale de `PLAN_DESARROLLO.md`):

| ID | Tarea | Verificación manual |
|---|---|---|
| T-01 | Configuración del proyecto, `.env`, verificación de PostgreSQL y scripts | El servidor arranca y conecta a PostgreSQL; `.env` fuera de Git |
| T-02 | Modelo de datos y migraciones | Tablas creadas desde cero; migraciones reproducibles |
| T-03 | Auth, sesión (`HttpOnly` + CSRF), usuarios y roles | Login/logout OK; expiración e inactivo → 401; alumno recibe 403 en rutas de admin |
| T-04 | Inventario: categorías y equipos (CRUD) | No se elimina equipo con préstamo activo |
| T-05 | Consulta de disponibilidad | Solo aparecen equipos `DISPONIBLE` |
| T-06 | Solicitudes (alumno) | No se pide equipo no disponible; RN-08/RN-09 |
| T-07 | Autorización (docente) | El alumno no se autoriza; solo su docente |
| T-08 | Entregas (encargado) | El equipo pasa a `PRESTADO` |
| T-09 | Devoluciones y daños | Dañado ⇒ `EN_REVISION`; no se vuelve a prestar |
| T-10 | Historial de movimientos | Todo cambio de estado deja registro |

**Regla de ejecución:** una o dos tareas por sesión, nunca todo junto. Después de cada tarea:
probar en Postman, commit descriptivo y **esperar autorización** antes de la siguiente.

### 5.9 Sprint 7 — Frontend e integración

**Pantallas mínimas:** login, catálogo con disponibilidad, solicitud de préstamo,
bandeja del docente, panel del encargado (entrega/devolución/daño), historial por alcance y panel de administrador (usuarios, grupos, inventario y parámetros).

**Tareas sugeridas:**

| ID | Tarea |
|---|---|
| T-11 | Frontend base: Vite, router, layout, login, guardas por rol |
| T-12 | Catálogo y formulario de solicitud |
| T-13 | Bandeja del docente (autorizar/rechazar) |
| T-14 | Panel del encargado (entregas, devoluciones, daños) |
| T-15 | Panel de administrador (usuarios, inventario) |
| T-16 | Integración final: CORS, `.env`, manejo de errores, mensajes al usuario |

**Regla:** usar solo endpoints ya documentados; no cambiar el backend sin avisar.
Mostrar únicamente las opciones permitidas para el rol autenticado.

### 5.10 Sprint 8 — Pruebas y puesta en marcha

**Cobertura mínima:**
- Frontend y backend por separado.
- Comunicación entre ambos.
- Persistencia correcta de datos.
- Flujo crítico completo: solicitar → autorizar → entregar → devolver → devolver dañado → revisar.
- Reglas RN-01…RN-21.
- Permisos por rol y alcance (401/403/404/409/422).
- Ausencia de errores críticos.

**Entregables:** colección Postman/Bruno, pruebas automatizadas (Vitest/Supertest + Playwright) de los flujos
críticos, reporte de resultados y fallos, `README.md` final.

**No corregir nada sin aprobación:** primero se reporta, luego se decide.

---

## 6. Biblioteca de prompts

> Copiar tal cual, sustituyendo `[…]`. Cada respuesta se registra en `docs/interacciones_ia.md`.

### 6.1 Sprint 1 — Análisis

```text
Actúa como arquitecto de software y analista de sistemas con experiencia en aplicaciones web empresariales.
Vamos a desarrollar una aplicación web llamada LabControl para resolver este problema:

En nuestra institución educativa el préstamo de laptops, proyectores, cables, herramientas y otros recursos de los laboratorios se controla de manera informal (papel o mensajes). Esto dificulta saber qué equipos hay disponibles, quién los tiene, quién autorizó el préstamo, cuándo deben devolverse y quién los devolvió dañados.

Antes de proponer cualquier solución tecnológica, analiza el problema y genera:
descripción formal del problema, objetivo general, objetivos específicos, alcance inicial (incluyendo qué queda FUERA del alcance), requerimientos funcionales, requerimientos no funcionales, reglas de negocio y posibles riesgos.

Actores: alumno, docente, encargado de laboratorio y administrador.
No generes código. Guarda el resultado en docs/ANALISIS_PROBLEMA.md. Necesito revisar y aprobar el análisis antes de continuar.
```

### 6.2 Sprint 2 — Matriz de actores

```text
Con base en el análisis aprobado, construye una matriz de actores y responsabilidades para LabControl.
Identifica actores principales y secundarios, sus responsabilidades, las operaciones que pueden realizar y los permisos que necesitan.
Genera después una matriz que relacione actores con módulos funcionales (usuarios, inventario, solicitudes, autorizaciones, entregas/devoluciones, equipos dañados, historial).
Por último, identifica conflictos de permisos o responsabilidades que debamos resolver antes de diseñar la arquitectura.
Guarda el resultado en docs/matriz_actores.md.
```

**Preguntas de seguimiento:** ¿falta un actor (coordinador, auditor)?, ¿un docente autoriza
otros grupos?, ¿un alumno cancela algo autorizado?, ¿quién da de baja un equipo?,
¿quién marca dañado?, ¿qué pasa si el docente no responde?

### 6.3 Sprint 3 — Arquitectura

```text
Actúa como arquitecto de software.
Considerando los requerimientos, actores y reglas de negocio de LabControl, propón tres alternativas: monolítica modular, cliente-servidor por capas y microservicios.
Para cada una describe: funcionamiento general, componentes principales, comunicación entre componentes, ventajas y desventajas, complejidad de implementación, posibilidades de crecimiento y necesidades de infraestructura.
Recomienda una considerando que somos [1 o 2] estudiantes con [N semanas] para desarrollarlo.
Incluye un diagrama Mermaid.
No generes código. Guarda la propuesta en docs/PROPUESTA_ARQUITECTURA.md.
```

### 6.4 Sprint 4 — Stack

```text
Con base en la arquitectura aprobada, propón un stack completo para LabControl.
Evalúa: backend (Node.js con Express o NestJS, o Spring Boot), persistencia (MySQL o PostgreSQL), ORM (para Node: Prisma, Sequelize o SQL directo; para Spring Boot: Spring Data JPA), frontend (React, Vue o JavaScript puro), seguridad (sesiones con cookie HttpOnly o JWT, y control de roles/alcance) e infraestructura (Docker y, solo si se justifica, Kubernetes).
Para cada tecnología explica función, ventajas, desventajas y justificación.
Presenta la propuesta final en una tabla y explica cómo se integran las tecnologías.
Considera que somos estudiantes con tiempo limitado y que la prioridad es entregar una aplicación funcional.
Guarda en docs/PROPUESTA_STACK.md. No generes código hasta que autoricemos el stack.
```

### 6.5 Sprint 5 — Plan de actuación

```text
Hemos revisado y aprobado el análisis, la matriz de actores, la arquitectura y el stack.
Genera un plan de actuación para LabControl dividido en fases y tareas.
Para cada tarea indica: identificador, descripción, archivos a crear o modificar, dependencias, resultado esperado, criterios de terminación y pruebas.
Orden: configuración, base de datos, usuarios y roles, inventario, solicitudes y autorización, entregas/devoluciones y equipos dañados, historial, frontend, integración y pruebas.
Las tareas deben ser pequeñas y verificables.
Genera docs/PLAN_DESARROLLO.md. No ejecutes ninguna tarea todavía.
```

### 6.6 Sprint 6 — Plantilla de ejecución de tarea

```text
Ejecuta exclusivamente la tarea [ID] del documento docs/PLAN_DESARROLLO.md.
Antes de modificar archivos: revisa la estructura actual, comprueba las dependencias, identifica los archivos a modificar y explica brevemente cómo la implementarás.
Después desarrolla la funcionalidad.
Al terminar: ejecuta las pruebas correspondientes, verifica que no se afectó lo anterior, identifica errores o advertencias, documenta los archivos modificados y genera un informe en docs/informes/INFORME_[ID].md.
No continúes con la siguiente tarea sin mi autorización.
```

### 6.7 Sprint 7 — Plantilla de interfaz

```text
Ejecuta exclusivamente la tarea [ID] del plan (interfaces de [módulo]).
Usa los endpoints ya implementados y documentados; no cambies el backend sin avisarme.
Incluye validación de formularios, manejo de errores y mensajes claros al usuario.
Muestra solo las opciones permitidas para el rol del usuario autenticado.
Al terminar, genera el informe de ejecución y espera mi autorización.
```

**Prompt aparte de integración:** configurar CORS, variables de entorno del cliente y el
cliente HTTP centralizado (interceptores de token y manejo de 401/403).

### 6.8 Sprint 8 — Pruebas y README

```text
Genera un plan de pruebas para LabControl que cubra: funcionamiento del frontend y del backend, comunicación entre ambos, almacenamiento correcto de datos, operaciones principales, cumplimiento de reglas de negocio, respeto de permisos por rol y ausencia de errores críticos.
Crea una colección de Postman y pruebas automatizadas para los flujos críticos (solicitar, autorizar, entregar, devolver, devolver dañado).
Ejecuta las pruebas, reporta resultados y documenta fallos. No corrijas nada sin mi aprobación.
```

```text
Redacta el README.md con: descripción, requisitos, instalación paso a paso, variables de entorno (sin valores reales), cómo ejecutar migraciones y datos de ejemplo, cómo correr la aplicación y las pruebas, y usuarios de prueba por rol.
```

---

## 7. Convenciones de trabajo

### 7.1 Estructura del repositorio

```text
labcontrol/
├── README.md
├── .gitignore
├── docs/
│   ├── PLAN_PROYECTO.md          ← este documento (mapa maestro)
│   ├── BITACORA.md               ← índice de avances e informes
│   ├── DECISIONES.md             ← registro de decisiones (D-xx, G-xx)
│   ├── interacciones_ia.md       ← evidencia de prompts y respuestas
│   ├── ANALISIS_PROBLEMA.md      ← Sprint 1
│   ├── matriz_actores.md         ← Sprint 2
│   ├── PROPUESTA_ARQUITECTURA.md ← Sprint 3
│   ├── PROPUESTA_STACK.md        ← Sprint 4
│   ├── PLAN_DESARROLLO.md        ← Sprint 5
│   ├── avances/
│   │   ├── _PLANTILLA_AVANCE.md
│   │   └── AAAA-MM-DD_sprint-X_tema.md
│   └── informes/
│       ├── _PLANTILLA_INFORME.md
│       └── INFORME_T-XX.md
├── backend/                      ← desde Sprint 6
└── frontend/                     ← desde Sprint 7
```

### 7.2 Commits

Formato: `tipo: descripción en imperativo` (`feat`, `fix`, `docs`, `test`, `chore`, `refactor`).

Ejemplos:
- `docs: análisis del problema aprobado`
- `feat: autorización de préstamos por docente`
- `test: flujo completo solicitar-autorizar-entregar-devolver`

Un commit por tarea o por bloque lógico. Nunca subir `.env` ni credenciales.

### 7.3 Evidencias

| Evidencia | Dónde |
|---|---|
| Conversación con la IA | `docs/interacciones_ia.md` |
| Avance del día | `docs/avances/` |
| Informe de ejecución de tarea | `docs/informes/INFORME_T-XX.md` |
| Decisión técnica | `docs/DECISIONES.md` |
| Pruebas (Postman, capturas) | `docs/informes/` + carpeta de evidencias |

### 7.4 Definición de "terminado" por tarea

- [ ] Código implementado y ejecutando
- [ ] Prueba manual (Postman/UI) con resultado OK
- [ ] Reglas de negocio afectadas verificadas
- [ ] Sin regresiones en lo anterior
- [ ] Informe `INFORME_T-XX.md` generado
- [ ] Commit hecho
- [ ] Autorización para continuar

---

## 8. Calendario sugerido (12 semanas, ajustable)

| Semana | Foco | Entregable |
|---|---|---|
| 1 | Sprint 0 + inicio Sprint 1 | Repo, README, análisis en borrador |
| 2 | Sprint 1 + Sprint 2 | Análisis aprobado, matriz de actores |
| 3 | Sprint 3 | Propuesta de arquitectura |
| 4 | Sprint 4 + Sprint 5 | Stack aprobado, plan de desarrollo |
| 5–6 | Sprint 6 (T-01 a T-05) | Config, BD, auth, inventario, disponibilidad |
| 7–8 | Sprint 6 (T-06 a T-10) | Solicitudes, autorización, entregas, devoluciones, historial |
| 9–10 | Sprint 7 (T-11 a T-16) | Frontend integrado |
| 11 | Sprint 8 (T-17) | Pruebas y correcciones |
| 12 | Sprint 8 (T-18) | README final, demo y entrega |

> Si el equipo es de una sola persona, priorizar backend + flujo central y recortar pantallas
> secundarias. Si son dos, dividir backend/frontend a partir del Sprint 6.

---

## 9. Riesgos y mitigación

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Alcance inflado por la IA (correo, QR, móvil) | Alto | Recortar en Sprint 1; congelar alcance v1 |
| Stack desconocido | Alto | Elegir lo que se domina; spike de 1 día si hay duda |
| Cambios de estado inconsistentes | Alto | Servicio central de transiciones + transacciones + RN-07 |
| Falta de tiempo | Alto | Recortar funciones, nunca el flujo central |
| Pérdida de evidencia de las interacciones | Medio | Registrar cada sesión el mismo día |
| Credenciales en el repo | Alto | `.env` en `.gitignore` desde el primer commit |
| Pruebas solo al final | Medio | Probar cada tarea en Postman antes de avanzar |
| Conflictos de permisos mal resueltos | Medio | Cerrar G-01…G-06 antes del Sprint 3 |

---

## 10. Checklist final de entrega

- [ ] 1. Interacciones con la IA (prompts, respuestas y correcciones) — `docs/interacciones_ia.md`
- [ ] 2. `matriz_actores.md`
- [ ] 3. Análisis del problema
- [ ] 4. Arquitectura
- [ ] 5. Stack
- [ ] 6. Plan de actuación
- [ ] 7. Informes de ejecución
- [ ] 8. Repositorio con historial de commits
- [ ] 9. Aplicación funcional
- [ ] 10. `README.md` final

---

## 11. Próximo paso inmediato

1. Sprints 0 a 5 cerrados y documentados (`docs/PLAN_DESARROLLO.md` aprobado).
2. Autorizar la ejecución de **`T-01`** (Sprint 6): inicializar workspaces, verificar/instalar PostgreSQL y validar `/api/health`.
3. Ejecutar una o dos tareas por sesión con informe en `docs/informes/INFORME_T-XX.md`, pruebas en verde y commit antes de avanzar.
