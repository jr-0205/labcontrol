# LabControl — Matriz de actores, responsabilidades y permisos

| Campo | Contenido |
|---|---|
| Versión | 1.1 (revisada por el equipo) |
| Fecha | 2026-12-09 |
| Sprint | 2 — Actores y permisos |
| Estado | Revisado por el equipo — pendiente de aprobación |
| Depende de | `docs/ANALISIS_PROBLEMA.md`, `docs/PLAN_PROYECTO.md`, `docs/DECISIONES.md` |
| No cubre | Arquitectura, stack, modelo de datos, endpoints, plan de tareas |

---

## 1. Resumen

Este documento cierra quién puede hacer qué en LabControl y con qué alcance de datos. Define cuatro actores usuarios —alumno, docente, encargado de laboratorio y administrador—, dos actores secundarios que no inician sesión —institución y profesor/supervisor— y las responsabilidades de cada uno dentro del flujo solicitud → autorización → entrega → devolución. La matriz convierte cada permiso en una decisión verificable: sin sesión se responde 401, con sesión pero sin permiso se responde 403, y solo la operación autorizada responde 200/201. Se incorporan como cerradas las decisiones G-01 a G-11 y Q-03 a Q-08, y las reglas nuevas RN-17 a RN-21. También se resuelven los conflictos de permisos que podrían romper la separación de funciones antes de diseñar la arquitectura. La v1 mantiene roles excluyentes: una persona con dos responsabilidades usa dos cuentas.

---

## 2. Actores

| Actor | Tipo | Descripción | Necesidad principal | ¿En la v1? | ¿Usuario del sistema? |
|---|---|---|---|---|---|
| Alumno | Primario | Estudiante matriculado en un grupo con un docente asignado. Solicita equipos y responde por su uso y devolución. | Saber qué puede solicitar, pedirlo con fecha de devolución y seguir el estado sin preguntar a terceros. | Sí | Sí |
| Docente | Primario | Responsable de uno o más grupos. Decide sobre las solicitudes de los alumnos de esos grupos. | Autorizar o rechazar con contexto y dejar constancia de su decisión. | Sí | Sí |
| Encargado de laboratorio | Primario | Responsable físico del inventario. Entrega, recibe, registra daños y revisa equipos. | Entregar y recibir con certeza de quién tiene cada equipo y en qué estado vuelve. | Sí | Sí |
| Administrador | Primario | Gestiona usuarios, catálogo, parámetros y auditoría básica. | Mantener usuarios e inventario confiables y responder con evidencia ante pérdidas o daños. | Sí | Sí |
| Institución | Secundario | Entidad propietaria de los equipos y de las políticas de préstamo. | Trazabilidad patrimonial y evidencia para auditoría o reclamos. | Sí, como beneficiario | No |
| Profesor/supervisor | Secundario | Docente supervisor del proyecto o autoridad académica que revisa resultados. | Consultar el avance y los reportes del proyecto. | Parcial: solo consulta fuera de la app | No |

> La institución y el profesor/supervisor **no son usuarios del sistema**: no tienen cuenta, no inician sesión y no ejecutan operaciones. Su interés se satisface con los reportes que el administrador o el encargado obtienen de la aplicación. Si en el futuro requieren acceso directo, se evaluará como un rol nuevo fuera de la v1.

---

## 3. Responsabilidades por actor

| Actor | Qué decide | Qué ejecuta | De qué responde |
|---|---|---|---|
| Alumno | Qué equipos solicita, con qué motivo y qué fecha de devolución propone; si cancela mientras la solicitud está `PENDIENTE`. | Crear solicitud; consultar sus solicitudes; cancelar una solicitud propia `PENDIENTE`; reportar una incidencia; consultar su historial. | Veracidad del motivo y la fecha; custodia y uso correcto del equipo; devolución en la fecha comprometida. |
| Docente | Autorizar, rechazar o anular una solicitud `AUTORIZADA` de un alumno de sus grupos; priorizar su bandeja. | Consultar solicitudes de sus grupos; autorizar o rechazar con observación; anular una `AUTORIZADA` antes de la entrega con motivo; consultar el historial de sus grupos; reportar una incidencia. | Decidir dentro del plazo de 48 h hábiles; autorizar solo solicitudes de sus grupos y nunca la propia. |
| Encargado de laboratorio | Si entrega un equipo tras revalidar disponibilidad; si recibe conforme o dañado; cuál es el resultado de una revisión. | Registrar entrega; registrar devolución; registrar devolución con daño; registrar revisión de equipo `EN_REVISION`; validar incidencias; consultar inventario, historial global y reportes. | Estado físico registrado en cada acto; custodia del equipo; exactitud de la devolución y del daño. |
| Administrador | Alta, edición y desactivación de usuarios; alta, edición y baja lógica de equipos; valores de parámetros; reasignación de docente; anulación de una `AUTORIZADA`. | Gestionar usuarios y roles; gestionar categorías y equipos; dar de baja equipos; cambiar parámetros; reasignar solicitudes; anular solicitudes `AUTORIZADA`; registrar revisión; auditar historial y reportes. | Integridad del catálogo y de los usuarios; configuración correcta; evidencia de auditoría. No sustituye la decisión académica del docente. |

