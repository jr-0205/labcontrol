# Avance — Sprint 0 · Preparación del entorno

| Campo | Contenido |
|---|---|
| Fecha | 2026-12-09 |
| Duración | — |
| Integrantes | — |
| Sprint | 0 — Preparación |
| Tarea(s) | Repositorio, documentación base, entorno y Cline |
| Estado al cerrar | Hecho (Cline descartado posteriormente; ver nota) |

## 1. Objetivo de la sesión

Dejar listos el repositorio, la carpeta `docs/` y las herramientas para iniciar la fase de
documentación (Sprints 1–5) sin escribir código de la aplicación.

## 2. Qué se hizo

- Se inicializó el repositorio Git local en la rama `main`.
- Se creó el repositorio público en GitHub y se subió el commit inicial.
- Se definió la estructura documental: plan maestro, bitácora, decisiones, interacciones y plantillas.
- Se verificaron las versiones de Node.js, npm, Git, GitHub CLI y VS Code.
- Se instaló la extensión Cline en VS Code (v4.1.28); más tarde el equipo decidió no usarla.

> **Actualización (2026-12-09):** el equipo decidió abandonar Cline. El asistente de trabajo
> pasó a ser un subagente de OpenCode y los pendientes de configuración de Cline quedaron
> cancelados. El registro de interacciones vive en `docs/interacciones_ia.md`.
- Se comprobó que `.env` está ignorado y que no hay credenciales versionadas.

## 3. Archivos creados o modificados

| Archivo | Tipo de cambio |
|---|---|
| `README.md` | Creado — presentación inicial del proyecto |
| `.gitignore` | Creado — excluye `.env`, dependencias, builds y logs |
| `docs/PLAN_PROYECTO.md` | Creado — plan maestro (sprints, reglas RN-01…RN-10, prompts) |
| `docs/BITACORA.md` | Creado — índice de avances e informes |
| `docs/DECISIONES.md` | Creado — registro de decisiones D-01…D-08 y G-01…G-06 |
| `docs/interacciones_cline.md` | Creado — registro de prompts y respuestas |
| `docs/avances/_PLANTILLA_AVANCE.md` | Creado — plantilla de bitácora fina |
| `docs/informes/_PLANTILLA_INFORME.md` | Creado — plantilla de informes de tarea |
| `docs/GUIA_ENTORNO.md` | Creado — entorno verificado y configuración de Cline |

## 4. Decisiones tomadas

| Decisión | Motivo | Registrada en |
|---|---|---|
| Repositorio público `jr-0205/labcontrol` | Facilita la revisión y entrega del profesor | `docs/GUIA_ENTORNO.md` |
| Monorepo con `docs/`, `backend/` y `frontend/` | Un solo historial de commits como evidencia | `docs/PLAN_PROYECTO.md` §7.1 |
| Registrar cada sesión de Cline el mismo día | Evitar reconstruir la evidencia al final | `docs/PLAN_PROYECTO.md` §7.3 |

## 5. Evidencias

- Repositorio: <https://github.com/jr-0205/labcontrol> (público, rama `main`)
- Commit inicial: `ca4fe25 — docs: plan del proyecto y estructura documental inicial`
- Versiones del entorno: ver `docs/GUIA_ENTORNO.md` §1
- Verificación de `.env`: `git check-ignore -v .env` → `.gitignore:8:.env`

## 6. Problemas encontrados

| Problema | Impacto | ¿Resuelto? | Cómo |
|---|---|---|---|
| Cline no estaba instalado en VS Code | Sin herramienta para los Sprints 1–5 | Sí | Instalada la extensión `saoudrizwan.claude-dev` v4.1.28 |
| Cline aún no tiene modelo configurado | No se pueden lanzar los prompts | No | Pendiente: configurar proveedor/modelo (ver guía) |

## 7. Pendientes

- [x] ~~Configurar el modelo de Cline~~ — cancelado: se trabaja con subagentes de OpenCode.
- [x] Registrar la primera interacción en `docs/interacciones_ia.md` (IC-001, Sprint 1).
- [ ] Ajustar el plan si cambian integrantes, semanas o stack (sección 2 del plan).

## 8. Próximo paso

Lanzar el **prompt del Sprint 1** (análisis del problema) con el subagente de OpenCode,
guardando la respuesta en `docs/ANALISIS_PROBLEMA.md` y la conversación en
`docs/interacciones_ia.md`.
