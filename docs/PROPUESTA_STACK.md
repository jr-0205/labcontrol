# LabControl — Propuesta de stack tecnológico

> **Fe de erratas (2026-12-09, Sprint 6).** Este documento conserva la comparación histórica entre JWT y sesiones, pero la decisión vigente es **D-06: sesiones con cookie `HttpOnly` + almacén en PostgreSQL + token CSRF**. Toda mención a JWT como mecanismo implementado debe leerse como histórica: el backend, el frontend, el plan y las pruebas usan sesiones. La comparación de §8.1–§8.2 se mantiene como análisis; la implementación de referencia está en `docs/DECISIONES.md` (D-06) y `docs/PLAN_DESARROLLO.md` §4.1.

## 1. Metadatos

| Campo | Contenido |
|---|---|
| Versión | 1.1 |
| Fecha | 2026-12-09 |
| Sprint | 4 — Stack tecnológico |
| Estado | Aprobada por el equipo (2026-12-09) |
| Depende de | `docs/PROPUESTA_ARQUITECTURA.md` (v1.1, D-01), `docs/ANALISIS_PROBLEMA.md` (v1.2, RF-01…RF-21, RNF-01…RNF-12, RN-01…RN-21), `docs/matriz_actores.md` (v1.1), `docs/DECISIONES.md` (D-01, D-08…D-11, G-01…G-11), `docs/GUIA_ENTORNO.md` (entorno verificado), `docs/PLAN_PROYECTO.md` §5.6 |
| No cubre | Modelo de datos detallado, catálogo de endpoints, contratos exactos de request/response, diseño de pantallas, plan de tareas y estimaciones (Sprint 5), configuración de CI/CD, credenciales, versiones exactas de dependencias, política detallada de contraseñas y endurecimiento de producción |
| Supuestos de trabajo | Un solo despliegue y una sola base relacional; aplicación web para navegador; un equipo de 1 o 2 estudiantes; código desde el Sprint 6; volumen de RNF-04 (10 usuarios concurrentes, 500 equipos, 1 000 solicitudes, 5 000 movimientos); sin alta disponibilidad ni personal de operaciones; sin clientes móviles ni API de terceros en la v1 |

> Este documento decide **tecnologías y herramientas**, no la forma de la solución. La arquitectura ya aprobada (monolito modular por dominio, con capas internas, un despliegue y una base relacional) se toma como restricción, no como tema a reabrir. Las puntuaciones de las matrices son juicios comparativos para este proyecto; no son mediciones de rendimiento ni benchmarks.

---

## 2. Resumen ejecutivo

La propuesta recomienda un stack deliberadamente conservador: **Node.js 24 + Express + TypeScript** en el backend, **PostgreSQL** como base relacional, **Prisma** como ORM y gestor de migraciones, **React + Vite + TypeScript** en el frontend, **Zod** para validación, **JWT** con una política única de autorización por rol y alcance, **argon2id** para contraseñas, **Vitest + Supertest + Playwright** para pruebas y ejecución **local con PostgreSQL nativo**, con Docker Compose opcional solo para la base. No se proponen Kubernetes ni microservicios. La combinación mantiene un solo despliegue y una sola base, que es exactamente lo que la arquitectura necesita para las transacciones de entrega y devolución y para escribir el historial en la misma transacción. Se confirman Express y Prisma por tiempo de entrega y encaje con el equipo; se confirma PostgreSQL por transacciones y restricciones; y se **confirma la decisión D-06 de JWT**: el token se firma con una versión por usuario, se valida contra el usuario activo y su última actividad, y se guarda en `sessionStorage`; así se cumplen RNF-03 y RN-14 sin una tabla de sesiones. El costo principal es la disciplina manual de módulos en Express y la curva inicial de TypeScript; ambos se mitigan con una estructura por dominio, reglas de importación, revisión y pruebas. Las matrices ponderadas dan 4,00 a Express, 4,55 a PostgreSQL, 4,25 a Prisma, 4,10 a React y 4,55 a las sesiones en la comparación técnica; el equipo elige JWT por el requisito académico y por D-06 (§8.3); la cercanía entre algunas opciones se explica en cada sección.

---

## 3. Criterios de evaluación

Escala de 1 a 5: **1** es muy deficiente para este proyecto, **3** es aceptable y **5** es excelente. Los valores 2 y 4 son intermedios. Los pesos suman 100 %.

| Criterio | Peso | Qué mide | Ancla 1 | Ancla 5 |
|---|---:|---|---|---|
| Simplicidad y curva de aprendizaje | 20 % | Número de conceptos, herramientas y caminos que el equipo debe dominar para tener el flujo central funcionando. | Muchos conceptos nuevos, configuración extensa o magia difícil de depurar. | Pocos conceptos, aprendizaje incremental y documentación aplicable. |
| Tiempo de entrega | 20 % | Probabilidad realista de llegar al flujo central completo en la semana 12, con los sprints 1 a 5 dedicados a documentación. | La infraestructura o el aprendizaje consumen el calendario antes del flujo. | El flujo se puede construir y demostrar temprano. |
| Encaje con la arquitectura | 20 % | Grado en que la tecnología favorece módulos por dominio, capas internas, transacciones locales y autorización en dos niveles. | Obliga a workarounds o erosiona los límites. | Los módulos, las transacciones y la política se expresan de forma natural. |
| Ecosistema y documentación | 15 % | Cantidad y calidad de documentación, ejemplos, bibliotecas y ayuda disponible para un equipo pequeño. | Documentación escasa, desactualizada o poco aplicable. | Documentación abundante, actual y con ejemplos cercanos al caso. |
| Seguridad | 10 % | Valores seguros por defecto, autenticación, sesión, validación y mínimo privilegio. | Todo es manual y fácil de omitir. | Controles centrales y seguros por defecto. |
| Costo operativo | 5 % | Esfuerzo de instalar, desplegar, respaldar, monitorear y recuperar. | Varios servicios o entornos que operar sin personal dedicado. | Un proceso, una base y un procedimiento simple de respaldo. |
| Mantenibilidad y testeabilidad | 10 % | Facilidad para cambiar una regla y probarla de forma aislada y repetible. | Reglas acopladas a la base o a la interfaz. | Dominio y API probados por separado, con dependencias explícitas. |

**Verificación de pesos:** 20 + 20 + 20 + 15 + 10 + 5 + 10 = **100 %**.

La simplicidad, el tiempo y el encaje con la arquitectura pesan juntos un **60 %** porque el riesgo principal del proyecto es no terminar el flujo central o terminar un sistema que no respete los límites del monolito modular. El ecosistema pesa 15 % porque un equipo pequeño depende de ejemplos y documentación. La seguridad pesa 10 % porque las reglas ya están definidas y la tecnología debe facilitarlas, no inventarlas. El costo operativo pesa solo 5 % porque la arquitectura ya eligió un despliegue simple; la mantenibilidad y la testeabilidad pesan 10 % porque las 21 reglas deben poder verificarse.

---

## 4. Backend

### 4.1 Alternativas evaluadas

#### Node.js + Express

**Qué es.** Un framework HTTP minimalista sobre Node.js: enruta peticiones, encadena middleware y deja al equipo decidir la organización. No impone módulos, inyección de dependencias, validación ni capas.

**Ventajas.**
- Curva de aprendizaje baja para quien ya conoce JavaScript: rutas, middleware y controladores son conceptos directos.
- Ecosistema enorme y maduro para autenticación con JWT, validación, pruebas, logs y seguridad.
- Mismo lenguaje que el frontend, lo que reduce el cambio de contexto y permite compartir esquemas y tipos.
- Arranque rápido: el flujo central se puede empezar sin aprender un framework completo.
- Fácil de probar por API con Supertest y de depurar con herramientas conocidas.

**Desventajas.**
- No impone la separación por dominio ni las capas internas; la estructura depende de la disciplina del equipo.
- La autorización por rol y alcance, la validación, el manejo de errores y las transacciones se construyen a mano.
- Es fácil que un módulo absorba a otro o que un controlador acumule reglas si no hay revisión.
- Menos guías “de fábrica” para proyectos grandes; el equipo debe documentar sus propias convenciones.

**Riesgo de adopción.** Bajo en el corto plazo (se aprende rápido), medio en el mediano plazo (mantener los límites exige disciplina). Es el riesgo que la arquitectura ya identifica como “erosión de módulos”.

#### NestJS

**Qué es.** Un framework opinionado sobre Node.js y TypeScript con módulos, inyección de dependencias, decoradores, guardas, pipes, interceptores y utilidades de prueba.

**Ventajas.**
- Los módulos de NestJS se parecen a los módulos de dominio de la arquitectura; la estructura no queda solo en la convención.
- Las guardas sirven para la autorización de rol; los pipes, para validación y transformación; los interceptores, para logs y tiempos.
- Inyección de dependencias y utilidades de prueba facilitan aislar casos de uso.
- TypeScript es el camino principal, no un añadido.

**Desventajas.**
- Curva de aprendizaje mayor: inyección de dependencias, decoradores, módulos, providers, ciclo de vida y pruebas con módulo de prueba.
- Más ceremonia y “magia” para un equipo que recién empieza; depurar un problema de inyección o de guarda puede consumir tiempo.
- La integración de transacciones con Prisma requiere cuidado: el cliente transaccional debe atravesar repositorios y servicios sin convertirse en un detalle global.
- Puede dar una falsa sensación de arquitectura correcta: un módulo “Dios” también es posible en NestJS.

**Riesgo de adopción.** Medio-alto para un equipo sin experiencia previa; el costo se paga al inicio, cuando el calendario es más ajustado.

#### Spring Boot

**Qué es.** El framework Java dominante para aplicaciones empresariales, con Spring MVC, Spring Security, Spring Data y un ecosistema muy maduro.

**Ventajas.**
- Estructura, seguridad, transacciones y pruebas muy maduras.
- Excelente para equipos con experiencia en Java y para requisitos empresariales complejos.
- Documentación y patrones abundantes.

**Desventajas.**
- Requiere Java, Maven o Gradle y conceptos de Spring; no hay evidencia en `GUIA_ENTORNO.md` de que el equipo de estudiantes o sus equipos de cómputo ya los tengan instalados.
- Más pesado en memoria y en tiempo de arranque para un piloto pequeño.
- Iteración más lenta para 1 o 2 estudiantes que vienen de JavaScript.
- El frontend seguiría en JavaScript/TypeScript, así que no se gana unidad de lenguaje.

**Riesgo de adopción.** Alto para este equipo y este calendario. No se descarta por calidad técnica, sino por costo de aprendizaje y por falta de evidencia de entorno.

### 4.2 Comparación ponderada

| Criterio | Peso | Express | NestJS | Spring Boot | Express aporta | NestJS aporta | Spring aporta |
|---|---:|---:|---:|---:|---:|---:|---:|
| Simplicidad y curva de aprendizaje | 20 % | 5 | 2 | 1 | 1,00 | 0,40 | 0,20 |
| Tiempo de entrega | 20 % | 5 | 3 | 2 | 1,00 | 0,60 | 0,40 |
| Encaje con la arquitectura | 20 % | 2 | 5 | 4 | 0,40 | 1,00 | 0,80 |
| Ecosistema y documentación | 15 % | 5 | 4 | 5 | 0,75 | 0,60 | 0,75 |
| Seguridad | 10 % | 3 | 5 | 5 | 0,30 | 0,50 | 0,50 |
| Costo operativo | 5 % | 5 | 4 | 3 | 0,25 | 0,20 | 0,15 |
| Mantenibilidad y testeabilidad | 10 % | 3 | 5 | 4 | 0,30 | 0,50 | 0,40 |
| **Total (sobre 5)** | **100 %** | **4,00** | **3,80** | **3,20** | **4,00** | **3,80** | **3,20** |

**Lectura.** Express gana por **0,20** sobre NestJS y por **0,80** sobre Spring Boot. La diferencia con NestJS es pequeña y cae dentro de la incertidumbre de las puntuaciones: no significa que Express sea técnicamente superior, sino que para este equipo y este calendario pesa más la velocidad de arranque y la familiaridad. NestJS gana claramente en encaje con la arquitectura, seguridad y mantenibilidad; si el equipo ya lo domina, o si después del Sprint 6 los límites se erosionan, NestJS sería la alternativa natural. Spring Boot queda lejos por costo de entrada y por falta de evidencia de entorno Java.

### 4.3 Recomendación: Node.js + Express + TypeScript

Se recomienda **Node.js + Express con TypeScript** para el backend. La decisión se sostiene en tres argumentos:

1. **Tiempo.** El código empieza en el Sprint 6 y el flujo central es la prioridad. Express permite tener autenticación, inventario y solicitudes funcionando antes, sin dedicar la primera semana a aprender inyección de dependencias, decoradores y módulos de un framework.
2. **Unidad de lenguaje y contrato.** Backend y frontend comparten TypeScript, Zod y tipos de transporte. Eso reduce la duplicación de contratos y los errores de integración, que son un riesgo real en un equipo pequeño.
3. **Ecosistema y operación.** JWT, validación, pruebas, logs y seguridad tienen bibliotecas maduras y ejemplos abundantes. El despliegue sigue siendo un proceso Node y una base de datos.

**Desventaja real que se acepta.** Express **no impone** la separación por dominio ni las capas internas. La arquitectura aprobada exige que el dominio no conozca HTTP ni Prisma, que los módulos no lean tablas de otros y que la autorización se aplique en un único punto. Nada de eso ocurre por usar Express; ocurre por estructura, revisión y pruebas. Si el equipo no sostiene esa disciplina, el resultado será un monolito por capas con reglas dispersas, que es exactamente lo que la arquitectura rechazó. La mitigación se detalla en §4.4 a §4.6 y en §15.

**Por qué no NestJS en la v1.** NestJS sería una buena elección si el equipo ya lo conociera o si el proyecto tuviera más tiempo. Aprenderlo mientras se construyen ocho módulos, 21 reglas y una política de autorización de dos niveles es un riesgo mayor que organizar Express con una estructura explícita. No se descarta para una v2; no se recomienda cambiarlo a mitad del Sprint 6.

**Por qué no Spring Boot.** No hay evidencia de Java instalado ni de experiencia del equipo; el costo de entrada y el peso operativo no se compensan con ventajas que el proyecto necesite. La unidad de lenguaje con el frontend también se pierde.

### 4.4 Cómo Express permite separar dominio, aplicación, infraestructura y rutas

La separación no la da el framework; la da la estructura de carpetas y las reglas de dependencia. La propuesta es:

| Capa | Artefacto en el backend | Responsabilidad | Regla de dependencia |
|---|---|---|---|
| Rutas y adaptadores de entrada | `modules/<dominio>/routes` | Recibir HTTP, asignar identificador de petición, validar forma con Zod, comprobar rol, delegar en el caso de uso y traducir la respuesta. | Depende de aplicación; no contiene reglas de negocio ni consulta la base. |
| Aplicación | `modules/<dominio>/application` | Orquestar el caso de uso, abrir la transacción, cargar el recurso, aplicar la autorización de alcance, invocar el dominio y el historial, confirmar o revertir. | Depende de dominio y de puertos; no conoce Express. |
| Dominio | `modules/<dominio>/domain` | Máquinas de estado, invariantes, políticas de fechas, cálculos de vencimiento y reglas de observación. | No depende de Express, Prisma, HTTP ni de la base. |
| Infraestructura | `modules/<dominio>/infrastructure` | Repositorios con Prisma, adaptadores de transacción, tarea programada, logs y health check. | Implementa puertos; no decide reglas de negocio. |
| Transversal | `shared/authorization`, `shared/errors`, `shared/validation`, `shared/database`, `shared/config`, `shared/logging` | Política única, errores tipados, validación, unidad de trabajo, configuración y logs. | Es invocada por las capas; no se convierte en un cajón de utilidades sin dueño. |

**Reglas de importación que sostienen el diseño.**
- Un módulo solo puede importar la **interfaz pública de aplicación** de otro módulo; nunca su dominio, su infraestructura ni sus tablas.
- El dominio no importa Express, Prisma ni nada de `infrastructure`.
- Las rutas no importan repositorios directamente; pasan por el caso de uso.
- La composición de dependencias se hace en un único punto de arranque (`app` y `server`), con funciones y constructores explícitos. No se necesita un contenedor de inyección para este tamaño.
- Se puede apoyar la regla con una revisión de código y, opcionalmente, una herramienta de análisis de dependencias entre carpetas. No es obligatoria para empezar, pero ayuda a detectar imports prohibidos.

**Riesgo residual.** Sin NestJS, la estructura es una convención. La defensa es hacerla visible: una tabla de módulos, un checklist de revisión y pruebas que fallen si un módulo intenta saltarse la interfaz. La arquitectura ya advierte que la erosión de límites es el riesgo principal; Express no lo elimina, solo lo hace más barato de corregir al inicio.

### 4.5 Transacciones en Express

Express no tiene transacciones de base de datos; eso es correcto, porque una transacción es una preocupación de la aplicación y de la infraestructura, no del framework HTTP. La propuesta es:

- La capa de aplicación define un **puerto de unidad de trabajo**. La infraestructura lo implementa con una transacción interactiva de Prisma.
- El caso de uso de escritura abre la transacción **antes de leer el estado que va a modificar**. Así la revalidación de disponibilidad y la escritura son consistentes.
- Los repositorios reciben el contexto transaccional y participan en la misma transacción. El módulo de historial inserta el movimiento con ese mismo contexto.
- La actualización del estado se hace de forma **condicionada al estado esperado** (control optimista) o con bloqueo pesimista cuando el caso lo requiera. Si no se actualiza ninguna fila, se produce un conflicto y se responde **409** sin cambios parciales.
- Si la validación de dominio, la disponibilidad, el límite de solicitudes o la inserción del historial fallan, se revierte todo. No puede quedar un cambio de estado sin movimiento.
- Las consultas de lectura no abren transacción de escritura; leen estado confirmado.
- La tarea de vencimiento se ejecuta de forma idempotente: actualiza solo solicitudes que siguen `PENDIENTE`, registra el movimiento una sola vez y se puede reintentar sin duplicar. Para una sola instancia, un planificador en proceso es suficiente; si se ejecutara más de una, haría falta un bloqueo en base o un único ejecutor.

