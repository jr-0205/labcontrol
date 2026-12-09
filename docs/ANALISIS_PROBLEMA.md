# LabControl — Análisis del problema

| Campo | Contenido |
|---|---|
| Versión | 1.2 (decisiones del Sprint 2 incorporadas) |
| Fecha | 2026-12-09 |
| Sprint | 1 — Análisis del problema |
| Estado | Revisado por el equipo — pendiente de aprobación final |
| Depende de | `docs/PLAN_PROYECTO.md` (visión, flujo central y reglas RN-01…RN-10) |
| No cubre | Permisos detallados (ver `docs/matriz_actores.md`), arquitectura (Sprint 3), stack (Sprint 4), plan de tareas (Sprint 5) |

---

## 1. Resumen ejecutivo

El préstamo de equipos de laboratorio en la institución se gestiona hoy con papel, hojas de cálculo y mensajes, sin un registro único que confirme qué está disponible, quién tiene cada equipo, quién autorizó el préstamo ni en qué estado se devolvió.
Esa informalidad produce préstamos duplicados, equipos que no se localizan, discusiones sobre responsabilidades y daños que se descubren cuando el equipo vuelve a necesitarse.
LabControl responde con una aplicación web acotada que centraliza el inventario y registra el flujo solicitud → autorización → entrega → devolución, con un responsable identificable en cada paso.
La versión 1 prioriza que ese flujo funcione de extremo a extremo y que cada cambio de estado quede en un historial consultable; no pretende ser un sistema institucional completo.
El alcance excluye explícitamente notificaciones, códigos QR, aplicación móvil, firma digital, integración académica y reportería avanzada.
El proyecto se ejecuta con uno o dos estudiantes durante aproximadamente doce semanas, por lo que el análisis, los requerimientos y las reglas se limitan a lo que ese equipo puede construir y probar.
El éxito se medirá por la trazabilidad completa del flujo central, el cumplimiento verificable de las reglas de negocio y la capacidad de responder "quién tiene qué y hasta cuándo" sin recurrir a fuentes informales.

---

## 2. Descripción formal del problema

### 2.1 Situación actual

El control de los equipos de laboratorio (laptops, proyectores, cables y herramientas) se realiza mediante una combinación de registros informales: anotaciones en papel, archivos de hoja de cálculo, mensajes por aplicaciones de mensajería y acuerdos verbales. No existe una fuente única de verdad ni un procedimiento uniforme para solicitar, autorizar, entregar y devolver un equipo.

En la práctica, el interesado pregunta si hay disponibilidad, el docente da su visto bueno por un canal informal, el encargado entrega el equipo y la devolución se anota —cuando se anota— en el mismo soporte disperso. Cada actor conserva su propia versión de lo ocurrido. El resultado es que la disponibilidad se confirma por inspección o por memoria, la autorización no siempre queda asociada a una persona, y la fecha de devolución se pierde entre mensajes.

La institución tampoco dispone de indicadores básicos: no puede medir cuántos préstamos se realizan, cuántos se devuelven tarde, cuántos equipos están dañados ni cuánto tiempo permanece un equipo fuera de servicio. La ausencia de datos impide tomar decisiones de compra, mantenimiento o asignación con fundamento.

### 2.2 Causas

- **Ausencia de un registro centralizado:** la información vive en soportes distintos y no se reconcilia.
- **Inexistencia de un identificador único por equipo:** un mismo equipo puede aparecer con nombres, códigos o descripciones diferentes.
- **Proceso no definido:** no hay pasos obligatorios ni criterios comunes para autorizar, entregar o recibir un equipo.
- **Roles y responsabilidades difusos:** no está claro quién puede autorizar, quién entrega, quién recibe ni quién asume la responsabilidad por un daño.
- **Registro tardío o inexistente:** las anotaciones se hacen después del hecho o se omiten cuando hay presión de tiempo.
- **Dependencia de la memoria y de la disponibilidad de las personas:** la respuesta a "¿quién tiene este equipo?" requiere localizar a alguien que recuerde.
- **Crecimiento del inventario sin un método que lo acompañe:** el volumen de equipos y usuarios supera la capacidad del control manual.

### 2.3 Consecuencias

- **Préstamos duplicados o imposibles:** se compromete un equipo que ya está prestado o se rechaza uno que sí estaba disponible.
- **Equipos no localizados:** se desconoce quién los tiene y desde cuándo, lo que retrasa su recuperación.
- **Interrupciones académicas:** una clase o práctica se queda sin el equipo necesario.
- **Conflictos entre actores:** discusiones sin evidencia sobre quién autorizó, quién entregó o quién devolvió dañado un equipo.
- **Daños no imputables:** un equipo dañado vuelve al catálogo y se presta de nuevo, con riesgo para el siguiente usuario.
- **Pérdida económica y patrimonial:** equipos extraviados o deteriorados sin posibilidad de reclamo o reparación oportuna.
- **Tiempo operativo desperdiciado:** el encargado dedica parte de su jornada a reconstruir información en lugar de atender el laboratorio.
- **Decisiones sin datos:** no se puede justificar la compra, reparación o baja de equipos.
- **Desconfianza en el proceso:** alumnos y docentes perciben el préstamo como un favor informal, no como un servicio con reglas claras.

### 2.4 Afectados