> El paso `PENDIENTE` → `VENCIDA` lo ejecuta el sistema por el paso del tiempo (RN-10, G-05). No es un actor con sesión: el movimiento se registra como acción del sistema y queda en el historial.

---

## 4. Decisiones de gobernanza cerradas

| ID | Decisión cerrada | Efecto en permisos |
|---|---|---|
| G-01 / Q-01 | El docente autoriza únicamente solicitudes de alumnos de los grupos que tiene asignados. El administrador puede reasignar una solicitud a otro docente, pero no autorizar en su nombre. Si además es docente de un grupo, debe usar su cuenta docente por la regla de roles excluyentes. | Autorizar y rechazar: solo el docente con `docente_id` igual al de la solicitud y grupo coincidente. Docente de otro grupo: 403. Docente autor de la solicitud: 403. Administrador: puede reasignar, no autorizar; autorizar le responde 403. |
| G-02 / Q-02 | El alumno solo cancela solicitudes `PENDIENTE`. Una solicitud `AUTORIZADA` solo puede anularla el docente asignado o el administrador, antes de la entrega y con motivo obligatorio; pasa a `CANCELADA` y los equipos siguen `DISPONIBLE`. | Cancelar: alumno, solo propias y solo `PENDIENTE`. Anular: docente asignado o administrador. Alumno y encargado: 403. Si la solicitud ya está `EN_PRESTAMO`: 409. |
| G-03 | Solo el administrador da de baja equipos (baja lógica). Se bloquea si el equipo tiene préstamo activo (RN-06). | Baja directa de un equipo: administrador. Docente, alumno y encargado: 403. Equipo `PRESTADO`: 409 por RN-06. La baja por revisión de un equipo `EN_REVISION` se rige por G-07. |
| G-04 | El encargado marca el equipo como dañado al recibir la devolución. Docente y alumno solo pueden reportar una incidencia, que no cambia el estado del equipo. | Devolución con daño: solo encargado. Incidencia: cualquier usuario autenticado; no cambia el estado del equipo ni la solicitud. |
| G-05 | Si el docente no responde, la solicitud `PENDIENTE` pasa a `VENCIDA` a las 48 h hábiles (configurable). | El sistema ejecuta la transición. Una solicitud `VENCIDA` ya no puede autorizarse (409). El administrador configura las horas (RN-13). |
| G-06 | No se crea un actor auditor separado en la v1; el administrador cumple la función de auditoría. | El administrador accede al historial global y a los reportes. Nadie edita ni elimina el historial (RN-15). |
| G-07 / Q-06 | El encargado registra la revisión de un equipo `EN_REVISION`: vuelve a `DISPONIBLE` si es apto o pasa a `BAJA` si es irreparable. El administrador también puede hacerlo. La revisión exige observación. | Registrar revisión: encargado y administrador. Alumno y docente: 403. `EN_REVISION` → `PRESTADO` directo: 409. La observación es obligatoria. |
| G-08 / Q-03 | En la v1 la devolución es total por solicitud: todos los equipos en un solo acto, aunque cada equipo se registra individualmente como conforme o dañado. La devolución parcial queda como futuro. | Una sola devolución cierra la solicitud. No se aceptan devoluciones parciales: 400/409. El encargado registra el resultado por equipo dentro de ese acto. |
| G-09 / Q-04 | Un préstamo cuya fecha de devolución pasó se muestra como "atrasado" (indicador visual y en el historial); no bloquea automáticamente al alumno ni cambia el estado. El encargado registra la devolución tardía con observación. | El atraso es un indicador de lectura: no altera permisos ni estados. La devolución tardía exige observación del encargado. |
| G-10 / Q-05 | Cualquier usuario autenticado puede reportar una incidencia sobre un equipo; la incidencia no cambia el estado. El encargado la valida al recibir y, si corresponde, registra el daño. | Reportar incidencia: los cuatro roles. Validar la incidencia: encargado. La validación no cambia el estado por sí sola; el daño se registra en la devolución. |
| Q-07 / D-09 | Las 48 h hábiles se calculan de lunes a viernes, sin feriados en la v1; el número de horas es configurable. | Solo el administrador cambia el parámetro (RN-13). El cálculo del plazo no otorga ni quita permisos. |
| G-11 / Q-08 | Un alumno puede tener como máximo 2 solicitudes activas a la vez (`PENDIENTE`, `AUTORIZADA` o `EN_PRESTAMO`), valor configurable. Se registra como RN-17 y se relaciona con RF-08. | Alumno con 2 solicitudes activas: crear una tercera responde 409. Docente, encargado y administrador no crean solicitudes. |