**Consecuencia práctica.** El límite transaccional vive en el caso de uso, no en la ruta ni en el repositorio. Eso permite probar la orquestación con repositorios falsos y probar la transacción real en integración.

### 4.6 Autorización en dos niveles con Express

La autorización se implementa en un único componente de política, no en cada controlador:

| Nivel | Pregunta | Dónde se aplica | Ejemplo | Respuesta si falla |
|---|---|---|---|---|
| Rol | ¿Este rol puede ejecutar esta operación? | Middleware de ruta, antes del caso de uso. | Un alumno intenta registrar una entrega. | **403**. |
| Alcance | ¿Este actor puede operar sobre este registro concreto? | Caso de uso, después de cargar el recurso. | Un docente intenta autorizar una solicitud de otro grupo. | **403** si el registro existe; **404** si no existe. |

La política tiene una matriz de operaciones por rol y resolutores de alcance `own`, `grupo`, `global operativo` y `global`. Deniega por defecto: si una operación no está declarada, se rechaza. La ruta la invoca para la comprobación gruesa; el caso de uso la invoca con el recurso cargado para la comprobación fina.

**Detalle importante para no violar D-11.** Para un detalle por identificador, el caso de uso carga el recurso **sin filtrar por alcance** y luego consulta la política. Si el recurso no existe, responde 404; si existe pero está fuera de alcance, responde 403. Si se filtrara por alcance en la consulta, un registro ajeno existente se convertiría en 404 y la prueba de RNF-01 sería ambigua. Para listas, en cambio, se aplica el filtro de alcance en la consulta y se devuelve solo lo visible.

**Por qué no en el controlador.** Un controlador que decide permisos duplica la regla en cada ruta, la vuelve difícil de probar sin HTTP y deja abierta la posibilidad de que otra entrada —una tarea programada, un reporte, una corrección— la omita. El controlador debe ser delgado: recibe, valida la forma, delega y traduce.

### 4.7 Riesgo de adopción del backend

El riesgo no es que Express no sirva; es que el equipo confunda “funciona” con “está bien estructurado”. Las señales tempranas son: un módulo que importa la infraestructura de otro, un controlador con reglas de estado, o una ruta que consulta Prisma directamente. La mitigación es revisión cruzada, una tabla de dependencias permitidas y pruebas de integración que ejerciten la API, no solo la interfaz.

---

## 5. Base de datos

### 5.1 Criterios concretos

| Criterio | Qué se evalúa | Por qué importa en LabControl |
|---|---|---|
| Transacciones y aislamiento | ACID, niveles de aislamiento, bloqueo de fila, actualización condicional, comportamiento ante concurrencia. | Entrega, devolución, revisión y vencimiento deben ser atómicos; RN-16 exige que dos entregas simultáneas no dejen un equipo en dos préstamos. |
| Tipos y restricciones | Tipos nativos, `CHECK`, `UNIQUE`, claves foráneas, índices parciales, restricciones de exclusión, enums. | RN-09 (equipo repetido en una solicitud) y RN-16 (un préstamo activo por equipo) se benefician de restricciones en la base, no solo de validaciones en el código. |
| Instalación en Windows | Instalador oficial, servicio, herramientas gráficas, facilidad de conexión, requisitos. | El entorno verificado es Windows 11; no hay evidencia de PostgreSQL ni MySQL instalados. La instalación es un prerrequisito del Sprint 6. |
| Soporte del ORM | Cobertura de Prisma, tipos nativos, migraciones, transacciones interactivas, limitaciones conocidas. | El ORM elegido debe poder expresar las restricciones y transacciones sin pelearse con la base. |
| Hosting gratuito | Disponibilidad de un plan gratuito o de bajo costo para una demostración, con TLS y respaldo. | Se quiere poder publicar si es posible, sin que sea un requisito para la demostración local. |
| Operación y respaldo | Respaldo, restauración, actualización, herramientas de administración. | RNF-11 exige respaldo diario y restauración completa probada; no hay personal de operaciones. |

### 5.2 PostgreSQL frente a MySQL

| Aspecto | PostgreSQL | MySQL |
|---|---|---|
| Transacciones | ACID, MVCC, niveles de aislamiento, bloqueo de fila, puntos de guardado. Excelente para casos con varias tablas y revalidación de estado. | InnoDB es ACID, con MVCC y bloqueo de fila. Suficiente para el flujo, pero con menos herramientas avanzadas de restricción. |
| Tipos | Muy rico: UUID, `timestamptz`, `jsonb`, arreglos, rangos, enums, tipos compuestos. | Tipos adecuados: enteros, fechas, `JSON`, enums. Menos variedad; sin arreglos ni rangos nativos. |
| Restricciones | `CHECK`, `UNIQUE`, claves foráneas, **índices parciales**, restricciones de exclusión, índices funcionales. | `CHECK` (MySQL 8), `UNIQUE`, claves foráneas, índices funcionales; **no tiene índices parciales** equivalentes, se simulan con columnas generadas. |
| Concurrencia | Bloqueo pesimista y control optimista; buen soporte para actualizaciones condicionadas. | También soporta bloqueo y actualizaciones condicionadas; el comportamiento y las herramientas son algo menos flexibles. |
| Instalación en Windows | Instalador oficial (EDB), servicio de Windows, pgAdmin y `psql`. Es directa, pero requiere elegir puerto, usuario y contraseña. | Instalador oficial y paquetes como XAMPP/WAMP, muy conocidos en entornos académicos. Suele ser la instalación más rápida para quien ya usó MySQL. |
| Soporte de Prisma | Muy completo; Prisma soporta tipos, migraciones y transacciones. | Completo para lo básico; algunas funciones y tipos tienen limitaciones o requieren SQL nativo. |
| Hosting gratuito | Neon, Supabase, Render y otros ofrecen planes gratuitos o de bajo costo; verificar límites y vigencia al publicar. | Varios proveedores ofrecen planes gratuitos o de bajo costo; verificar límites y vigencia al publicar. |
| Respaldo | Herramienta de volcado de PostgreSQL, respaldos administrados en hosting. | Herramienta de volcado de MySQL, respaldos administrados en hosting. |
| Ventaja decisiva para este proyecto | Más restricciones y mejores herramientas para integridad y concurrencia. | Instalación más familiar en Windows y menor fricción inicial. |

**Honestidad sobre la comparación.** MySQL no es una mala opción: cumple ACID y puede sostener el flujo. La diferencia real no es “PostgreSQL es más rápido” —no se afirma eso— sino que PostgreSQL ofrece restricciones que ayudan a que las reglas RN-09 y RN-16 no dependan solo de que el código se acuerde de validarlas. Un índice parcial o una restricción de exclusión puede impedir un segundo préstamo activo del mismo equipo incluso si un camino de código lo olvida. MySQL puede lograr algo parecido con columnas generadas y lógica adicional, pero es más trabajo y más fácil de romper.

### 5.3 Comparación ponderada

| Criterio | Peso | PostgreSQL | MySQL | PostgreSQL aporta | MySQL aporta |
|---|---:|---:|---:|---:|---:|
| Simplicidad y curva de aprendizaje | 20 % | 4 | 5 | 0,80 | 1,00 |
| Tiempo de entrega | 20 % | 4 | 4 | 0,80 | 0,80 |
| Encaje con la arquitectura | 20 % | 5 | 4 | 1,00 | 0,80 |
| Ecosistema y documentación | 15 % | 5 | 5 | 0,75 | 0,75 |
| Seguridad | 10 % | 5 | 4 | 0,50 | 0,40 |
| Costo operativo | 5 % | 4 | 4 | 0,20 | 0,20 |
| Mantenibilidad y testeabilidad | 10 % | 5 | 4 | 0,50 | 0,40 |
| **Total (sobre 5)** | **100 %** | **4,55** | **4,35** | **4,55** | **4,35** |

**Lectura.** PostgreSQL gana por **0,20**. MySQL es más simple de instalar en Windows y eso se refleja en la puntuación de simplicidad; PostgreSQL gana en encaje con las reglas y en mantenibilidad. La diferencia es pequeña: si el equipo ya tiene MySQL instalado y lo domina, usarlo no rompe la arquitectura. La recomendación se inclina por PostgreSQL porque las restricciones y las transacciones son parte del corazón del proyecto, no un adorno.

### 5.4 Recomendación: PostgreSQL

Se recomienda **PostgreSQL** como base de datos relacional única. Razones:

- **Integridad verificable.** Permite `CHECK`, `UNIQUE`, claves foráneas, índices parciales y restricciones de exclusión. Eso ayuda a que RN-09 y RN-16 tengan una defensa en la base además de la validación en el dominio.
- **Transacciones confiables.** Entrega, devolución, revisión y vencimiento necesitan una transacción local que abarque estado, equipos e historial. PostgreSQL lo hace sin sorpresas.
- **Tipos útiles.** UUID para identificadores, `timestamptz` para fechas con zona, `jsonb` si se necesita guardar algún detalle estructurado, enums o texto con `CHECK` para estados.
- **Soporte de Prisma.** Prisma funciona bien con PostgreSQL y permite expresar migraciones y transacciones interactivas.
- **Hosting gratuito viable.** Hay opciones para publicar una demostración; se deben verificar límites, región, TLS y respaldos al momento de usarlas.

**Desventaja real que se acepta.** PostgreSQL no está instalado en el entorno verificado y su instalación en Windows es más pesada que abrir XAMPP. Hay que elegir puerto, crear usuario y base, configurar el servicio y aprender herramientas como pgAdmin o `psql`. Además, conceptos como roles, esquemas y permisos pueden intimidar al inicio. La mitigación es tratarlo como un prerrequisito explícito del Sprint 6, documentar la instalación paso a paso y probar la conexión antes de escribir el modelo. Si la instalación nativa falla, existen alternativas (§5.5), pero no se debe llegar al Sprint 6 sin una base funcionando.

### 5.5 Prerrequisito de instalación y alternativas

Al **2026-12-09 no hay evidencia de PostgreSQL ni MySQL instalados**. La instalación de la base es una **tarea del Sprint 6** y debe quedar documentada en el README como prerrequisito. También debe quedar claro que **Docker no está verificado**: no se puede convertir en un requisito para la demostración.

| Vía | Cuándo usarla | Ventajas | Riesgos | Estado |
|---|---|---|---|---|
| PostgreSQL nativo en Windows | Vía principal y recomendada. | Funciona sin Docker, sirve para la demostración local y permite el respaldo con herramientas locales. | Elegir puerto, crear usuario, configurar servicio, ruta de herramientas y antivirus. | Recomendada; pendiente de instalar y verificar en el Sprint 6. |
| Docker Compose solo para la base | Si Docker Desktop y WSL2 están disponibles y el equipo quiere un entorno reproducible. | Aislar la base, reiniciar desde cero, versionar la configuración del contenedor. | Consumo de recursos, volúmenes, permisos, complejidad de WSL2 y una dependencia que hoy no está verificada. | Opcional; no se debe asumir que Docker está instalado. |
| PostgreSQL alojado (Neon, Supabase u otro) | Como respaldo para una demostración publicada o si la instalación local se bloquea. | No requiere instalar la base; TLS incluido; útil para enseñar el sistema desde otra máquina. | Dependencia de red, latencia, límites del plan gratuito, suspensión por inactividad y datos fuera del equipo. | Opcional; verificar límites y no usarlo como única vía para la demo local. |

**Secuencia de puesta en marcha local (sin comandos en este documento).**
1. Instalar PostgreSQL con el instalador oficial y dejar el servicio iniciado.
2. Crear una base para desarrollo, una para pruebas y, si se publica, una para demostración. No usar la misma base para pruebas y demo.
3. Crear un usuario de aplicación con permisos de lectura y escritura sobre las tablas, pero sin permisos de administración; las migraciones se ejecutan con un usuario con permisos de esquema.
4. Configurar la cadena de conexión y el secreto JWT en las variables de entorno; nunca en el repositorio.
5. Aplicar las migraciones y cargar los datos de demostración.
6. Verificar el health check de la aplicación y la conexión desde pgAdmin o `psql`.
7. Documentar el procedimiento en el README y medir que otra persona puede repetirlo en 30 minutos o menos (RNF-09).

**Respaldo.** Un respaldo diario con la herramienta de volcado de PostgreSQL, almacenado fuera del equipo de desarrollo, con una restauración completa probada al menos una vez antes de la entrega. RNF-11 pide una pérdida máxima de 24 horas y una restauración en 2 horas o menos; RNF-07 pide restaurar el servicio en 30 minutos o menos. Son dos métricas distintas y deben quedar separadas en el procedimiento.

---

## 6. ORM

### 6.1 Criterios concretos

| Criterio | Qué se evalúa | Por qué importa |
|---|---|---|
| Migraciones versionadas | Historial de cambios reproducible, revisable y aplicable en otro entorno. | RNF-09 exige que otra persona instale y ejecute el sistema; las migraciones deben ser parte del repositorio. |
| Transacciones | Capacidad de agrupar varias escrituras y de pasar el contexto transaccional entre repositorios. | Entrega, devolución e historial deben confirmarse o revertirse juntos. |
| Tipado | Tipos generados o inferidos para entidades, consultas y resultados. | TypeScript y Prisma/Zod deben hablar el mismo idioma; menos errores en tiempo de compilación. |
| Consultas | CRUD, relaciones, filtros, paginación, agregaciones y consultas complejas. | El catálogo, las bandejas y el historial necesitan filtros y relaciones; los reportes pueden requerir SQL. |
| Pruebas | Facilidad para probar repositorios contra una base real y dominio sin base. | La estrategia de pruebas separa dominio, aplicación e integración. |
| Curva de aprendizaje | Conceptos, CLI, DSL, generación de cliente y depuración. | El equipo tiene poco tiempo y no puede dedicar semanas a la herramienta. |

### 6.2 Alternativas evaluadas

#### Prisma

**Ventajas.**
- Esquema único como fuente de verdad, con migraciones versionadas y un cliente tipado generado.
- Excelente integración con TypeScript: los tipos de las consultas se derivan del esquema.
- Transacciones interactivas y por lotes; relaciones y filtros expresivos.
- Herramientas de siembra de datos y una documentación muy buena.
- Menos código repetitivo para CRUD y relaciones que SQL directo.

**Desventajas.**
- No es un reemplazo total de SQL: las consultas muy complejas o los bloqueos específicos requieren SQL nativo.
- La migración y el motor de consultas añaden una capa que puede ser opaca cuando algo falla.
- El cliente generado y el motor binario agregan un paso de construcción y posibles roces con antivirus o políticas de seguridad en Windows.
- Las transacciones interactivas tienen tiempo límite; hay que mantenerlas cortas.
- El control fino de bloqueos no es tan directo como en SQL; para un bloqueo pesimista puede hacer falta una consulta nativa dentro de la transacción.

**Riesgo de adopción.** Medio. La sintaxis se aprende rápido, pero la depuración de migraciones y del motor en Windows puede consumir tiempo si no se prueba temprano.

#### Sequelize

**Ventajas.**
- Maduro, muy usado en Node.js, con asociaciones, validaciones y migraciones.
- No requiere un motor binario adicional; es JavaScript/TypeScript.
- Documentación y ejemplos abundantes.

**Desventajas.**
- El soporte de TypeScript es menos fluido que el de Prisma; los tipos de asociaciones y consultas requieren más anotaciones.
- La API es más antigua y verbosa; algunas decisiones de diseño se sienten heredadas.
- Las migraciones y la CLI son funcionales, pero menos integradas con el modelo que en Prisma.
- Es fácil terminar con consultas dispersas y lógica de persistencia mezclada con la aplicación.

**Riesgo de adopción.** Medio. Es conocido, pero el tipado y la mantenibilidad a largo plazo son peores para este proyecto.

#### SQL directo

**Ventajas.**
- Control total sobre consultas, índices, bloqueos y plan de ejecución.
- Sin capa de abstracción ni motor adicional; el equipo aprende SQL de verdad.
- Ideal para reportes y consultas complejas.

**Desventajas.**
- Hay que escribir y mantener el mapeo de filas a objetos, las migraciones y las consultas de CRUD.
- Menos seguridad de tipos; los errores aparecen en tiempo de ejecución.
- Más código y más oportunidades de inyección si no se parametriza siempre.
- Más lento para un equipo pequeño que necesita avanzar en el flujo central.

**Riesgo de adopción.** Medio-alto. Es una buena herramienta, pero como única capa de acceso a datos aumenta el volumen de código y el tiempo.

### 6.3 Comparación ponderada

| Criterio | Peso | Prisma | Sequelize | SQL directo | Prisma aporta | Sequelize aporta | SQL aporta |
|---|---:|---:|---:|---:|---:|---:|---:|
| Simplicidad y curva de aprendizaje | 20 % | 3 | 3 | 3 | 0,60 | 0,60 | 0,60 |
| Tiempo de entrega | 20 % | 4 | 3 | 2 | 0,80 | 0,60 | 0,40 |
| Encaje con la arquitectura | 20 % | 5 | 4 | 5 | 1,00 | 0,80 | 1,00 |
| Ecosistema y documentación | 15 % | 5 | 4 | 5 | 0,75 | 0,60 | 0,75 |
| Seguridad | 10 % | 4 | 4 | 4 | 0,40 | 0,40 | 0,40 |
| Costo operativo | 5 % | 4 | 4 | 5 | 0,20 | 0,20 | 0,25 |
| Mantenibilidad y testeabilidad | 10 % | 5 | 3 | 3 | 0,50 | 0,30 | 0,30 |
| **Total (sobre 5)** | **100 %** | **4,25** | **3,50** | **3,70** | **4,25** | **3,50** | **3,70** |

**Lectura.** Prisma gana por **0,55** sobre SQL directo y **0,75** sobre Sequelize. SQL directo empata con Prisma en encaje y ecosistema, pero pierde en tiempo y mantenibilidad porque obliga a escribir más código. Sequelize pierde en tipado y mantenibilidad. La diferencia no es abrumadora; si el equipo ya domina SQL y quiere control total, SQL directo es defendible, pero no es la opción de menor riesgo para 7 semanas de código.

### 6.4 Recomendación: Prisma