| Afectado | Efecto del problema |
|---|---|
| Alumno | No sabe con certeza si conseguirá el equipo, pierde tiempo preguntando y puede ser señalado por un daño que no cometió. |
| Docente | Autoriza sin contexto suficiente y no tiene forma de verificar el uso o la devolución del equipo que respaldó. |
| Encargado de laboratorio | Asume la carga de conciliar papel, mensajes y memoria; recibe equipos dañados sin trazabilidad. |
| Administrador | No cuenta con inventario confiable ni evidencia para auditorías, reclamos o decisiones de inversión. |
| Institución | Asume pérdidas patrimoniales y un servicio percibido como poco confiable. |

---

## 3. Objetivo general

Diseñar y poner en operación una aplicación web que centralice el inventario de los laboratorios y registre de forma trazable el ciclo de solicitud, autorización, entrega y devolución de equipos, de manera que la comunidad académica pueda saber qué está disponible, quién tiene cada equipo, quién autorizó el préstamo y en qué estado se devolvió.

---

## 4. Objetivos específicos

| ID | Objetivo específico | Verificación |
|---|---|---|
| OE-01 | Registrar el 100% de los equipos del piloto en un inventario único con estado consultable, de modo que solo los equipos `DISPONIBLE` puedan seleccionarse en una solicitud. | Inventario cargado y conciliado con el encargado; una búsqueda de equipos solicitables no muestra equipos en otro estado. |
| OE-02 | Registrar el flujo completo solicitud → autorización → entrega → devolución, asociando el 100% de las transiciones a un responsable, una fecha, el estado anterior, el estado nuevo y una observación cuando corresponda. | Revisión del historial de una muestra de préstamos: todas las transiciones tienen los datos exigidos por RN-07. |
| OE-03 | Eliminar las entregas de equipos no disponibles, de forma que ninguna operación de entrega se complete sobre un equipo fuera de `DISPONIBLE`. | 0 entregas exitosas de equipos `PRESTADO`, `EN_REVISION` o `BAJA` en las pruebas de aceptación (RN-01, RN-16). |
| OE-04 | Asegurar que el 100% de las autorizaciones correspondan al docente asignado y que ningún usuario pueda autorizar una solicitud propia. | Pruebas de permisos: docente no asignado y autor de la solicitud reciben rechazo; docente asignado completa la autorización (RN-03). |
| OE-05 | Garantizar que el 100% de las devoluciones con daño dejen el equipo en `EN_REVISION` y que ningún equipo en ese estado pueda prestarse hasta que se registre su revisión. | Prueba de devolución dañada: el equipo queda `EN_REVISION`, no aparece como solicitable y solo sale de ese estado por revisión (RN-05, RN-12). |
| OE-06 | Permitir que alumno, docente y encargado respondan "quién tiene qué equipo y hasta cuándo" en dos minutos o menos, sin consultar papel ni mensajes. | Prueba de usabilidad con 5 participantes: al menos 4 localizan la respuesta en ≤ 2 min usando solo la aplicación. |
| OE-07 | Entregar la versión 1 en la semana 12 con los entregables documentales de los sprints 1 a 5 aprobados, el flujo central demostrable y cero fallos críticos abiertos. | Checklist de entrega completo, demostración de extremo a extremo y registro de fallos sin defectos críticos pendientes. |

---

## 5. Alcance inicial

### 5.1 Qué incluye

- Autenticación y cierre de sesión para los cuatro actores, con separación de responsabilidades por rol.
- Administración de usuarios: alta, edición, activación, desactivación y asignación de rol.
- Catálogo de categorías y registro de equipos con código de inventario único, nombre, categoría y estado.
- Consulta de inventario y disponibilidad, con filtros por categoría, estado y texto.
- Solicitud de préstamo con uno a tres equipos, motivo y fecha de devolución futura, con un máximo de dos solicitudes activas por alumno.
- Anulación de una solicitud autorizada por el docente asignado o el administrador, antes de la entrega y con motivo.
- Autorización o rechazo de solicitudes por parte del docente asignado, con observación.
- Registro de entrega y de devolución total por solicitud (con resultado individual por equipo) por parte del encargado.
- Registro de devolución con daño y paso del equipo a revisión.
- Registro del resultado de la revisión de un equipo dañado: vuelve a disponible o se da de baja.
- Historial de movimientos con actor, fecha, estado anterior, estado nuevo y observación.
- Reporte básico consolidado en pantalla, con filtros por fecha, estado, categoría y responsable.

### 5.2 Qué no incluye (versión 1)

- Notificaciones por correo electrónico, SMS o push.
- Códigos QR o lectura de códigos de barras.
- Aplicación móvil nativa.
- Firma digital.
- Integración con el sistema académico.
- Reportería avanzada con gráficos.
- Microservicios o Kubernetes.
- Alta disponibilidad.
- Reservas anticipadas de equipos, listas de espera o préstamos entre laboratorios.
- Gestión de compras, proveedores, presupuestos o mantenimiento preventivo.
- Mensajería interna o comentarios entre usuarios.
- Exportaciones a formatos externos y envío automático de reportes.

> Cualquier propuesta que caiga en esta lista se registra como "futuro" y no se incorpora a la versión 1.

### 5.3 Supuestos

