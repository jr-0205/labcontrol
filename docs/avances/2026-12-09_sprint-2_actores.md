# Avance — Sprint 2 · Matriz de actores y permisos

| Campo | Contenido |
|---|---|
| Fecha | 2026-12-09 |
| Duración | — |
| Integrantes | — |
| Sprint | 2 — Actores y permisos |
| Tarea(s) | Matriz de actores, permisos y cierre de gobernanza |
| Estado al cerrar | Hecho — pendiente de aprobación del equipo/profesor |

## 1. Objetivo de la sesión

Cerrar quién puede hacer qué en LabControl, con qué alcance de datos y qué respuesta recibe
cada intento indebido, resolviendo los conflictos de permisos antes de diseñar la arquitectura.

## 2. Qué se hizo

- Se encargó la matriz a un subagente de OpenCode con las 13 decisiones ya tomadas por el equipo.
- Se generó `docs/matriz_actores.md` con 11 secciones: actores, responsabilidades,
  gobernanza, 28 operaciones × 4 roles, matriz actor × módulo, visibilidad, conflictos,
  trazabilidad y reglas nuevas.
- Se revisó el documento y se detectaron inconsistencias en los documentos anteriores.
- Se cerraron formalmente las decisiones G-01 a G-11 y D-09 en `DECISIONES.md`.
- Se incorporaron RN-17 a RN-21 al análisis y se actualizó el plan maestro.
- Se corrigieron las contradicciones de G-02, RN-03 y RN-10 detectadas por el subagente.

## 3. Archivos creados o modificados

| Archivo | Tipo de cambio |
|---|---|
| `docs/matriz_actores.md` | Creado y revisado (v1.1) |
| `docs/DECISIONES.md` | Actualizado — G-01…G-11 aceptadas, D-10 y D-11 añadidas |
| `docs/ANALISIS_PROBLEMA.md` | Actualizado — RF-21, RN-17…RN-21, roles cerrados, diagrama |
| `docs/PLAN_PROYECTO.md` | Actualizado — gobernanza, RN-03, RN-10, alcance |
| `docs/interacciones_ia.md` | Actualizado — entrada IC-002 |
| `docs/BITACORA.md` | Actualizado — avance del Sprint 2 |

## 4. Prompt enviado al subagente (resumen fiel)

```text
Actúa como analista de sistemas y diseñador de permisos. Sprint 2 de LabControl.
Produce la matriz de actores, responsabilidades y permisos. No escribas código, no propongas
stack, no diseñes arquitectura ni base de datos.

Contexto: leer ANALISIS_PROBLEMA.md, PLAN_PROYECTO.md y DECISIONES.md. Cuatro actores
(alumno, docente, encargado, administrador) y el flujo solicitud → autorización → entrega →
devolución.

Decisiones ya tomadas (documentarlas como cerradas, no cambiarlas):
G-01 solo el docente del grupo autoriza; el admin reasigna, no autoriza.
G-02 solo docente o admin anulan una AUTORIZADA, antes de la entrega y con motivo.
G-03 baja administrativa solo del admin; la baja por revisión la hace encargado o admin.
G-04 el encargado marca daño al recibir; alumno y docente solo reportan incidencia.
G-05 vencimiento a las 48 h hábiles configurables.
G-06 sin auditor separado; el admin audita.
G-07 el encargado o el admin liberan un equipo EN_REVISION, con observación.
Q-03 devolución total por solicitud en la v1.
Q-04 atraso visible y registrado, sin bloqueo.
Q-05 cualquier autenticado reporta incidencia; el encargado valida.
Q-07 lunes a viernes, sin feriados (D-09).
Q-08 máximo 2 solicitudes activas por alumno → RN-17.
Roles excluyentes: un rol por usuario.

Entregable: docs/matriz_actores.md con actores, responsabilidades, decisiones cerradas,
matriz de 25+ operaciones por rol, matriz actor × módulo, visibilidad own/grupo/global,
401/403/404, al menos 6 conflictos resueltos, trazabilidad RF-01…RF-20 y pendientes.

Reglas: no inventar alcance; no contradecir RN-01…RN-16; cada permiso debe ser verificable
(401/403/200); solo crear docs/matriz_actores.md.
```

## 5. Evaluación de la respuesta

| Aspecto | Valoración | Comentario |
|---|---|---|
| ¿Responde al pedido? | Sí | 28 operaciones, 11 conflictos, trazabilidad completa |
| ¿Inventa alcance? | No | Se limitó a decisiones y reglas existentes |
| ¿Detecta contradicciones? | Sí | Encontró 9 inconsistencias entre documentos |
| ¿Es verificable? | Sí | Códigos 401/403/404/409 por operación |
| ¿Mantiene separación de funciones? | Sí | Docente no entrega, admin no autoriza, encargado no da de baja directa |

## 6. Correcciones aplicadas por el equipo

| # | Problema | Corrección |
|---|---|---|
| 1 | Faltaban activar usuario, gestionar grupos y reasignar solicitud | Operaciones 26-28 añadidas |
| 2 | Trazabilidad con autorreferencias (RF-02 → RF-02) | Reemplazadas por RN/RNF/G |
| 3 | RN-14 citaba G-05 como origen | Corregido a RNF-03 y D-11 |
| 4 | Se exigía auditar todo intento denegado | Reducido a log del servidor |
| 5 | RN-18…RN-21 sin incorporar al análisis | Añadidas a §9 y al diagrama |
| 6 | G-02 decía "docente/encargado" en el plan | Corregido a docente/admin |
| 7 | RN-03 permitía "admin con permiso" | Aclarado: el admin solo reasigna |
| 8 | RN-10 figuraba como "opcional v1" | Marcado como obligatorio |
| 9 | Q-01…Q-08 seguían abiertas | Cerradas y mapeadas a G-01…G-11 |

## 7. Evidencias

- Documento: `docs/matriz_actores.md` v1.1
- Interacción: `docs/interacciones_ia.md` IC-002
- Decisiones: `docs/DECISIONES.md` (G-01…G-11, D-10, D-11)
- Commit: `8bd752a`

## 8. Pendientes

- [ ] Aprobación explícita de la matriz por el equipo (y el profesor).
- [ ] Cerrar el supuesto P-01 (¿la reasignación reinicia el plazo?) antes de implementar RN-10.
- [ ] Validar la matriz contra el modelo de datos en el Sprint 3.

## 9. Próximo paso

Sprint 3: comparar monolito modular, cliente-servidor por capas y microservicios, y justificar
la arquitectura elegida para 1-2 estudiantes en 12 semanas.
