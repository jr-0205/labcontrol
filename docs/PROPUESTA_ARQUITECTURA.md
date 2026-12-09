# LabControl — Propuesta de arquitectura

## 1. Metadatos

| Campo | Contenido |
|---|---|
| Versión | 1.1 (revisada por el equipo) |
| Fecha | 2026-12-09 |
| Sprint | 3 — Arquitectura |
| Estado | Alternativa A aprobada por el equipo — pendiente de validación del profesor |
| Depende de | `docs/ANALISIS_PROBLEMA.md` (v1.2), `docs/matriz_actores.md` (v1.1), `docs/PLAN_PROYECTO.md`, `docs/DECISIONES.md` (D-01, D-09, D-10, D-11 y G-01…G-11) |
| No cubre | Stack tecnológico (Sprint 4), modelo de datos detallado, catálogo de endpoints, diseño de interfaz y plan de tareas (Sprint 5) |
| Supuestos de trabajo | API HTTP y base de datos relacional. Son supuestos para poder comparar alternativas; se confirman o se cambian en el Sprint 4. |

---

## 2. Resumen ejecutivo

LabControl debe sostener un flujo con estados, permisos por rol y por propiedad, historial inmutable y operaciones atómicas de entrega y devolución.  
Con 1 o 2 estudiantes, 12 semanas y un volumen de decenas de usuarios y cientos de equipos, la arquitectura debe minimizar componentes operables, no maximizar capacidad teórica.  
La opción recomendada es un **monolito modular por dominio, con capas internas**: un solo despliegue, una sola base de datos y módulos con límites explícitos.  
Cada caso de uso crítico se ejecuta en una transacción única que actualiza el estado, revalida la disponibilidad e inserta el movimiento de historial.  
La autorización se aplica en dos niveles —rol y alcance sobre el registro— desde un único componente de política, no desde la interfaz.  
Los parámetros de negocio viven en un módulo de configuración validado y auditado, sin valores dispersos en el código.  
Se rechazan los microservicios: introducen transacciones distribuidas, consistencia eventual y operación múltiple sin que exista una necesidad de escala que lo justifique.  
La alternativa por capas técnicas es válida como patrón interno, pero no como criterio principal de organización porque dispersa las reglas de negocio.  

---

## 3. Drivers arquitectónicos

| Driver | Fuente | Por qué condiciona la arquitectura | Impacto |
|---|---|---|---|
| Atomicidad de entrega y devolución | RN-05, RN-16, RN-18; `matriz_actores.md` §8, conflicto 6 | Un equipo no puede quedar en dos préstamos y una devolución dañada no puede dejar estados a medias. La validación y la escritura deben compartir la misma transacción. | Unidades de trabajo transaccionales por caso de uso; escrituras condicionadas al estado; rechazo 409 en el segundo intento concurrente. |
| Historial inmutable y centralizado | RN-07, RN-15, RNF-12, OE-02 | Todo cambio de estado debe quedar registrado una sola vez, con actor, fecha, estado anterior, estado nuevo y observación. No puede haber cambios sin movimiento. | Un único punto de escritura de movimientos; el movimiento se inserta en la misma transacción que el cambio de estado; sin operaciones de edición ni borrado. |
| Autorización por rol y por propiedad o grupo | RNF-01, RN-02, RN-03, RN-04; `matriz_actores.md` §7 | La identidad no basta: el mismo rol puede operar solo sobre ciertos registros. Cambiar un identificador no debe devolver datos ajenos. | Política de autorización reutilizable; verificación de rol en la ruta y de alcance en el caso de uso; denegación por defecto. |
| Separación de funciones | G-01…G-07, D-10 | Docente no entrega, administrador no autoriza, encargado no administra usuarios. Los roles son excluyentes. | Un rol por cuenta; la política codifica la matriz de operaciones y no permite atajos por conveniencia. |
| Parámetros configurables | RN-08, RN-10, RN-13, RN-17, RNF-08 | Cambiar el máximo de equipos, el plazo de caducidad o el límite de solicitudes activas no debe requerir modificar la lógica. | Módulo de parámetros con tipos, rangos, valores por defecto y auditoría; el dominio recibe los valores, no los busca globalmente. |
| Simplicidad operativa | RNF-07, RNF-09, RNF-10, RNF-11 | No hay personal de operaciones. Instalar, ejecutar, respaldar y restaurar debe caber en el tiempo del equipo. | Un solo despliegue, una sola base de datos, health check, logs y respaldo diario documentado. |
| Tiempo y tamaño del equipo | `ANALISIS_PROBLEMA.md` §5.4; `PLAN_PROYECTO.md` §5.1 | Los sprints 1 a 5 son documentación y la construcción empieza en el sprint 6. El flujo central vale más que la infraestructura. | Pocos componentes, decisiones reversibles y ninguna tecnología distribuida. |
| Volumen esperado | RNF-04; `ANALISIS_PROBLEMA.md` §5.3 | Decenas de usuarios, cientos de equipos y miles de movimientos en la demostración. | Escala vertical y, si hiciera falta, réplicas del mismo despliegue; no se justifican sharding ni servicios independientes. |
| Semántica de errores | D-11; `matriz_actores.md` §5 | Las pruebas de permisos necesitan distinguir autenticación, autorización, inexistencia y conflicto de estado. | Manejador central de errores con 401, 403, 404, 409 y 400/422 consistentes. |
| Vencimiento programado | RN-10, RF-13, G-05 | Una solicitud pendiente debe pasar a vencida sin intervención de un usuario y dejar movimiento. | Tarea programada idempotente, transaccional y auditada; el cálculo usa un reloj y un calendario controlables en pruebas. |

---

## 4. Criterios de evaluación

Escala de 1 a 5: **1** es muy deficiente para este proyecto, **3** es aceptable y **5** es excelente. Los valores 2 y 4 son intermedios.

| Criterio | Peso | Qué mide | Ancla 1 | Ancla 5 |
|---|---:|---|---|---|
| Simplicidad de implementación | 20 % | Número de componentes, conceptos y caminos que el equipo debe dominar para tener el flujo funcionando. | Muchos servicios, despliegues y contratos que coordinar. | Un despliegue, una base de datos y módulos con interfaces claras. |
| Tiempo de entrega | 20 % | Probabilidad realista de llegar al flujo central completo en la semana 12. | La infraestructura consume el calendario antes del flujo. | El flujo central se puede demostrar temprano y probar de extremo a extremo. |
| Mantenibilidad | 15 % | Facilidad para cambiar una regla o un módulo sin romper otros. | Reglas dispersas y acoplamiento entre capas o servicios. | Reglas cohesionadas por dominio y dependencias explícitas. |
| Seguridad y autorización | 15 % | Capacidad de aplicar rol y alcance en el servidor, con una superficie de ataque acotada. | Autorización distribuida o solo en la interfaz. | Un único punto de decisión, denegación por defecto y pruebas de permisos. |
| Testeabilidad | 10 % | Facilidad para probar reglas, transacciones y permisos de forma aislada y repetible. | Reglas acopladas a la base o a la interfaz. | Dominio probado sin infraestructura y flujos verificables por API. |
| Costo operativo | 10 % | Esfuerzo de instalar, desplegar, monitorear, respaldar y recuperar. | Varios entornos y servicios que operar sin personal dedicado. | Un proceso, un respaldo y un procedimiento de recuperación simples. |
| Escalabilidad | 5 % | Capacidad de crecer más allá del volumen previsto. | No admite crecimiento sin rediseño. | Escala horizontal por servicio o por réplica. |
| Curva de aprendizaje y riesgo de adopción | 5 % | Distancia entre lo que el equipo ya sabe y lo que la arquitectura exige. | Requiere especialización y coordinación distribuida. | Conceptos conocidos, documentables y reversibles. |

**Verificación de pesos:** 20 + 20 + 15 + 15 + 10 + 10 + 5 + 5 = **100 %**.

La simplicidad y el tiempo pesan juntos un 40 % porque el riesgo principal del proyecto es no terminar el flujo central. La escalabilidad pesa solo un 5 % porque RNF-04 describe un piloto pequeño y no hay requisito de crecimiento masivo.

---

## 5. Alternativa A — Monolito modular

### 5.1 Funcionamiento general

La aplicación se construye como **un solo desplegable**: una API HTTP y, si el Sprint 4 lo decide, los archivos estáticos de la interfaz servidos desde el mismo proceso o desde un servidor estático separado. Detrás hay **una sola base de datos relacional**. El sistema se organiza en módulos por dominio —autenticación, usuarios, inventario, solicitudes, préstamos, historial y parámetros— y cada módulo expone una interfaz pública de aplicación.

Los módulos no comparten tablas ni consultan directamente las tablas de otro. La comunicación es una llamada en proceso a la interfaz pública del módulo destino, dentro de la misma transacción cuando el caso de uso lo requiere. El historial no se escribe desde cada controlador: los módulos que cambian estado invocan el puerto de historial, que inserta el movimiento en la misma transacción.

### 5.2 Componentes y módulos

| Módulo | Responsabilidad | Datos que posee | Operaciones principales |
|---|---|---|---|
| Auth y sesión | Verificar credenciales, mantener y cerrar sesión, comprobar que el usuario sigue activo. | Credenciales y datos de sesión. | Iniciar sesión, validar sesión, cerrar sesión. |
| Usuarios y grupos | Alta, edición, activación y desactivación de usuarios; relación alumno-grupo-docente. | Usuarios, roles, grupos y asignaciones. | Gestionar usuarios; resolver el grupo y el docente de un alumno. |
| Inventario | Categorías, equipos, estado y disponibilidad; baja lógica. | Categorías y equipos. | Consultar catálogo; verificar disponibilidad; dar de baja. |
| Solicitudes | Creación, consulta, cancelación, autorización, rechazo, anulación y vencimiento. | Solicitudes y sus líneas de equipo. | Crear, cancelar, autorizar, rechazar, anular, vencer. |
| Préstamos | Entrega, devolución total, devolución con daño y revisión del equipo. | Préstamos, líneas de préstamo y resultados de revisión. | Registrar entrega, devolución, daño y revisión. |
| Historial y auditoría | Registrar movimientos inmutables y consultarlos según el alcance del actor. | Movimientos. | Insertar movimiento; consultar historial propio, de grupo o global. |
| Parámetros | Mantener valores configurables, validarlos y auditar sus cambios. | Parámetros y su historial de cambios. | Leer parámetros; actualizar parámetros. |
| Incidencias y reportes | Registrar incidencias sin cambiar el estado y producir reportes básicos de solo lectura. | Incidencias y consultas consolidadas. | Reportar y validar incidencia; consultar reporte. |

