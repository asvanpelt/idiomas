# Vocab — Estudio de idiomas con tarjetas interactivas

Herramienta estática de estudio de vocabulario para hispanohablantes. HTML + CSS + JS vanilla, sin dependencias ni backend.

## Idiomas

| Idioma | Paso 1 (vocabulario) | Paso 2 (gramática) | HTML interactivo |
|---|---|---|---|
| Francés | `content/mpruhhvs-frances.md` | `content/mpruhort-frances_paso2.md` | `frances.html` |
| Inglés | `content/mpruhhvt-ingles.md` | `content/mpruhort-ingles_paso2.md` | `ingles.html` |
| Japonés | `content/mpruhhvt-japones.md` | `content/mpruhort-japones_paso2.md` | `japones.html` |
| Portugués | `content/mpruhhvt-portugues.md` | — | `portugues.html` |

## Cómo usar

Abrir `index.html` en el navegador. Cada idioma tiene ~200-300 palabras con ejemplos, organizadas en bloques (verbos, adverbios, conectores, adjetivos) con progreso persistente en `localStorage`.

## Método

El método es una recomendación de **Jorge Roche**, apoyado en ideas que solemos escuchar sobre aprender idiomas como niños: primero las palabras más frecuentes con contexto, después la gramática. La ejecución y adaptación del método la estoy haciendo yo.

## Créditos de generación

| Contenido | Herramienta |
|---|---|
| MD de francés, inglés y japonés (paso 1 y 2) | Claude Opus 3.7 |
| HTML interactivos (francés, inglés, japonés) | Qwen 3.7 Max con Open Design |
| MD y HTML de portugués | Qwen 3.7 Max con Open Design |
| Retoques, planes y ajustes | Qwen 3.7 Max con OpenCode Go |

## Autor

Jorge Verón — [lab.ereerea.com](https://lab.ereerea.com)

## Licencia

- **Código** (HTML, CSS, JS): [MIT License](LICENSE)
- **Contenido educativo** (Markdown en `content/`, guías): [CC-BY-SA 4.0](LICENSE-CONTENT.md)

## Estructura

```
├── index.html          # Landing / selector de idioma
├── frances.html        # App interactiva francés
├── ingles.html         # App interactiva inglés
├── japones.html        # App interactiva japonés
├── portugues.html      # App interactiva portugués
├── study.css           # Estilos compartidos (light/dark/eink)
├── study.js            # Lógica compartida
├── content/            # Markdown fuente (vocabulario y gramática)
├── GUIA.md             # Guía de uso
├── PLAN.md             # Plan: botón de pronunciación (Web Speech API)
├── PLAN-A11Y.md        # Plan: modo audio-first / accesible
├── LICENSE             # MIT License (código)
└── LICENSE-CONTENT.md  # CC-BY-SA 4.0 (contenido educativo)
```