Se recomienda **Prisma** como ORM y gestor de migraciones. Razones:

- **Migraciones versionadas.** El esquema y las migraciones viven en el repositorio; otra persona puede reconstruir la base. Eso es directamente lo que pide RNF-09.
- **Tipado.** El cliente generado da tipos a las consultas y reduce el desajuste entre TypeScript, la base y los DTO. Con Zod en los límites, el equipo gana seguridad sin escribir tipos a mano.
- **Transacciones.** Permite transacciones interactivas y por lotes; el caso de uso puede pasar el contexto transaccional a los repositorios. Para bloqueos específicos, se puede usar SQL parametrizado dentro de la misma transacción.
- **Productividad.** El CRUD y las relaciones del catálogo, solicitudes y préstamos se escriben con menos código que SQL directo, lo que libera tiempo para las reglas.
- **Documentación y comunidad.** Es fácil encontrar ejemplos y respuestas para un equipo pequeño.

**Desventaja real que se acepta.** Prisma no es SQL y no pretende serlo. Las consultas de reportes o los bloqueos finos pueden requerir SQL nativo, y la capa de migración puede ser difícil de depurar cuando falla. El motor binario y el cliente generado añaden un paso de construcción y pueden chocar con antivirus o con políticas de escritorio en Windows. La mitigación es: probar la instalación y una migración en la primera semana del Sprint 6; mantener las consultas nativas aisladas y parametrizadas en infraestructura; no usar transacciones largas; y documentar el procedimiento de migración.

### 6.5 Cómo Prisma encaja con transacciones, concurrencia y pruebas

- **Repositorios como puertos.** El dominio define interfaces de repositorio; la infraestructura las implementa con Prisma. El dominio no importa Prisma ni sabe que existe.
- **Contexto transaccional.** El caso de uso abre una transacción interactiva y pasa el cliente transaccional a los repositorios y al historial. Si una escritura falla, se revierte todo.
- **Concurrencia.** Para RN-16, la actualización del equipo se condiciona al estado `DISPONIBLE`. Si otra petición ganó la carrera, no se actualiza ninguna fila y se responde 409. Si se necesita bloqueo pesimista, se usa una consulta nativa parametrizada dentro de la transacción, aislada en infraestructura.
- **Historial.** El puerto de historial recibe el contexto transaccional y inserta el movimiento en la misma transacción. No hay un “luego registro el historial”.
- **Pruebas.** El dominio se prueba sin Prisma. Los repositorios y las transacciones se prueban contra PostgreSQL real en la suite de integración. No se recomienda una base en memoria que no reproduzca restricciones ni bloqueos.
- **Migraciones.** Una migración por cambio lógico, revisada y comprometida. No se edita una migración ya aplicada; se crea otra. En producción o en el entorno de demostración se aplican las migraciones pendientes antes de arrancar. Antes de una migración destructiva, se respalda la base.

### 6.6 Riesgo de adopción del ORM

El riesgo principal es tratar a Prisma como una caja negra: no entender qué SQL genera, no revisar las migraciones y no saber qué hacer cuando una restricción falla. La mitigación es revisar las migraciones generadas, probar las consultas críticas con datos reales, mantener las consultas nativas en un lugar identificado y documentar el flujo de migración en el README. Si el motor binario no funciona en Windows, la alternativa es usar Docker para la base y el entorno de desarrollo, o cambiar a SQL directo con un constructor de consultas tipado; no se recomienda cambiar de ORM a mitad del proyecto sin una razón medida.

---

## 7. Frontend

### 7.1 Criterios concretos

| Criterio | Qué se evalúa | Por qué importa |
|---|---|---|
| Ruteo con guardas por rol | Rutas públicas y privadas, redirección al login, restricción por rol y manejo de 403/404. | La interfaz debe mostrar solo lo permitido, aunque la seguridad real esté en el servidor. |
| Formularios | Validación, mensajes de error, confirmación de acciones destructivas y accesibilidad básica. | RNF-05 y RNF-06 exigen mensajes comprensibles y confirmación de acciones destructivas. |
| Consumo de API | Cliente HTTP con token Bearer, manejo de errores 401/403/404/409/422 y estados de carga. | El flujo depende de que la interfaz interprete correctamente los errores del servidor. |
| Estructura por módulos | Separación por funcionalidad, componentes compartidos y bajo acoplamiento. | Seis pantallas mínimas y varios roles; sin estructura, el frontend se vuelve un archivo gigante. |
| Tiempo de aprendizaje | Conceptos nuevos, herramientas, ejemplos y ayuda disponible. | El equipo tiene 7 semanas de código y debe entregar el flujo central. |
| Ecosistema y mantenibilidad | Router, formularios, pruebas, componentes y documentación. | Un equipo pequeño necesita piezas conocidas y estables, no una combinación exótica. |

### 7.2 Alternativas evaluadas

#### React + Vite

**Ventajas.**
- Ecosistema muy amplio: router, formularios, pruebas, componentes y ejemplos para casi todo.
- Componentes reutilizables y un modelo mental claro para pantallas con estado.
- React Router permite rutas anidadas y guardas por rol con un componente de ruta protegida.
- Vite ofrece un servidor de desarrollo rápido y una construcción simple.
- Se integra bien con Zod y con un cliente HTTP propio; no obliga a un framework de estado pesado.

**Desventajas.**
- Hooks, efectos y estado pueden confundir al inicio; un mal uso de efectos produce errores difíciles de depurar.
- El ecosistema se mueve rápido y hay muchas formas de hacer lo mismo; el equipo debe elegir pocas piezas.
- Las guardas de ruta son solo experiencia de usuario: no son seguridad.
- El tamaño del bundle y las dependencias pueden crecer si no se poda.

**Riesgo de adopción.** Medio. La sintaxis se aprende, pero la disciplina de estado y efectos requiere práctica.

#### Vue 3 + Vite

**Ventajas.**
- Componentes de archivo único y plantillas que suelen ser más fáciles para quien viene de HTML.
- Reactividad y estado más guiados; Vue Router y Pinia son oficiales y bien documentados.
- Curva de aprendizaje percibida como más suave para equipos pequeños.
- Vite es el mismo herramienta de construcción.

**Desventajas.**
- Ecosistema algo menor que React, sobre todo en componentes y ejemplos para casos muy específicos.
- Menos oferta de tutoriales y respuestas en algunos temas; el equipo puede depender más de la documentación oficial.
- Si el equipo ya tiene referencia de React, cambiar a Vue agrega un costo innecesario.

**Riesgo de adopción.** Bajo-medio. Es una opción válida y, si el equipo prefiere plantillas, puede ser incluso más rápida.

#### JavaScript puro

**Ventajas.**
- Sin framework, sin build step y sin conceptos nuevos.
- Control total del DOM y del flujo.
- Para una sola pantalla o un formulario pequeño, es imbatible en simplicidad.

**Desventajas.**
- El ruteo, el estado, las guardas por rol, los formularios y la reutilización se construyen a mano.
- Con seis pantallas, cuatro roles y varios formularios, el código se vuelve difícil de mantener.
- Las pruebas de interfaz y la accesibilidad requieren más trabajo.
- Es fácil duplicar lógica y dejar inconsistencias entre pantallas.

**Riesgo de adopción.** Bajo al inicio, alto al crecer. No es adecuado para el alcance de LabControl.

### 7.3 Comparación ponderada

| Criterio | Peso | React + Vite | Vue | JavaScript puro | React aporta | Vue aporta | JS puro aporta |
|---|---:|---:|---:|---:|---:|---:|---:|
| Simplicidad y curva de aprendizaje | 20 % | 3 | 4 | 4 | 0,60 | 0,80 | 0,80 |
| Tiempo de entrega | 20 % | 5 | 4 | 2 | 1,00 | 0,80 | 0,40 |
| Encaje con la arquitectura | 20 % | 4 | 4 | 2 | 0,80 | 0,80 | 0,40 |
| Ecosistema y documentación | 15 % | 5 | 4 | 4 | 0,75 | 0,60 | 0,60 |
| Seguridad | 10 % | 3 | 3 | 3 | 0,30 | 0,30 | 0,30 |
| Costo operativo | 5 % | 5 | 5 | 5 | 0,25 | 0,25 | 0,25 |
| Mantenibilidad y testeabilidad | 10 % | 4 | 4 | 2 | 0,40 | 0,40 | 0,20 |
| **Total (sobre 5)** | **100 %** | **4,10** | **3,95** | **2,95** | **4,10** | **3,95** | **2,95** |

**Lectura.** React gana por **0,15** sobre Vue; es un empate técnico. La diferencia se explica por el ecosistema y por la alineación con el plan, no por una ventaja de rendimiento. Vue gana en simplicidad percibida. JavaScript puro queda lejos porque el costo de mantener ruteo, estado y guardas a mano crece con cada pantalla.

### 7.4 Recomendación: React + Vite + TypeScript

Se recomienda **React con Vite y TypeScript** para el frontend. Razones:

- **Ecosistema y ayuda.** Es la opción con más ejemplos, componentes y respuestas para un equipo pequeño; eso reduce el tiempo de búsqueda cuando algo no funciona.
- **Ruteo con guardas.** React Router permite organizar rutas públicas y privadas, rutas anidadas por rol y una pantalla de “sin permiso” sin construir un router propio.
- **Formularios y validación.** React Hook Form con Zod cubre los formularios del flujo —solicitud, autorización, entrega, devolución, revisión— con mensajes de error claros y poca reescritura.
- **Integración con la API.** Un cliente HTTP propio con token Bearer y manejo central de errores es suficiente; no hace falta Redux ni un framework de servidor.
- **Alineación con el plan.** El plan ya menciona Vite, router, layout, login y guardas por rol en el Sprint 7; React encaja sin cambiar la ruta prevista.

**Desventaja real que se acepta.** React exige entender hooks, estado y efectos; un equipo sin experiencia puede producir dependencias de efectos difíciles de depurar. El ecosistema también invita a agregar dependencias innecesarias. La mitigación es deliberada: mantener el estado global al mínimo (solo autenticación), usar estado local para pantallas, no introducir Redux, no usar renderizado en servidor y podar dependencias. La interfaz puede ocultar botones, pero **nunca** decide permisos; el servidor revalida.

**Vue como alternativa.** Si el equipo ya tiene experiencia con Vue o prefiere plantillas, Vue 3 + Vite es una sustitución de bajo riesgo: no cambia la arquitectura, ni la API, ni la seguridad. La decisión se inclina por React por ecosistema y alineación con el plan, no porque Vue sea inferior. Lo que no se recomienda es JavaScript puro para este alcance.

### 7.5 Estructura, rutas y consumo de API

**Rutas mínimas y guardas.**
- `/login`: pública. Si ya hay un token válido, redirige al inicio del rol.
- `/catalogo`: autenticado; todos los roles pueden consultar.
- `/solicitudes`: alumno; lista y detalle de sus solicitudes.
- `/solicitudes/nueva`: alumno; formulario de creación.
- `/docente/bandeja`: docente; solicitudes pendientes de sus grupos.
- `/prestamos`: encargado; entregas, devoluciones y daños.
- `/admin`: administrador; usuarios, inventario y parámetros.
- `/historial`: alumno, docente, encargado o administrador según alcance; vista de movimientos.
- `/sin-permiso` y `/no-encontrado`: páginas de 403 y 404.

La guarda de ruta comprueba si hay un token válido y si el rol está permitido. Si no hay sesión, redirige al login; si el rol no está permitido, muestra “sin permiso”. El servidor vuelve a comprobar todo; la guarda es solo para no mostrar pantallas inútiles.

**Formularios.** React Hook Form con un esquema Zod compartido o, si no se comparte, un esquema equivalente. Los errores de campo que devuelve la API (422) se muestran junto al campo; los errores de conflicto (409) se muestran como mensaje general con la acción sugerida; los errores de permisos (403) y sesión (401) se manejan de forma central. Las acciones destructivas —cancelar, anular, dar de baja, confirmar devolución con daño— piden confirmación explícita.

**Consumo de API.** Un cliente HTTP pequeño y tipado, con envío del token Bearer, identificador de petición y traducción de errores. No se dispersan llamadas `fetch` por todos los componentes: cada feature tiene su módulo de API. Los estados de carga, vacío y error son parte de la pantalla, no un detalle opcional.

**Estado.** Un contexto de autenticación con el usuario, su rol y su alcance; el resto es estado local de cada pantalla. Si las listas necesitan caché o revalidación, se puede añadir una biblioteca de consultas, pero no es obligatoria para la v1. No se usa Redux ni un framework de renderizado en servidor.

**Módulos del frontend.** `features/auth`, `features/catalog`, `features/requests`, `features/teacher`, `features/loans`, `features/admin` y `features/history`; `shared/api`, `shared/auth`, `shared/components` y `shared/validation`. Una feature no importa los componentes internos de otra; comparte lo que esté en `shared`.

### 7.6 Riesgo de adopción del frontend

El riesgo es subestimar el tiempo de interfaz: seis pantallas con roles, formularios, errores y confirmaciones no son “solo HTML”. La mitigación es construir primero el login, el catálogo y la solicitud, que son el camino del alumno, y dejar los paneles de administración para después. También es importante no invertir en un sistema de diseño ni en animaciones; la prioridad es que el flujo se entienda y que los errores del servidor se muestren con claridad.

---

## 8. Seguridad

### 8.1 JWT frente a sesiones con cookies

D-06 ya fue aceptada con JWT y el enunciado del Sprint 4 pide evaluar JWT y control de roles. Aun así, conviene comparar los dos mecanismos antes de implementar, porque el proyecto exige revocación (RN-14), expiración absoluta y por inactividad (RNF-03) y validación del usuario activo en cada operación. La autorización en dos niveles es obligatoria y no depende del mecanismo: se implementa igual con JWT o con sesiones.

| Aspecto | JWT | Sesión con cookie |
|---|---|---|
| Dónde vive la credencial | Token en memoria, `sessionStorage` o `localStorage`. En `localStorage`, JavaScript puede leerlo. | Identificador de sesión en cookie `HttpOnly`; JavaScript no lo lee. |
| Revocación | Un token sigue siendo válido hasta expirar salvo que se mantenga una lista de revocación o una versión por usuario. | Se elimina la sesión en el servidor y el acceso termina de inmediato. |
| Expiración absoluta e inactividad | Requiere token de acceso corto y token de refresco, o una comprobación de última actividad en el servidor. | La sesión guarda creación y última actividad; se aplican 8 horas absolutas y 30 minutos de inactividad sin piezas adicionales. |
| Usuario desactivado | Hay que consultar el estado del usuario o mantener una lista de revocación; la statelessness se pierde. | Se consulta el usuario en cada petición y se destruye la sesión si está inactivo. |
| Cierre de sesión | El cliente descarta el token; para invalidarlo de inmediato hace falta una lista de revocación o una versión por usuario. | Se destruye la sesión en el servidor. |
| CSRF | Si el token va en cabecera `Authorization`, no hay CSRF; si va en cookie, sí. | Requiere protección CSRF, mitigable con `SameSite` y un token CSRF. |
| XSS | Un token en `localStorage` es robable si hay XSS; en `sessionStorage` el riesgo persiste mientras dure la pestaña. | La cookie `HttpOnly` no se lee; el riesgo se reduce con CSP y escape de salida. |
| Escalabilidad | Stateless: varias instancias no comparten sesión. | Requiere almacén compartido si hay varias instancias; con una sola instancia o una tabla en base es suficiente. |
| Complejidad | Alta: access token, refresh token, rotación, revocación, reloj, almacenamiento. | Baja: cookie, almacén de sesión, middleware y protección CSRF. |
| Pruebas | Hay que firmar tokens y simular expiración/revocación. | Un agente de pruebas conserva cookies; la expiración se prueba manipulando la sesión. |
| Clientes móviles o API de terceros | Es la opción natural. | Menos natural; requeriría otro mecanismo. |
| Encaje con LabControl | Medio: no hay clientes externos, pero sí requisitos de revocación y usuario activo que obligan a consultar estado. | Alto: navegador, mismo origen, revocación inmediata y sesión ligada al usuario. |

**Lectura de la tabla.** Para una aplicación web de un solo origen, las sesiones son más simples y revocan sin estado adicional. JWT gana cuando hay clientes externos o varios servicios, y aquí no los hay. Esa es la razón por la que la comparación técnica de §8.2 favorece a las sesiones. La decisión del equipo, sin embargo, mantiene JWT por el requisito académico y por D-06, y mitiga sus desventajas con estado mínimo (§8.3 y §8.4).

### 8.2 Comparación ponderada

| Criterio | Peso | Sesiones | JWT | Sesiones aporta | JWT aporta |
|---|---:|---:|---:|---:|---:|
| Simplicidad y curva de aprendizaje | 20 % | 4 | 2 | 0,80 | 0,40 |
| Tiempo de entrega | 20 % | 4 | 3 | 0,80 | 0,60 |
| Encaje con la arquitectura | 20 % | 5 | 4 | 1,00 | 0,80 |
| Ecosistema y documentación | 15 % | 5 | 5 | 0,75 | 0,75 |
| Seguridad | 10 % | 5 | 3 | 0,50 | 0,30 |
| Costo operativo | 5 % | 4 | 5 | 0,20 | 0,25 |
| Mantenibilidad y testeabilidad | 10 % | 5 | 3 | 0,50 | 0,30 |
| **Total (sobre 5)** | **100 %** | **4,55** | **3,40** | **4,55** | **3,40** |

**Lectura.** Las sesiones ganan por **1,15** en la comparación técnica. JWT solo gana en costo operativo porque no requiere almacén de sesión; en este proyecto esa ventaja no compensa la complejidad de revocación, expiración por inactividad y validación del usuario activo. La comparación no dice que JWT sea inseguro en general: dice que su ventaja principal —no guardar estado— no resuelve ningún problema de LabControl y que su costo sí aparece. El equipo no oculta esa diferencia; la asume como una desventaja conocida al mantener JWT (§8.3).

### 8.3 Decisión del equipo: JWT con estado mínimo