### 5.3 Comunicación interna

- **Llamadas en proceso** a interfaces de aplicación. No hay bus de mensajes ni llamadas de red entre módulos.
- **Una transacción por caso de uso de escritura.** El módulo que orquesta —por ejemplo, préstamos— abre la transacción, invoca al dominio de solicitudes y de inventario y escribe el historial antes de confirmar.
- **Dependencias dirigidas.** Solicitudes y préstamos pueden consultar inventario; inventario no depende de préstamos. Historial y parámetros son servicios de apoyo invocados por los demás; no dependen de los módulos de negocio.
- **Eventos de dominio en memoria, si se usan, dentro de la misma transacción.** No son un mecanismo de integración distribuida ni una fuente de consistencia eventual.

```mermaid
flowchart TB
    U["Usuarios<br/>alumno · docente · encargado · administrador"] --> UI["Interfaz web"]
    UI --> API["API HTTP<br/>adaptadores de entrada"]

    subgraph MONO["Monolito modular — un solo despliegue"]
        direction TB
        AUTH["Auth y sesión"]
        USR["Usuarios y grupos"]
        INV["Inventario"]
        SOL["Solicitudes y autorización"]
        PRE["Préstamos: entrega, devolución y revisión"]
        HIS["Historial y auditoría"]
        PAR["Parámetros"]
        INC["Incidencias y reportes"]
        CROSS["Transversal<br/>autorización · transacciones · errores · logs"]
    end

    API --> AUTH
    API --> USR
    API --> INV
    API --> SOL
    API --> PRE
    API --> HIS
    API --> PAR
    API --> INC
    AUTH --> DB[("Base de datos relacional")]
    USR --> DB
    INV --> DB
    SOL --> DB
    PRE --> DB
    HIS --> DB
    PAR --> DB
    INC --> DB
```

### 5.4 Ventajas

- Un solo despliegue y una sola base de datos: instalación, respaldo y recuperación simples.
- Transacciones locales para entrega, devolución, revisión y vencimiento; no hay consistencia eventual.
- El historial se escribe en la misma transacción que el cambio de estado, sin ventanas de inconsistencia.
- Reglas de negocio cohesionadas por dominio; es más fácil ubicar y probar una regla.
- Un único punto de autorización y de manejo de errores reduce la duplicación.
- El flujo central se puede construir y demostrar sin infraestructura adicional.
- Los módulos dejan una ruta de crecimiento: si un módulo se vuelve un cuello de botella real, se puede extraer más adelante.

### 5.5 Desventajas

- Exige disciplina para que los límites entre módulos no se erosionen; el lenguaje y el framework no los imponen por sí solos.
- Si el equipo no revisa dependencias, puede terminar con un módulo “Dios” que concentra solicitudes, préstamos e inventario.
- Un solo proceso es un punto único de fallo; para el piloto se acepta, pero no hay alta disponibilidad.
- La escalabilidad horizontal es limitada comparada con servicios independientes.
- El despliegue de un cambio afecta a toda la aplicación, aunque el cambio sea pequeño.

### 5.6 Complejidad de implementación

**Media-baja.** Hay un esfuerzo inicial de diseño —definir módulos, interfaces, política de autorización y límites transaccionales—, pero se compensa con menos infraestructura, menos contratos y menos entornos. Para 1 o 2 estudiantes es abordable si los módulos se construyen en el orden del plan: configuración, usuarios, inventario, solicitudes, préstamos e historial.

### 5.7 Crecimiento

Primero escala vertical: más recursos en el mismo proceso y la misma base de datos. Después, réplicas del mismo despliegue si la lectura lo exige. Solo si un módulo concreto se convierte en un cuello de botella medido se evalúa extraerlo como servicio, con su propia base o con una integración síncrona. No se necesita microservicios para el volumen de RNF-04.

### 5.8 Infraestructura

Un servidor de aplicación, una base de datos relacional, almacenamiento para respaldos y, opcionalmente, un proxy inverso para TLS y archivos estáticos. Tarea programada para vencimiento y respaldo. Health check y logs. No requiere orquestador de contenedores ni alta disponibilidad.

---

## 6. Alternativa B — Cliente-servidor por capas

### 6.1 Funcionamiento general

La aplicación se separa en capas técnicas: **presentación** (interfaz web), **API** (rutas HTTP, autenticación y validación), **lógica** (servicios de aplicación con las reglas) y **datos** (repositorios y acceso a la base). El cliente consume la API; la API delega en la capa de lógica; la lógica usa la capa de datos. Es un único despliegue de servidor, con una sola base de datos, salvo que el equipo decida separar el frontend como sitio estático.

La diferencia real con la Alternativa A no es “tener capas” —A también las tiene dentro de cada módulo—, sino **el criterio primario de organización**. A agrupa por dominio y dentro de cada dominio separa aplicación, dominio e infraestructura. B agrupa por capa técnica y dentro de cada capa mezcla todos los dominios: una capa de servicios con solicitudes, préstamos, inventario y usuarios; una capa de datos con todos los repositorios.

### 6.2 Componentes

| Capa | Responsabilidad | Componentes típicos |
|---|---|---|
| Presentación | Mostrar pantallas, formularios y mensajes; ocultar opciones no permitidas solo como experiencia de usuario. | Interfaz web, componentes de pantalla, cliente HTTP. |
| API | Recibir peticiones, autenticar, verificar rol, validar forma y traducir errores a códigos HTTP. | Rutas, middleware de sesión y rol, validador de entrada, manejador de errores. |
| Lógica | Orquestar casos de uso y contener las reglas de negocio. | Servicios de solicitudes, autorización, préstamos, inventario, historial y parámetros. |
| Datos | Persistir y recuperar entidades; abstraer la base de datos. | Repositorios, mapeo de datos, transacciones. |
| Transversal | Seguridad, configuración, logs y auditoría. | Política de sesión, configuración, registro de eventos. |

### 6.3 Comunicación

- El cliente llama a la API por HTTP; la API llama a la capa de lógica en proceso; la lógica usa repositorios.
- La transacción suele abrirse en la capa de lógica o en un interceptor de la API; el límite exacto depende de cómo se implemente.
- La autorización por rol se aplica en middleware; la autorización por propiedad o grupo queda repartida entre la API y los servicios, salvo que se centralice explícitamente.
- El historial se escribe desde los servicios que cambian estado; si no hay una convención fuerte, cada servicio puede olvidarlo.

```mermaid
flowchart TB
    U["Usuarios"] --> PRES["Capa de presentación<br/>interfaz web"]
    PRES --> API["Capa de API<br/>rutas · autenticación · validación"]
    API --> LOG["Capa de lógica<br/>servicios de aplicación y reglas"]
    LOG --> DAT["Capa de datos<br/>repositorios y transacciones"]
    DAT --> DB[("Base de datos relacional")]

    SEG["Seguridad transversal<br/>sesión y roles"] -.-> API
    SEG -.-> LOG
    ERR["Manejo de errores"] -.-> API
    OBS["Logs y auditoría"] -.-> LOG
```

### 6.4 Ventajas

- Modelo mental conocido y fácil de explicar: presentación, API, lógica y datos.
- Separación clara entre cliente y servidor; el frontend puede evolucionar sin tocar la base.
- Middleware de autenticación y rol sencillo de implementar para todas las rutas.
- Menos decisiones de límites entre dominios al inicio; el equipo puede avanzar por capas.
- Un solo despliegue y una sola base de datos, igual que A.

### 6.5 Desventajas

- **Riesgo de dominio anémico:** las entidades quedan como estructuras de datos y las reglas se acumulan en servicios técnicos grandes.
- **Reglas dispersas:** una transición de estado puede validarse en la API, repetirse en un servicio y volver a comprobarse en la interfaz.
- **Capa de lógica “Dios”:** solicitudes, préstamos, inventario y usuarios comparten la misma capa sin fronteras internas.
- **Cambios transversales:** modificar una regla de préstamo puede obligar a tocar API, lógica, datos y pruebas.
- **Testeabilidad desigual:** los servicios suelen depender de repositorios y de la base; probar reglas puras exige mocks o una base de prueba.
- **Autorización por alcance frágil:** si solo se implementa middleware de rol, la verificación de propiedad o grupo se duplica o se olvida.
- **Historial fácil de omitir:** al no haber un módulo de dominio que lo exija, un servicio nuevo puede cambiar estado sin insertar movimiento.

### 6.6 Diferencia real con la Alternativa A y riesgo de cada una

| Aspecto | Alternativa A — por dominio | Alternativa B — por capa técnica |
|---|---|---|
| Criterio de organización | Módulos de negocio con capas internas. | Capas técnicas que contienen todos los dominios. |
| Ubicación de las reglas | Dentro del módulo y de su dominio. | En una capa de servicios compartida. |
| Cambio de una regla | Afecta al módulo y a sus pruebas. | Puede atravesar API, lógica, datos y varias pruebas. |
| Autorización por alcance | Se co-loca con el caso de uso. | Se reparte entre middleware y servicios. |
| Historial | Puerto obligatorio del módulo. | Convención que cada servicio debe recordar. |
| Riesgo principal | Erosión de límites y módulo “Dios”. | Dominio anémico, servicios gigantes y reglas duplicadas. |