- La institución asigna alumnos a grupos y docentes a esos grupos; como no hay integración académica, esa relación se mantiene dentro de la aplicación.
- Cada equipo es una unidad inventariable independiente; no se modelan kits ni componentes de un mismo equipo.
- El encargado registra la entrega y la devolución en el momento físico; no existe autoservicio ni firma del alumno.
- Los actores cuentan con un navegador y conectividad en el laboratorio; no se requiere aplicación móvil.
- El inventario inicial y los usuarios de prueba son validados por el encargado y el administrador antes de la aceptación.
- Los umbrales de las reglas (tres equipos por solicitud, 48 horas hábiles) son valores iniciales configurables por el administrador.
- La versión 1 se evalúa con un piloto acotado, no con la totalidad de la institución.
- El calendario de días hábiles y feriados puede mantenerse de forma manual.

### 5.4 Restricciones

- Equipo de uno o dos estudiantes con aproximadamente doce semanas de calendario académico.
- Los sprints 1 a 5 son exclusivamente de documentación y planeación; la construcción inicia en el sprint 6.
- La prioridad es una aplicación funcional con el flujo central bien resuelto, no un sistema empresarial completo.
- No se dispone de personal dedicado a soporte, operación o pruebas.
- La documentación y la evidencia de cada sprint son obligatorias y condicionan el avance.
- El alcance no puede crecer a costa del flujo central ni de la calidad de las reglas de negocio.
- La aplicación se evaluará en el entorno disponible por la institución, sin infraestructura de alta disponibilidad.

---

## 6. Actores y necesidades

| Actor | Necesidad principal |
|---|---|
| Alumno | Saber qué equipos puede solicitar, pedirlos con una fecha de devolución clara y seguir el estado de su solicitud sin preguntar a terceros. |
| Docente | Decidir con contexto qué solicitudes autoriza o rechaza y dejar constancia de su decisión sin ambigüedad. |
| Encargado de laboratorio | Entregar y recibir equipos con certeza de quién los tiene, en qué estado salen y en qué estado vuelven. |
| Administrador | Mantener actualizados el inventario y los usuarios, y responder con evidencia ante pérdidas, daños o conflictos. |

> La delimitación detallada de permisos por actor y por módulo está en `docs/matriz_actores.md`.

---

## 7. Requerimientos funcionales

### Usuarios

| ID | Nombre | Descripción | Prioridad |
|---|---|---|---|
| RF-01 | Inicio y cierre de sesión | El usuario se autentica con sus credenciales y cierra sesión de forma explícita; sin sesión válida no accede a los módulos internos. | Alta |
| RF-02 | Administración de usuarios y roles | El administrador crea, edita, activa o desactiva usuarios y les asigna uno de los cuatro roles; un usuario desactivado no puede iniciar sesión (RN-14). | Alta |
| RF-03 | Cambio de contraseña | El usuario autenticado cambia su propia contraseña; el sistema exige la contraseña actual y nunca muestra la almacenada. | Baja |

### Inventario

| ID | Nombre | Descripción | Prioridad |
|---|---|---|---|
| RF-04 | Catálogo de categorías | El administrador registra y edita categorías (laptop, proyector, cable, herramienta) para clasificar los equipos. | Media |
| RF-05 | Registro y edición de equipos | El administrador registra cada equipo con código de inventario único, nombre, categoría y estado inicial `DISPONIBLE`; puede editar sus datos sin alterar el historial. | Alta |
| RF-06 | Consulta de inventario y disponibilidad | Cualquier usuario autenticado consulta el catálogo y filtra por categoría, estado y texto; para solicitar solo se ofrecen equipos `DISPONIBLE` (RN-01). | Alta |
| RF-07 | Baja lógica de equipos | El administrador da de baja un equipo indicando el motivo; la operación se bloquea si el equipo tiene un préstamo activo (RN-06) y el equipo deja de ofrecerse (RN-11). | Media |

### Solicitudes

| ID | Nombre | Descripción | Prioridad |
|---|---|---|---|
| RF-08 | Creación de solicitud | El alumno selecciona entre uno y tres equipos `DISPONIBLE`, indica el motivo y una fecha de devolución futura; el sistema rechaza equipos repetidos, equipos no disponibles, fechas inválidas y una tercera solicitud activa simultánea (RN-01, RN-08, RN-09, RN-17). | Alta |
| RF-09 | Consulta de solicitudes propias | El alumno ve únicamente sus solicitudes, con estado, equipos, fechas e historial resumido (RN-02). | Media |
| RF-10 | Cancelación de solicitud | El alumno cancela una solicitud propia solo mientras está `PENDIENTE`; la acción queda registrada en el historial (RN-02, RN-07). | Media |

### Autorización

| ID | Nombre | Descripción | Prioridad |
|---|---|---|---|
| RF-11 | Bandeja del docente | El docente consulta las solicitudes `PENDIENTE` de los alumnos que tiene asignados, ordenadas por antigüedad y con aviso de vencimiento próximo (RN-10). | Alta |
| RF-12 | Autorización o rechazo | El docente asignado autoriza o rechaza una solicitud con observación; el sistema impide autorizar solicitudes propias o de un docente no asignado (RN-03). | Alta |
| RF-13 | Vencimiento de solicitudes | Una solicitud `PENDIENTE` sin respuesta dentro del plazo configurado pasa a `VENCIDA` y ya no puede autorizarse (RN-10). | Media |

### Entregas y devoluciones