El equipo mantiene **JWT firmado** como mecanismo de autenticación, en línea con la decisión D-06 ya aceptada y con el enunciado del Sprint 4, que pide evaluar JWT y control de roles. La comparación de §8.2 favorece técnicamente a las sesiones en simplicidad y revocación; el equipo no la niega. Elige JWT por cuatro razones explícitas:

1. **Requisito del curso.** El profesor pidió evaluar e implementar JWT; sustituirlo por sesiones obligaría a justificar una desviación del enunciado sin un beneficio claro para la entrega.
2. **Decisión ya cerrada.** D-06 fue aceptada con JWT y autorización en dos niveles; cambiarla ahora obligaría a reescribir arquitectura, plan y pruebas sin una ganancia funcional.
3. **Las desventajas se mitigan con estado mínimo.** La revocación se resuelve con `token_version` por usuario; la expiración por inactividad, con `ultima_actividad`; el usuario desactivado se detecta consultando `activo` en cada petición. Con una sola instancia y 10 usuarios concurrentes, esa consulta es barata.
4. **Pruebas verificables.** Un encabezado `Authorization: Bearer` hace que 401/403/404/409 sean fáciles de reproducir con Supertest y con cualquier cliente HTTP, sin depender de cookies ni de CSRF.

**Desventaja real que se acepta.** JWT no es stateless en este proyecto: para cumplir RN-14 y RNF-03 hay que consultar al usuario y su actividad en cada petición. Se acepta porque la escala es pequeña y porque la alternativa habría sido contradecir una decisión y un requisito del curso. El token se guarda en `sessionStorage`, nunca en `localStorage`, y la aplicación se protege con CSP y escape de salida; el riesgo de XSS se documenta y se prueba.

**Ventaja real de las sesiones que se reconoce.** Si el proyecto se reutilizara como producto real con navegador y sin requisito de JWT, una cookie `HttpOnly` con almacén en PostgreSQL sería más simple y más segura. Queda como alternativa futura y como modo de respaldo en §8.8, no como decisión de la v1.

### 8.4 Diseño del token

| Aspecto | Decisión propuesta |
|---|---|
| Formato | JWT firmado con HS256 y secreto largo en variable de entorno; el algoritmo se fija al verificar y se rechaza `none`. |
| Contenido | `sub` (id de usuario), `rol`, `version` (token_version), `iat` y `exp`. Sin datos personales ni permisos detallados: el rol y el alcance se resuelven con la matriz. |
| Expiración absoluta | 8 horas desde el inicio de sesión (`exp`); después se exige iniciar sesión de nuevo. |
| Inactividad | 30 minutos: el middleware compara la hora actual con `ultima_actividad` del usuario; si se supera, responde 401. La marca se actualiza como máximo una vez por minuto para no escribir en cada petición. |
| Almacenamiento en el cliente | `sessionStorage`, nunca `localStorage`; se borra al cerrar sesión y al recibir 401. El token no se registra en logs ni en la URL. |
| Renovación | No hay refresh token en la v1. Al expirar, se vuelve a iniciar sesión. Es una ausencia justificada: 8 horas cubren una jornada de laboratorio y el refresh agrega rotación, almacenamiento y revocación. |
| Cierre de sesión | El cliente borra el token y el servidor incrementa `token_version`, con lo que todos los tokens anteriores del usuario dejan de ser válidos. |
| Usuario desactivado | En cada petición autenticada se carga el usuario; si `activo` es falso, se responde 401 y el cliente borra el token. |
| Cambio de rol o contraseña | Se incrementa `token_version`; el usuario debe autenticarse de nuevo. |
| Firma y errores | Firma inválida, token vencido, versión antigua o usuario inexistente producen 401, nunca 403: la identidad no es válida. |
| CSRF | No aplica: el token viaja en la cabecera `Authorization`, no en una cookie. Se evita enviar credenciales automáticas y se restringe CORS. |
| Rate limiting | Se limita el inicio de sesión por IP y usuario para frenar fuerza bruta; los intentos fallidos se registran sin contraseña. |

**Por qué no un refresh token.** Un refresh token existe para mantener sesiones largas sin reautenticar. Con 8 horas absolutas y una aplicación de uso académico, agrega una cookie o un almacén, rotación, detección de reutilización y revocación. El costo supera el beneficio y no mejora las reglas del proyecto.

**Dónde se guarda el estado mínimo.** `Usuario` incorpora `token_version` y `ultima_actividad`. No se guarda una tabla de sesiones ni una lista de tokens emitidos; la versión invalida todos los tokens de un usuario a la vez, que es el caso de uso real (desactivación, cambio de contraseña, cierre de sesión).

### 8.5 Autorización en dos niveles

Una vez validado el token, la autorización se implementa en un único componente y no depende de que la credencial sea JWT o cookie:

- **Nivel de rol.** La ruta declara la operación; el middleware consulta la matriz de roles de `matriz_actores.md` §5. Si el rol no tiene la operación, responde 403 antes de tocar el caso de uso.
- **Nivel de alcance.** El caso de uso carga el recurso y consulta la política con el actor, la operación y el recurso. La política resuelve `own`, `grupo`, `global operativo` o `global`. Si el recurso no existe, 404; si existe pero está fuera de alcance, 403.
- **Denegación por defecto.** Si una operación no está declarada en la matriz, se rechaza. No hay “permiso implícito” por rol.
- **Listas y detalles.** En listas se filtra por alcance en la consulta; en detalles y comandos se carga el recurso y se revalida. Nunca se confía en que la interfaz ocultó un botón.
- **Casos especiales de la matriz.** El administrador no autoriza (403); el docente de otro grupo recibe 403 si la solicitud existe y 404 si no existe; el alumno que intenta cancelar una solicitud `AUTORIZADA` recibe 403, y si ya está `EN_PRESTAMO`, 409; el usuario desactivado recibe 401 en su siguiente operación.

La política se prueba con la matriz de 28 operaciones y con casos de alcance, no solo con el rol. Una prueba que solo verifica “el alumno no puede entrar al panel de administración” no demuestra que el alumno no pueda leer la solicitud de otro cambiando el identificador.

### 8.6 Hash de contraseñas: argon2id

Se recomienda **argon2id** para almacenar contraseñas. Es un algoritmo moderno, con resistencia a memoria y a hardware especializado, y es una recomendación habitual de seguridad. La contraseña nunca se guarda en texto plano, ni se registra en logs, ni se devuelve en una respuesta.

| Aspecto | argon2id | bcrypt |
|---|---|---|
| Diseño | Función de derivación con costo de memoria, tiempo y paralelismo; resistente a ataques con GPU/ASIC. | Función madura basada en Blowfish; resistente, pero con límite de 72 bytes y sin costo de memoria. |
| Instalación en Windows | Paquete con binarios precompilados para plataformas comunes; verificar en el equipo. | Paquete con binarios precompilados o versión JavaScript pura; muy extendido. |
| Ajuste | Memoria, iteraciones y paralelismo; se calibra según el servidor. | Factor de costo; se calibra según el servidor. |
| Ecosistema | Bueno y creciente. | Muy amplio y conocido. |
| Riesgo | Si el binario no instala, hay que usar una alternativa o compilar. | Si se usa la versión pura de JavaScript, el costo de CPU puede ser alto. |

**Decisión concreta.** Usar argon2id con parámetros conservadores y verificados en el equipo. Si la instalación nativa falla por políticas del entorno, se usa **bcrypt con factor de costo 12** como respaldo documentado, y se registra el cambio en `DECISIONES.md`. No se usa un hash casero ni se guarda la contraseña con un algoritmo reversible. La comparación de contraseñas se hace con la función de verificación del algoritmo, no con una comparación de cadenas.

**Política de contraseñas.** Para la v1, una longitud mínima razonable (por ejemplo, 10 caracteres) y libertad para usar frases largas; no se obliga a rotaciones periódicas ni a composiciones arbitrarias. El administrador crea usuarios con una contraseña temporal y el usuario la cambia; RF-03 es de prioridad Baja y puede quedar para el final, pero el alta de usuarios no puede quedar sin una forma segura de establecer la contraseña inicial.

### 8.7 CORS, rate limiting y variables de entorno

**CORS.** En producción, Express sirve la construcción de React y la API bajo el mismo origen, así que no hay CORS. En desarrollo, Vite redirige las llamadas al backend y tampoco hay CORS. Si por alguna razón se separan los orígenes, se permite únicamente el origen exacto del frontend, con `Authorization` y `Content-Type` en la lista de cabeceras, sin comodines y sin `credentials`. El token no viaja en cookies, así que no se configura `SameSite`; la protección depende de HTTPS, CSP y del cuidado con XSS.

**Rate limiting.** Se limita el inicio de sesión y las operaciones sensibles (cambio de contraseña, alta de usuarios) por combinación de IP y usuario, con una ventana y un número de intentos conservadores. El objetivo es frenar fuerza bruta y abuso básico, no construir un sistema anti-DDoS. Los intentos fallidos se registran sin guardar la contraseña. Para una sola instancia, un contador en memoria es suficiente; si se escala, se usa un almacén compartido. Se evita el bloqueo permanente de cuentas por denegación de servicio; es preferible un retraso progresivo y un registro.

**Variables de entorno.** La configuración sensible vive fuera del repositorio y se valida al arrancar. Como mínimo: entorno de ejecución, puerto, cadena de conexión a la base, secreto JWT, duración del token (8 horas), minutos de inactividad (30), origen permitido si hay CORS y nivel de logs. El secreto JWT debe ser largo y aleatorio; la cadena de conexión contiene una contraseña y se trata como secreto. Se versiona solo un archivo de ejemplo con marcadores, nunca el archivo real. Si falta una variable obligatoria o tiene un formato inválido, la aplicación no arranca y muestra un mensaje claro en el log; no se inventan valores por defecto para secretos.

**Cabeceras y otros controles.** Se recomienda un middleware de cabeceras de seguridad (CSP compatible con la construcción de React, `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors` y HSTS en producción). La CSP debe permitir solo los orígenes necesarios; no se usa `unsafe-inline` si se puede evitar. Los tokens y las contraseñas nunca se registran. Las dependencias se revisan con una herramienta de auditoría antes de la entrega.

### 8.8 Modo alternativo: sesiones con cookie HttpOnly

Si el profesor o el equipo prefiere sesiones, el diseño de respaldo es una cookie `HttpOnly`, `Secure` en producción y `SameSite=Lax`, con una tabla de sesiones en PostgreSQL, token CSRF para las operaciones que cambian estado, expiración absoluta de 8 horas y 30 minutos de inactividad. Se documentaría como un cambio de D-06 y no se mezclaría con JWT en la misma implementación. La autorización en dos niveles y las pruebas 401/403/404/409 no cambian.

---

## 9. Lenguaje y validación

### 9.1 TypeScript frente a JavaScript

| Criterio | Peso | TypeScript | JavaScript | TypeScript aporta | JavaScript aporta |
|---|---:|---:|---:|---:|---:|
| Simplicidad y curva de aprendizaje | 20 % | 4 | 5 | 0,80 | 1,00 |
| Tiempo de entrega | 20 % | 3 | 5 | 0,60 | 1,00 |
| Encaje con la arquitectura | 20 % | 5 | 3 | 1,00 | 0,60 |
| Ecosistema y documentación | 15 % | 5 | 5 | 0,75 | 0,75 |
| Seguridad | 10 % | 4 | 3 | 0,40 | 0,30 |
| Costo operativo | 5 % | 4 | 5 | 0,20 | 0,25 |
| Mantenibilidad y testeabilidad | 10 % | 5 | 3 | 0,50 | 0,30 |
| **Total (sobre 5)** | **100 %** | **4,25** | **4,20** | **4,25** | **4,20** |

**Lectura.** TypeScript gana por **0,05**, un empate técnico. JavaScript gana en simplicidad y tiempo inicial; TypeScript gana en encaje con la arquitectura, seguridad de refactorización y mantenibilidad. La decisión no se apoya en el puntaje: se apoya en que el proyecto tiene ocho módulos, 21 reglas, Prisma y Zod, y en que los errores de tipo se descubren antes de la demostración.

**Costo real para 1 o 2 estudiantes.** El costo no es aprender toda la sintaxis de TypeScript, sino cuatro cosas concretas:
1. Configurar el proyecto y el compilador una vez; si se usa Vite y una plantilla, es un costo menor.
2. Tipar los límites con Express, Prisma y las respuestas de la API; al principio aparecen errores por `any`, `unknown` y tipos de terceros.
3. Resolver errores del compilador antes de ejecutar; eso puede sentirse más lento en la primera semana.
4. Resistir la tentación de usar tipos avanzados —genéricos complejos, tipos condicionales, decoradores— que no aportan al flujo central.

Para un equipo que ya programa en JavaScript, el costo es acotado si se limita a tipos básicos, inferencia y esquemas Zod. Si el equipo nunca usó TypeScript, el primer sprint de código será más lento; el punto de decisión es el inicio del Sprint 6. En ese caso, JavaScript con JSDoc y Zod es un respaldo aceptable, pero se pierde la seguridad de tipos en el dominio y en los contratos. La recomendación es TypeScript, no por moda, sino porque el costo de un error de contrato en la entrega o en la devolución es mayor que el costo de tipar.

**Convenciones.** Modo estricto, sin `any` en los límites; lo que llega de fuera se trata como `unknown` y se valida con Zod. Los tipos de dominio se escriben a mano; los de persistencia se derivan de Prisma; los de transporte se derivan de Zod. No se comparten los tipos de Prisma con el frontend, porque acoplaría la interfaz al esquema de la base.

### 9.2 Validación de entrada: Zod

| Herramienta | Ventajas | Desventajas | Encaje con Express + TypeScript |
|---|---|---|---|
| Zod | Esquema declarativo, inferencia de tipos, mensajes claros, funciona en backend y frontend, no requiere decoradores. | Ecosistema algo menor que Joi; los esquemas pueden duplicarse si no se comparten. | Muy bueno: se valida en el límite y se infiere el tipo del DTO. |
| Joi | Maduro, mensajes ricos, muy usado en Node.js. | Los tipos de TypeScript son separados del esquema; la inferencia es limitada. | Bueno, pero obliga a mantener tipo y esquema por separado. |
| class-validator | Decoradores, integración natural con NestJS, validación basada en clases. | Requiere clases, decoradores y metadatos; con Express es más ceremonia. | Aceptable si se usa NestJS; menos natural con Express. |

**Comparación ponderada.**

| Criterio | Peso | Zod | Joi | class-validator | Zod aporta | Joi aporta | class-validator aporta |
|---|---:|---:|---:|---:|---:|---:|---:|
| Simplicidad y curva de aprendizaje | 20 % | 4 | 5 | 4 | 0,80 | 1,00 | 0,80 |
| Tiempo de entrega | 20 % | 5 | 4 | 3 | 1,00 | 0,80 | 0,60 |
| Encaje con la arquitectura | 20 % | 5 | 3 | 3 | 1,00 | 0,60 | 0,60 |
| Ecosistema y documentación | 15 % | 4 | 4 | 4 | 0,60 | 0,60 | 0,60 |
| Seguridad | 10 % | 4 | 4 | 4 | 0,40 | 0,40 | 0,40 |
| Costo operativo | 5 % | 4 | 4 | 4 | 0,20 | 0,20 | 0,20 |
| Mantenibilidad y testeabilidad | 10 % | 5 | 4 | 4 | 0,50 | 0,40 | 0,40 |
| **Total (sobre 5)** | **100 %** | **4,50** | **4,00** | **3,60** | **4,50** | **4,00** | **3,60** |

**Lectura.** Zod gana por **0,50** sobre Joi y **0,90** sobre class-validator. Joi es algo más simple de aprender y tiene un ecosistema maduro, pero mantiene el tipo y el esquema separados en TypeScript; class-validator es natural con NestJS y con Express exige clases y decoradores que el proyecto no usa. La ventaja de Zod no está en la validación —las tres validan— sino en que el esquema produce el tipo y se comparte entre backend y frontend.

Se recomienda **Zod**. Se usa en tres lugares:
- **Transporte:** cuerpo, parámetros de ruta y consulta de cada endpoint. Un error de forma —campo faltante, tipo incorrecto, JSON malformado— se traduce a **400**.
- **Configuración:** variables de entorno al arrancar. Si falta una obligatoria o tiene un formato inválido, la aplicación no arranca.
- **Contratos compartidos:** esquemas de request/response y tipos inferidos en `shared/contracts`, para que el frontend y el backend hablen del mismo contrato sin compartir Prisma.

**Lo que Zod no hace.** Zod valida forma y tipos; no reemplaza las invariantes del dominio. Una fecha pasada, un equipo repetido en la misma solicitud, una observación obligatoria ausente o un límite de solicitudes activas son reglas de negocio y se validan en el dominio, aunque Zod también pueda comprobar algunas. La base de datos es la última línea: restricciones `CHECK`, `UNIQUE` y claves foráneas. Las tres capas existen por razones distintas y no se sustituyen entre sí.

### 9.3 Convenciones de errores 401, 403, 404 y 409

La convención debe ser estable para que las pruebas de permisos sean inequívocas. Se alinea con D-11 y con `PROPUESTA_ARQUITECTURA.md` §10.7:

| Código | Situación | Ejemplos | Quién lo produce |
|---|---|---|---|
| **400** | Petición mal formada o con forma inválida. | JSON inválido, campo obligatorio ausente, tipo incorrecto, parámetro de consulta con formato inválido. | Validación de transporte con Zod. |
| **401** | No hay identidad válida. | Sin token, token expirado o inválido, inactividad superada, usuario desactivado, credenciales inválidas en el inicio de sesión. | Middleware de autenticación y caso de uso de login. |
| **403** | Hay identidad, pero falta permiso. | Rol sin la operación; registro ajeno existente; administrador que intenta autorizar; docente de otro grupo. | Middleware de rol y política de alcance. |
| **404** | El recurso no existe. | Identificador inexistente; ruta no encontrada. | Caso de uso o manejador de rutas. |
| **409** | Conflicto con el estado actual, límite o concurrencia. | Entregar una solicitud no `AUTORIZADA`; tercera solicitud activa; doble entrega; equipo ya prestado; solicitud `EN_PRESTAMO` que se intenta anular; código de inventario duplicado. | Dominio, repositorio o manejador de restricciones. |
| **422** | Datos bien formados pero inválidos para la regla de negocio. | Fecha de devolución pasada; equipo repetido en la solicitud; observación obligatoria ausente; parámetro fuera de rango. | Dominio y validación de negocio. |
| **500** | Error inesperado. | Fallo de conexión, error no controlado. | Manejador central; se registra con traza solo en el servidor. |