> Q-01 y Q-02 quedan absorbidas por G-01 y G-02; Q-03 a Q-05 y Q-08 por G-08 a G-11. Las decisiones se documentan como cerradas y ya figuran como "Aceptada" en `DECISIONES.md`.

---

## 5. Matriz de permisos por operación

**Cómo leerla:** `✅` = permitido; `❌` = prohibido y responde 403; `solo propias` y `solo sus grupos` = permitido únicamente con ese filtro obligatorio, validado en el servidor.

| # | Operación | Alumno | Docente | Encargado | Administrador | Regla |
|---|---|---|---|---|---|---|
| 1 | Crear usuario | ❌ | ❌ | ❌ | ✅ | RF-02 |
| 2 | Editar usuario | ❌ | ❌ | ❌ | ✅ | RF-02 |
| 3 | Desactivar usuario | ❌ | ❌ | ❌ | ✅ | RF-02; RN-14 |
| 4 | Ver inventario | ✅ | ✅ | ✅ | ✅ | RF-06; RN-11 |
| 5 | Crear equipo | ❌ | ❌ | ❌ | ✅ | RF-05; RN-01 |
| 6 | Editar equipo | ❌ | ❌ | ❌ | ✅ | RF-05; RN-07 |
| 7 | Dar de baja un equipo | ❌ | ❌ | ❌ | ✅ | RF-07; RN-06; G-03 |
| 8 | Ver disponibilidad | ✅ | ✅ | ✅ | ✅ | RF-06; RN-01 |
| 9 | Crear solicitud | ✅ | ❌ | ❌ | ❌ | RF-08; RN-08; RN-09; RN-17 |
| 10 | Ver solicitudes propias | solo propias | ❌ | ❌ | ❌ | RF-09; RN-02 |
| 11 | Ver todas las solicitudes | ❌ | solo sus grupos | ✅ | ✅ | RF-11; G-01 |
| 12 | Cancelar solicitud `PENDIENTE` | solo propias | ❌ | ❌ | ❌ | RF-10; RN-02; G-02 |
| 13 | Anular solicitud `AUTORIZADA` | ❌ | solo sus grupos | ❌ | ✅ | G-02; RN-21; RN-07 |
| 14 | Autorizar solicitud | ❌ | solo sus grupos | ❌ | ❌ | RF-12; RN-03; G-01 |
| 15 | Rechazar solicitud | ❌ | solo sus grupos | ❌ | ❌ | RF-12; RN-03; RN-07 |
| 16 | Registrar entrega | ❌ | ❌ | ✅ | ❌ | RF-14; RN-01; RN-04; RN-16 |
| 17 | Registrar devolución | ❌ | ❌ | ✅ | ❌ | RF-15; RN-04; Q-03 |
| 18 | Registrar devolución con daño | ❌ | ❌ | ✅ | ❌ | RF-16; RN-05; G-04; Q-03 |
| 19 | Registrar revisión de equipo | ❌ | ❌ | ✅ | ✅ | RF-17; RN-12; G-07 |
| 20 | Reportar incidencia | ✅ | ✅ | ✅ | ✅ | RF-18; RN-20; G-04; G-10 |
| 21 | Ver historial propio | solo propias | solo propias | solo propias | ✅ | RF-19; RN-07; RN-15 |
| 22 | Ver historial de sus grupos | ❌ | solo sus grupos | ❌ | ❌ | RF-19; G-01 |
| 23 | Ver historial global | ❌ | ❌ | ✅ | ✅ | RF-19; G-06 |
| 24 | Gestionar parámetros | ❌ | ❌ | ❌ | ✅ | RN-13; RNF-08 |
| 25 | Ver reportes | ❌ | ❌ | ✅ | ✅ | RF-20; G-06 |
| 26 | Activar usuario | ❌ | ❌ | ❌ | ✅ | RF-02; RN-14 |
| 27 | Gestionar grupos y asignaciones | ❌ | ❌ | ❌ | ✅ | G-01; P-04 |
| 28 | Reasignar solicitud a otro docente | ❌ | ❌ | ❌ | ✅ | G-01 |

