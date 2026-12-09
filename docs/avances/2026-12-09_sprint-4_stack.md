# Avance — Sprint 4 · Stack tecnológico

| Campo | Contenido |
|---|---|
| Fecha | 2026-12-09 |
| Duración | — |
| Integrantes | — |
| Sprint | 4 — Stack tecnológico |
| Tarea(s) | Evaluación ponderada del stack, revisión y cierre de decisiones |
| Estado al cerrar | Hecho — stack aprobado por el equipo |

## 1. Objetivo de la sesión

Revisar, validar y aprobar la propuesta de stack tecnológico para LabControl alineada con la arquitectura D-01 (monolito modular por dominio, con capas internas), cerrar las decisiones `D-02`…`D-07` y `D-12`…`D-15`, y corregir las inconsistencias detectadas en documentos previos antes de pasar al Sprint 5.

## 2. Qué se hizo

- Se revisó `docs/PROPUESTA_STACK.md` y se verificó la suma de pesos (100 %) y todos los totales ponderados.
- Se aprobó el stack propuesto y se agregó la sección §17 (Registro de revisión del equipo), pasando el documento a versión 1.1 (`Aprobada`).
- Se verificó en el equipo real que PostgreSQL nativo aún no está instalado (`psql` ausente y `C:\Program Files\PostgreSQL` no existe) y que `docker.exe` (`29.8.0`) sí está disponible como CLI opcional.
- Se cerraron `D-02`…`D-07` y se incorporaron `D-12`…`D-15` en `docs/DECISIONES.md`, formalizando el cambio de JWT a sesiones con cookie `HttpOnly` + almacén PostgreSQL + token CSRF en `D-06`.
- Se resolvieron los 8 hallazgos de `PROPUESTA_STACK.md` §16.3 en `PLAN_PROYECTO.md`, `matriz_actores.md`, `PROPUESTA_ARQUITECTURA.md` y `GUIA_ENTORNO.md`.
- Se actualizaron `docs/BITACORA.md`, `docs/interacciones_ia.md` (`IC-004`) y `README.md`.

## 3. Archivos creados o modificados

| Archivo | Tipo de cambio |
|---|---|
| `docs/PROPUESTA_STACK.md` | Aprobado (v1.1) — estado y §17 Registro de revisión |
| `docs/DECISIONES.md` | Actualizado — D-02…D-07 aceptadas y D-12…D-15 añadidas |
| `docs/PLAN_PROYECTO.md` | Actualizado (v0.3) — estado, tabla de decisiones, `Sesion`, T-03, Sprint 7/8 y prompt 6.4 |
| `docs/matriz_actores.md` | Actualizado — eliminada referencia errónea a RN-21 en RF-10 |
| `docs/PROPUESTA_ARQUITECTURA.md` | Actualizado — notas de §14.3 #1 y #9 marcadas como resueltas |
| `docs/GUIA_ENTORNO.md` | Actualizado — estado real de PostgreSQL (pendiente) y Docker CLI (presente) |
| `docs/BITACORA.md` | Actualizado — Sprint 4 marcado como Hecho |
| `docs/interacciones_ia.md` | Actualizado — entrada IC-004 |
| `README.md` | Actualizado — estado a Sprints 0–4 completados |
| `docs/avances/2026-12-09_sprint-4_stack.md` | Creado |

## 4. Decisiones tomadas

| Decisión | Motivo | Registrada en |
|---|---|---|
| Node.js + Express + TypeScript | Menor fricción para flujo central y unidad de lenguaje con frontend (4,00 vs NestJS 3,80) | `DECISIONES.md` D-02 |
| PostgreSQL | Transacciones ACID e integridad (`UNIQUE`, `CHECK`, índices parciales para RN-09 y RN-16) | `DECISIONES.md` D-03 |
| Prisma | Migraciones versionadas, tipado con TS y transacciones interactivas (4,25) | `DECISIONES.md` D-04 |
| React + Vite + TypeScript | Ecosistema, React Router con guardas, React Hook Form + Zod (4,10) | `DECISIONES.md` D-05 |
| Sesiones con cookie `HttpOnly` + CSRF | Cumple RNF-03 (inactividad/absoluta) y RN-14 (desactivación inmediata) mejor que JWT (4,55 vs 3,40) | `DECISIONES.md` D-06 |
| Local + Docker Compose opcional para BD | Menor fricción en Windows 11; Kubernetes rechazado (4,75 vs 1,80) | `DECISIONES.md` D-07 |
| TypeScript estricto | Contratos visibles entre backend, Prisma, Zod y frontend (4,25 vs JS 4,20) | `DECISIONES.md` D-12 |
| Zod | Validación de transporte/env con inferencia de tipos compartidos en `shared/contracts` (4,50) | `DECISIONES.md` D-13 |
| Vitest + Supertest + RTL + Playwright | Un ejecutor para backend/frontend, cookies en Supertest y E2E del flujo crítico | `DECISIONES.md` D-14 |
| `argon2id` (respaldo `bcrypt` 12) | Seguridad moderna con respaldo documentado si falla compilación nativa en Windows | `DECISIONES.md` D-15 |

## 5. Evidencias

- Propuesta de stack: `docs/PROPUESTA_STACK.md` v1.1
- Decisiones: `docs/DECISIONES.md` D-02…D-07, D-12…D-15
- Interacción IA: `docs/interacciones_ia.md` IC-004
- Verificación de entorno en Windows: `Get-Command psql, docker, java` y `Test-Path "C:\Program Files\PostgreSQL"`

## 6. Pendientes

- [ ] Validación del profesor sobre el stack y el cambio de JWT a sesiones con cookie `HttpOnly`.
- [ ] Instalar y verificar PostgreSQL nativo (o validar Docker Desktop) como prerrequisito antes del código en Sprint 6.

## 7. Próximo paso

Sprint 5: elaborar `docs/PLAN_DESARROLLO.md` con el modelo de datos detallado, el catálogo de endpoints, el diseño funcional de pantallas, la matriz de pruebas `RN-01`…`RN-21` y las tareas pequeñas y verificables (`T-01` en adelante).