| ID | Nombre | Descripción | Prioridad |
|---|---|---|---|
| RF-14 | Registro de entrega | El encargado registra la entrega de una solicitud `AUTORIZADA`; el sistema revalida la disponibilidad, pasa los equipos a `PRESTADO` y la solicitud a `EN_PRESTAMO` (RN-01, RN-04, RN-16). | Alta |
| RF-15 | Devolución conforme | El encargado registra la devolución de los equipos en buen estado; los equipos vuelven a `DISPONIBLE` y la solicitud pasa a `DEVUELTA` (RN-04). | Alta |
| RF-16 | Devolución con daño | El encargado registra la devolución indicando el equipo dañado y una observación; el equipo pasa a `EN_REVISION` y la solicitud a `DEVUELTA_CON_DANO` (RN-05). | Alta |

### Daños

| ID | Nombre | Descripción | Prioridad |
|---|---|---|---|
| RF-17 | Revisión de equipo dañado | Se registra el resultado de la revisión de un equipo dañado: vuelve a `DISPONIBLE` si es apto o pasa a `BAJA` si es irreparable (RN-12). La revisión la ejecutan el encargado o el administrador, con observación (G-07). | Alta |
| RF-18 | Reporte de incidencia | Se registra una incidencia sobre un equipo con descripción y fecha, sin que esa sola acción cambie el estado del equipo; la incidencia queda asociada al equipo y al préstamo cuando exista. Cualquier usuario autenticado puede reportarla (RN-20); el encargado la valida y, si corresponde, registra el daño. | Media |

### Historial

| ID | Nombre | Descripción | Prioridad |
|---|---|---|---|
| RF-19 | Historial de movimientos | Los roles autorizados consultan los cambios de estado con actor, fecha, estado anterior, estado nuevo y observación; el historial no se edita ni se elimina desde la aplicación (RN-07, RN-15). | Alta |

### Reportes básicos

| ID | Nombre | Descripción | Prioridad |
|---|---|---|---|
| RF-20 | Reporte básico consolidado | El encargado y el administrador obtienen listados filtrables por rango de fechas, estado, categoría y responsable, presentados en pantalla, sin gráficos ni exportaciones avanzadas. | Baja |
| RF-21 | Anulación de solicitud autorizada | El docente asignado o el administrador anulan una solicitud `AUTORIZADA` antes de la entrega, con motivo obligatorio; pasa a `CANCELADA` y los equipos siguen `DISPONIBLE` (RN-21). | Media |

> **Prioridad y recorte:** los RF de prioridad Baja son recortables si el calendario aprieta. Los de prioridad Alta cubren el flujo central y no se negocian; los de prioridad Media se degradan antes que el flujo.

---

## 8. Requerimientos no funcionales

| ID | Categoría | Requisito | Criterio medible |
|---|---|---|---|
| RNF-01 | Seguridad | Toda ruta interna exige una sesión autenticada y un rol autorizado; ninguna consulta permite acceder a datos de otro usuario cambiando un identificador. | 100% de las rutas privadas rechazan el acceso sin sesión (401) y con rol no autorizado (403); 0 hallazgos de acceso directo a datos ajenos en la prueba de permisos. |
| RNF-02 | Seguridad | Las contraseñas se almacenan con hash y sal, nunca en texto plano ni en el repositorio, los registros o los mensajes de error. | Revisión de almacenamiento y repositorio: 0 contraseñas legibles; las pruebas de inicio de sesión válido e inválido se comportan según lo esperado. |
| RNF-03 | Seguridad | La sesión expira por tiempo absoluto y por inactividad, puede cerrarse de forma explícita y un usuario desactivado pierde el acceso. | Expiración a las 8 horas absolutas o 30 minutos de inactividad; un usuario desactivado recibe rechazo de acceso en su siguiente operación. |
| RNF-04 | Rendimiento | Las consultas de catálogo, bandejas e historial responden con fluidez en el entorno de evaluación. | Percentil 95 inferior a 1,5 segundos con 10 usuarios concurrentes y datos de demostración (500 equipos, 1 000 solicitudes, 5 000 movimientos); 0 consultas superiores a 5 segundos. |
| RNF-05 | Usabilidad | Un usuario nuevo completa su tarea principal sin ayuda del equipo de desarrollo y con mensajes de error comprensibles. | Tras 10 minutos de inducción, al menos 4 de 5 usuarios de prueba completan su tarea en 5 minutos o menos; 0 mensajes técnicos o trazas visibles. |
| RNF-06 | Usabilidad | La interfaz está en español, muestra etiquetas visibles, confirma las acciones destructivas y presenta el estado actual de la solicitud o del equipo en todo momento. | Revisión de las seis pantallas mínimas: 100% en español, 100% de acciones destructivas con confirmación y 100% de las pantallas muestran el estado vigente. |
| RNF-07 | Disponibilidad | El sistema permanece operativo durante el horario de uso de los laboratorios en el periodo de aceptación. | 0 interrupciones no planificadas durante las sesiones de demostración; ante una caída, el servicio se restaura en 30 minutos o menos siguiendo el procedimiento documentado. |
| RNF-08 | Mantenibilidad | Las reglas de negocio y sus parámetros (máximo de equipos, plazo de caducidad, calendario hábil) están centralizados y documentados. | Cambiar el máximo de 3 a 2 equipos o el plazo de 48 a 24 horas se realiza por configuración, sin modificar la lógica; cada RN tiene al menos un caso de prueba identificable. |
| RNF-09 | Mantenibilidad | El proyecto se puede instalar, ejecutar y probar siguiendo la documentación, sin conocimiento previo del autor. | Un integrante que no desarrolló el módulo lo instala y ejecuta el flujo principal en 30 minutos o menos siguiendo el README; las pruebas del flujo central finalizan sin fallos. |
| RNF-10 | Portabilidad | La aplicación funciona en los sistemas operativos y navegadores disponibles en el laboratorio sin cambios de código. | Instalación y flujo central verificados en el sistema operativo del equipo (Windows 10/11) con Chrome o Edge en su versión actual; la guía indica cómo ejecutarlo en Linux si se usa Docker (opcional). |
| RNF-11 | Respaldo de datos | La información se respalda periódicamente y el respaldo puede restaurarse por completo. | Respaldo diario de la base de datos mediante script o tarea programada (pérdida máxima de 24 horas) y restauración completa probada al menos una vez antes de la entrega, en 2 horas o menos. |
| RNF-12 | Integridad y auditoría | Ningún cambio de estado ocurre sin registro y el historial no se altera desde la aplicación. | 100% de las transiciones ejecutadas en las pruebas generan un movimiento con los cinco datos exigidos; 0 acciones que permitan editar o eliminar movimientos (RN-15). |