**Riesgo de A:** que los módulos se comuniquen por tablas compartidas o que un módulo absorba a otro. Se mitiga con interfaces públicas, reglas de dependencia y revisión.
**Riesgo de B:** que la capa de lógica se convierta en el nuevo monolito sin fronteras internas y que la autorización por propiedad quede dispersa. Se mitiga añadiendo módulos de dominio dentro de la capa de lógica, lo que en la práctica acerca B a A.

### 6.7 Complejidad de implementación

**Baja-media.** Es el patrón más fácil de arrancar y explicar, pero la deuda aparece cuando crecen las reglas: la capa de lógica acumula servicios y la autorización por alcance se duplica. Para un CRUD simple sería suficiente; para LabControl, con 21 reglas y un historial obligatorio, la falta de cohesión por dominio es un riesgo real.

### 6.8 Crecimiento

Permite separar la presentación del servidor y escalar la API o la lógica por separado si se despliegan como procesos distintos. Sin embargo, el dominio sigue siendo un solo bloque; extraer un módulo exige refactorizar la capa de lógica y la de datos. La ruta de crecimiento es menos clara que en A.

### 6.9 Infraestructura

La misma que A: un servidor de aplicación, una base de datos y respaldos. Si el frontend se separa, un servidor estático adicional. No requiere infraestructura distribuida.

---

## 7. Alternativa C — Microservicios

> `ANALISIS_PROBLEMA.md` §5.2 excluye explícitamente microservicios y Kubernetes de la v1. Esta alternativa se evalúa porque el Sprint 3 exige compararla, no porque esté dentro del alcance.

### 7.1 Funcionamiento general

La aplicación se divide en servicios desplegables de forma independiente, cada uno con su propia base de datos. Un **API Gateway** recibe las peticiones, autentica y enruta. Los servicios se comunican por HTTP para comandos y consultas y por eventos para propagar cambios. El historial se alimenta de eventos; la disponibilidad y el estado del equipo se replican o se consultan en el servicio de inventario.

### 7.2 ¿Qué servicios independientes harían falta de verdad?

| Servicio | Datos que administra | ¿Es independiente de verdad? | Problema si se separa |
|---|---|---|---|
| Identidad y usuarios | Usuarios, credenciales, roles, grupos y asignaciones. | Parcialmente. Es un servicio con identidad propia, pero todos dependen de él. | Si cae, nadie inicia sesión y todo el flujo se detiene. |
| Inventario | Categorías, equipos y estado de disponibilidad. | Sí, pero comparte el estado del equipo con préstamos. | La entrega necesita reservar y cambiar el estado; la reserva distribuida agrega coordinación. |
| Solicitudes y autorización | Solicitudes, líneas, docente asignado y estado de la solicitud. | No del todo. Su máquina de estados termina en la entrega. | La transición a `EN_PRESTAMO` depende de préstamos; sin transacción común hay ventanas de inconsistencia. |
| Préstamos y devoluciones | Préstamos, líneas, resultados de daño y revisión. | No del todo. Es el corazón del flujo y necesita inventario y solicitudes. | Requiere saga o compensación para mantener RN-16 y RN-18. |
| Historial y auditoría | Movimientos inmutables de solicitud, equipo y parámetros. | Sí como registro, pero depende de eventos de todos. | Si cae, o se pierde auditoría o se bloquean todas las operaciones; ambas opciones son malas. |
| Parámetros | Valores configurables y su auditoría. | No. Es configuración compartida, no un dominio autónomo. | Todos lo consultan; su caída deja reglas sin valores o con valores obsoletos. |
| Notificaciones | Correo, SMS o push. | Fuera de alcance en la v1. | No se justifica; `ANALISIS_PROBLEMA.md` §5.2 lo excluye. |

En la práctica harían falta **cinco o seis servicios** (identidad, inventario, solicitudes, préstamos, historial y parámetros) más el gateway y el bus de eventos. Dos de ellos —solicitudes y préstamos— no son independientes: comparten la máquina de estados y la transacción crítica. Parámetros tampoco es un servicio autónomo; es configuración.

### 7.3 ¿Cómo se comunican?

- **Síncrono por HTTP** para consultar disponibilidad, validar una solicitud o pedir una entrega.
- **Asíncrono por eventos** para que el historial y los reportes se actualicen sin acoplar al emisor.
- Para que una entrega sea atómica entre inventario, solicitudes y préstamos hace falta una **saga con compensaciones** o un **outbox** con consistencia eventual. Ninguna de las dos es trivial para 1 o 2 estudiantes.
- Si se elige consistencia fuerte con bloqueo distribuido, se reintroduce la coordinación que los microservicios pretendían eliminar.

### 7.4 ¿Qué pasa si uno falla?

| Servicio o componente caído | Efecto sobre el flujo central | ¿Se puede mitigar sin gran complejidad? |
|---|---|---|
| API Gateway | Nadie accede a ningún servicio. | No; es un punto único salvo que se replique, lo que agrega infraestructura. |
| Identidad | Nadie inicia sesión; todas las operaciones autenticadas fallan. | No; es dependencia de todos. |
| Inventario | No se puede validar disponibilidad ni entregar. | No sin una copia local, que introduce inconsistencia. |
| Solicitudes | No se crean, autorizan ni anulan solicitudes. | No. |
| Préstamos | No hay entrega, devolución ni revisión. | No. |
| Historial | O se permite cambiar estado sin auditoría —violando RN-07 y RNF-12— o se bloquea el flujo. | No sin degradar un requisito obligatorio. |
| Parámetros | Las reglas usan valores por defecto o fallan. | Parcialmente, pero el comportamiento deja de ser confiable. |
| Bus de eventos | El historial y los reportes se atrasan; la auditoría queda incompleta. | Solo con reintentos y monitoreo, que son operación adicional. |

La disponibilidad del flujo completo es el producto de las disponibilidades de todos los componentes. Con un solo equipo y sin personal de operaciones, el resultado es peor que el de un monolito.

### 7.5 ¿Hace falta API Gateway?

Sí, si se acepta la arquitectura de microservicios: es el punto de entrada único, el lugar natural para autenticar, enrutar, aplicar CORS y evitar que el cliente conozca las direcciones internas. Pero eso es precisamente un **costo**: un componente más que configurar, desplegar, monitorear y asegurar. Sin gateway, el cliente se acopla a cada servicio y la autenticación se multiplica; con gateway, se agrega un punto único de fallo. En un monolito el gateway es innecesario porque la API ya es el punto de entrada.

### 7.6 ¿Vale la pena la complejidad para 1 o 2 estudiantes en 12 semanas?

**No.** El costo no es solo “más carpetas”: son varios repositorios o módulos desplegables, varias bases, contratos entre servicios, versionado, pruebas de integración entre servicios, gateway, bus de eventos, trazas distribuidas, respaldos coordinados y un entorno local más pesado. Con 12 semanas y los sprints 1 a 5 dedicados a documentación, el equipo llegaría al flujo central demasiado tarde y con más riesgo de no entregarlo. El único criterio donde C gana es escalabilidad, que pesa 5 % y no es una necesidad del piloto.

### 7.7 Ventajas

- Escalabilidad independiente por servicio y despliegues autónomos.
- Aislamiento de fallos en teoría: un servicio puede caer sin tumbar a los demás.
- Posibilidad de que equipos distintos evolucionen servicios distintos.
- Permite tecnologías heterogéneas por servicio.

Ninguna de estas ventajas resuelve un problema actual de LabControl: hay un solo equipo pequeño, un volumen pequeño y un flujo que exige consistencia fuerte.

### 7.8 Desventajas

- Transacciones distribuidas, sagas y compensaciones para entrega y devolución.
- Consistencia eventual incompatible con la lectura inmediata de “quién tiene qué”.
- Historial dependiente de eventos: auditoría incompleta si falla el bus o el consumidor.
- Mayor superficie de seguridad y de configuración.
- Depuración y pruebas de extremo a extremo mucho más costosas.
- Operación de múltiples servicios y bases sin personal dedicado.
- Curva de aprendizaje alta para el equipo y para quien reciba el proyecto.

### 7.9 Complejidad de implementación

**Alta.** No es solo dividir el código: hay que definir contratos, manejar fallos parciales, reintentos, idempotencia, compensaciones, versionado y observabilidad distribuida. Es una arquitectura para un equipo con experiencia previa y una necesidad real de escala; no para un piloto académico.

### 7.10 Crecimiento

Tiene el techo más alto y permite escalar cada servicio según demanda. Pero el crecimiento es prematuro: RNF-04 pide 10 usuarios concurrentes y un p95 de 1,5 segundos con datos de demostración, no una plataforma institucional. Un monolito bien indexado cubre ese volumen con holgura.

### 7.11 Infraestructura

Múltiples procesos, múltiples bases de datos, gateway, bus de eventos, monitoreo y trazas. Requiere contenedores o un mecanismo equivalente para que el entorno sea reproducible, y alguien que lo opere. Contradice RNF-09 (instalación y ejecución en 30 minutos) y RNF-10 (portabilidad en el entorno del laboratorio).

### 7.12 Diagrama

```mermaid
flowchart TB
    U["Usuarios"] --> GW["API Gateway<br/>autenticación y enrutamiento"]
    GW --> ID["Servicio de identidad<br/>usuarios y grupos"]
    GW --> INV["Servicio de inventario"]
    GW --> SOL["Servicio de solicitudes<br/>y autorización"]
    GW --> PRE["Servicio de préstamos<br/>entrega y devolución"]
    GW --> HIS["Servicio de historial"]
    GW --> PAR["Servicio de parámetros"]

    ID --> DBI[("BD identidad")]
    INV --> DBV[("BD inventario")]
    SOL --> DBS[("BD solicitudes")]
    PRE --> DBP[("BD préstamos")]
    HIS --> DBH[("BD historial")]
    PAR --> DBC[("BD parámetros")]

    SOL --> BUS["Bus de eventos"]
    PRE --> BUS
    INV --> BUS
    BUS --> HIS
    PAR --> BUS
```