**Notas de la matriz**

- El administrador **no autoriza** en nombre de otro docente (fila 14): solo reasigna. Si una persona acumula los roles de administrador y docente, necesita dos cuentas por la regla de roles excluyentes.
- El administrador **no registra entregas ni devoluciones** (filas 16 a 18): supervisa en modo lectura. La custodia física es del encargado (RN-04).
- El administrador **sí registra revisiones** de equipos `EN_REVISION` (fila 19) por decisión G-07. No es una entrega ni una devolución.
- RF-03 (cambio de contraseña) está disponible para los cuatro roles, pero solo sobre la cuenta propia; no es una operación diferenciada por rol y por eso no ocupa una fila.
- La baja directa de un equipo `DISPONIBLE` es del administrador (fila 7). La baja de un equipo `EN_REVISION` por resultado irreparable la registra el encargado o el administrador como revisión (fila 19), no como baja administrativa.

**Criterio de prueba de cada permiso**

| Situación de la prueba | Código esperado |
|---|---|
| Sin sesión, sesión expirada o usuario desactivado | 401 |
| Sesión válida con rol sin permiso para la operación | 403 |
| Sesión válida que intenta leer o modificar un registro ajeno existente | 403 |
| Registro inexistente | 404 |
| Operación permitida y datos válidos | 200 o 201 |
| Alumno supera el límite de RN-17 | 409 |
| Transición de estado no permitida (por ejemplo, entregar una solicitud no `AUTORIZADA`) | 409 |
| Datos inválidos (fecha pasada, equipo repetido, falta de motivo) | 400 o 422 |

> Un registro ajeno **existente** responde 403, no 404. Ocultarlo como 404 impediría distinguir un problema de permisos de un recurso inexistente y haría la prueba de RNF-01 ambigua. El 404 se reserva para lo que realmente no existe.

---

## 6. Matriz actor × módulo

Niveles: **sin acceso** · **lectura** · **lectura y operación** · **administración**.

| Módulo | Alumno | Docente | Encargado | Administrador | Nota |
|---|---|---|---|---|---|
| Usuarios y grupos | sin acceso | sin acceso | sin acceso | administración | El administrador crea, edita, activa y desactiva usuarios, y mantiene la relación alumno-grupo-docente (RF-02, P-04). |
| Inventario | lectura | lectura | lectura | administración | El estado del equipo cambia por el flujo, no por edición libre. |
| Solicitudes | lectura y operación (propias) | lectura (sus grupos) | lectura (global) | lectura y operación (reasignar y anular) | El alumno crea y cancela; el administrador no crea solicitudes. |
| Autorizaciones | sin acceso | lectura y operación | sin acceso | lectura y operación (reasignar y anular; no autorizar) | G-01 separa la decisión académica de la administración. |
| Entregas y devoluciones | sin acceso | sin acceso | lectura y operación | lectura | RN-04: solo el encargado ejecuta; el administrador supervisa. |
| Equipos dañados | lectura y operación (solo reportar incidencia) | lectura y operación (solo reportar incidencia) | lectura y operación (daño y revisión) | lectura y operación (revisión) | G-04 y G-07. |
| Historial | lectura (propias) | lectura (sus grupos) | lectura (global) | lectura (global, auditoría) | RN-15: inmutable para todos. |
| Parámetros | sin acceso | sin acceso | sin acceso | administración | RN-13. |
| Reportes | sin acceso | sin acceso | lectura | lectura | RF-20. |