**Reglas de interpretación.**
- **401 frente a 403.** Si la identidad no es válida o dejó de serlo, 401. Si la identidad es válida pero el rol o el alcance no permiten la operación, 403. Un usuario desactivado con un token aún vigente recibe 401, no 403, porque su identidad dejó de ser válida.
- **403 frente a 404.** Un registro ajeno **existente** responde 403; un registro inexistente responde 404. Ocultar un registro ajeno como 404 haría ambigua la prueba de RNF-01. Se acepta que un usuario autenticado pueda inferir que el registro existe; es un sistema interno y la alternativa complica la verificación.
- **409 frente a 422.** 409 cuando el dato es válido en abstracto pero choca con el estado actual, un límite o una concurrencia. 422 cuando el dato es inválido por una regla de negocio, independientemente del estado. Un equipo repetido dentro de una solicitud es 422; un código de inventario duplicado es 409 porque choca con una restricción de unicidad.
- **403 frente a 409 en la anulación.** Se respeta la matriz: el alumno que intenta anular una solicitud `AUTORIZADA` recibe 403 porque esa operación no está disponible para él en ese estado; si la solicitud ya está `EN_PRESTAMO`, recibe 409 porque el estado actual impide completar la operación. La diferencia es semántica y debe reflejarse en el tipo de error del dominio.

**Forma de la respuesta de error.** Un código interno estable, un mensaje comprensible en español, el identificador de petición y, cuando aplique, la lista de campos con error. Nunca se devuelven trazas, consultas SQL, rutas internas, contraseñas ni detalles de infraestructura. El mensaje de usuario puede cambiar; el código interno es el que prueban los tests. Los errores 401, 403 y 409 se registran para diagnóstico; los 500 se registran con traza solo del lado servidor.

### 9.4 Contratos compartidos y límites

La propuesta es un repositorio con `backend`, `frontend` y `shared/contracts`. En `shared/contracts` viven los esquemas Zod de request/response, los tipos inferidos, los códigos de error, los roles y los alcances. No viven allí los modelos de Prisma ni la lógica de dominio. El backend importa los esquemas para validar; el frontend los importa para tipar el cliente y validar formularios. Si el equipo prefiere no usar espacios de trabajo de npm, puede duplicar los pocos contratos y documentar que deben mantenerse sincronizados; es peor, pero no rompe la arquitectura. Lo que no se recomienda es compartir los tipos generados por Prisma con el frontend: eso filtra el esquema de la base a la interfaz y acopla dos cosas que deben poder cambiar por separado.

---

## 10. Pruebas

### 10.1 Herramientas

| Herramienta | Nivel | Función | Por qué se propone |
|---|---|---|---|
| **Vitest** | Unitario y de integración | Ejecuta pruebas de dominio, aplicación y API en TypeScript. | Un solo ejecutor para backend y frontend, rápido y con buena integración con Vite. Si el equipo ya domina Jest, Jest es aceptable y no cambia la arquitectura. |
| **Supertest** | Integración de API | Cliente HTTP para probar rutas, códigos, cabeceras y cuerpos de respuesta. | Permite enviar el token Bearer y verificar 401/403/404/409/422 contra la aplicación real. |
| **React Testing Library** | Componentes | Prueba la interfaz desde el punto de vista del usuario. | Evita probar detalles internos de React y se enfoca en lo que el usuario ve y hace. |
| **Playwright** | Extremo a extremo | Abre un navegador real y recorre el flujo completo. | Verifica la integración frontend-backend y las guardas de ruta en un navegador. Es opcional si el tiempo aprieta; la API ya cubre el flujo. |
| **Postman o Bruno** | Manual y exploratorio | Colecciones para probar endpoints y compartir ejemplos. | Útil para depurar y para la demostración; no sustituye las pruebas automatizadas. Bruno es más amigable con Git si se quiere versionar la colección. |

**Decisión.** Vitest + Supertest para la base automatizada; React Testing Library para componentes; Playwright para un único flujo crítico. Jest + Supertest es una alternativa válida si el equipo ya lo conoce; no se cambia de herramienta a mitad del proyecto por preferencia.

### 10.2 Qué se prueba en cada nivel

| Nivel | Qué se prueba | Aislamiento | Ejemplos | Momento |
|---|---|---|---|---|
| Unitaria de dominio | Máquinas de estado, invariantes, cálculos de fechas y límites de parámetros. | Sin base de datos, sin HTTP; reloj y parámetros inyectados. | RN-01, RN-05, RN-08, RN-09, RN-12, RN-16, RN-17, RN-18, RN-21; cada transición válida e inválida. | Desde el primer módulo. |
| Unitaria de aplicación | Orquestación, autorización de alcance, límite transaccional y llamada al historial. | Repositorios falsos o en memoria; política real. | Docente de otro grupo, administrador que autoriza, alumno que anula una `AUTORIZADA`, usuario desactivado. | Con cada caso de uso. |
| Integración de API | Rutas, autenticación, validación, códigos y persistencia real. | PostgreSQL de prueba; datos sembrados y limpieza por prueba. | 401, 403, 404, 409, 422; entrega sobre solicitud no autorizada; reversión de transacción. | Al cerrar cada módulo. |
| Matriz de permisos | Las 28 operaciones de `matriz_actores.md` §5 por rol y por alcance. | API con base de datos de prueba. | Alumno contra solicitud ajena; docente contra otro grupo; encargado contra usuarios; administrador contra autorización. | Antes de la entrega. |
| Concurrencia | Dos entregas simultáneas del mismo equipo; dos devoluciones simultáneas. | Base de datos real; dos agentes o dos conexiones. | Solo una entrega gana; la otra recibe 409; no hay estado parcial ni movimiento duplicado. | Con el módulo de préstamos. |
| Extremo a extremo | Flujo solicitar → autorizar → entregar → devolver → devolver dañado → revisar. | Sistema completo con datos de demostración. | Historial completo; equipo dañado no solicitable; revisión a `DISPONIBLE` o `BAJA`. | Sprint 8 y antes de la demo. |
| Operación | Respaldo y restauración; arranque con parámetro inválido; vencimiento con reloj de prueba. | Entorno de ensayo. | Restauración completa; solicitud vencida sin esperar 48 horas reales. | Antes de la aceptación. |
| Rendimiento básico | p95 de consultas principales con datos de RNF-04. | Entorno de demostración. | Catálogo, bandeja e historial con 500 equipos, 1 000 solicitudes y 5 000 movimientos. | Sprint 8, sin prometer una cifra distinta a RNF-04. |

La pirámide favorece muchas pruebas de dominio rápidas, menos pruebas de integración y unas pocas de extremo a extremo. Cada RN-01…RN-21 debe tener al menos un caso identificable y trazable (RNF-08). Las pruebas de permisos se ejecutan contra la API, no solo contra la interfaz: ocultar un botón no demuestra que la operación esté protegida.

### 10.3 Casos verificables obligatorios

| Caso | Preparación | Acción | Resultado esperado | Nivel |
|---|---|---|---|---|
| **Tercera solicitud activa** | Alumno con 2 solicitudes activas (`PENDIENTE`, `AUTORIZADA` o `EN_PRESTAMO`). | Intenta crear una tercera. | **409**; no se crea ninguna fila; el conteo sigue en 2. | API / dominio. |
| **Doble entrega del mismo equipo** | Solicitud `AUTORIZADA` con un equipo `DISPONIBLE`; dos encargados autenticados. | Ambas confirman la entrega a la vez. | Una responde 201 y la otra **409**; el equipo queda `PRESTADO` una sola vez; hay un solo préstamo y un solo movimiento de entrega. | Integración / concurrencia. |
| **Devolución dañada** | Solicitud `EN_PRESTAMO` con un equipo. | El encargado registra devolución con daño y observación. | Solicitud `DEVUELTA_CON_DANO`; equipo `EN_REVISION`; movimiento con observación; el equipo no aparece como solicitable; una nueva entrega se rechaza con 409. | API / dominio. |
| **Acceso a solicitud ajena** | Alumno A con una solicitud; alumno B autenticado. | B consulta el detalle por identificador. | **403** si la solicitud existe; **404** si el identificador no existe; no se devuelven datos de A. | API / permisos. |
| Usuario desactivado | Token vigente de un usuario; el administrador lo desactiva. | El usuario hace su siguiente operación. | **401**; el token deja de ser válido; su historial sigue consultable por los roles autorizados. | API / seguridad. |
| Administrador autoriza | Solicitud `PENDIENTE`. | El administrador intenta autorizar. | **403**; solo puede reasignar. | API / permisos. |
| Docente de otro grupo | Solicitud de un alumno de otro grupo. | El docente intenta autorizar por identificador. | **403** si existe; **404** si no existe. | API / permisos. |
| Alumno anula una `AUTORIZADA` | Solicitud `AUTORIZADA` del alumno. | El alumno intenta anularla. | **403**; si ya está `EN_PRESTAMO`, **409**. | API / permisos. |
| Equipo repetido en la solicitud | Solicitud con el mismo equipo dos veces. | El alumno confirma. | **422**; no se crea ningún registro parcial. | API / dominio. |
| Fecha pasada | Solicitud con fecha de hoy o anterior. | El alumno confirma. | **422**; no se crea la solicitud. | API / dominio. |
| Historial atómico | Se fuerza un fallo en la inserción del historial durante una entrega. | El encargado confirma. | La transacción se revierte; la solicitud y el equipo conservan su estado; no hay cambio sin movimiento. | Integración. |
| Vencimiento idempotente | Solicitud `PENDIENTE` con reloj de prueba. | Se avanza el reloj más de 48 horas hábiles y se ejecuta la tarea dos veces. | La solicitud pasa a `VENCIDA` una sola vez; hay un solo movimiento; la segunda ejecución no duplica. | Dominio / operación. |

Estos casos cubren las cuatro situaciones que el enunciado del Sprint 4 pide verificar —tercera solicitud, doble entrega, devolución dañada y acceso a solicitud ajena— y agregan los bordes que suelen romper el flujo: usuario desactivado, administrador que autoriza, docente de otro grupo, anulación indebida, datos inválidos y atomicidad del historial.

### 10.4 Datos de prueba y aislamiento

- **Base de pruebas separada.** Una base PostgreSQL dedicada, creada por el mismo procedimiento que la de desarrollo, con migraciones aplicadas. Nunca se ejecutan pruebas contra la base de demostración ni contra la de desarrollo.
- **Datos mínimos y deterministas.** Un sembrador de pruebas crea usuarios de los cuatro roles, dos grupos, un docente por grupo, categorías, equipos en cada estado y solicitudes en cada estado. Los identificadores y las fechas son predecibles.
- **Limpieza.** Cada suite limpia sus datos o se ejecuta en una transacción que se revierte al final. Las pruebas de concurrencia necesitan conexiones separadas y no pueden envolverse en una sola transacción; se limpian por identificadores conocidos.
- **Base real, no simulada.** Las restricciones, los bloqueos y las transacciones son parte de lo que se prueba; una base en memoria que no los reproduce da una falsa confianza. Para pruebas unitarias de dominio no se usa base; para integración, PostgreSQL real.
- **Reloj y parámetros inyectados.** Las reglas de vencimiento y los límites configurables se prueban con un reloj falso y valores controlados; no se esperan 48 horas reales ni se cambia la configuración global.
- **Datos de demostración separados.** El sembrador de demo es idempotente y crea un conjunto creíble para la presentación; el de pruebas es mínimo. No se mezclan.

### 10.5 Integración continua y pruebas manuales

La integración continua es **opcional pero recomendable**. Con GitHub Actions se puede ejecutar lint, verificación de tipos, pruebas unitarias y de integración en cada push, usando un servicio PostgreSQL del propio entorno de CI. Eso no exige Docker en la máquina del estudiante y detecta regresiones antes de la entrega. Playwright puede quedar fuera de cada push y ejecutarse antes de la demostración, porque descargar navegadores y levantar el sistema completo consume tiempo.

Las pruebas manuales con Postman o Bruno sirven para explorar y para mostrar la API, pero no reemplazan la suite automatizada. La colección debe cubrir el flujo feliz y los errores principales, y guardarse en el repositorio si la herramienta lo permite. No se fija un porcentaje de cobertura como meta: la meta es que cada RN-01…RN-21 tenga al menos una prueba identificable y que los casos de permisos y concurrencia estén cubiertos. Un porcentaje alto con pruebas que solo recorren el camino feliz no demuestra nada.

---

## 11. Infraestructura y despliegue

### 11.1 Alternativas

| Opción | Descripción | Ventajas | Desventajas | Riesgo | Puntaje |
|---|---|---|---|---|---:|
| **Local + Docker Compose solo para la base** | La aplicación corre con Node.js en Windows; PostgreSQL se instala localmente o, si hay Docker, se levanta solo el contenedor de la base. | Menos fricción, funciona sin Docker, un solo proceso de aplicación y una base; la demo local es la vía principal. | Hay que instalar PostgreSQL; Docker es opcional y no está verificado. | Medio: la instalación de la base es un prerrequisito real. | **4,75** |
| **Todo en Docker** | Aplicación y base en contenedores, con Docker Compose o similar. | Entorno reproducible; aislamiento; fácil de reiniciar. | Requiere Docker Desktop/WSL2, más RAM, volúmenes, permisos y depuración de red; el equipo no tiene evidencia de Docker. | Medio-alto: una dependencia no verificada para la demo. | **3,55** |
| **Kubernetes** | Orquestador de contenedores con clúster, ingress, almacenamiento y monitoreo. | Escalabilidad, alta disponibilidad y despliegues declarativos. | Complejidad operativa muy alta; no hay personal de operaciones ni requisito de alta disponibilidad; contradice RNF-09 y RNF-10. | Alto: consume tiempo y agrega fallos que el proyecto no necesita. | **1,80** |

| Criterio | Peso | Local + Docker BD | Todo Docker | Kubernetes | Local aporta | Docker aporta | K8s aporta |
|---|---:|---:|---:|---:|---:|---:|---:|
| Simplicidad y curva de aprendizaje | 20 % | 5 | 3 | 1 | 1,00 | 0,60 | 0,20 |
| Tiempo de entrega | 20 % | 5 | 3 | 1 | 1,00 | 0,60 | 0,20 |
| Encaje con la arquitectura | 20 % | 5 | 4 | 2 | 1,00 | 0,80 | 0,40 |
| Ecosistema y documentación | 15 % | 5 | 4 | 3 | 0,75 | 0,60 | 0,45 |
| Seguridad | 10 % | 4 | 4 | 3 | 0,40 | 0,40 | 0,30 |
| Costo operativo | 5 % | 4 | 3 | 1 | 0,20 | 0,15 | 0,05 |
| Mantenibilidad y testeabilidad | 10 % | 4 | 4 | 2 | 0,40 | 0,40 | 0,20 |
| **Total (sobre 5)** | **100 %** | **4,75** | **3,55** | **1,80** | **4,75** | **3,55** | **1,80** |

**Por qué se rechaza Kubernetes.** LabControl tiene un solo despliegue, una sola base, un volumen de decenas de usuarios y ningún requisito de alta disponibilidad. Kubernetes agrega un plano de control, manifiestos, ingress, almacenamiento, certificados, monitoreo y una curva de aprendizaje que ningún requisito justifica. Además, RNF-09 pide que otra persona instale y ejecute el flujo en 30 minutos, y RNF-10 pide que funcione en Windows con Chrome o Edge; un clúster es lo contrario de eso. No se rechaza por moda: se rechaza porque su costo operativo es desproporcionado y porque no resuelve ningún problema del piloto.

**Por qué no “todo en Docker”.** Containerizar la aplicación también es defendible en un equipo con Docker ya instalado y con experiencia. Aquí no hay evidencia de Docker, y agregar Docker Desktop/WSL2, volúmenes y redes para un solo proceso y una base no reduce el riesgo: lo aumenta. Docker Compose para la base es un lujo opcional, no un requisito. Si el equipo ya usa Docker y le resulta cómodo, puede levantar solo PostgreSQL; la aplicación sigue corriendo nativa.

### 11.2 Qué es imprescindible y qué es opcional

| Imprescindible | Opcional |
|---|---|
| Node.js y npm en la versión verificada o LTS activa. | Docker Compose para la base. |
| PostgreSQL instalado y verificado, con base de desarrollo y de pruebas. | Contenedor de la aplicación. |
| Variables de entorno documentadas y validadas al arrancar. | Integración continua con GitHub Actions. |
| Migraciones versionadas y datos de demostración. | Publicación en un servicio gratuito. |
| Scripts de arranque, construcción y pruebas documentados en el README. | Proxy inverso y TLS propios (el hosting puede proveerlos). |
| Health check que compruebe la aplicación y la base. | Playwright para el flujo de interfaz. |
| Logs estructurados y rotación o salida estándar. | Monitoreo o APM externo. |
| Respaldo diario y restauración probada. | Alertas automáticas. |
| Procedimiento de recuperación del servicio en 30 minutos. | Alta disponibilidad y réplicas. |

### 11.3 Puesta en marcha local

La vía principal es Windows 11 con Node.js y PostgreSQL nativos. El entorno ya tiene Node.js v24.19.0 y npm 11.17.0 verificados; **no** tiene evidencia de PostgreSQL, Docker ni Java. La puesta en marcha debe quedar en el README y cumplir el objetivo de 30 minutos de RNF-09:

1. Verificar Node.js, npm y Git; instalar PostgreSQL si no está.
2. Crear la base de desarrollo, la de pruebas y, si se publica, la de demostración. Crear un usuario de aplicación con permisos limitados.
3. Configurar las variables de entorno a partir de un archivo de ejemplo; nunca versionar el archivo real.
4. Aplicar las migraciones y cargar los datos de demostración.
5. Arrancar el backend y comprobar el health check.
6. Arrancar el frontend en modo desarrollo o servir la construcción desde el backend.
7. Ejecutar las pruebas automatizadas contra la base de pruebas.
8. Documentar el procedimiento, los puertos, las herramientas y los errores comunes.

