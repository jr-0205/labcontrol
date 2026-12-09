# Entorno de desarrollo — LabControl

Registro de las herramientas verificadas para el Sprint 0 y de la configuración de Cline.
Este documento es evidencia de que el entorno quedó listo antes de empezar a documentar.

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
| Cline | 4.1.28 | ✅ Instalado · ⏳ falta configurar modelo | Extensión `saoudrizwan.claude-dev` |

### Comprobaciones

```powershell
node --version      # v24.19.0
npm --version       # 11.17.0
git --version       # 2.55.0.windows.3
gh --version        # 2.100.0
code --version      # 1.149.1
code --list-extensions | Select-String "saoudrizwan.claude-dev"
```

---

## 2. Configuración de Cline (pendiente de completar por el equipo)

Cline ya está instalado, pero **no está configurado con un modelo**. Pasos:

1. Abrir VS Code en la carpeta del proyecto: `code C:\Users\CARLOS_JR\Desktop\PROYECTO`.
2. Abrir el panel de Cline (icono en la barra lateral o `Ctrl+Shift+P` → `Cline: Open`).
3. Configurar el proveedor de modelo:
   - **Recomendado:** un modelo remoto (API key propia u OpenRouter) para las tareas grandes
     (análisis, arquitectura, generación de módulos).
   - **Ollama local:** solo para consultas simples, por la RAM limitada del equipo.
4. Verificar que Cline puede leer el proyecto: pedirle *"lista los archivos de la carpeta docs/"*.
5. Desactivar la auto-aprobación de escritura/ejecución: queremos revisar cada cambio y
   conservar la conversación como evidencia.
6. Hacer una prueba controlada: pedirle que **no** genere código todavía y que explique qué
   archivos ve.

> **Riesgo:** si el modelo local se queda corto de contexto, Cline perderá el hilo.
> En ese caso, abrir una tarea nueva y adjuntar los `.md` de `docs/` como referencia.

### Cómo exportar las conversaciones

| Método | Cuándo usarlo |
|---|---|
| Botón de exportar del historial de Cline | Al cerrar una sesión importante |
| Copiar prompt y respuesta a `docs/interacciones_cline.md` | Siempre (obligatorio) |
| Guardar el `.md` exportado en `docs/evidencias/cline/` | Como respaldo adicional |

**Convención de nombres:** `IC-001_sprint-1_analisis.md`, `IC-002_sprint-2_actores.md`, …
El índice vive en `docs/interacciones_cline.md`.

---

## 3. Verificación de seguridad del repositorio

| Comprobación | Comando | Resultado |
|---|---|---|
| `.env` está ignorado | `git check-ignore -v .env` | ✅ `.gitignore:8:.env` |
| Ningún `.env` versionado | `git ls-files \| Select-String "\.env$"` | ✅ sin resultados |
| Remote configurado | `git remote -v` | ✅ `origin → github.com/jr-0205/labcontrol` |
| Rama principal sincronizada | `git status -sb` | ✅ `main...origin/main` |

> Si en el futuro se necesita una plantilla de variables, se versiona **solo** `.env.example`
> (ya permitido en `.gitignore`) y nunca valores reales.

---

## 4. Checklist de Sprint 0

- [x] Repositorio Git inicializado en `main`
- [x] Repositorio remoto creado: <https://github.com/jr-0205/labcontrol>
- [x] `README.md` inicial
- [x] `.gitignore` con `.env` desde el primer commit
- [x] Carpeta `docs/` con plan, bitácora, decisiones y plantillas
- [x] Primer commit realizado y subido (`ca4fe25`)
- [x] Cline instalado (v4.1.28)
- [ ] Cline configurado con modelo y probado
- [ ] Primera interacción registrada en `docs/interacciones_cline.md`

**Criterio de cierre:** cuando los dos últimos puntos estén marcados, el Sprint 0 queda
cerrado y se puede lanzar el prompt del Sprint 1.