### 7.13 Veredicto

**Se rechaza para la v1.** No porque los microservicios sean malos en general, sino porque su costo de coordinación, operación y prueba es desproporcionado para el equipo, el plazo y el volumen, y porque hace más difícil cumplir las reglas que el proyecto considera obligatorias: transacción atómica, historial completo y lectura inmediata del estado.

---

## 8. Comparación de alternativas

### 8.1 Matriz ponderada

| Criterio | Peso | A — Monolito modular | B — Capas técnicas | C — Microservicios | A aporta | B aporta | C aporta |
|---|---:|---:|---:|---:|---:|---:|---:|
| Simplicidad de implementación | 20 % | 4 | 4 | 1 | 0,80 | 0,80 | 0,20 |
| Tiempo de entrega | 20 % | 5 | 4 | 1 | 1,00 | 0,80 | 0,20 |
| Mantenibilidad | 15 % | 4 | 3 | 2 | 0,60 | 0,45 | 0,30 |
| Seguridad y autorización | 15 % | 4 | 4 | 2 | 0,60 | 0,60 | 0,30 |
| Testeabilidad | 10 % | 4 | 3 | 2 | 0,40 | 0,30 | 0,20 |
| Costo operativo | 10 % | 5 | 5 | 1 | 0,50 | 0,50 | 0,10 |
| Escalabilidad | 5 % | 2 | 3 | 5 | 0,10 | 0,15 | 0,25 |
| Curva de aprendizaje | 5 % | 4 | 4 | 1 | 0,20 | 0,20 | 0,05 |
| **Total (sobre 5)** | **100 %** | **4,20** | **3,80** | **1,60** | **4,20** | **3,80** | **1,60** |

### 8.2 Lectura de los resultados

La Alternativa A obtiene **4,20**, la B **3,80** y la C **1,60**. La diferencia entre A y B es de **0,40**; entre A y C, de **2,60**. A gana porque combina el flujo central transaccional con una operación simple y reglas cohesionadas. B es razonable, pero pierde en mantenibilidad y testeabilidad por la dispersión de reglas en capas técnicas. C solo gana en escalabilidad, un criterio que pesa 5 % y que no responde a una necesidad del piloto.

### 8.3 Empates y diferencias relevantes

- **A y B empatan en simplicidad, seguridad, costo operativo y curva de aprendizaje.** Ambos son un solo despliegue con una base de datos y ambos pueden implementar la misma política de autorización. La diferencia no está en la infraestructura, sino en dónde viven las reglas.
- **A supera a B en tiempo (5 vs 4), mantenibilidad (4 vs 3) y testeabilidad (4 vs 3).** La razón es la cohesión por dominio: una regla de préstamo se prueba y se cambia en el módulo de préstamos, no repartida entre una capa de servicios y una de datos.
- **B supera a A solo en escalabilidad (3 vs 2).** Su separación presentación/API/lógica permite escalar o desplegar la API por separado, pero el dominio sigue siendo un bloque y extraerlo exige refactorizar.
- **C gana solo en escalabilidad (5).** Pierde en los otros siete criterios. Para que C superara a A, la escalabilidad tendría que pesar más del 40 % —muy por encima del 5 % asignado—, algo que no ocurre en este proyecto.
- **El empate en seguridad no significa que todas las opciones sean igual de seguras.** A y B pueden aplicar la misma política; la diferencia es que A la co-loca con el caso de uso y B tiende a repartirla entre middleware y servicios. La puntuación de B podría bajar si la autorización por propiedad se implementa solo en la interfaz.

### 8.4 Sensibilidad

Si el equipo tuviera una necesidad real de escala —por ejemplo, cientos de usuarios concurrentes o despliegues independientes por área—, la puntuación de C subiría y la comparación debería repetirse. Esa necesidad no está en RNF-04 ni en el alcance de la v1. Si el equipo dominara profundamente el patrón por capas y tuviera poco tiempo para diseñar límites de dominio, B se acercaría a A, pero seguiría sin resolver la dispersión de reglas y la autorización por alcance.

---

## 9. Decisión recomendada

### 9.1 Alternativa elegida

**Alternativa A — Monolito modular por dominio, con capas internas.** Un solo desplegable, una sola base de datos relacional y módulos de negocio con interfaces públicas. Las capas —aplicación, dominio e infraestructura— existen **dentro de cada módulo**, no como capas globales que mezclan todos los dominios.

Esta redacción precisa la recomendación previa de D-01 (“monolito modular por capas”), que mezclaba el criterio de dominio con el de capa técnica. La decisión no cambia el espíritu de D-01; elimina la ambigüedad.

### 9.2 Justificación para este caso

1. **Cumple las reglas que exigen consistencia fuerte.** Entrega, devolución, revisión y vencimiento caben en una transacción local; el historial se inserta en la misma transacción. No hay saga ni consistencia eventual.
2. **Mantiene el costo operativo al nivel del equipo.** Un proceso, una base, un respaldo y un health check. No hay gateway, bus de eventos ni múltiples bases que operar sin personal dedicado.
3. **Cohesiona las reglas de negocio.** Cada módulo es dueño de su máquina de estados y de sus invariantes; la autorización por propiedad se aplica junto al caso de uso.
4. **Es realista en 12 semanas.** El flujo central se puede construir y demostrar sin invertir semanas en infraestructura distribuida. La documentación de los sprints 1 a 5 ya consume parte del calendario.
5. **Deja una ruta de crecimiento.** Si en el futuro un módulo necesita escala independiente, se puede extraer con un límite ya definido. No se paga ese costo hoy.
6. **Es verificable.** Permite probar el dominio sin base de datos, la API con base de datos de prueba y el flujo completo de extremo a extremo, que es lo que exigen RNF-01, RNF-08 y RNF-12.

### 9.3 Por qué acepto / por qué rechazo

**Acepto A porque** es la única alternativa que combina transacciones locales, historial atómico, autorización centralizada, operación simple y un flujo central alcanzable en el plazo. Sus debilidades —disciplina de límites y punto único de fallo— son manejables con revisión de código, reglas de dependencia, respaldo y un procedimiento de recuperación documentado.

**Rechazo B como opción principal porque** organiza el sistema por capa técnica y deja las reglas de negocio en una capa de servicios compartida. Eso facilita el arranque, pero en LabControl produce dominio anémico, servicios gigantes, autorización por alcance dispersa y mayor costo de cambio. **No rechazo el concepto de capas:** A las usa dentro de cada módulo. B sería aceptable si se le añadieran módulos de dominio, pero entonces se parecería a A con otro nombre.

**Rechazo C porque** introduce transacciones distribuidas, consistencia eventual, gateway, bus de eventos y varias bases para un volumen que no lo exige. El historial dependería de eventos y la disponibilidad del flujo sería el producto de muchos componentes. Con 1 o 2 estudiantes y 12 semanas, el riesgo de no entregar el flujo central es demasiado alto. C se reconsideraría solo si el proyecto creciera a una escala institucional con equipos de desarrollo separados, algo que la v1 excluye.

### 9.4 Condiciones para que la decisión siga siendo válida

- Los módulos solo se comunican por interfaces públicas; ningún módulo lee o escribe tablas de otro.
- Cada caso de uso de escritura define su límite transaccional y el historial se inserta dentro de ese límite.
- La autorización de rol y de alcance se aplica en el servidor desde un único componente; la interfaz solo oculta opciones.
- El historial es append-only: no hay operaciones de edición ni borrado; una corrección es un movimiento nuevo.
- Los parámetros se leen del módulo de configuración y se validan; no se dispersan valores fijos en controladores o en el dominio.
- Cada regla RN-01…RN-21 tiene al menos una prueba identificable.

Si alguna de estas condiciones se rompe, la arquitectura se degrada a un monolito por capas con reglas dispersas y pierde las ventajas que justifican la decisión.

---

## 10. Arquitectura detallada de la opción elegida

### 10.1 Estructura de capas y módulos

| Capa | Responsabilidad | Lo que no debe hacer |
|---|---|---|
| Presentación | Mostrar pantallas, formularios, estados y mensajes; ocultar acciones no permitidas como experiencia de usuario. | Decidir permisos, reglas de negocio o transiciones de estado. |
| Adaptadores de entrada | Traducir HTTP a casos de uso: rutas, autenticación, autorización de rol, validación de forma y mapeo de errores. | Consultar la base directamente ni contener reglas de dominio. |
| Aplicación | Orquestar el caso de uso, cargar el recurso, aplicar la autorización de alcance, abrir la transacción e invocar al dominio y al historial. | Reimplementar invariantes que pertenecen al dominio. |
| Dominio | Máquinas de estado, invariantes, políticas de fechas y parámetros, reglas de observación y cálculos de vencimiento. | Conocer HTTP, la base de datos o la interfaz. |
| Infraestructura | Repositorios, transacciones, tareas programadas, logs y health check. | Decidir reglas de negocio. |
| Transversal | Política de autorización, manejo de errores, reloj y calendario, identificador de petición. | Convertirse en un cajón de utilidades sin responsabilidad clara. |