---

## 9. Reglas de negocio

| ID | Regla | Criterio de verificación | RF relacionado |
|---|---|---|---|
| RN-01 | Un equipo solo se presta si está `DISPONIBLE`. | Todo intento de entrega con un equipo en `PRESTADO`, `EN_REVISION` o `BAJA` se rechaza y no modifica el estado; existe una prueba por cada estado no disponible. | RF-06, RF-08, RF-14 |
| RN-02 | El alumno solo ve y cancela sus solicitudes, y solo si están `PENDIENTE`. | Un alumno no puede ver ni cancelar la solicitud de otro (rechazo de acceso); tampoco puede cancelar una solicitud `AUTORIZADA`, `EN_PRESTAMO` o finalizada. | RF-09, RF-10 |
| RN-03 | Solo el docente asignado del grupo autoriza o rechaza; el administrador solo reasigna y no autoriza; nadie se autoriza a sí mismo. | Un docente no asignado recibe rechazo; una solicitud creada por el propio docente no puede ser autorizada por él; el docente asignado completa la autorización y el administrador recibe rechazo al intentar autorizar. | RF-11, RF-12 |
| RN-04 | Solo el encargado registra entregas y devoluciones. | Alumno y docente reciben rechazo al intentar registrar una entrega o devolución; el encargado completa ambas operaciones. | RF-14, RF-15, RF-16 |
| RN-05 | Una devolución dañada pasa el equipo a `EN_REVISION` y no se puede prestar. | Tras una devolución con daño, el equipo queda en `EN_REVISION` y un nuevo intento de entrega se rechaza por RN-01. | RF-16, RF-17 |
| RN-06 | Un equipo con préstamo activo no se puede eliminar (baja lógica). | La baja de un equipo en `PRESTADO` se rechaza y el equipo conserva su historial; la baja solo procede cuando no tiene préstamo activo. | RF-07 |
| RN-07 | Todo cambio de estado genera un registro en el historial (quién, cuándo, de qué estado a cuál, observación). | El 100% de las transiciones de la matriz de estados produce exactamente un movimiento con actor, fecha, estado anterior y estado nuevo; la observación es obligatoria en rechazo, cancelación, devolución con daño y baja. | RF-10, RF-12, RF-14, RF-15, RF-16, RF-17, RF-19 |
| RN-08 | Máximo 3 equipos por solicitud (configurable) y fecha de devolución obligatoria y futura. | Una solicitud con 4 equipos, sin fecha o con fecha de hoy o anterior se rechaza; al cambiar el parámetro a 2, el sistema rechaza solicitudes de 3 sin modificar la lógica. | RF-08, RF-13 |
| RN-09 | Una solicitud no puede tener equipos repetidos. | Una solicitud con el mismo equipo dos veces se rechaza y no se crea ningún registro parcial. | RF-08 |
| RN-10 | Una solicitud `PENDIENTE` caduca a las 48 h hábiles (lunes a viernes, sin feriados en la v1; configurable) sin respuesta. | Con un reloj de prueba, una solicitud que supera el plazo pasa a `VENCIDA`, deja de ser autorizable y el cambio queda en el historial; al configurar 24 horas, el plazo se aplica sin cambios de lógica. | RF-11, RF-13 |
| RN-11 | Un equipo dado de baja lógica (`BAJA`) no aparece en el catálogo de solicitud ni puede agregarse a una solicitud nueva; su historial se conserva. | Búsqueda de equipos solicitables: 0 equipos en `BAJA`; intento de agregar un equipo dado de baja a una solicitud: rechazado; historial del equipo consultable. | RF-06, RF-07 |
| RN-12 | Un equipo `EN_REVISION` solo sale de ese estado por una revisión registrada por el encargado o el administrador, con observación: a `DISPONIBLE` si es apto o a `BAJA` si es irreparable; nunca pasa directamente a `PRESTADO`. | Transiciones permitidas desde `EN_REVISION` verificadas; intento de entrega directa desde `EN_REVISION` rechazado; la revisión deja registro con observación. | RF-16, RF-17 |
| RN-13 | Los parámetros del sistema (máximo de equipos por solicitud, horas de caducidad y calendario de días hábiles) solo los modifica el administrador y cada cambio queda en el historial. | Solo el administrador accede a la configuración; un cambio de parámetro genera un movimiento con valor anterior, valor nuevo, actor y fecha. | RF-02, RF-08, RF-13 |
| RN-14 | Un usuario desactivado no puede iniciar sesión ni mantener una sesión activa; sus registros históricos se conservan y siguen siendo consultables por los roles autorizados. | Intento de inicio de sesión de un usuario desactivado: rechazado; sesión abierta antes de la desactivación: pierde acceso; historial del usuario: intacto. | RF-02, RF-19 |
| RN-15 | El historial es inmutable desde la aplicación: no se edita ni se elimina; cualquier corrección se registra como un nuevo movimiento que referencia al anterior. | 0 acciones disponibles para editar o eliminar movimientos; intento directo de alteración rechazado; una corrección produce un movimiento nuevo y conserva el anterior. | RF-19 |
| RN-16 | Un equipo no puede participar en dos préstamos activos al mismo tiempo y una solicitud solo puede tener un préstamo activo. | Dos intentos simultáneos de entrega del mismo equipo: solo uno se completa; el segundo se rechaza sin dejar el equipo en estado inconsistente. | RF-14 |
| RN-17 | Un alumno puede tener como máximo 2 solicitudes activas (`PENDIENTE`, `AUTORIZADA` o `EN_PRESTAMO`), valor configurable. | Con 2 solicitudes activas, la tercera creación se rechaza sin registro parcial; al cerrar una se libera cupo. | RF-08 |
| RN-18 | La devolución es total por solicitud: todos los equipos se devuelven en un solo acto, aunque cada uno se registre como conforme o dañado. La devolución parcial queda fuera de la v1. | No se puede cerrar la solicitud con equipos pendientes; el intento parcial se rechaza. | RF-15, RF-16 |
| RN-19 | Un préstamo con fecha de devolución vencida se muestra como "atrasado" y se registra en el historial; no bloquea al alumno ni cambia el estado automáticamente. La devolución tardía exige observación del encargado. | El indicador de atraso aparece al pasar la fecha; la devolución tardía exige observación y queda registrada. | RF-15 |
| RN-20 | Cualquier usuario autenticado puede reportar una incidencia sobre un equipo; la incidencia no cambia el estado del equipo ni de la solicitud. El encargado la valida y, si corresponde, registra el daño en la devolución. | Reportar una incidencia no requiere rol especial ni altera el estado; la validación y el daño los registra el encargado. | RF-16, RF-18 |
| RN-21 | Una solicitud `AUTORIZADA` solo puede anularse por el docente asignado o el administrador, antes de la entrega y con motivo obligatorio; pasa a `CANCELADA` y los equipos siguen `DISPONIBLE`. | El alumno y el encargado reciben rechazo; después de `EN_PRESTAMO` la operación se rechaza como conflicto de estado. | RF-10, RF-21 |