---

## 7. Reglas de visibilidad y alcance de datos

### 7.1 Alcance por rol

| Rol | Filas que ve | Alcance | Intento de acceso a un registro ajeno |
|---|---|---|---|
| Alumno | Sus solicitudes, los movimientos de esas solicitudes y sus propias incidencias. | `own` | 403 si el registro existe; 404 solo si no existe. |
| Docente | Solicitudes de alumnos de sus grupos, movimientos de esas solicitudes e historial de esos grupos. | `grupo` | 403 si la solicitud es de otro grupo; 403 si intenta autorizar fuera de su grupo. |
| Encargado | Todas las solicitudes en operación, inventario completo, historial global y reportes. | `global operativo` | 403 en usuarios y parámetros, que están fuera de su alcance. |
| Administrador | Todas las filas de todos los módulos, incluidos usuarios, parámetros, historial y reportes. | `global` | No aplica dentro de la v1; sí se valida que no pueda editar el historial (RN-15). |

Definiciones:

- **`own`:** el registro pertenece al usuario autenticado por `alumno_id`, `reportado_por` o autoría del movimiento.
- **`grupo`:** el registro pertenece a una solicitud cuyo `docente_id` coincide con el docente autenticado y cuyo alumno pertenece a uno de sus grupos.
- **`global`:** el rol puede leer todas las filas, sin filtro de propiedad.

### 7.2 Reglas de aplicación

1. **El filtro de la lista no es la seguridad.** Cada consulta de detalle y cada operación valida de nuevo la propiedad o el grupo en el servidor. Cambiar un identificador en la URL no debe devolver datos ajenos (RNF-01).
2. **El ocultamiento en la interfaz es solo experiencia de usuario.** Que un botón no se muestre no impide la operación: el backend debe rechazarla igual.
3. **El rechazo se registra en el log del servidor** para diagnóstico; no es un requisito funcional de la v1 y nunca expone datos al usuario.
4. **El historial se lee, no se edita.** Ningún rol, incluido el administrador, puede modificar o eliminar movimientos (RN-15). Una corrección se registra como un movimiento nuevo que referencia al anterior.
5. **Un usuario desactivado conserva su historial.** Sus movimientos siguen siendo consultables por los roles autorizados (RN-14).

### 7.3 Autenticación frente a autorización

- **Autenticación** responde "¿quién eres?". Se supera con credenciales válidas y una sesión vigente. Si falta la sesión, la sesión expiró o el usuario fue desactivado, la respuesta es **401**.
- **Autorización** responde "¿qué puedes hacer tú, con este rol, sobre este registro?". Se supera solo si el rol tiene la operación y el registro está dentro de su alcance. Si la identidad es válida pero falta el permiso, la respuesta es **403**.
- Ejemplo: un alumno autenticado que abre la solicitud de otro alumno recibe **403**, no 401: su identidad es correcta, lo que falla es la autorización. Un usuario desactivado con una sesión abierta recibe **401** en su siguiente operación, porque su identidad dejó de ser válida (RN-14, RNF-03).

---

## 8. Conflictos de permisos detectados y resolución