**Detalles de Windows.** PostgreSQL se instala como servicio; hay que recordar el puerto y la contraseña del usuario administrador. Las herramientas de línea de comandos pueden requerir agregar la carpeta de binarios al PATH. Algunos antivirus o políticas de escritorio pueden bloquear el motor de Prisma o los binarios de argon2; conviene probarlo temprano. Las rutas largas y los finales de línea no deberían ser un problema, pero se documentan por si aparecen. Docker Desktop, si se usa, requiere WSL2 y virtualización habilitada; no se debe asumir que está disponible.

### 11.4 Variables de entorno

| Variable | Propósito | ¿Secreta? | Validación |
|---|---|---|---|
| Entorno de ejecución | Distinguir desarrollo, pruebas y producción; configurar logs y orígenes permitidos. | No | Valor permitido entre un conjunto cerrado. |
| Puerto | Puerto HTTP del backend. | No | Entero válido. |
| Cadena de conexión a la base | Ubicación, nombre, usuario y contraseña de PostgreSQL. | **Sí** | Formato de conexión y presencia obligatoria. |
| Secreto JWT | Firma y verificación de los tokens. | **Sí** | Longitud y entropía mínimas; obligatorio. |
| Origen del frontend | Origen permitido si el frontend se sirve separado. | No | URL exacta; vacío si es mismo origen. |
| Nivel de logs | Verbosidad de los logs. | No | Valor permitido. |
| Duración del token | Horas absolutas y minutos de inactividad, si se hacen configurables. | No | Enteros positivos; valores por defecto 8 horas y 30 minutos. |

La validación se hace al arrancar con Zod. Si falta una variable obligatoria o tiene un formato inválido, la aplicación no arranca y muestra un mensaje claro en el log, sin imprimir el valor. Se versiona solo un archivo de ejemplo con marcadores; el archivo real está ignorado por Git. Las credenciales de demostración no se reutilizan en producción y no se publican en el repositorio.

### 11.5 Logs y health check

**Logs.** Estructurados, con fecha, nivel, identificador de petición, identificador de actor, rol, operación, recurso, resultado, código HTTP y duración. Se registran los rechazos 401/403/409 y los errores 500; los 500 llevan traza solo del lado servidor. Nunca se registran contraseñas, tokens, cuerpos completos con datos personales ni consultas con parámetros sensibles. En local se puede escribir a consola; en hosting, a la salida estándar. La rotación la maneja el entorno o una biblioteca de logs; no se construye una plataforma de observabilidad.

**Health check.** Un punto de salud que comprueba que la aplicación responde y que la base es accesible. Devuelve un estado y una versión, sin datos sensibles. Si la base no responde, el health check falla y el hosting puede reiniciar o marcar el servicio como no disponible. No se usa para exponer métricas internas ni para consultar datos.

### 11.6 Respaldo y recuperación

- **Frecuencia:** respaldo diario de la base, con retención definida (por ejemplo, 7 a 30 días) y almacenamiento fuera del equipo de desarrollo.
- **Restauración:** procedimiento documentado y probado al menos una vez antes de la entrega. RNF-11 pide restaurar el respaldo completo en 2 horas o menos; RNF-07 pide restaurar el servicio en 30 minutos o menos. Son métricas distintas: una es recuperar los datos, la otra es volver a atender.
- **Antes de migraciones destructivas:** respaldo explícito y verificación de que se puede restaurar.
- **Datos de demostración:** se pueden regenerar con el sembrador; no dependen del respaldo de producción.
- **Historial:** la tabla de movimientos es append-only. El usuario de la aplicación no tiene permiso de actualización ni borrado sobre ella; las correcciones se registran como movimientos nuevos. El usuario de migraciones es distinto del usuario de la aplicación.

### 11.7 Publicación en un servicio gratuito

Es **opcional**. Si se publica, la combinación más simple es un servicio de aplicación con Node.js y una base PostgreSQL administrada, ambos con plan gratuito o de bajo costo. Hay varias opciones en el mercado; los límites, la suspensión por inactividad, el almacenamiento, las conexiones y la región cambian con el tiempo, así que deben verificarse al momento de publicar. La aplicación debe arrancar con las variables de entorno del proveedor, aplicar las migraciones pendientes y exponer el health check. La cookie de sesión debe ser `Secure` porque el proveedor ofrece HTTPS. El sembrador de demostración se ejecuta solo en ese entorno si se quiere mostrar datos; no se cargan datos reales.

**Riesgos de la publicación gratuita.** El servicio puede dormir y tardar en responder la primera petición; la base puede tener límite de conexiones o de almacenamiento; la latencia de la región puede afectar la demo. Por eso la demostración principal sigue siendo local y la publicación es un extra. No se debe depender de un plan gratuito para la aceptación.

### 11.8 Topología de despliegue

La topología mínima es: un navegador → un proceso Node.js que sirve la API y, en producción, los archivos estáticos del frontend → una base PostgreSQL. Opcionalmente, un proxy inverso o el propio hosting para TLS. La tarea de vencimiento corre en el mismo proceso o en una tarea programada del sistema; el respaldo corre en una tarea programada. No hay gateway, bus de eventos, múltiples bases ni orquestador. Es un punto único de fallo, y se acepta para el piloto con respaldo y un procedimiento de recuperación. No se proponen microservicios ni Kubernetes.

---

## 12. Integración del stack

### 12.1 Cómo encajan las piezas

| Pieza | Función en la integración |
|---|---|
| Navegador | Ejecuta la aplicación React, guarda el token en `sessionStorage` y llama a la API. |
| Frontend React + Vite | Renderiza pantallas por rol, valida formularios con Zod, envía el token y traduce errores a mensajes. En producción se sirve como archivos estáticos desde el mismo proceso Express. |
| API Express | Recibe HTTP, asigna identificador de petición, valida sesión, comprueba rol, valida forma, delega en el caso de uso y traduce el resultado a HTTP. |
| Aplicación | Orquesta el caso de uso, abre la transacción, aplica la autorización de alcance, invoca el dominio y el historial. |
| Dominio | Decide transiciones, invariantes y cálculos; no conoce HTTP, Prisma ni React. |
| Prisma | Traduce el modelo y las consultas al SQL de PostgreSQL; gestiona migraciones y transacciones. |
| PostgreSQL | Persiste usuarios, grupos, inventario, solicitudes, préstamos, movimientos, parámetros, incidencias y versiones de token. Aplica restricciones. |
| Tarea programada | Ejecuta el vencimiento de solicitudes y el respaldo; es idempotente y registra movimientos. |
| Logs y health check | Permiten diagnosticar y saber si la aplicación y la base están vivas. |

### 12.2 Flujo de una petición

1. **Interfaz.** El usuario ejecuta una acción. La interfaz muestra solo lo permitido, pero eso es experiencia de usuario, no seguridad.
2. **Petición HTTP.** El navegador envía la petición con la cookie de sesión y, si corresponde, el token CSRF.
3. **Identificador y sesión.** Express asigna un identificador de petición, carga la sesión y verifica que no haya expirado por tiempo absoluto ni por inactividad. Si no hay sesión válida, responde **401**.
4. **Usuario activo y rol.** Se carga el usuario; si está desactivado, se destruye la sesión y se responde **401**. Si está activo, se conoce su rol.
5. **Autorización de rol.** El middleware comprueba que el rol tenga la operación en la matriz. Si no, **403**.
6. **Validación de forma.** Zod valida cuerpo, ruta y consulta. Si la forma es inválida, **400**.
7. **Caso de uso y transacción.** Para comandos, la aplicación abre la transacción antes de leer el estado que va a modificar; después carga el recurso.
8. **Autorización de alcance.** La política recibe actor, operación y recurso. Si el recurso no existe, **404**; si existe pero está fuera de alcance, **403**.
9. **Dominio.** Se valida la transición, la disponibilidad, el límite de solicitudes, las fechas y la observación exigida. Una transición no permitida o un límite superado produce **409** o **422** según la convención de §9.3.
10. **Persistencia y concurrencia.** Los repositorios actualizan con control de concurrencia. Si otra petición ganó la carrera, no se actualiza nada y se responde **409**.
11. **Historial y confirmación.** El historial inserta el movimiento en la misma transacción; si no puede, se revierte todo. Se confirma y se devuelve un DTO con el estado resultante.
12. **Manejo de error.** El manejador central traduce la excepción tipada al código HTTP, registra el evento y devuelve un mensaje comprensible sin trazas ni datos internos.

Este flujo replica el de `PROPUESTA_ARQUITECTURA.md` §10.2. La diferencia es que aquí se concreta que la sesión se carga con cookie, que la validación de forma usa Zod y que la transacción se implementa con Prisma.

### 12.3 Estructura de carpetas propuesta

**Raíz del repositorio.**

| Carpeta | Responsabilidad |
|---|---|
| `docs/` | Documentación del proyecto: análisis, matriz, arquitectura, stack, decisiones, plan, bitácora e informes. |
| `backend/` | API, dominio, aplicación, infraestructura, pruebas y migraciones. |
| `frontend/` | Aplicación React, componentes, rutas, features y pruebas de interfaz. |
| `shared/contracts/` | Esquemas Zod, tipos inferidos, códigos de error, roles y alcances compartidos. No contiene modelos de Prisma ni lógica de dominio. |
| `e2e/` | Pruebas de extremo a extremo con Playwright. |
| `scripts/` | Responsabilidades operativas: respaldo, restauración, carga de datos de demostración y verificación del entorno. No se documenta aquí el código. |

**Backend.**

| Ruta | Responsabilidad |
|---|---|
| `backend/src/modules/auth/` | Autenticación, sesión, cierre de sesión y validación del usuario activo. |
| `backend/src/modules/users/` | Usuarios, roles, grupos y relación alumno-grupo-docente. |
| `backend/src/modules/inventory/` | Categorías, equipos, disponibilidad y baja lógica. |
| `backend/src/modules/requests/` | Creación, consulta, cancelación, autorización, rechazo, anulación y vencimiento. |
| `backend/src/modules/loans/` | Entrega, devolución total, devolución con daño y revisión. |
| `backend/src/modules/history/` | Inserción y consulta de movimientos inmutables por alcance. |
| `backend/src/modules/parameters/` | Lectura, actualización validada y auditoría de parámetros. |
| `backend/src/modules/incidents/` | Registro y validación de incidencias; reportes básicos. |
| `backend/src/modules/<dominio>/domain/` | Entidades, máquinas de estado, invariantes y políticas; sin Express ni Prisma. |
| `backend/src/modules/<dominio>/application/` | Casos de uso, transacción, autorización de alcance y orquestación. |
| `backend/src/modules/<dominio>/infrastructure/` | Repositorios Prisma, adaptadores, tareas y detalles de persistencia. |
| `backend/src/modules/<dominio>/routes/` | Routers Express, controladores delgados, guardas de rol y validación de forma. |
| `backend/src/shared/authorization/` | Matriz de roles, resolutores de alcance y política única; denegación por defecto. |
| `backend/src/shared/errors/` | Errores tipados y traducción a códigos HTTP. |
| `backend/src/shared/validation/` | Esquemas Zod y middleware de validación. |
| `backend/src/shared/database/` | Cliente Prisma, unidad de trabajo y adaptador transaccional. |
| `backend/src/shared/config/` | Validación de variables de entorno al arrancar. |
| `backend/src/shared/logging/` | Logger, identificador de petición y campos de auditoría. |
| `backend/src/app/` | Composición de Express: middleware global, routers, manejador de errores. |
| `backend/src/server/` | Arranque del proceso, apagado ordenado y planificador. |
| `backend/prisma/` | Esquema, migraciones y sembradores de demo y de pruebas. |
| `backend/tests/unit/` | Pruebas de dominio y de aplicación. |
| `backend/tests/integration/` | Pruebas de API, repositorios, permisos y concurrencia. |
| `backend/tests/fixtures/` | Constructores de datos y utilidades de prueba. |

**Frontend.**

| Ruta | Responsabilidad |
|---|---|
| `frontend/src/app/` | Raíz, proveedores, router y configuración de la aplicación. |
| `frontend/src/features/auth/` | Login, contexto de autenticación, cierre de sesión y pantalla de sin permiso. |
| `frontend/src/features/catalog/` | Catálogo, filtros y detalle de equipo. |
| `frontend/src/features/requests/` | Solicitudes del alumno: lista, detalle y formulario de creación. |
| `frontend/src/features/teacher/` | Bandeja del docente, autorización, rechazo y anulación. |
| `frontend/src/features/loans/` | Entregas, devoluciones, devolución con daño y revisión. |
| `frontend/src/features/admin/` | Usuarios, inventario, parámetros y reasignación. |
| `frontend/src/features/history/` | Historial propio, de grupo o global según el rol. |
| `frontend/src/shared/api/` | Cliente HTTP, envío de cookies, token CSRF y traducción de errores. |
| `frontend/src/shared/auth/` | Contexto de sesión y componente de ruta protegida por rol. |
| `frontend/src/shared/components/` | Layout, tabla, formularios, diálogos de confirmación y mensajes. |
| `frontend/src/shared/validation/` | Esquemas Zod importados de `shared/contracts` o equivalentes. |
| `frontend/tests/` | Pruebas de componentes y de guardas de ruta. |

**Reglas de estructura.** Una feature no importa componentes internos de otra; comparte lo que está en `shared`. Un módulo del backend no importa el dominio ni la infraestructura de otro; solo su interfaz de aplicación. El dominio no importa Prisma ni Express. La composición se hace en `app` y `server`, no en los módulos.

### 12.4 Estrategia de migraciones

- **Herramienta:** Prisma Migrate. El esquema es la fuente de verdad y las migraciones se generan y se revisan antes de comprometerse.
- **Una migración por cambio lógico.** No se mezclan cambios no relacionados en una migración gigante. El nombre describe el cambio.
- **Nunca se edita una migración aplicada.** Si hay un error, se crea una migración nueva que corrige. En desarrollo se puede reiniciar la base, pero el historial comprometido no se reescribe.
- **Aplicación por entorno.** En desarrollo se generan y aplican; en pruebas se aplican desde cero; en demostración o producción se aplican las pendientes antes de arrancar. El mismo conjunto de migraciones debe producir el mismo esquema.
- **Revisión de operaciones destructivas.** Si una migración elimina o cambia una columna, se respalda antes y se prueba la restauración. Para el piloto, se prefiere una migración aditiva y una limpieza posterior.
- **Datos iniciales.** La migración crea la estructura; el sembrador crea parámetros por defecto y datos de demostración. Los parámetros obligatorios se validan al arrancar: si faltan, el sistema no opera con valores ambiguos.
- **Historial y permisos.** La tabla de movimientos es append-only. El usuario de la aplicación no puede actualizar ni borrar; el usuario de migraciones es distinto. Una corrección es un movimiento nuevo que referencia al anterior.
- **Sesiones.** La tabla de sesiones se limpia periódicamente; las expiradas no se acumulan. No se guardan datos sensibles innecesarios.

### 12.5 Datos de prueba y de demostración

- **Sembrador de demostración:** cuatro usuarios, uno por rol; dos grupos con su docente; categorías; entre 10 y 20 equipos en distintos estados; solicitudes en `PENDIENTE`, `AUTORIZADA`, `EN_PRESTAMO`, `DEVUELTA`, `DEVUELTA_CON_DANO` y `VENCIDA`; movimientos coherentes; parámetros iniciales. Debe ser idempotente: ejecutarlo dos veces no duplica datos.
- **Sembrador de pruebas:** mínimo, determinista y separado. Crea solo lo que cada suite necesita; no depende del sembrador de demostración.
- **Contraseñas de demo:** conocidas solo para el entorno de demostración, documentadas en el README y nunca reutilizadas en producción. Los usuarios reales se crean con contraseña temporal y cambio obligatorio, o con un procedimiento definido por el administrador.
- **Datos personales:** no se cargan datos reales de alumnos ni docentes en el repositorio ni en la demostración. Se usan nombres ficticios.
- **Reinicio:** un procedimiento documentado para borrar y volver a crear la base de demostración; no se ejecuta contra la base de producción.

### 12.6 Mismo origen, CORS y token

La recomendación es **mismo origen**: en producción, Express sirve la construcción de React y la API bajo el mismo dominio; en desarrollo, Vite redirige las llamadas al backend. Así no hay CORS en ninguno de los dos entornos. Si se separan los orígenes, se permite solo el origen exacto del frontend, sin comodines y sin credenciales automáticas; el token viaja en la cabecera `Authorization`, no en cookies.

El cliente HTTP del frontend envía el token en `Authorization`, lo guarda en `sessionStorage` (nunca en `localStorage`) y traduce los errores: 401 borra el token y redirige al login; 403 muestra “sin permiso”; 404 muestra “no encontrado”; 409 muestra el conflicto con una acción sugerida; 422 muestra los errores de campo; 500 muestra un mensaje genérico con el identificador de petición para soporte.

### 12.7 Contrato y trazabilidad

Los esquemas Zod de `shared/contracts` son el contrato de transporte. El backend los usa para validar; el frontend los usa para tipar y validar formularios. Los DTO de respuesta se definen en el mismo lugar o en un archivo cercano, y se revisan cuando cambia un endpoint. Las pruebas de integración verifican que la API devuelve la forma esperada y los códigos correctos. No se comparten los modelos de Prisma con el frontend. Si en el futuro se necesita una API pública, se puede generar una especificación OpenAPI a partir de los contratos; no es necesaria para la v1.

---

## 13. Tabla final del stack