---

## 10. Flujo principal y estados

### 10.1 Descripción del flujo

1. **Solicitud.** El alumno consulta el catálogo, donde solo se ofrecen equipos `DISPONIBLE` (RN-01), y crea una solicitud con uno a tres equipos, motivo y fecha de devolución futura (RN-08, RN-09), respetando el límite de dos solicitudes activas (RN-17). La solicitud nace en estado `PENDIENTE`.
2. **Autorización.** El docente asignado revisa la solicitud en su bandeja y decide: `AUTORIZADA` si aprueba o `RECHAZADA` si no, dejando observación (RN-03). Nadie puede autorizar su propia solicitud. Si el docente no responde dentro del plazo configurado, la solicitud pasa a `VENCIDA` (RN-10). Mientras siga `PENDIENTE`, el alumno puede cancelarla y queda `CANCELADA` (RN-02). Si ya fue autorizada, solo el docente asignado o el administrador pueden anularla antes de la entrega y con motivo (RN-21).
3. **Entrega.** El encargado toma una solicitud `AUTORIZADA`, revalida que cada equipo siga `DISPONIBLE` y registra la entrega (RN-01, RN-04). Los equipos pasan a `PRESTADO`, la solicitud pasa a `EN_PRESTAMO` y un equipo no puede quedar en dos préstamos activos (RN-16).
4. **Devolución conforme.** El encargado recibe los equipos en buen estado, los devuelve a `DISPONIBLE` y la solicitud pasa a `DEVUELTA` (RN-04).
5. **Devolución con daño.** Si al recibir un equipo se detecta un daño, el encargado lo registra con observación; el equipo pasa a `EN_REVISION` y la solicitud a `DEVUELTA_CON_DANO` (RN-05). El equipo no puede prestarse en ese estado.
6. **Revisión del daño.** El encargado o el administrador revisan el equipo: si es apto vuelve a `DISPONIBLE`; si es irreparable pasa a `BAJA` (RN-12, G-07). Nunca pasa directamente de `EN_REVISION` a `PRESTADO`.
7. **Trazabilidad.** Cada transición de la solicitud y del equipo genera un movimiento en el historial con actor, fecha, estado anterior, estado nuevo y observación (RN-07). La baja de un equipo es lógica y conserva su historial (RN-06, RN-11).