| Módulo | Responsabilidad | Interfaz pública |
|---|---|---|
| Auth y sesión | Autenticar, mantener la sesión y verificar que el usuario sigue activo. | Validar credenciales; validar sesión; cerrar sesión. |
| Usuarios y grupos | Usuarios, roles, activación y relación alumno-grupo-docente. | Gestionar usuarios; resolver grupo y docente de un alumno. |
| Inventario | Categorías, equipos, disponibilidad y baja lógica. | Consultar catálogo; verificar disponibilidad; cambiar estado por el flujo. |
| Solicitudes | Crear, consultar, cancelar, autorizar, rechazar, anular y vencer. | Comandos y consultas de solicitud. |
| Préstamos | Entrega, devolución total, daño y revisión. | Registrar entrega; registrar devolución; registrar revisión. |
| Historial | Insertar movimientos y consultarlos por alcance. | Registrar movimiento; consultar historial. |
| Parámetros | Leer y actualizar valores configurables con validación y auditoría. | Obtener parámetro; actualizar parámetro. |
| Incidencias y reportes | Registrar incidencias sin cambiar estado y producir reportes de solo lectura. | Reportar incidencia; validar incidencia; consultar reporte. |

```mermaid
flowchart TB
    subgraph PRES["1. Presentación"]
        UI["Interfaz web<br/>pantallas por rol"]
    end

    subgraph ENTRY["2. Adaptadores de entrada"]
        RT["Rutas HTTP"]
        AUTN["Autenticación"]
        AUTZ_R["Autorización de rol"]
        VAL["Validación de entrada"]
        ERR["Manejador de errores"]
    end

    subgraph APP["3. Aplicación"]
        UC["Casos de uso<br/>solicitar · autorizar · entregar · devolver · revisar"]
        AUTZ_S["Autorización de alcance<br/>own · grupo · global"]
        TX["Límite transaccional"]
    end

    subgraph DOM["4. Dominio"]
        MS["Máquina de estados de solicitud"]
        ME["Máquina de estados de equipo"]
        REG["Reglas e invariantes"]
        PAR["Políticas de parámetros y fechas"]
    end

    subgraph INFRA["5. Infraestructura"]
        REPO["Repositorios"]
        JOB["Tarea de vencimiento"]
        OBS["Logs y health check"]
    end

    DB[("Base de datos relacional")]

    UI --> RT
    RT --> AUTN
    AUTN --> AUTZ_R
    AUTZ_R --> VAL
    VAL --> UC
    UC --> AUTZ_S
    UC --> MS
    UC --> ME
    UC --> REG
    UC --> PAR
    UC --> TX
    TX --> REPO
    REPO --> DB
    JOB --> UC
    ERR -.-> RT
    OBS -.-> REPO
```

Los módulos comparten el mismo proceso y la misma base, pero cada uno es dueño lógico de sus tablas. Las referencias entre módulos se hacen por identificador y se validan en la interfaz pública; no se permite que un módulo escriba tablas de otro.

### 10.2 Flujo de una petición de extremo a extremo

1. **Interfaz.** El usuario ejecuta una acción. La interfaz muestra solo lo permitido, pero eso es experiencia de usuario, no seguridad.
2. **Ruta.** El adaptador de entrada recibe la petición, asigna un identificador de petición y la dirige al caso de uso correspondiente.
3. **Autenticación.** Se valida la sesión, su vigencia y que el usuario siga activo. Sin sesión, sesión expirada o usuario desactivado: **401**.
4. **Autorización de rol.** Se comprueba que el rol del actor tenga la operación en la matriz. Si no: **403**. Esta comprobación es gruesa y no conoce el registro concreto.
5. **Validación de entrada.** Se verifican campos obligatorios, tipos, formato y rangos. Un error de forma o de datos inválidos: **400/422**. Esta validación no sustituye las invariantes de dominio.
6. **Caso de uso y autorización de alcance.** Para comandos, el servicio abre la transacción antes de cargar el recurso que va a modificar; después carga el recurso y consulta la política con el actor, la operación y el recurso. Si el recurso no existe: **404**. Si existe pero está fuera del alcance `own`, `grupo` o `global`: **403**.
7. **Dominio.** Se valida la transición de estado, la disponibilidad, el límite de solicitudes activas, las fechas y la observación exigida. Una transición no permitida o un límite superado: **409**.
8. **Límite transaccional.** La transacción abierta en el paso 6 cubre la lectura, la validación de dominio, la escritura y el historial. Para consultas, se usa una lectura consistente y no se abre escritura.
9. **Persistencia y concurrencia.** Los repositorios actualizan con control de concurrencia —bloqueo o actualización condicionada al estado—. Si otro actor ganó la carrera, no se actualiza nada y se responde **409**.
10. **Historial.** El módulo de historial inserta el movimiento de la solicitud y de cada equipo afectado, en la misma transacción, con actor, fecha, estado anterior, estado nuevo y observación.
11. **Confirmación.** Se confirma la transacción y se devuelve un DTO de respuesta con el estado resultante. Un fallo en cualquier paso revierte todo.
12. **Manejo de error.** El manejador central traduce la excepción de dominio o de aplicación al código HTTP, registra el evento y devuelve un mensaje comprensible sin trazas ni datos internos.

> La autorización aparece dos veces a propósito: el rol se valida antes de tocar el caso de uso; la propiedad o el grupo se valida después de cargar el recurso, porque antes no se conoce su dueño. Ambas decisiones usan la misma política.

### 10.3 Diagrama de secuencia: entrega de equipo

```mermaid
sequenceDiagram
    autonumber
    actor E as Encargado
    participant UI as Interfaz web
    participant API as Ruta de entrega
    participant AUT as Autenticación
    participant POL as Política de autorización
    participant SP as Servicio de préstamos
    participant DS as Dominio de solicitud
    participant DE as Dominio de equipo
    participant REP as Repositorio
    participant BD as Base de datos
    participant HIS as Historial

    E->>UI: Confirma la entrega de la solicitud
    UI->>API: Petición de entrega
    API->>AUT: Validar sesión y usuario activo

    alt Sin sesión o usuario desactivado
        AUT-->>API: Identidad no válida
        API-->>UI: 401
    else Sesión válida
        AUT-->>API: Actor encargado
        API->>POL: Verificar rol para registrar entrega
        alt Rol no autorizado
            POL-->>API: Denegado
            API-->>UI: 403
        else Rol autorizado
            POL-->>API: Permitido
            API->>SP: Registrar entrega de la solicitud
            SP->>BD: Iniciar transacción
            SP->>REP: Cargar solicitud y equipos
            REP->>BD: Consulta dentro de la transacción
            BD-->>REP: Estado actual
            REP-->>SP: Solicitud y equipos
            SP->>POL: Verificar alcance y estado del recurso

            alt Fuera de alcance
                POL-->>SP: Denegado
                SP->>BD: Revertir transacción
                SP-->>API: Sin permiso
                API-->>UI: 403
            else Dentro de alcance
                POL-->>SP: Permitido
                SP->>DS: Validar transición AUTORIZADA a EN_PRESTAMO
                DS-->>SP: Transición válida
                loop Cada equipo de la solicitud
                    SP->>DE: Validar estado DISPONIBLE
                    DE-->>SP: Válido
                end
                SP->>REP: Actualizar solicitud y equipos con control de concurrencia
                REP->>BD: Escritura condicionada al estado

                alt Conflicto de concurrencia
                    BD-->>REP: Ningún registro actualizado
                    REP-->>SP: Conflicto
                    SP->>BD: Revertir transacción
                    SP-->>API: Conflicto de estado
                    API-->>UI: 409
                else Escritura exitosa
                    BD-->>REP: Registros actualizados
                    SP->>HIS: Registrar movimientos de solicitud y equipos
                    HIS->>BD: Insertar movimientos en la misma transacción
                    SP->>BD: Confirmar transacción
                    SP-->>API: Entrega registrada
                    API-->>UI: 201
                    UI-->>E: Confirmación de entrega
                end
            end
        end
    end
```

El diagrama muestra el camino exitoso y dos fallos relevantes: falta de permiso y conflicto de concurrencia. Si la transición de estado o la disponibilidad fallan, el camino es análogo al conflicto: se revierte la transacción y se responde **409** sin dejar cambios parciales.

### 10.4 Dónde viven las reglas de negocio y por qué no en el controlador

| Tipo de regla | Dónde vive | Ejemplos | Razón |
|---|---|---|---|
| Invariantes de estado | Dominio, en la máquina de estados de solicitud y de equipo. | RN-01, RN-05, RN-06, RN-09, RN-12, RN-16, RN-18, RN-21. | Son condiciones del negocio, no del protocolo HTTP; se prueban sin base de datos. |
| Reglas parametrizadas | Dominio, con valores que entrega el módulo de parámetros. | RN-08, RN-10, RN-17. | El dominio decide con el valor vigente; no lo busca en una variable global. |
| Autorización | Política transversal, invocada por la ruta y por el caso de uso. | RNF-01, RN-02, RN-03, RN-04; `matriz_actores.md` §5. | Una sola decisión evita que un módulo olvide una comprobación. |
| Orquestación y transacción | Servicio de aplicación. | Entrega, devolución, revisión, vencimiento, cambio de parámetro. | Coordina varios módulos y define qué debe ser atómico. |
| Traducción HTTP | Adaptador de entrada. | Códigos 200/201/400/401/403/404/409/422, DTO de respuesta. | Es un detalle de interfaz, no una regla de negocio. |

**Por qué no en el controlador.** Un controlador que decide transiciones o permisos de propiedad duplica la regla en cada ruta, la vuelve difícil de probar sin HTTP y deja abierta la posibilidad de que otro punto de entrada —una tarea programada, un reporte, una corrección— la omita. El controlador debe ser delgado: recibe, delega y traduce. La regla vive donde puede ser reutilizada y probada, y la transacción se abre en el caso de uso, no en la ruta.

La interfaz puede anticipar validaciones para mejorar la experiencia, pero el servidor siempre revalida. Ocultar un botón no es una medida de seguridad.

### 10.5 Transacciones y consistencia