| # | Situación | Riesgo | Resolución concreta |
|---|---|---|---|
| 1 | Docente que también es alumno: una persona con rol docente necesita solicitar un equipo. | Si se le asignan dos roles, podría autorizar su propia solicitud y romper RN-03; la bandeja mezclaría permisos incompatibles. | Roles excluyentes: dos cuentas, una docente y otra alumno. El sistema valida `alumno_id != docente_id` en la autorización y no existe un rol combinado. |
| 2 | Administrador que quiere autorizar una solicitud para agilizar. | Sustituye la decisión académica del docente, rompe G-01 y deja la autorización sin responsable pedagógico. | 403 en autorizar y rechazar. Solo puede reasignar a otro docente. Si no hay docente disponible, la solicitud sigue `PENDIENTE` y caduca por RN-10. La interfaz no muestra "Autorizar" al administrador. |
| 3 | Encargado que quiere dar de baja un equipo inservible. | Baja sin control patrimonial y pérdida de evidencia sobre el estado del equipo. | La baja directa de un equipo `DISPONIBLE` es solo del administrador (403). Si el equipo está `EN_REVISION`, el encargado registra la revisión con resultado `BAJA` y observación (G-07); es el único camino de baja que puede ejecutar. Si está `DISPONIBLE`, reporta el caso y solicita la baja al administrador. Se distingue "baja administrativa" de "baja por revisión". |
| 4 | Docente que intenta registrar la entrega porque tiene el equipo en la mano. | Se pierde la separación de custodia y la revalidación de disponibilidad que hace el encargado; contradice RN-04. | 403. Solo el encargado registra entregas y devoluciones. El docente consulta el estado; si hay urgencia, el encargado ejecuta el acto. |
| 5 | Alumno que ya tiene dos solicitudes activas e intenta crear una tercera. | Acaparamiento de equipos y competencia desleal entre alumnos. | RN-17: se cuentan `PENDIENTE`, `AUTORIZADA` y `EN_PRESTAMO` en una sola transacción; la tercera responde 409 con mensaje claro. Al cerrarse una solicitud (`CANCELADA`, `RECHAZADA`, `VENCIDA`, `DEVUELTA`, `DEVUELTA_CON_DANO`) se libera cupo. El valor 2 es configurable por el administrador. |
| 6 | Dos encargados entregan el mismo equipo desde dos sesiones simultáneas. | Doble préstamo, equipo vinculado a dos solicitudes y estados inconsistentes. | RN-16: la validación de disponibilidad y el cambio a `PRESTADO` ocurren en una sola transacción; solo la primera entrega gana y la segunda recibe 409 sin modificar nada. Se prueba con dos sesiones concurrentes. |
| 7 | Usuario desactivado que mantiene una sesión abierta. | Sigue operando con un token válido y puede ejecutar transiciones después de perder el rol. | RN-14 y RNF-03: se valida `activo` en cada operación o se invalida la sesión al desactivar. La siguiente operación responde 401, no 403, porque la identidad ya no es válida. El historial del usuario se conserva. |
| 8 | Docente que autoriza su propia solicitud, por datos heredados o por una cuenta mal configurada. | Autocontrol: la misma persona pide y aprueba, en contra de RN-03. | Validación doble: `solicitud.alumno_id != actor.id` y `solicitud.docente_id == actor.id`. Si coincide, 403. El administrador reasigna a otro docente. No se habilita la autoautorización ni siquiera con rol administrador. |
| 9 | Docente de otro grupo que abre por URL una solicitud que no le corresponde. | IDOR: decisión sobre un alumno que no es suyo y pérdida de responsabilidad académica. | 403 si la solicitud existe; 404 solo si no existe. La validación de grupo se repite en el detalle y en cada acción, no solo en la bandeja. |
| 10 | Alumno que quiere anular una solicitud ya `AUTORIZADA` porque ya no necesita el equipo. | Cancelación unilateral después de la decisión del docente; equipos comprometidos para otro alumno. | 403. Debe solicitarlo al docente asignado o al administrador, que anulan con motivo antes de la entrega (G-02). La solicitud pasa a `CANCELADA` y los equipos siguen `DISPONIBLE`. Si ya está `EN_PRESTAMO`, 409 y se tramita como devolución. |
| 11 | Encargado que quiere crear o editar un equipo, o dar de alta a un alumno, para corregir datos. | Mezcla de funciones y datos de inventario o usuarios inconsistentes. | 403 en usuarios y en alta o edición de equipos. Reporta la corrección al administrador. Conserva lectura de inventario y operación del flujo, incluidos daño y revisión. |

---

## 9. Trazabilidad de requerimientos