> La anulación de una solicitud ya `AUTORIZADA` quedó definida en el Sprint 2 (RN-21, G-02): la ejecuta el docente asignado o el administrador, antes de la entrega y con motivo. La transición se dibuja en el diagrama.

### 10.2 Estados de la solicitud

| Estado | Significado | Reglas y requerimientos |
|---|---|---|
| `PENDIENTE` | Creada por el alumno; espera decisión del docente. | RF-08, RF-09, RF-10, RN-02, RN-10 |
| `AUTORIZADA` | Aprobada por el docente asignado; habilitada para entrega. | RF-12, RN-03 |
| `RECHAZADA` | Rechazada por el docente con observación; estado final. | RF-12, RN-07 |
| `CANCELADA` | Cancelada por el alumno antes de la autorización; estado final. | RF-10, RN-02 |
| `VENCIDA` | Plazo de caducidad agotado sin respuesta; estado final. | RF-13, RN-10 |
| `EN_PRESTAMO` | Equipos entregados; pendiente de devolución. | RF-14, RN-04, RN-16 |
| `DEVUELTA` | Todos los equipos devueltos en buen estado; estado final. | RF-15, RN-04 |
| `DEVUELTA_CON_DANO` | Devolución registrada con al menos un equipo dañado; estado final de la solicitud. | RF-16, RN-05 |

```mermaid
stateDiagram-v2
    [*] --> PENDIENTE: alumno crea la solicitud
    PENDIENTE --> AUTORIZADA: docente asignado autoriza
    PENDIENTE --> RECHAZADA: docente asignado rechaza
    PENDIENTE --> CANCELADA: alumno cancela su solicitud
    PENDIENTE --> VENCIDA: plazo de 48 h hábiles sin respuesta
    AUTORIZADA --> EN_PRESTAMO: encargado registra la entrega
    AUTORIZADA --> CANCELADA: docente o administrador anula (RN-21)
    EN_PRESTAMO --> DEVUELTA: devolución conforme
    EN_PRESTAMO --> DEVUELTA_CON_DANO: devolución con daño
    RECHAZADA --> [*]
    CANCELADA --> [*]
    VENCIDA --> [*]
    DEVUELTA --> [*]
    DEVUELTA_CON_DANO --> [*]
```

### 10.3 Estados del equipo

| Estado | Significado | Reglas y requerimientos |
|---|---|---|
| `DISPONIBLE` | Puede incluirse en solicitudes y entregarse. | RF-06, RF-08, RN-01 |
| `PRESTADO` | Vinculado a un préstamo activo; no puede prestarse de nuevo. | RF-14, RN-16 |
| `EN_REVISION` | Devuelto con daño; no puede prestarse hasta que se registre su revisión. | RF-16, RF-17, RN-05, RN-12 |
| `BAJA` | Baja lógica; conserva historial y no se ofrece. | RF-07, RN-06, RN-11 |

```mermaid
stateDiagram-v2
    [*] --> DISPONIBLE
    DISPONIBLE --> PRESTADO: entrega de una solicitud autorizada
    PRESTADO --> DISPONIBLE: devolución conforme
    PRESTADO --> EN_REVISION: devolución con daño
    EN_REVISION --> DISPONIBLE: revisión satisfactoria
    EN_REVISION --> BAJA: equipo irreparable
    DISPONIBLE --> BAJA: baja lógica administrativa
    BAJA --> [*]
```

---

## 11. Riesgos

| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| El alcance crece con funciones no previstas (notificaciones, QR, reportes gráficos, aplicación móvil). | Alta | Alto | Mantener la lista de fuera de alcance y congelarla; toda propuesta nueva se registra como "futuro" y requiere aprobación explícita del equipo. |
| El calendario se consume en la documentación y queda poco tiempo para construir. | Alta | Alto | Cerrar los sprints 1 a 5 en la semana 4; recortar pantallas secundarias antes que el flujo central; reservar las dos últimas semanas para pruebas y entrega. |
| Equipo de uno o dos integrantes con dependencia de una sola persona. | Media | Alto | Documentar decisiones y avances el mismo día; revisión cruzada; tareas pequeñas con criterio de terminación verificable. |
| Pérdida de evidencia de prompts, correcciones y avances. | Media | Medio | Registrar cada sesión en `docs/interacciones_ia.md` y en la bitácora; un commit por bloque lógico; respaldo del repositorio. |
| Inconsistencia de estados por operaciones simultáneas, por ejemplo, doble entrega del mismo equipo. | Media | Alto | Un único punto valida cada transición; revalidar la disponibilidad al entregar; aplicar RN-16 y probar el caso concurrente. |
| Permisos mal definidos o aplicados de forma desigual entre módulos. | Media | Medio | Cerrar la matriz del Sprint 2 antes de construir; probar rechazos por rol y por propiedad en cada módulo. |
| Reglas ambiguas: días hábiles, devolución parcial, préstamo vencido. | Alta | Medio | Resolver las preguntas abiertas antes del Sprint 3; documentar toda suposición y validarla con el encargado. |
| Pérdida de datos por fallo técnico o error humano. | Baja | Alto | Respaldo diario, restauración probada, borrado restringido y baja lógica en lugar de eliminación física. |
| Baja adopción por parte de alumnos, docentes y encargados. | Media | Medio | Piloto con usuarios reales, inducción de 10 minutos, interfaz en español y flujo ajustado a la operación del laboratorio. |
| Inventario inicial incompleto o desactualizado. | Media | Medio | Validar la carga inicial con el encargado y usar una lista de verificación por laboratorio antes de la aceptación. |
| Expectativa de notificaciones automáticas que la versión 1 no ofrece. | Media | Bajo | Comunicar el alcance desde el inicio; el usuario consulta el estado en la aplicación y el equipo documenta la limitación. |