| Operación | Qué debe quedar en la misma transacción | Concurrencia | Resultado si falla |
|---|---|---|---|
| Entrega | Estado de la solicitud, estado de cada equipo y movimientos de todos. | Actualización condicionada al estado `DISPONIBLE`; bloqueo o control optimista. | 409 y reversión completa; ningún equipo queda `PRESTADO` a medias. |
| Devolución total | Estado de la solicitud, resultado por equipo —conforme o dañado—, estado de cada equipo y movimientos. | Bloqueo de la solicitud y de sus equipos. | 409/422 y reversión; no se cierra la solicitud con equipos pendientes. |
| Revisión de equipo dañado | Estado del equipo y movimiento de revisión. | Actualización condicionada a `EN_REVISION`. | 409 y reversión; el equipo conserva `EN_REVISION`. |
| Vencimiento | Estado de la solicitud y movimiento del sistema. | Actualización condicionada a `PENDIENTE`, idempotente. | Se reintenta; no se duplica el movimiento. |
| Cambio de parámetro | Valor nuevo, valor anterior y movimiento de auditoría. | Actualización condicionada a la versión leída. | 409/422; se conserva el valor anterior. |
| Incidencia | Registro de la incidencia. | Sin cambio de estado. | No afecta la disponibilidad del equipo ni la solicitud. |

Reglas de implementación arquitectónica:

- **Un caso de uso de escritura, una transacción.** El servicio de aplicación abre la transacción, invoca el dominio, actualiza y escribe el historial; si algo falla, revierte.
- **La transacción empieza antes de leer el estado que se va a modificar.** Así la revalidación de RN-16 y la escritura son consistentes. La actualización condicionada vuelve a comprobar el estado para cubrir la carrera entre dos sesiones.
- **El historial se inserta en la misma transacción.** Si el movimiento no se puede escribir, el cambio de estado no se confirma. Esto satisface RN-07 y RNF-12.
- **El historial es append-only.** No hay operaciones de edición ni borrado desde la aplicación. Una corrección se registra como un movimiento nuevo que referencia al anterior (RN-15). Como defensa adicional, el usuario de base de datos de la aplicación puede tener restringidos el update y el delete sobre la tabla de movimientos.
- **No hay transacciones distribuidas.** Esta es una razón concreta para rechazar la Alternativa C: entrega y devolución no se pueden partir entre servicios sin saga o compensación.
- **Las consultas no abren transacción de escritura.** Leen estado confirmado; no ven cambios a medias.

### 10.6 Autorización en dos niveles

| Nivel | Pregunta que responde | Dónde se aplica | Ejemplo | Respuesta si falla |
|---|---|---|---|---|
| Rol | ¿Este rol puede ejecutar esta operación? | Ruta o adaptador de entrada, antes del caso de uso. | Un alumno intenta registrar una entrega. | 403. |
| Alcance | ¿Este actor puede operar sobre este registro concreto? | Caso de uso, después de cargar el recurso. | Un docente intenta autorizar una solicitud de otro grupo. | 403 si el registro existe; 404 si no existe. |

**Punto único de aplicación.** Existirá un componente de **política de autorización** con una matriz de operaciones por rol y resolutores de alcance. La ruta lo invoca para la comprobación gruesa; el caso de uso lo invoca con el recurso cargado para la comprobación fina. Ningún controlador ni servicio implementa sus propios condicionales de rol. La política deniega por defecto: si una operación no está declarada, se rechaza.

```mermaid
flowchart LR
    P["Petición HTTP"] --> A{"¿Sesión válida y usuario activo?"}
    A -- "No" --> R401["401 No autenticado"]
    A -- "Sí" --> B{"¿El rol permite la operación?"}
    B -- "No" --> R403["403 Sin permiso"]
    B -- "Sí" --> C["Caso de uso"]
    C --> D{"¿El registro está en el alcance<br/>own / grupo / global?"}
    D -- "No existe" --> R404["404 No encontrado"]
    D -- "Existe, fuera de alcance" --> R403
    D -- "Sí" --> E{"¿Transición y datos válidos?"}
    E -- "No" --> R409["409 Conflicto o 422 datos inválidos"]
    E -- "Sí" --> F["Transacción y respuesta 200/201"]
```

| Alcance | Definición | Ejemplo |
|---|---|---|
| `own` | El registro pertenece al actor por autoría o por ser el alumno solicitante. | Un alumno consulta su propia solicitud. |
| `grupo` | El registro pertenece a un alumno de un grupo asignado al docente. | Un docente autoriza una solicitud de su grupo. |
| `global operativo` | El rol puede leer todo lo necesario para operar, pero no administrar usuarios ni parámetros. | El encargado consulta inventario, solicitudes e historial global. |
| `global` | El rol puede leer todas las filas; aun así no puede editar el historial. | El administrador audita y gestiona usuarios, equipos y parámetros. |

Casos que la política debe resolver de forma explícita:

- Un alumno que intenta ver o cancelar la solicitud de otro: **403** si existe, **404** si no existe (D-11).
- Un docente de otro grupo que abre una solicitud por identificador: **403**; no se filtra solo en la bandeja.
- Un administrador que intenta autorizar: **403**; solo puede reasignar (G-01, RN-03).
- Un encargado que intenta crear o editar un equipo: **403**; solo el administrador administra inventario (`matriz_actores.md` §5, filas 5 y 6).
- Un usuario desactivado con sesión abierta: **401** en su siguiente operación (RN-14, RNF-03).
- Un alumno que intenta anular una solicitud `AUTORIZADA`: **403**; si ya está `EN_PRESTAMO`, **409** (G-02, RN-21).

La interfaz puede ocultar botones, pero la decisión de seguridad siempre está en el servidor. El intento denegado se registra en el log para diagnóstico; no se devuelve información interna al usuario.

### 10.7 Manejo de errores y códigos

| Situación | Código | Cuándo se usa | Qué se registra |
|---|---|---|---|
| Sin sesión, sesión expirada o usuario desactivado | **401** | La identidad no es válida o dejó de serlo. | Intento, ruta, identificador de petición. |
| Rol sin permiso para la operación | **403** | La identidad es válida, pero el rol no tiene la operación. | Actor, operación, resultado. |
| Registro ajeno existente | **403** | El actor tiene rol, pero el registro está fuera de su alcance. | Actor, recurso, alcance esperado. |
| Registro inexistente | **404** | El recurso no existe. | Identificador consultado, sin datos sensibles. |
| Transición de estado no permitida | **409** | Por ejemplo, entregar una solicitud no `AUTORIZADA`. | Estado actual, estado solicitado, actor. |
| Límite de solicitudes activas o equipo ya prestado | **409** | RN-17 o RN-16. | Conteo o estado que produjo el conflicto. |
| Conflicto de concurrencia | **409** | Dos entregas simultáneas; la segunda no actualiza. | Actor, recurso, resultado de la actualización. |
| Datos inválidos de forma | **400** | Falta un campo, tipo incorrecto o formato inválido. | Campo y motivo, sin exponer detalles internos. |
| Datos inválidos de negocio | **422** | Fecha pasada, equipo repetido, observación obligatoria ausente. | Regla incumplida, sin volcar el registro completo. |
| Error inesperado | **500** | Fallo no previsto. | Traza completa solo en el servidor; mensaje genérico al usuario. |

El manejador central de errores recibe excepciones tipadas del dominio y de la aplicación y las traduce a estos códigos. La respuesta tiene una forma única —código interno, mensaje comprensible e identificador de petición— y nunca incluye trazas, consultas, contraseñas ni rutas internas. Los errores 401, 403 y 409 se registran para las pruebas de permisos; los 500 se registran con nivel de error y stack solo del lado servidor.

La distinción 403/404 sigue D-11: un registro ajeno existente responde 403, no 404. Se acepta que un usuario autenticado pueda inferir que el registro existe; es un sistema interno y la alternativa haría ambigua la prueba de RNF-01.

### 10.8 Configuración y parámetros

| Parámetro | Valor inicial | Tipo y validación | Regla | Efecto |
|---|---|---|---|---|
| Máximo de equipos por solicitud | 3 | Entero positivo; no menor que 1. | RN-08 | Una solicitud que supera el valor se rechaza con 422. |
| Máximo de solicitudes activas por alumno | 2 | Entero positivo; no menor que 1. | RN-17 | La creación que supera el valor responde 409. |
| Horas hábiles de caducidad | 48 | Entero positivo. | RN-10 | Una solicitud `PENDIENTE` que supera el plazo pasa a `VENCIDA`. |
| Calendario hábil | Lunes a viernes, sin feriados | Conjunto de días o regla equivalente. | RN-10, D-09 | El cálculo del plazo no cuenta sábados ni domingos. |

**Validación al escribir.** Solo el administrador puede cambiar parámetros (RN-13). El módulo valida tipo, rango y obligatoriedad; si el valor es inválido, responde 422 y conserva el anterior. Un cambio válido se ejecuta en una transacción que actualiza el valor e inserta el movimiento con valor anterior, valor nuevo, actor y fecha.

**Validación al leer.** El dominio recibe el parámetro ya tipado; no lo busca en una variable global ni lo repite como constante. El módulo puede cachear por petición o por un intervalo corto, pero la fuente de verdad es la tabla de parámetros y la caché se invalida al actualizar.

**Validación al iniciar.** La migración o la carga inicial crea los valores por defecto. Al arrancar, el sistema valida que los parámetros obligatorios existan y sean válidos; si no, no permite operar con valores ambiguos y muestra un mensaje claro en el log y en la guía de instalación.

**Trazabilidad.** Cada cambio de parámetro deja un movimiento consultable. Esto es distinto de un cambio de estado de solicitud o equipo: el movimiento registra el valor anterior y el nuevo, no una transición de estado.

> RN-09 —una solicitud no puede tener equipos repetidos— **no es un parámetro**. Es una invariante fija. El plan maestro la menciona junto a RN-08 y RN-10 en una nota que debe corregirse; se detalla en §14.3.

### 10.9 Estrategia de pruebas por capa

