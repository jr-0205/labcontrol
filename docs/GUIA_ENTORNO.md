# Entorno de trabajo — LabControl

Registro de las herramientas verificadas en el Sprint 0 y del flujo de trabajo con el
asistente de IA. Este documento es evidencia de que el entorno quedó listo antes de empezar
a documentar.

---

## 1. Herramientas verificadas

Verificación realizada el **2026-12-09** en Windows.

| Herramienta | Versión | Estado | Nota |
|---|---|---|---|
| Node.js | v24.19.0 | ✅ OK | Base del backend (stack propuesto) |
| npm | 11.17.0 | ✅ OK | Gestor de paquetes |
| Git | 2.55.0.windows.3 | ✅ OK | Control de versiones |
| GitHub CLI (`gh`) | 2.100.0 | ✅ OK | Autenticado como `jr-0205` |
| VS Code | 1.149.1 | ✅ OK | Editor del proyecto |
| Extensión Cline | 4.1.28 | ⚠️ Instalada, **descartada** | El equipo decidió no usarla |
| Subagente OpenCode | — | ✅ En uso | Genera documentos y código por tarea |
| PostgreSQL (`psql`) | 16.16 | ✅ OK | Instalado nativamente en Windows; bases `labcontrol_dev` y `labcontrol_test` creadas con roles `labcontrol_migrator` y `labcontrol_app` |
| Docker CLI | 29.8.0 | ⚠️ CLI presente, servicio no verificado | Opcional en Sprint 6 solo para levantar PostgreSQL si Docker Desktop está activo |

### Comprobaciones

```powershell
node --version      # v24.19.0
npm --version       # 11.17.0
git --version       # 2.55.0.windows.3
gh --version        # 2.100.0
code --version      # 1.149.1
```

---

## 2. Flujo de trabajo con el asistente de IA

A partir del Sprint 1 el proyecto trabaja con **subagentes de OpenCode**. Cline se instaló
en el Sprint 0, pero el equipo decidió no usarlo; la evidencia de las interacciones se
conserva igual en `docs/interacciones_ia.md`.

**Cómo se encarga una tarea al subagente**

1. Se define el alcance exacto (sprint, tarea, archivo de salida).
2. Se le pasan como contexto los documentos ya aprobados (`PLAN_PROYECTO.md`, reglas RN-xx,
   decisiones cerradas).
3. Se le prohíbe explícitamente salirse del alcance (código, funciones no pedidas).
4. Se revisa la respuesta con ojo crítico antes de aceptarla.
5. Se registra el prompt y la evaluación en `docs/interacciones_ia.md` (entrada `IC-XXX`).
6. Solo entonces se commitea el documento como aprobado.

**Reglas de contexto**

- Una tarea por sesión; no pedir "todo el sistema" de una vez.
- Si el subagente no conoce una decisión, se le entrega el `.md` correspondiente.
- Las correcciones se piden por escrito y se registran; no se acepta la primera respuesta
  sin evaluarla.

---

## 3. Evidencias de las interacciones

| Método | Cuándo usarlo |
|---|---|
| Prompt y evaluación en `docs/interacciones_ia.md` | Siempre (obligatorio) |
| Avance de la sesión en `docs/avances/` | Al cerrar cada sesión |
| Informe de tarea en `docs/informes/` | Al cerrar cada tarea de código |
| Copia del chat exportado en `docs/evidencias/ia/` | Como respaldo adicional |

**Convención de nombres:** `IC-001_sprint-1_analisis.md`, `IC-002_sprint-2_actores.md`, …
El índice vive en `docs/interacciones_ia.md`.

---

## 4. Verificación de seguridad del repositorio

| Comprobación | Comando | Resultado |
|---|---|---|
| `.env` está ignorado | `git check-ignore -v .env` | ✅ `.gitignore:8:.env` |
| Ningún `.env` versionado | `git ls-files \| Select-String "\.env$"` | ✅ sin resultados |
| Remote configurado | `git remote -v` | ✅ `origin → github.com/jr-0205/labcontrol` |
| Rama principal sincronizada | `git status -sb` | ✅ `main...origin/main` |

> Si en el futuro se necesita una plantilla de variables, se versiona **solo** `.env.example`
> (ya permitido en `.gitignore`) y nunca valores reales.

---

## 5. Checklist de Sprint 0

- [x] Repositorio Git inicializado en `main`
- [x] Repositorio remoto creado: <https://github.com/jr-0205/labcontrol>
- [x] `README.md` inicial
- [x] `.gitignore` con `.env` desde el primer commit
- [x] Carpeta `docs/` con plan, bitácora, decisiones y plantillas
- [x] Primer commit realizado y subido (`ca4fe25`)
- [x] Herramientas de desarrollo verificadas
- [x] Asistente de IA definido: subagentes de OpenCode
- [ ] Primera interacción registrada en `docs/interacciones_ia.md` (se cierra en Sprint 1)