---

## 12. Criterios de éxito del proyecto

- El flujo solicitud → autorización → entrega → devolución se demuestra de extremo a extremo con datos de prueba, sin pasos manuales fuera de la aplicación.
- El 100% de las reglas RN-01 a RN-21 cuenta con al menos una prueba documentada y ejecutada; no quedan fallos críticos abiertos al cierre.
- El 100% de los requerimientos de prioridad Alta y al menos el 90% de los de prioridad Media están implementados y verificados; los de prioridad Baja pueden pasar a "futuro" sin afectar el flujo central.
- Las pruebas de permisos no registran accesos indebidos: 0 casos en que un actor vea o modifique datos que no le corresponden.
- Al menos 4 de 5 usuarios de prueba localizan "quién tiene qué equipo y hasta cuándo" en dos minutos o menos usando solo la aplicación.
- La restauración de un respaldo se completa en dos horas o menos y sin pérdida de movimientos ya confirmados.
- Los cinco entregables documentales de los sprints 1 a 5 están aprobados y el repositorio conserva la evidencia de cada sprint.
- La versión 1 permanece operativa durante las sesiones de aceptación, con la disponibilidad definida en RNF-07.

---

## 13. Preguntas de gobernanza (cerradas en el Sprint 2)

| ID | Pregunta | Afecta a |
|---|---|---|
| Q-01 | ¿Un docente puede autorizar solicitudes de alumnos de otros grupos o solo de los grupos que tiene asignados? | RF-11, RN-03 |
| Q-02 | ¿Se puede anular una solicitud ya `AUTORIZADA`? ¿Quién lo hace, con qué motivo y en qué momento? | Flujo, RN-02, RN-07, RN-21 |
| Q-03 | ¿La devolución debe ser total o se aceptan devoluciones parciales de los equipos de una misma solicitud? | RF-15, RF-16, RN-05 |
| Q-04 | ¿Qué ocurre cuando la fecha de devolución vence y el equipo no se ha devuelto: se marca el retraso, se bloquea al alumno o solo se reporta? | RF-15, RN-19 |
| Q-05 | ¿Quién puede reportar una incidencia (RF-18) y qué efecto tiene sobre el estado del equipo? ¿Requiere validación del encargado? | RF-18, RN-05 |
| Q-06 | ¿Quién autoriza que un equipo `EN_REVISION` vuelva a `DISPONIBLE`: el encargado o el administrador? ¿Se exige una observación de revisión? | RF-17, RN-12 |
| Q-07 | ¿Cómo se calculan las 48 horas hábiles de RN-10: calendario institucional con feriados, solo lunes a viernes o un calendario configurable por el administrador? | RF-13, RN-10, RN-13 |
| Q-08 | ¿Un alumno puede tener varias solicitudes activas al mismo tiempo? ¿Existe un límite de equipos simultáneos por alumno? | RF-08, RN-08 |

> **Estado:** todas las preguntas Q-01 a Q-08 quedaron cerradas en el Sprint 2. El detalle de cada decisión está en `docs/DECISIONES.md` (G-01…G-11, D-09) y su efecto en permisos en `docs/matriz_actores.md` §4.

---

## 14. Registro de revisión del equipo

Revisión realizada el **2026-12-09** sobre la propuesta del asistente de IA. Se aceptó la
estructura y el contenido, con los siguientes ajustes:

| # | Observación de la revisión | Corrección aplicada |
|---|---|---|
| 1 | RNF-04, RNF-05, RNF-07, RNF-10 y RNF-11 exigían condiciones de producción (20 usuarios concurrentes, 99 % de disponibilidad, tres sistemas operativos) desproporcionadas para un piloto académico de 12 semanas. | Criterios reducidos a un entorno de demostración realista: 10 usuarios, p95 de 1,5 s, restauración del servicio en 30 min (del respaldo, 2 h) y un solo sistema operativo. |
| 2 | OE-06 y el criterio de éxito de usabilidad pedían 10 participantes; el piloto no garantiza ese volumen. | Se ajustó a 5 participantes, con 4 de 5 respuestas correctas. |
| 3 | La IA añadió RN-11 a RN-16 sin reflejarlas en el plan maestro. | Se dejó un puntero en `PLAN_PROYECTO.md` §3.4 para mantener una sola fuente de verdad. |
| 4 | RF-20 (reportes) y RF-03 (cambio de contraseña) son prescindibles para el flujo central. | Se marcan como recortables por prioridad Baja; no se eliminan. |
| 5 | Las preguntas Q-01 a Q-08 son válidas, pero Q-06 y Q-07 deben cerrarse antes de la arquitectura. | Se trasladan al Sprint 2 y se registran en `DECISIONES.md` (G-01…G-07, D-09). |

**Conclusión:** el análisis se acepta como base para los sprints siguientes. La aprobación
definitiva corresponde al equipo y al profesor.