| Nivel | Qué se prueba | Aislamiento | Ejemplos | Momento |
|---|---|---|---|---|
| Unitaria de dominio | Máquinas de estado, invariantes, cálculos de fechas y límites de parámetros. | Sin base de datos, sin HTTP; reloj y parámetros inyectados. | RN-01, RN-05, RN-08, RN-09, RN-12, RN-16, RN-17, RN-18, RN-21; cada transición válida e inválida. | Desde el primer módulo. |
| Unitaria de aplicación | Orquestación, autorización de alcance, límite transaccional y llamada al historial. | Repositorios falsos o en memoria. | Docente de otro grupo, administrador que autoriza, alumno que anula una `AUTORIZADA`. | Con cada caso de uso. |
| Integración de API | Rutas, autenticación, validación, códigos y persistencia real. | Base de datos de prueba; datos sembrados y limpieza por prueba. | 401, 403, 404, 409, 422; entrega sobre solicitud no autorizada; rollback. | Al cerrar cada módulo. |
| Matriz de permisos | Las 28 operaciones de `matriz_actores.md` §5 por rol y por alcance. | API con base de datos de prueba. | Alumno contra solicitud ajena; docente contra otro grupo; encargado contra usuarios. | Antes de la entrega. |
| Concurrencia | Dos entregas simultáneas del mismo equipo; dos devoluciones simultáneas. | Base de datos real; dos sesiones o dos hilos. | Solo una entrega gana; la otra recibe 409; no hay estado parcial. | Con el módulo de préstamos. |
| Extremo a extremo | Flujo solicitar → autorizar → entregar → devolver → devolver dañado → revisar. | Sistema completo con datos de demostración. | Historial completo; equipo dañado no solicitable; revisión a `DISPONIBLE` o `BAJA`. | Sprint 8 y antes de la demo. |
| Operación | Respaldo y restauración; arranque con parámetro inválido; vencimiento con reloj de prueba. | Entorno de ensayo. | Restauración completa; solicitud vencida sin esperar 48 horas reales. | Antes de la aceptación. |
| Rendimiento básico | p95 de consultas principales con datos de RNF-04. | Entorno de demostración. | Catálogo, bandeja e historial con 500 equipos, 1 000 solicitudes y 5 000 movimientos. | Sprint 8. |

La pirámide favorece muchas pruebas de dominio rápidas, menos pruebas de integración y unas pocas de extremo a extremo. Cada RN-01…RN-21 debe tener al menos un caso identificable y trazable (RNF-08). Las pruebas de permisos no se limitan a la interfaz: se ejecutan contra la API para demostrar que ocultar un botón no habilita la operación.

### 10.10 Despliegue mínimo y observabilidad básica

```mermaid
flowchart LR
    N["Navegador del laboratorio"] --> APP["Servidor de aplicación<br/>API y archivos estáticos"]
    APP --> DB[("Base de datos relacional")]
    APP --> LOG["Registro de eventos"]
    JOB["Tarea programada<br/>vencimiento y respaldo"] --> DB
    OPS["Responsable del piloto"] --> APP
    OPS --> DB
```

- **Topología mínima:** un servidor de aplicación, una base de datos relacional y almacenamiento de respaldos. La interfaz puede servirse desde el mismo proceso o como sitio estático; el Sprint 4 decide el detalle, no la arquitectura. Proxy inverso opcional para TLS.
- **Instalación reproducible:** variables de entorno documentadas, migraciones versionadas, carga inicial de datos y un README que permita a otra persona ejecutar el flujo en 30 minutos o menos (RNF-09).
- **Operación:** proceso supervisado para reiniciar la aplicación si cae; tarea programada para vencimiento y respaldo; procedimiento escrito de restauración.
- **Respaldo:** diario, con pérdida máxima de 24 horas; restauración completa probada al menos una vez antes de la entrega, en 2 horas o menos (RNF-11). La recuperación del servicio tras una caída se documenta en 30 minutos o menos (RNF-07).
- **Health check:** un punto de salud que comprueba que la aplicación responde y que la base de datos es accesible. No expone datos sensibles; devuelve estado y versión.
- **Logs:** registro estructurado con fecha, nivel, identificador de petición, actor, rol, operación, recurso, resultado y duración. Se registran los rechazos 401/403/409 y los errores 500; nunca contraseñas, sesiones ni trazas al usuario.
- **Observabilidad suficiente:** health check, logs y, opcionalmente, conteos básicos de solicitudes y latencias. No se requiere una plataforma de trazas distribuidas porque no hay servicios distribuidos.
- **Punto único de fallo:** se acepta para el piloto. No hay alta disponibilidad; se mitiga con respaldo, procedimiento de recuperación y una ventana de mantenimiento documentada.
- **Portabilidad:** el despliegue debe funcionar en el sistema operativo del laboratorio (Windows 10/11) con Chrome o Edge; si el Sprint 4 elige contenedores, deben ser opcionales y no un requisito para la demostración (RNF-10).

---

## 11. Riesgos arquitectónicos y mitigación

| # | Riesgo | Probabilidad | Impacto | Mitigación | Señal temprana |
|---|---|---|---|---|---|
| 1 | **Erosión de límites entre módulos.** Un módulo empieza a leer tablas de otro o se crea un módulo “Dios”. | Media | Alto | Interfaces públicas, reglas de dependencia, revisión cruzada y pruebas que detecten accesos directos. | Cambios que obligan a tocar varios módulos para una sola regla. |
| 2 | **Reglas de negocio en el controlador o en la interfaz.** La transición o el permiso se duplican y una ruta los omite. | Media | Alto | Controladores delgados, dominio con invariantes, política única y pruebas de API contra cada regla. | Validaciones repetidas en rutas o mensajes de error distintos para la misma regla. |
| 3 | **Condición de carrera en entrega o devolución.** Dos sesiones entregan el mismo equipo y queda un estado inconsistente. | Media | Alto | Transacción antes de leer, actualización condicionada al estado, prueba de concurrencia y 409 en el segundo intento. | Entregas duplicadas en datos de prueba o movimientos sin cambio de estado. |
| 4 | **Historial incompleto o alterable.** Un cambio de estado no inserta movimiento, o alguien edita un movimiento. | Media | Alto | Historial append-only, inserción en la misma transacción, sin rutas de edición ni borrado, permisos restringidos en base y prueba de inmutabilidad. | Transiciones sin movimiento o movimientos con estado anterior incoherente. |
| 5 | **Parámetros inválidos o hardcodeados.** Un valor disperso rompe RN-08, RN-10 o RN-17. | Media | Medio | Módulo de parámetros con validación, valores por defecto, auditoría y pruebas que cambian el valor sin tocar la lógica. | Aparición de números mágicos en el dominio o en los controladores. |
| 6 | **Complejidad accidental.** El equipo añade capas, abstracciones o infraestructura que el flujo no necesita. | Media | Alto | Revisar cada componente contra un driver; recortar lo que no resuelva un requisito; priorizar el flujo central. | Tareas que no se pueden explicar con un RF, RN o RNF. |
| 7 | **Dependencia de una sola persona y falta de tiempo.** El conocimiento no se comparte y el calendario se agota. | Media | Alto | Documentación el mismo día, revisión cruzada, tareas pequeñas y un README que otra persona pueda seguir. | Solo una persona puede explicar o modificar un módulo. |
| 8 | **Fallo del único despliegue o pérdida de datos.** El piloto queda fuera de servicio o no se puede restaurar. | Baja | Alto | Respaldo diario, restauración probada, health check, logs y procedimiento de recuperación de 30 minutos. | Respaldo no verificado o restauración nunca ejecutada. |
| 9 | **Pruebas de permisos insuficientes.** Se prueba el rol pero no la propiedad o el grupo. | Media | Alto | Matriz de 28 operaciones por rol y alcance, pruebas de IDOR y revisión de cada fila de `matriz_actores.md` §5. | Casos de 403 sin cubrir o pruebas que solo usan la interfaz. |

---

## 12. ADR resumido para `DECISIONES.md`

> Listo para copiar en `docs/DECISIONES.md` al aprobar esta propuesta. Reemplaza la redacción ambigua de D-01 y conserva su espíritu.

### D-01 · Arquitectura — monolito modular por dominio

| Campo | Contenido |
|---|---|
| Estado | Propuesta — se acepta al aprobar `docs/PROPUESTA_ARQUITECTURA.md` |
| Contexto | LabControl es una aplicación web con flujo de estados, permisos por rol y por propiedad, historial inmutable y operaciones atómicas de entrega y devolución. El equipo es de 1 o 2 estudiantes, con 12 semanas y sprints 1 a 5 dedicados a documentación. El volumen es de decenas de usuarios y cientos de equipos. No hay personal de operaciones ni requisito de alta disponibilidad. |
| Opciones | (a) Monolito modular por dominio, con capas internas. (b) Cliente-servidor organizado por capas técnicas. (c) Microservicios con API Gateway y bus de eventos. |
| Decisión | (a) Monolito modular por dominio, con capas internas, un solo despliegue y una sola base de datos relacional. |
| Justificación | Permite transacciones locales para entrega, devolución, revisión y vencimiento; escribe el historial en la misma transacción; cohesiona las reglas por dominio; concentra la autorización en una política; y mantiene el costo operativo dentro de lo que el equipo puede sostener. La comparación ponderada dio 4,20 para A, 3,80 para B y 1,60 para C. |
| Consecuencias | Se gana simplicidad, consistencia y velocidad de entrega. Se sacrifica escalabilidad horizontal y se acepta un punto único de fallo. Los límites entre módulos deben mantenerse con disciplina; si se erosionan, la arquitectura pierde su ventaja. La extracción futura de un módulo es posible, pero no se paga hoy. |
| Evidencia | `docs/PROPUESTA_ARQUITECTURA.md` §5, §8, §9 y §10; drivers en §3; riesgos en §11. |

---

## 13. Qué NO se decide en este documento