| RF | Nombre | Actores que intervienen | Reglas y decisiones aplicables |
|---|---|---|---|
| RF-01 | Inicio y cierre de sesión | Alumno, docente, encargado, administrador | RN-14; RNF-01; RNF-03 |
| RF-02 | Administración de usuarios y roles | Administrador | RN-14; RNF-01 |
| RF-03 | Cambio de contraseña | Alumno, docente, encargado, administrador (solo cuenta propia) | RNF-02 |
| RF-04 | Catálogo de categorías | Administrador | — |
| RF-05 | Registro y edición de equipos | Administrador | RN-01; RN-07; RN-11 |
| RF-06 | Consulta de inventario y disponibilidad | Alumno, docente, encargado, administrador | RN-01; RN-11 |
| RF-07 | Baja lógica de equipos | Administrador | RN-06; RN-11; G-03 |
| RF-08 | Creación de solicitud | Alumno | RN-01; RN-08; RN-09; RN-17 |
| RF-09 | Consulta de solicitudes propias | Alumno | RN-02 |
| RF-10 | Cancelación de solicitud | Alumno | RN-02; RN-07; RN-21; G-02 |
| RF-11 | Bandeja del docente | Docente | RN-03; RN-10; G-01 |
| RF-12 | Autorización o rechazo | Docente | RN-03; RN-07; G-01 |
| RF-13 | Vencimiento de solicitudes | Sistema; docente (consulta); administrador (parámetro) | RN-10; RN-13; G-05; D-09 |
| RF-14 | Registro de entrega | Encargado | RN-01; RN-04; RN-16 |
| RF-15 | Devolución conforme | Encargado | RN-04; RN-18; G-08 |
| RF-16 | Devolución con daño | Encargado | RN-05; RN-07; RN-18; RN-20; G-04; G-08 |
| RF-17 | Revisión de equipo dañado | Encargado, administrador | RN-12; G-07 |
| RF-18 | Reporte de incidencia | Alumno, docente, encargado, administrador | RN-20; G-04; G-10 |
| RF-19 | Historial de movimientos | Alumno (propias), docente (sus grupos), encargado (global), administrador (global) | RN-07; RN-14; RN-15; G-06 |
| RF-20 | Reporte básico consolidado | Encargado, administrador | G-06 |
| RF-21 | Anulación de solicitud autorizada | Docente, administrador | RN-21; G-02 |

---

## 10. Reglas nuevas o ajustadas

### 10.1 RN-17 — Límite de solicitudes activas

| Campo | Contenido |
|---|---|
| Regla | Un alumno puede tener como máximo 2 solicitudes activas a la vez. Se consideran activas `PENDIENTE`, `AUTORIZADA` y `EN_PRESTAMO`. El valor es configurable por el administrador. |
| Origen | Q-08, cerrada por el equipo. |
| RF relacionado | RF-08. |
| Verificación | Con 2 solicitudes activas, una tercera creación responde 409 y no deja registro parcial. Al cancelar, rechazar, vencer o devolver una solicitud, el alumno recupera un cupo. Al cambiar el parámetro a 1, el sistema rechaza la segunda sin modificar la lógica. |
| Estado | Incorporada en `ANALISIS_PROBLEMA.md` §9 y en RF-08; el parámetro queda dentro de RN-13 y RNF-08. |

### 10.2 Reglas operativas derivadas

| ID | Regla | Origen | Efecto | Estado |
|---|---|---|---|---|
| RN-18 | La devolución es total por solicitud: todos los equipos se devuelven en un solo acto, aunque cada uno se registre como conforme o dañado. La devolución parcial queda fuera de la v1. | Q-03 | El encargado no puede cerrar la solicitud con equipos pendientes; la operación parcial se rechaza. | Incorporada en `ANALISIS_PROBLEMA.md` §9. |
| RN-19 | Un préstamo con fecha de devolución vencida se muestra como "atrasado" y se registra en el historial; no bloquea al alumno ni cambia el estado automáticamente. La devolución tardía exige observación del encargado. | Q-04 | El atraso es un indicador de lectura; no modifica permisos ni transiciones. | Incorporada en `ANALISIS_PROBLEMA.md` §9. |
| RN-20 | Cualquier usuario autenticado puede reportar una incidencia sobre un equipo. La incidencia no cambia el estado del equipo ni de la solicitud; el encargado la valida y, si corresponde, registra el daño en la devolución. | Q-05 | Reportar incidencia no requiere rol especial; validar y marcar daño es del encargado. | Incorporada en `ANALISIS_PROBLEMA.md` §9. |
| RN-21 | Una solicitud `AUTORIZADA` solo puede anularse por el docente asignado o el administrador, antes de la entrega y con motivo obligatorio. Pasa a `CANCELADA` y los equipos siguen `DISPONIBLE`. | G-02 / Q-02 | Alumno y encargado reciben 403; después de `EN_PRESTAMO` la operación es 409. | Incorporada en `ANALISIS_PROBLEMA.md` §9 y en su diagrama de estados. |

### 10.3 Reglas existentes que quedan ajustadas por las decisiones cerradas