| Capa | Tecnología | Versión o criterio de selección | Función | Justificación | Riesgo |
|---|---|---|---|---|---|
| Runtime | Node.js | v24.19.0 verificado en el entorno; usar LTS activa al instalar | Ejecuta backend y herramientas | Ya está instalado; un solo lenguaje para backend y frontend | Cambios de versión y compatibilidad de dependencias |
| Backend | Express | Última estable al instalar; verificar 4.x/5.x y compatibilidad del middleware | API HTTP, rutas y middleware | Curva baja, ecosistema amplio, arranque rápido | La estructura por módulos es manual; riesgo de erosión |
| Lenguaje | TypeScript | Última estable al instalar | Tipos en backend y frontend | Prisma y Zod se integran; refactorización segura; contratos claros | Curva inicial y errores de compilación |
| Base de datos | PostgreSQL | Última estable al instalar; verificar la compatibilidad con Prisma y con la versión de Node | Persistencia relacional | Transacciones, restricciones, índices parciales y buen soporte de Prisma | No está instalada; instalación y configuración en Windows |
| ORM y migraciones | Prisma | Última estable compatible con Node 24 y PostgreSQL | Modelo, migraciones, cliente tipado y transacciones | Migraciones versionadas, tipado y productividad | Motor binario, antivirus, migraciones opacas y SQL complejo |
| Frontend | React | Última estable al instalar | Interfaz por componentes | Ecosistema, router, formularios y ejemplos | Hooks, estado y dependencias innecesarias |
| Construcción | Vite | Última estable al instalar | Servidor de desarrollo y construcción | Rápido, simple y compatible con React | Configuración del proxy y del build |
| Ruteo | React Router | Última estable al instalar | Rutas, rutas anidadas y guardas por rol | Guardas claras y organización por rol | Las guardas de cliente no son seguridad |
| Formularios | React Hook Form + Zod | Últimas estables al instalar | Formularios y validación de campos | Menos re-render, mensajes claros y esquemas compartidos | Dependencia adicional y duplicación si no se comparten esquemas |
| Validación | Zod | Última estable al instalar | Validación de entrada y contratos | Inferencia de tipos, backend y frontend, sin decoradores | No sustituye las invariantes del dominio |
| Autenticación | JWT firmado (HS256) + versión por usuario | Última estable de la librería; verificar | Token de acceso en la cabecera Authorization | Confirma D-06; revocación por `token_version` y validación del usuario activo | XSS y almacenamiento en el cliente; sin refresh token |
| Hash de contraseñas | argon2id (paquete argon2) | Última estable; verificar binarios para Windows | Hash y verificación de contraseñas | Memoria dura y diseño moderno | Instalación nativa; respaldo bcrypt con costo 12 |
| Pruebas unitarias e integración | Vitest + Supertest | Últimas estables al instalar | Dominio, aplicación y API | Un ejecutor, TypeScript y envío de token Bearer | Curva de configuración inicial |
| Pruebas de componentes | React Testing Library | Última estable al instalar | Interfaz desde el usuario | Menos acoplamiento a detalles internos | Cobertura limitada si no se complementa |
| Pruebas E2E | Playwright | Última estable al instalar | Flujo completo en navegador | Verifica integración y guardas reales | Descarga de navegadores y tiempo de ejecución |
| Logs | pino o equivalente | Última estable al instalar | Logs estructurados y auditoría | request ID, niveles y bajo costo | No registrar secretos ni datos personales |
| Cabeceras y límites | Helmet + limitador de intentos | Últimas estables al instalar | Cabeceras de seguridad y rate limiting | Endurecimiento básico y bajo esfuerzo | Configuración de CSP y límites mal calibrados |
| Infraestructura | Local + Docker Compose opcional para la base | Verificar Docker al instalar; no es requisito | Entorno de desarrollo y demostración | Menos fricción y dependencia mínima | PostgreSQL no instalado; Docker no verificado |
| Integración continua | GitHub Actions (opcional) | Servicio PostgreSQL del entorno de CI | Pruebas automatizadas en cada push | Detecta regresiones sin exigir Docker local | Tiempo de configuración y minutos gratuitos |
| Contratos compartidos | Espacios de trabajo de npm + `shared/contracts` (opcional) | Última estable de npm; verificar | Esquemas y tipos compartidos | Evita deriva entre frontend y backend | Configuración de monorepo y disciplina de imports |

**Nota sobre versiones.** No se fijan números exactos porque cambian y porque el entorno solo tiene verificado Node.js v24.19.0 y npm 11.17.0. Al instalar, se debe usar la última versión estable o LTS compatible, verificar la compatibilidad con Node 24 y registrar la versión elegida en el README o en el archivo de bloqueo de dependencias. No se debe actualizar una dependencia mayor sin una prueba del flujo central.

---

## 14. Decisiones D-02…D-07 y D-12…D-15 listas para `DECISIONES.md`

> Las siguientes tablas están redactadas para copiarse a `docs/DECISIONES.md` cuando el equipo apruebe esta propuesta. El estado propuesto es **Aceptada (2026-12-09)**. Si el profesor pide cambios, se ajusta antes de copiar.

### 14.1 Resumen

| ID | Tema | Decisión propuesta | Puntaje o criterio |
|---|---|---|---|
| D-02 | Backend | Node.js + Express + TypeScript | 4,00 frente a 3,80 de NestJS y 3,20 de Spring Boot |
| D-03 | Base de datos | PostgreSQL | 4,55 frente a 4,35 de MySQL |
| D-04 | ORM | Prisma | 4,25 frente a 3,70 de SQL directo y 3,50 de Sequelize |
| D-05 | Frontend | React + Vite + TypeScript | 4,10 frente a 3,95 de Vue y 2,95 de JavaScript puro |
| D-06 | Seguridad | JWT + autorización en dos niveles | 3,40 frente a 4,55 de sesiones en la comparación técnica; se mantiene por requisito académico y por D-06 (§8.3) |
| D-07 | Infraestructura | Local + Docker Compose opcional solo para la base; Kubernetes rechazado | 4,75 frente a 3,55 de todo Docker y 1,80 de Kubernetes |
| D-12 | Lenguaje | TypeScript en backend y frontend | 4,25 frente a 4,20 de JavaScript; empate técnico |
| D-13 | Validación | Zod | 4,50 frente a 4,00 de Joi y 3,60 de class-validator |
| D-14 | Pruebas | Vitest + Supertest + React Testing Library + Playwright | Criterio cualitativo; Jest + Supertest es aceptable |
| D-15 | Hash de contraseñas | argon2id, con bcrypt costo 12 como respaldo | Criterio de seguridad y viabilidad en Windows |

### 14.2 D-02 · Backend

| Campo | Contenido |
|---|---|
| Estado | Aceptada (2026-12-09) |
| Contexto | Aplicación web con monolito modular por dominio, capas internas, transacciones locales y autorización en dos niveles. Equipo de 1 o 2 estudiantes, 12 semanas, sprints 1 a 5 de documentación y código desde el Sprint 6. |
| Opciones | (a) Node.js + Express + TypeScript · (b) NestJS · (c) Spring Boot |
| Decisión | (a) Node.js + Express + TypeScript, con estructura por módulos y capas internas explícitas. |
| Justificación | Express ofrece la curva más baja y el arranque más rápido para llegar al flujo central; comparte lenguaje con el frontend y tiene ecosistema maduro para sesiones, validación, pruebas y logs. La comparación ponderada dio 4,00 frente a 3,80 de NestJS y 3,20 de Spring Boot. NestJS encaja mejor con la arquitectura, pero su curva de aprendizaje compite con el calendario; Spring Boot no tiene evidencia de entorno Java. |
| Consecuencias | La separación por dominio y capas se impone con estructura, reglas de importación y revisión, no con el framework. Hay que construir a mano la autorización de rol, la validación y el manejo de errores, aunque se apoyan en una política y en Zod. NestJS queda como alternativa si el equipo ya lo domina o si los límites se erosionan. |
| Riesgos | Erosión de módulos, controladores con reglas, módulo “Dios”. Mitigación: tabla de dependencias, revisión cruzada, pruebas de API y checklist de arquitectura. |
| Evidencia | `docs/PROPUESTA_STACK.md` §4; `docs/PROPUESTA_ARQUITECTURA.md` §10.1, §10.4 y §10.6. |

### 14.3 D-03 · Base de datos

| Campo | Contenido |
|---|---|
| Estado | Aceptada (2026-12-09) |
| Contexto | Se necesita una base relacional única, con transacciones locales, restricciones de integridad y buen soporte del ORM. No hay PostgreSQL ni MySQL instalados; la instalación es un prerrequisito del Sprint 6. |
| Opciones | (a) PostgreSQL · (b) MySQL |
| Decisión | (a) PostgreSQL, en su última versión estable al instalar. |
| Justificación | Ofrece transacciones confiables, tipos ricos y restricciones que ayudan a RN-09 y RN-16: `CHECK`, `UNIQUE`, claves foráneas, índices parciales y restricciones de exclusión. Prisma lo soporta bien y hay opciones de hosting gratuito. La comparación ponderada dio 4,55 frente a 4,35 de MySQL. |
| Consecuencias | La instalación en Windows es más pesada que MySQL y debe documentarse. Se requiere crear base, usuario y variables de entorno, y probar el health check antes del modelo. Docker Compose para la base queda como opción, no como requisito. |
| Riesgos | Que la instalación falle o se postergue y bloquee el Sprint 6. Mitigación: prerrequisito explícito, instalador oficial, verificación temprana, alternativa con Docker o base alojada. |
| Evidencia | `docs/PROPUESTA_STACK.md` §5; `docs/ANALISIS_PROBLEMA.md` RN-09, RN-16 y RNF-11. |

### 14.4 D-04 · ORM

| Campo | Contenido |
|---|---|
| Estado | Aceptada (2026-12-09) |
| Contexto | Se necesitan migraciones versionadas, transacciones que abarquen varios repositorios, tipado para TypeScript y pruebas contra PostgreSQL real. |
| Opciones | (a) Prisma · (b) Sequelize · (c) SQL directo |
| Decisión | (a) Prisma, con SQL parametrizado aislado en infraestructura para consultas complejas o bloqueos finos. |
| Justificación | Prisma da esquema único, migraciones versionadas, cliente tipado y transacciones interactivas; reduce el código de CRUD y se integra bien con TypeScript y PostgreSQL. La comparación ponderada dio 4,25 frente a 3,70 de SQL directo y 3,50 de Sequelize. |
| Consecuencias | Hay una capa de abstracción que puede ocultar SQL; las consultas de reportes o los bloqueos pesimistas pueden requerir SQL nativo. El motor y el cliente generado agregan un paso de construcción y posibles roces con antivirus en Windows. |
| Riesgos | Depuración de migraciones, motor binario bloqueado, transacciones largas. Mitigación: probar una migración temprano, mantener transacciones cortas, aislar SQL nativo y documentar el procedimiento. |
| Evidencia | `docs/PROPUESTA_STACK.md` §6; `docs/PROPUESTA_ARQUITECTURA.md` §10.5. |

### 14.5 D-05 · Frontend

| Campo | Contenido |
|---|---|
| Estado | Aceptada (2026-12-09) |
| Contexto | Se necesitan seis pantallas mínimas, rutas con guardas por rol, formularios, consumo de API y una estructura que no se degrade con el tiempo. |
| Opciones | (a) React + Vite + TypeScript · (b) Vue 3 + Vite · (c) JavaScript puro |
| Decisión | (a) React + Vite + TypeScript, con React Router, React Hook Form y Zod. |
| Justificación | Es la opción con más ecosistema y ejemplos; React Router resuelve las guardas por rol; Vite es simple y rápido; React Hook Form y Zod cubren los formularios. La comparación ponderada dio 4,10 frente a 3,95 de Vue y 2,95 de JavaScript puro. |
| Consecuencias | Hay que aprender hooks, estado y efectos; el ecosistema invita a agregar dependencias. Se mantiene el estado global al mínimo (autenticación) y no se usa Redux ni renderizado en servidor. Vue es una alternativa válida de bajo riesgo si el equipo lo prefiere. |
| Riesgos | Curva de hooks, dependencias innecesarias, guardas de cliente confundidas con seguridad. Mitigación: estado local, contexto de autenticación, revisión de dependencias y pruebas de API para permisos. |
| Evidencia | `docs/PROPUESTA_STACK.md` §7; `docs/matriz_actores.md` §5 y §7. |

### 14.6 D-06 · Seguridad

| Campo | Contenido |
|---|---|
| Estado | Aceptada (2026-12-09) — confirma la decisión preliminar |
| Contexto | Aplicación web de un solo origen, un solo despliegue y navegador. RNF-03 exige 8 horas absolutas y 30 minutos de inactividad; RN-14 exige que un usuario desactivado pierda acceso en su siguiente operación. La autorización debe validar rol y alcance en cada operación. |
| Opciones | (a) JWT con autorización en dos niveles · (b) Sesiones con cookie HttpOnly y autorización en dos niveles |
| Decisión | (a) JWT firmado con HS256, versión por usuario, validación del usuario activo y de la última actividad en cada petición, y política única de autorización por rol y alcance. |
| Justificación | El enunciado del Sprint 4 pide JWT y D-06 ya lo había aceptado; el equipo mantiene esa decisión para no desviarse del requisito académico. Las desventajas frente a sesiones se mitigan con `token_version` (revocación), `ultima_actividad` (inactividad) y la consulta de `activo` (usuario desactivado). La comparación técnica dio 3,40 a JWT frente a 4,55 a sesiones; la diferencia se acepta de forma explícita y se compensa con estado mínimo, no se oculta. |
| Consecuencias | No se usa una tabla de sesiones; se agregan `token_version` y `ultima_actividad` a `Usuario`. El token se guarda en `sessionStorage`, nunca en `localStorage`, y se borra al recibir 401 o cerrar sesión. No hay refresh token en la v1: al expirar, se vuelve a iniciar sesión. Se prueba el flujo con `Authorization: Bearer` en Supertest y en el cliente. |
| Riesgos | XSS y robo del token, CORS abierto, token en logs, inactividad mal calculada. Mitigación: CSP, escape de salida, CORS restringido, prohibición de registrar tokens, pruebas de expiración y desactivación, y `token_version` en cada cambio sensible. |
| Evidencia | `docs/PROPUESTA_STACK.md` §8; `docs/matriz_actores.md` §5 y §7.3; `docs/PROPUESTA_ARQUITECTURA.md` §10.6 y §10.7. |

### 14.7 D-07 · Infraestructura

| Campo | Contenido |
|---|---|
| Estado | Aceptada (2026-12-09) |
| Contexto | Windows 11, Node.js y npm verificados; no hay evidencia de Docker, PostgreSQL ni Java. Un solo despliegue, una sola base, sin personal de operaciones. RNF-09 pide instalar y ejecutar en 30 minutos; RNF-10 pide funcionar en Windows con Chrome o Edge. |
| Opciones | (a) Local + Docker Compose solo para la base · (b) Todo en Docker · (c) Kubernetes |
| Decisión | (a) Aplicación local con Node.js y PostgreSQL nativo; Docker Compose opcional solo para la base. Kubernetes rechazado. |
| Justificación | Es la vía de menor fricción y no depende de una herramienta no verificada. Docker Compose para la base es útil si está disponible, pero no es requisito. Kubernetes agrega plano de control, manifiestos, ingress, almacenamiento, certificados y monitoreo para un volumen y un equipo que no lo justifican; contradice RNF-09 y RNF-10. La comparación ponderada dio 4,75 frente a 3,55 de todo Docker y 1,80 de Kubernetes. |
| Consecuencias | La instalación de PostgreSQL se documenta como prerrequisito del Sprint 6. La aplicación se ejecuta con Node.js; la base puede ser local o, si se publica, administrada. No hay alta disponibilidad; se acepta un punto único de fallo con respaldo y recuperación. |
| Riesgos | PostgreSQL no instalado, Docker ausente, un solo entorno. Mitigación: instalación temprana, README probado, bases separadas, respaldo y restauración, CI con servicio PostgreSQL. |
| Evidencia | `docs/PROPUESTA_STACK.md` §11; `docs/GUIA_ENTORNO.md` §1; `docs/PROPUESTA_ARQUITECTURA.md` §10.10. |

### 14.8 D-12 · Lenguaje

| Campo | Contenido |
|---|---|
| Estado | Aceptada (2026-12-09) |
| Contexto | Backend y frontend pueden usar JavaScript o TypeScript. El proyecto tiene ocho módulos, 21 reglas, Prisma y Zod; el equipo es pequeño y el código empieza en el Sprint 6. |
| Opciones | (a) TypeScript en backend y frontend · (b) JavaScript con JSDoc · (c) JavaScript sin tipos |
| Decisión | (a) TypeScript en backend y frontend, en modo estricto y sin `any` en los límites. |
| Justificación | TypeScript hace visibles los contratos, se integra con Prisma y Zod, y reduce errores de refactorización en un dominio con muchas reglas. La comparación ponderada dio 4,25 frente a 4,20 de JavaScript; el margen es estrecho, pero el encaje con la arquitectura y la mantenibilidad inclinan la decisión. |
| Consecuencias | Hay un costo inicial de configuración y de errores de compilación; el primer sprint de código puede ser más lento. Se limita el uso a tipos básicos e inferencia; no se usan genéricos avanzados ni decoradores. Si el equipo no tiene experiencia, JavaScript con JSDoc y Zod es el respaldo, documentado como cambio de decisión. |
| Riesgos | Curva de aprendizaje, `any` por conveniencia, tipos duplicados. Mitigación: convenciones, revisión, esquemas Zod compartidos y un punto de decisión al inicio del Sprint 6. |
| Evidencia | `docs/PROPUESTA_STACK.md` §9.1. |

### 14.9 D-13 · Validación

| Campo | Contenido |
|---|---|
| Estado | Aceptada (2026-12-09) |
| Contexto | Se necesita validar cuerpos, rutas, consultas y variables de entorno, con mensajes claros y tipos coherentes con TypeScript. Las invariantes de negocio no se reemplazan con validación de forma. |
| Opciones | (a) Zod · (b) Joi · (c) class-validator |
| Decisión | (a) Zod, en transporte, configuración y contratos compartidos; las reglas de negocio se validan en el dominio y las restricciones en la base. |
| Justificación | Zod infiere tipos, funciona en backend y frontend, no requiere decoradores y se integra naturalmente con Express y TypeScript. La comparación ponderada dio 4,50 frente a 4,00 de Joi y 3,60 de class-validator. |
| Consecuencias | Los esquemas deben mantenerse cerca de los DTO; si no se comparten, hay riesgo de deriva. Zod no sustituye las reglas de dominio: una fecha pasada o un equipo repetido se validan en el dominio aunque Zod también pueda detectarlos. |
| Riesgos | Duplicación de esquemas, mensajes inconsistentes, falsa sensación de validación completa. Mitigación: `shared/contracts`, pruebas de API y separación explícita entre forma, negocio y base. |
| Evidencia | `docs/PROPUESTA_STACK.md` §9.2 y §9.3. |