Este documento decide la **forma** de la solución, no las tecnologías ni el detalle de implementación. Quedan fuera, para el Sprint 4 o el Sprint 5:

- **Lenguaje de programación** del backend y del frontend.
- **Framework** de backend y de frontend, biblioteca de componentes, enrutador y manejo de estado del frontend.
- **Motor de base de datos** y versión; solo se asume “base de datos relacional”.
- **ORM o capa de acceso a datos** y estrategia de migraciones.
- **Mecanismo de autenticación y sesión** —por ejemplo, sesiones en servidor o tokens—; la arquitectura solo exige que la sesión se valide en el servidor y que un usuario desactivado pierda acceso.
- **Estilo de API** —REST, RPC u otro—; solo se asume “API HTTP”.
- **Tipo de identificadores**, esquema detallado de tablas, índices y nombres físicos.
- **Catálogo de endpoints**, contratos de request/response y diseño de pantallas.
- **Herramientas de pruebas, de construcción, de análisis estático y de integración continua.**
- **Docker u otro mecanismo de contenedores, nube, proxy inverso, monitoreo y respaldos concretos.** La arquitectura solo exige que el despliegue sea reproducible y que exista un respaldo restaurable.
- **Plan de tareas, estimaciones y asignación de trabajo**; eso corresponde al Sprint 5.

Supuestos que no son decisiones: se asume una API HTTP y una base de datos relacional para poder comparar alternativas. Si el Sprint 4 cambia el motor de base de datos o el estilo de API, la arquitectura sigue siendo válida mientras se mantengan el monolito modular, las transacciones locales y la política única de autorización. Si el Sprint 4 propusiera microservicios, este documento tendría que revisarse y la decisión D-01 tendría que reemplazarse.

---

## 14. Supuestos y preguntas para el equipo

### 14.1 Supuestos

| ID | Supuesto | Si no se cumple |
|---|---|---|
| S-01 | El volumen real no supera decenas de usuarios, cientos de equipos y miles de movimientos en el piloto. | Si hubiera cientos de usuarios concurrentes, habría que revisar la escalabilidad; no cambia el flujo central. |
| S-02 | Un solo despliegue y una sola base de datos son aceptables; no se exige alta disponibilidad. | Si se exigiera HA, habría que añadir réplicas, respaldo en caliente y un procedimiento de conmutación. |
| S-03 | El entorno permite una tarea programada para vencimiento y respaldo. | Si no, el vencimiento tendría que resolverse al consultar, con otro diseño y más riesgo de inconsistencia. |
| S-04 | La interfaz puede servirse desde el mismo origen o como sitio estático separado; el Sprint 4 decide. | Si se separa, habrá que configurar CORS y el envío de sesión; la arquitectura no cambia. |
| S-05 | El equipo mantiene 1 o 2 integrantes con disponibilidad suficiente para construir desde el sprint 6. | Si queda una sola persona, se recorta alcance según `PLAN_PROYECTO.md` §8, no la calidad del flujo central. |

### 14.2 Preguntas para el equipo

| ID | Pregunta | Por qué importa | Propuesta |
|---|---|---|---|
| P-01 | ¿Se confirma que el piloto no requiere más de 10 usuarios concurrentes ni más de 500 equipos? | Dimensiona la decisión de no usar servicios distribuidos. | Confirmar con el encargado antes del Sprint 4. |
| P-02 | ¿La institución acepta un único servidor y una ventana de recuperación de 30 minutos? | Hace explícito el punto único de fallo y el RNF-07. | Documentarlo en el README y en la aceptación. |
| P-03 | ¿El entorno del laboratorio permite programar tareas de vencimiento y respaldo? | RN-10 y RNF-11 dependen de ello. | Verificarlo en el Sprint 4 con una prueba. |
| P-04 | ¿La interfaz se servirá desde el mismo despliegue o como sitio estático aparte? | Cambia CORS y el manejo de sesión, no la arquitectura. | Decidirlo en el Sprint 4 junto con el stack. |
| P-05 | ¿El equipo será de una o dos personas y cuántas horas semanales puede dedicar? | Ajusta el alcance recortable, no la arquitectura. | Confirmarlo antes del Sprint 5. |

### 14.3 Inconsistencias y huecos detectados en los documentos existentes

| # | Hallazgo | Evidencia | Efecto | Recomendación |
|---|---|---|---|---|
| 1 | **D-09 sigue como “Propuesta (se cierra en Sprint 2)”**, aunque la matriz y el análisis la dan por cerrada. | `DECISIONES.md` D-09; `matriz_actores.md` §4 y §11; `ANALISIS_PROBLEMA.md` §13. | La trazabilidad de una decisión cerrada queda ambigua. | Cambiar el estado de D-09 a “Aceptada (2026-12-09)” y citar la matriz como evidencia. |
| 2 | **La restauración se describe con dos plazos distintos.** RNF-11 pide 2 horas; la revisión del análisis habla de 30 minutos; RNF-07 usa 30 minutos para restaurar el servicio. | `ANALISIS_PROBLEMA.md` RNF-07, RNF-11 y §14, fila 1. | No queda claro qué se mide en la aceptación. | Distinguir “restaurar el servicio” (30 min) de “restaurar el respaldo completo” (2 h). |
| 3 | **“Monolito modular por capas” mezcla dos criterios.** D-01 y el plan usan esa expresión, pero el Sprint 3 separa monolito modular por dominio de cliente-servidor por capas técnicas. | `DECISIONES.md` D-01; `PLAN_PROYECTO.md` §2.1 y §5.5. | Se puede implementar A creyendo que se implementa B, o al revés. | Adoptar la redacción de §12: “monolito modular por dominio, con capas internas”. |
| 4 | **RN-09 se presenta como parámetro configurable.** La nota del plan dice que RN-08, RN-09 y RN-10 se cambian sin tocar el código. | `PLAN_PROYECTO.md` §3.4, nota final. | RN-09 es una invariante fija: no puede configurarse sin romper la regla. | Corregir la nota: solo RN-08, RN-10 y RN-17 son parametrizables. |
| 5 | **Conteos y estados desactualizados.** La bitácora habla de 20 RF y 16 RN; el análisis actual tiene 21 RF y 21 RN. El README dice “Sprints 0–2 completados”, mientras el plan dice “Sprint 0 en curso”. | `BITACORA.md` §1; `README.md`; `PLAN_PROYECTO.md` encabezado. | La evidencia del proyecto parece anterior a los cambios del Sprint 2. | Actualizar conteos y estado al cerrar el Sprint 3. |
| 6 | **Trazabilidad de preguntas cerradas.** Q-04 cita RN-08, pero el atraso se rige por RN-19; Q-02 no cita RN-21; la sección se titula “Preguntas abiertas” aunque el equipo las cerró. | `ANALISIS_PROBLEMA.md` §13. | Las pruebas pueden buscar la regla equivocada. | Corregir a RN-19, añadir RN-21 y renombrar la sección como “Preguntas resueltas”. |
| 7 | **Huecos en el modelo preliminar.** No existe entidad de parámetros (RN-13), no hay referencia al movimiento anterior para correcciones (RN-15) y `Usuario.grupo_id` no encaja con un docente que tiene varios grupos (`Grupo.docente_id`). | `PLAN_PROYECTO.md` §4. | El Sprint 5 puede modelar mal los parámetros, las correcciones o la relación docente-grupo. | Añadir `Parametro` y `movimiento_anterior_id`; modelar la pertenencia a grupos como relación, no como campo único. |
| 8 | **G-01 deja una excepción aparente.** Dice que el administrador no autoriza “salvo que sea el docente designado del grupo”, pero los roles son excluyentes y la matriz le prohíbe autorizar. | `matriz_actores.md` §4, G-01; D-10; fila 14 de `matriz_actores.md` §5. | Un lector podría habilitar al administrador para autorizar. | Eliminar la excepción o aclarar que un administrador con rol docente requiere otra cuenta. |
| 9 | **D-06 reduce la seguridad a middleware de roles.** La matriz exige además propiedad y grupo; las observaciones obligatorias están repartidas entre RN-07, RN-12, RN-19 y RN-21. | `DECISIONES.md` D-06; `matriz_actores.md` §7; reglas citadas. | Se puede implementar solo RBAC y olvidar el alcance, o validar observaciones de forma desigual. | Ampliar D-06 a “rol + alcance” y centralizar en una tabla qué transiciones exigen observación. |

> Estos hallazgos no invalidan los documentos anteriores: son ajustes de coherencia para que la arquitectura, el modelo y las pruebas hablen del mismo sistema.


---

## 15. Registro de revisión del equipo

Revisión realizada el **2026-12-09**. Se verificó la propuesta y se aprobó la alternativa A.

| # | Verificación | Resultado |
|---|---|---|
| 1 | Suma de pesos y totales de la matriz | 100 % y totales 4,20 / 3,80 / 1,60 comprobados |
| 2 | ¿A y B son alternativas realmente distintas? | Sí: A organiza por dominio y B por capa técnica; el riesgo de dominio anémico queda documentado |
| 3 | Contra-preguntas de microservicios | Respondidas en §7.2 a §7.6; se rechaza con argumentos, no por preferencia |
| 4 | Transacciones y escritura del historial | Cubiertas en §10.5; se exige la misma transacción para estado y movimiento |
| 5 | Autorización por rol y por alcance | Cubierta en §10.6; se amplió D-06 a dos niveles |
| 6 | Realismo para 1–2 estudiantes y 12 semanas | Se mantiene; microservicios y Kubernetes quedan fuera de la v1 |
| 7 | Inconsistencias detectadas en documentos previos | Las 9 se corrigieron en análisis, plan, matriz, decisiones y bitácora |

**Conclusión:** se aprueba la alternativa A (monolito modular por dominio, con capas internas).
La decisión D-01 pasa a "Aceptada" y la comparación queda como evidencia de la justificación.
