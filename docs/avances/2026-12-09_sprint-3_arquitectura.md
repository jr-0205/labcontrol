# Avance — Sprint 3 · Propuesta de arquitectura

| Campo | Contenido |
|---|---|
| Fecha | 2026-12-09 |
| Duración | — |
| Integrantes | — |
| Sprint | 3 — Arquitectura |
| Tarea(s) | Comparación de alternativas y decisión de arquitectura |
| Estado al cerrar | Hecho — alternativa A aprobada por el equipo |

## 1. Objetivo de la sesión

Comparar monolito modular, cliente-servidor por capas y microservicios, y justificar la
arquitectura para un equipo de 1-2 estudiantes en 12 semanas, sin decidir todavía el stack.

## 2. Qué se hizo

- Se encargó la propuesta a un subagente de OpenCode con los drivers del análisis y la matriz.
- Se generó `docs/PROPUESTA_ARQUITECTURA.md` con 14 secciones y 8 diagramas Mermaid.
- Se verificaron los pesos (100 %) y las puntuaciones: A 4,20 · B 3,80 · C 1,60.
- Se revisaron las contra-preguntas de microservicios y se confirmó su rechazo argumentado.
- Se detectaron y corrigieron 9 inconsistencias en los documentos previos.
- Se actualizó D-01 a "Aceptada" y se amplió D-06 a autorización en dos niveles.

## 3. Archivos creados o modificados

| Archivo | Tipo de cambio |
|---|---|
| `docs/PROPUESTA_ARQUITECTURA.md` | Creado y revisado (v1.1) |
| `docs/DECISIONES.md` | Actualizado — D-01, D-06 y D-09 |
| `docs/PLAN_PROYECTO.md` | Actualizado — estado, D-01, RN-09 y modelo preliminar |
| `docs/ANALISIS_PROBLEMA.md` | Actualizado — §13, Q-02, Q-04 y revisión de RNF |
| `docs/matriz_actores.md` | Actualizado — excepción de G-01 aclarada |
| `docs/BITACORA.md` | Actualizado — avance y conteos |
| `docs/interacciones_ia.md` | Actualizado — entrada IC-003 |

## 4. Prompt enviado al subagente (resumen fiel)

```text
Actúa como arquitecto de software. Sprint 3 de LabControl: propuesta de arquitectura.
No escribas código ni elijas stack (Sprint 4).

Contexto: leer ANALISIS_PROBLEMA.md, matriz_actores.md, PLAN_PROYECTO.md y DECISIONES.md.
Drivers: transacciones atómicas en entrega/devolución (RN-05, RN-16), historial inmutable
en la misma transacción (RN-07, RN-15), autorización por rol y por propiedad/grupo (RNF-01),
parámetros configurables, un solo despliegue, 1-2 estudiantes y 12 semanas.

Compara tres alternativas: (A) monolito modular, (B) cliente-servidor por capas,
(C) microservicios. Para cada una: funcionamiento, componentes, comunicación, ventajas,
desventajas, complejidad, crecimiento e infraestructura, con diagrama Mermaid.

Obligatorio para C: ¿qué servicios harían falta de verdad?, ¿qué datos administra cada uno?,
¿cómo se comunican?, ¿qué pasa si uno falla?, ¿hace falta API Gateway?, ¿vale la pena?

Incluye criterios con pesos que sumen 100 %, matriz de puntuación, decisión recomendada y
"por qué acepto / por qué rechazo" cada opción. Detalla la opción elegida: capas, módulos,
flujo de una petición, secuencia de entrega, transacciones, autorización en dos niveles,
errores 401/403/404/409, parámetros, pruebas, despliegue y riesgos.

Reglas: sin código, sin tecnologías concretas, sin Kubernetes, sin recomendar microservicios;
diagramas Mermaid válidos; solo crear docs/PROPUESTA_ARQUITECTURA.md.
```

## 5. Evaluación de la respuesta

| Aspecto | Valoración | Comentario |
|---|---|---|
| ¿Responde al pedido? | Sí | 3 alternativas, comparación ponderada y arquitectura detallada |
| ¿Es coherente la puntuación? | Sí | Pesos suman 100 % y totales verificados |
| ¿Contra-argumenta microservicios? | Sí | Seis contra-preguntas respondidas con criterio |
| ¿Es realista para el equipo? | Sí | Un despliegue, una base, sin infraestructura distribuida |
| ¿Detecta inconsistencias? | Sí | 9 hallazgos entre análisis, plan, matriz y decisiones |

## 6. Correcciones aplicadas

| # | Hallazgo | Corrección |
|---|---|---|
| 1 | D-09 seguía como "Propuesta" | Marcada como aceptada |
| 2 | "Restauración en 30 min" confundía servicio y datos | Servicio 30 min; respaldo completo 2 h |
| 3 | D-01 decía "monolito modular por capas" | "Monolito modular por dominio, con capas internas" |
| 4 | RN-09 aparecía como parámetro configurable | Aclarado: es invariante; parametrizables RN-08, RN-10 y RN-17 |
| 5 | Bitácora con 20 RF y 16 RN | Corregido a 21 RF y 21 RN |
| 6 | Q-04 citaba RN-08; Q-02 no citaba RN-21 | Corregidas las referencias |
| 7 | Modelo sin parámetros ni movimiento anterior; `Usuario.grupo_id` | Añadidos `Parametro`, `Matricula` y `movimiento_anterior_id` |
| 8 | G-01 dejaba una excepción para el administrador | Aclarado que usa su cuenta docente (roles excluyentes) |
| 9 | D-06 solo cubría middleware de roles | Ampliada a rol + alcance own/grupo/global |

## 7. Decisión

**Alternativa A — monolito modular por dominio, con capas internas.**

- A: 4,20 · B: 3,80 · C: 1,60 (escala 1-5, ponderada).
- Razones: transacciones locales para el flujo, historial atómico, autorización centralizada,
  operación simple y flujo central alcanzable en 12 semanas.
- Microservicios se rechaza por costo de coordinación, consistencia distribuida y operación
  múltiple sin necesidad de escala.

## 8. Evidencias

- Documento: `docs/PROPUESTA_ARQUITECTURA.md` v1.1
- Decisión: `docs/DECISIONES.md` D-01
- Interacción: `docs/interacciones_ia.md` IC-003
- Commit: pendiente

## 9. Pendientes

- [ ] Validación del profesor sobre la arquitectura.
- [ ] Confirmar en el Sprint 4 el supuesto de un solo despliegue y una base relacional.
- [ ] Trasladar los límites de módulos al plan de tareas (Sprint 5).

## 10. Próximo paso

Sprint 4: evaluar backend, base de datos, ORM, frontend, seguridad e infraestructura, y
cerrar el stack con justificación para el equipo.