| Regla | Ajuste | Origen |
|---|---|---|
| RN-03 | Se cierra el alcance: autoriza solo el docente asignado del grupo. La expresión "o admin con permiso" no habilita al administrador a autorizar; solo a reasignar. | G-01 |
| RN-04 | Se mantiene: solo el encargado registra entregas y devoluciones. El administrador supervisa en lectura y no ejecuta estos actos. | RN-04 original |
| RN-10 | Se cierra el cálculo: 48 h hábiles de lunes a viernes, sin feriados en la v1, con el número de horas configurable. | Q-07 / D-09 |
| RN-12 | Se cierra el rol: la revisión de un equipo `EN_REVISION` la registra el encargado o el administrador, siempre con observación. | G-07 |
| RN-14 | Se refuerza: un usuario desactivado pierde la sesión en su siguiente operación y recibe 401. | RNF-03; D-11 |

> RN-17 a RN-21 quedaron incorporadas al análisis como reglas de la v1. Cualquier cambio de numeración debe actualizar también `ANALISIS_PROBLEMA.md` y `PLAN_PROYECTO.md` para no romper la trazabilidad.

---

## 11. Pendientes y supuestos

| ID | Pendiente o supuesto | Supuesto adoptado | Impacto si cambia |
|---|---|---|---|
| P-01 | ¿La reasignación de una solicitud a otro docente reinicia el plazo de 48 h hábiles? | No lo reinicia: el plazo se cuenta desde la creación de la solicitud. | Si se reiniciara, habría que registrar la fecha de reasignación y ajustar RN-10. |
| P-02 | ¿El docente ve el historial de un equipo después de que la solicitud de su grupo fue devuelta? | Sí, limitado a los movimientos vinculados a solicitudes de sus grupos; no ve el historial global del equipo. | Si se ampliara, el docente podría inferir préstamos de otros grupos. |
| P-03 | ¿Qué ocurre si la fecha de devolución planificada vence antes de que el encargado registre la entrega? | La solicitud `AUTORIZADA` sigue vigente; el encargado decide entregar o el docente o administrador anulan con motivo. | Si se bloqueara, haría falta una transición adicional no prevista en la v1. |
| P-04 | ¿Quién mantiene la relación alumno-grupo-docente, al no haber integración académica? | El administrador la mantiene dentro de la aplicación, como parte de la gestión de usuarios y grupos. | Si la mantuviera el docente, cambiaría el alcance del módulo de usuarios. |
| P-05 | ¿Una incidencia reportada por alumno o docente requiere validación para considerarse cerrada? | Queda abierta hasta que el encargado la valide; no bloquea el equipo ni la solicitud. | Si bloqueara, se convertiría en una regla de disponibilidad no prevista. |

> No quedan pendientes las decisiones G-01 a G-07 ni Q-03 a Q-08: se documentan como cerradas. Los puntos anteriores son supuestos operativos menores que no cambian la matriz de permisos.


---

## 12. Registro de revisión del equipo

Revisión realizada el **2026-12-09** sobre la propuesta del asistente. Se aceptó la matriz
con los siguientes ajustes:

| # | Observación | Corrección aplicada |
|---|---|---|
| 1 | Faltaban operaciones de activación de usuario, gestión de grupos y reasignación de solicitudes. | Se agregaron las operaciones 26, 27 y 28 a la matriz. |
| 2 | La tabla de trazabilidad repetía el mismo RF como si fuera una regla aplicable. | Se eliminaron las autorreferencias y quedaron solo RN-xx, RNF-xx y G-xx. |
| 3 | El origen de RN-14 citaba G-05 (caducidad), que no tiene relación con la desactivación de usuarios. | Se corrigió a RNF-03 y D-11. |
| 4 | Se exigía registrar todo intento denegado como requisito funcional, lo que ampliaba el alcance sin necesidad. | Se redujo a log del servidor para diagnóstico. |
| 5 | RN-18 a RN-21 estaban como "propuestas" y el análisis aún no las recogía. | Se incorporaron al análisis y el estado quedó actualizado. |
| 6 | El módulo de usuarios no incluía la relación alumno-grupo-docente, de la que depende G-01. | Se renombró a "Usuarios y grupos" y se detalló en la matriz. |

**Conclusión:** la matriz se acepta como base para la arquitectura y el modelo de datos.