### 14.10 D-14 · Pruebas

| Campo | Contenido |
|---|---|
| Estado | Aceptada (2026-12-09) |
| Contexto | Se deben probar reglas de dominio, transacciones, permisos 401/403/404/409 y el flujo completo. El equipo es pequeño y el tiempo de configuración importa. |
| Opciones | (a) Vitest + Supertest + React Testing Library + Playwright · (b) Jest + Supertest + React Testing Library + Playwright · (c) solo pruebas manuales |
| Decisión | (a) Vitest + Supertest + React Testing Library + Playwright, con PostgreSQL real para integración. Jest + Supertest es aceptable si el equipo ya lo domina. |
| Justificación | Vitest comparte configuración con Vite, ejecuta TypeScript sin fricción y permite un solo ejecutor para backend y frontend; Supertest prueba la API con token Bearer; Playwright cubre el flujo crítico en navegador. Las pruebas manuales no sustituyen la suite. |
| Consecuencias | Hay que mantener una base de pruebas separada y un sembrador determinista. Playwright puede quedar fuera de cada push y ejecutarse antes de la demo. No se fija un porcentaje de cobertura; se exige trazabilidad RN-01…RN-21. |
| Riesgos | Tiempo de configuración, pruebas frágiles, datos compartidos. Mitigación: empezar por dominio y API, usar fixtures, limpiar por prueba y reservar E2E para el flujo central. |
| Evidencia | `docs/PROPUESTA_STACK.md` §10; `docs/PROPUESTA_ARQUITECTURA.md` §10.9. |

### 14.11 D-15 · Hash de contraseñas

| Campo | Contenido |
|---|---|
| Estado | Aceptada (2026-12-09) |
| Contexto | RNF-02 exige hash y sal, nunca texto plano. El entorno es Windows y el equipo no tiene personal de operaciones. |
| Opciones | (a) argon2id · (b) bcrypt · (c) otro algoritmo |
| Decisión | (a) argon2id, con bcrypt de costo 12 como respaldo documentado si la instalación nativa falla. |
| Justificación | argon2id es un algoritmo moderno con costo de memoria y resistencia a hardware especializado; bcrypt es maduro y muy extendido, pero tiene límite de 72 bytes y no usa memoria. La decisión prioriza seguridad sin descuidar la viabilidad en Windows. |
| Consecuencias | Hay que verificar los binarios precompilados y calibrar los parámetros en el equipo. Si se usa bcrypt, se registra el cambio y se ajusta el costo. La contraseña nunca se registra ni se devuelve. |
| Riesgos | Instalación nativa bloqueada, parámetros demasiado costosos para el equipo, migración de hashes. Mitigación: probar temprano, usar parámetros conservadores, respaldo bcrypt y no reutilizar contraseñas de demo. |
| Evidencia | `docs/PROPUESTA_STACK.md` §8.6; `docs/ANALISIS_PROBLEMA.md` RNF-02. |

---

## 15. Riesgos de adopción y mitigación

| # | Riesgo | Probabilidad | Impacto | Mitigación | Señal temprana |
|---|---|---|---|---|---|
| 1 | **PostgreSQL no está instalado o la instalación falla.** | Media | Alto | Tratar la instalación como prerrequisito del Sprint 6; usar el instalador oficial; verificar el servicio y la conexión; documentar el procedimiento; tener Docker o una base alojada como respaldo. | El health check no conecta; pgAdmin o `psql` no abren; la base no aparece en el servicio de Windows. |
| 2 | **Curva de TypeScript.** | Media | Medio | Limitar el uso a tipos básicos e inferencia; evitar genéricos avanzados; revisar en pareja; empezar por auth e inventario; decidir al inicio del Sprint 6 si se pasa a JavaScript con JSDoc. | El primer módulo tarda más de lo previsto; aparecen `any` por todos lados; el equipo evita tipar los límites. |
| 3 | **Prisma en Windows.** | Media | Medio | Probar una migración y el cliente en la primera semana; fijar versiones; permitir el motor en el antivirus; usar Docker o WSL como respaldo; aislar SQL nativo. | Error de motor binario, migración bloqueada, comportamiento distinto entre máquinas. |
| 4 | **Token en el navegador, XSS o CORS abierto.** | Media | Alto | Guardar el token en `sessionStorage` y no en `localStorage`; CSP y escape de salida; no registrar tokens; CORS restringido; expiración corta y `token_version`; revisar dependencias. | Un token en `localStorage`; una CSP ausente; un origen permitido con comodín; un token visible en logs o en la URL. |
| 5 | **No hay Docker.** | Alta | Medio | No hacer de Docker un requisito; instalar PostgreSQL nativo; usar el servicio PostgreSQL de CI para las pruebas; documentar la alternativa. | Docker Desktop no arranca; WSL2 no está disponible; el equipo intenta depender de Compose para la demo. |
| 6 | **Un solo entorno y riesgo de pérdida de datos.** | Media | Alto | Separar base de desarrollo, pruebas y demostración; respaldo diario; probar la restauración; no ejecutar pruebas contra la base de demo; documentar el runbook. | Se prueba contra la base de demo; nunca se restauró un respaldo; no hay una base de pruebas. |
| 7 | **Erosión de módulos en Express.** | Media | Alto | Estructura por módulo; reglas de importación; revisión cruzada; análisis de dependencias; pruebas de API; una política única de autorización. | Un módulo importa la infraestructura de otro; un controlador tiene reglas de estado; aparece un módulo “Dios”. |
| 8 | **Deriva de contrato frontend-backend.** | Media | Medio | `shared/contracts` con Zod; pruebas de integración; revisión de DTO; no compartir tipos de Prisma; documentar los cambios de endpoint. | La interfaz espera campos que la API no devuelve; aparecen 400 inesperados; se duplican tipos sin control. |
| 9 | **Límites del hosting gratuito.** | Media | Medio | Mantener la demo local como principal; verificar límites y región; calentar el servicio antes de presentar; tener un plan B local. | El servicio tarda en despertar; la base alcanza el límite de conexiones; la demo depende de la red. |
| 10 | **Tiempo y crecimiento del alcance.** | Alta | Alto | Priorizar RF de prioridad Alta; recortar los de prioridad Baja; no agregar notificaciones, QR, app móvil ni reportería avanzada; demo semanal; definir “terminado”. | Pasan semanas sin flujo completo; las tareas no se pueden trazar a un RF, RN o RNF; se discuten funciones fuera de alcance. |

**Riesgo transversal.** El riesgo 4 es el más delicado porque combina seguridad y experiencia: un token mal almacenado puede exponerse, y una CSP mal configurada puede bloquear la aplicación. La mitigación es probar el flujo de autenticación en el navegador real desde el primer módulo, no al final. El riesgo 7 es el más alineado con la arquitectura: Express no impone los límites, y si el equipo los pierde, el resultado se parece a la Alternativa B que la arquitectura rechazó. La revisión de imports y una prueba que detecte accesos directos entre módulos son baratas comparadas con el costo de reestructurar al final.

---

## 16. Qué NO se decide aquí y pendientes

### 16.1 Qué NO se decide en este documento

- **Modelo de datos detallado:** tablas, columnas, tipos exactos, identificadores, índices, nombres físicos y relaciones. Corresponde al Sprint 5.
- **Catálogo de endpoints:** rutas, métodos, DTO de request/response, paginación, filtros y versionado de API. Corresponde al Sprint 5.
- **Diseño de pantallas:** wireframes, navegación exacta, textos finales, componentes visuales y accesibilidad detallada.
- **Plan de tareas, estimaciones y asignación:** IDs, dependencias, criterios de terminación y calendario. Corresponde al Sprint 5.
- **Versiones exactas de dependencias:** se eligen al instalar, se registran en el archivo de bloqueo y se verifican contra Node 24.
- **Proveedor de hosting, dominio, TLS, CI/CD y monitoreo:** se deciden si se publica; la demo local es la vía principal.
- **Política detallada de contraseñas, alta de usuarios y recuperación de cuenta:** RF-03 es de prioridad Baja; se define antes de implementar auth.
- **Herramienta concreta de respaldo y retención:** se elige al documentar el procedimiento; la arquitectura solo exige respaldo diario y restauración probada.
- **Detalle de las tablas de usuarios, actividad y parámetros:** se define con el modelo de datos del Sprint 5.
- **Tipo de identificadores y uso de enums frente a texto con restricción:** se decide en el modelo; la base y el ORM soportan ambas opciones.
- **Endurecimiento de producción:** WAF, balanceo, réplicas, alta disponibilidad y monitoreo avanzado quedan fuera de la v1.

### 16.2 Pendientes (máximo 5)

| # | Pendiente | Por qué importa | Cuándo |
|---|---|---|---|
| 1 | Cerrar el modelo de datos y la migración inicial. | Es la base de todos los módulos y de las pruebas de integración. | Sprint 5. |
| 2 | Definir el catálogo de endpoints y el contrato de errores. | Frontend y backend deben hablar el mismo contrato; los códigos 401/403/404/409/422 deben ser estables. | Sprint 5. |
| 3 | Diseñar las pantallas mínimas y las guardas por rol. | Sin pantallas no se puede demostrar el flujo; las guardas deben reflejar la matriz. | Sprint 5. |
| 4 | Convertir las reglas RN-01…RN-21 en una matriz de pruebas y tareas. | RNF-08 exige al menos una prueba identificable por regla; el plan debe reflejarlo. | Sprint 5. |
| 5 | Verificar la instalación de PostgreSQL en el equipo real y decidir la vía local, Docker o alojada. | Es un prerrequisito del Sprint 6; si falla, bloquea todo el backend. | Sprint 5 para planificar y probar; Sprint 6 para ejecutar. |

### 16.3 Inconsistencias detectadas en los documentos existentes

| # | Hallazgo | Evidencia | Efecto | Corrección propuesta |
|---|---|---|---|---|
| 1 | **La propuesta inicial del subagente recomendó sesiones y refutó JWT, en contra de D-06 ya aceptada y del enunciado del Sprint 4.** | `DECISIONES.md` D-06; `PLAN_PROYECTO.md` §6.4; `PROPUESTA_STACK.md` §8. | Cambiar el mecanismo obligaba a reescribir D-06, la arquitectura, el plan y las pruebas sin una ganancia funcional; ignorar la comparación habría ocultado una desventaja real. | Se mantiene JWT, se documenta la comparación en §8.2 y se añaden las mitigaciones de §8.3 y §8.4. |
| 2 | **El prompt del Sprint 4 mezcla ORM de Node con Spring Data JPA.** | `PLAN_PROYECTO.md` §6.4: “ORM (Prisma o Spring Data JPA)” junto a “Node.js con Express o NestJS, o Spring Boot”. | La comparación de ORM no es coherente: Spring Data JPA solo aplica a Spring Boot; Prisma/Sequelize/SQL directo aplican a Node. | Separar las opciones por backend: para Node, Prisma/Sequelize/SQL directo; para Spring Boot, Spring Data JPA. |
| 3 | **El Sprint 8 del plan habla de RN-01…RN-10 y de permisos solo 401/403.** | `PLAN_PROYECTO.md` §5.10. | Quedan fuera RN-11…RN-21 y los códigos 404/409/422, que son parte de la matriz y de D-11. | Actualizar la cobertura a RN-01…RN-21 y a 401/403/404/409/422. |
| 4 | **Las pantallas mínimas del plan no incluyen historial ni parámetros.** | `PLAN_PROYECTO.md` §5.9: login, catálogo, solicitud, bandeja, panel del encargado, panel del administrador. | RF-19 (historial) es de prioridad Alta y RN-13/RNF-08 exigen gestionar parámetros; el panel de administrador puede incluirlos, pero no está explícito. | Añadir la vista de historial por alcance y la pantalla de parámetros al panel del administrador. |
| 5 | **La trazabilidad de RF-10 cita RN-21.** | `matriz_actores.md` §9, fila RF-10: “RN-02; RN-07; RN-21; G-02”. | RN-21 es la anulación de una solicitud `AUTORIZADA` (RF-21), no la cancelación de una `PENDIENTE` (RF-10). | Quitar RN-21 de RF-10 y mantenerla en RF-21; revisar que RN-02 y G-02 cubran la cancelación. |
| 6 | **La nota de inconsistencias de la arquitectura está desactualizada en D-09.** | `PROPUESTA_ARQUITECTURA.md` §14.3 #1 dice que D-09 sigue como “Propuesta”; `DECISIONES.md` D-09 ya está “Aceptada (2026-12-09)”. | La trazabilidad de una decisión cerrada parece abierta. | Actualizar la nota de la arquitectura o eliminarla; D-09 ya está cerrada. |
| 7 | **La nota de la arquitectura describe D-06 como “solo middleware de roles”.** | `PROPUESTA_ARQUITECTURA.md` §14.3 #9; `DECISIONES.md` D-06 ya habla de dos niveles. | Se subestima la autorización por alcance y se puede implementar solo RBAC. | Actualizar la nota a “rol + alcance” y mantener la política única como condición. |
| 8 | **El entorno verificado no incluye PostgreSQL, Docker ni Java.** | `GUIA_ENTORNO.md` §1 solo verifica Node.js, npm, Git, GitHub CLI, VS Code y el subagente. | El stack asume PostgreSQL y descarta Java; la instalación es un prerrequisito no verificado. | Añadir al checklist del Sprint 6 la verificación de PostgreSQL; no asumir Docker ni Java. |

> Estas inconsistencias no invalidan los documentos anteriores. Son ajustes de coherencia para que el stack, el plan y las pruebas hablen del mismo sistema. Las más importantes son la 1 (JWT frente a sesiones) y la 2 (ORM de Node frente a Spring Data JPA), porque afectan decisiones que se copian a `DECISIONES.md`.

### 16.4 Criterio de aprobación

Esta propuesta se considera aprobada cuando el equipo y el profesor aceptan: (a) el stack de la §13; (b) las decisiones D-02…D-07 y D-12…D-15 de la §14; (c) las condiciones de seguridad de la §8, en particular JWT, la autorización en dos niveles y la validación del usuario activo; y (d) el orden de pendientes de la §16.2, con el modelo de datos y el contrato de API como primer trabajo del Sprint 5. Cualquier cambio posterior a estas decisiones se registra en `DECISIONES.md` antes de implementarse, no se introduce de forma implícita en el código.

---

## 17. Registro de revisión del equipo

Revisión realizada el **2026-12-09**. Se verificó la propuesta de stack y se aprobó para pasar al Sprint 5.

| # | Verificación | Resultado |
|---|---|---|
| 1 | Suma de pesos y totales ponderados en todas las matrices | 100 % y totales verificados (Express 4,00; PostgreSQL 4,55; Prisma 4,25; React 4,10; Sesiones 4,55; TypeScript 4,25; Zod 4,50; Local + Docker BD 4,75) |
| 2 | Coherencia con la arquitectura D-01 | Se mantiene un solo despliegue, una sola base relacional, límites por módulo y transacciones locales |
| 3 | Seguridad y refutación de JWT en D-06 | Se acepta la sesión con cookie `HttpOnly` + almacén PostgreSQL + CSRF para cumplir RNF-03 y RN-14 |
| 4 | Realismo del entorno en Windows | Se confirma que PostgreSQL nativo no está instalado aún (`C:\Program Files\PostgreSQL` ausente); se detectó `docker.exe` en el equipo, por lo que queda como prerrequisito verificable al inicio del Sprint 6 |
| 5 | Inconsistencias detectadas en documentos previos (§16.3) | Los 8 hallazgos se corrigen en `DECISIONES.md`, `PLAN_PROYECTO.md`, `matriz_actores.md` y notas de revisión al cerrar el Sprint 4 |

**Conclusión:** se aprueba el stack propuesto (Node.js + Express + TypeScript, PostgreSQL, Prisma, React + Vite + TypeScript, Zod, JWT con versión por usuario, `argon2id`, Vitest + Supertest + React Testing Library + Playwright, ejecución local con Docker Compose opcional para la BD). Las decisiones D-02…D-07 y D-12…D-15 quedan registradas como **Aceptada** en `docs/DECISIONES.md`.



---

## 17. Registro de revisión del equipo

Revisión realizada el **2026-12-09** sobre la propuesta del subagente.

| # | Observación | Corrección aplicada |
|---|---|---|
| 1 | La propuesta recomendaba sesiones con cookie y refutaba JWT, en contra de D-06 ya aceptada y del enunciado del Sprint 4. | Se mantiene JWT, se documenta la comparación honesta y se añaden las mitigaciones de revocación, inactividad y usuario activo. |
| 2 | La comparación de sesiones frente a JWT era técnicamente correcta, pero no distinguía requisito académico de decisión técnica. | Se separa la comparación (§8.2) de la decisión del equipo (§8.3) y se declara la desventaja aceptada. |
| 3 | Faltaba precisar cómo se cumple RNF-03 (8 h y 30 min) con JWT. | Se añaden `token_version`, `ultima_actividad` y la regla de expiración absoluta de 8 h. |
| 4 | El diseño original hablaba de cookies, CSRF y tabla de sesiones en varias secciones. | Se actualizaron integración, variables de entorno, pruebas, riesgos y tabla final. |
| 5 | El ORM se comparaba con Spring Data JPA aunque el backend elegido es Node. | Se separan las opciones por backend y Spring Data JPA queda solo como referencia de Spring Boot. |
| 6 | El Sprint 8 del plan no cubría RN-11…RN-21 ni los códigos 404/409/422. | Se registra como inconsistencia para corregir en el plan. |
| 7 | No había evidencia de PostgreSQL instalado. | Se declara prerrequisito del Sprint 6 y se documentan las alternativas. |

**Conclusión:** se aprueba el stack de §13 y las decisiones D-02…D-07 y D-12…D-15, con JWT como mecanismo de autenticación.