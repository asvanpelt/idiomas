# Guía del Proyecto: Guías de Vocabulario Interactivas

## Descripción

Sistema de estudio de vocabulario palabra por palabra con guías interactivas para 4 idiomas: francés, inglés, japonés y portugués. Diseñado para hispanohablantes que quieren aprender vocabulario de forma estructurada, con progreso persistente y múltiples temas visuales.

## Arquitectura

### Archivos principales

```
proyecto/
├── index.html          # Launcher con acceso a los 4 idiomas + progreso general
├── frances.html        # 288 palabras (200 verbos + 50 adverbios + 50 conectores + 10 adjetivos + gramática)
├── ingles.html         # 292 palabras (200 verbos + 50 adverbios + 50 conectores + 10 adjetivos + gramática + irregulares + phrasal verbs)
├── japones.html        # 265 palabras (197 verbos + 50 adverbios + 50 conectores + gramática con romaji completo)
├── portugues.html      # 305 palabras (195 verbos + 50 adverbios + 50 conectores + 10 adjetivos + gramática)
├── study.css           # Motor de estilos con 3 temas: claro colorido, oscuro, high contrast para e-ink
├── study.js            # Motor compartido: flashcards, búsqueda, filtros, progreso localStorage
└── mpruhhvt-*.md       # Material fuente en Markdown (uno por idioma)
```

### Componentes compartidos

**study.css** — Sistema de diseño con 3 temas conmutables:
- **Claro colorido**: fondo crema suave, acentos vibrantes, tipografía clara
- **Oscuro**: fondo negro/gris oscuro, texto claro, acentos neón
- **E-Ink (high contrast)**: bordes gruesos, tipografía ampliada, sin sombras ni gradientes, optimizado para tablets de tinta electrónica

**study.js** — Motor de estudio con:
- Navegación por bloques colapsables (Gramática, Verbos 1-50, 51-100, 101-150, 151-200, Adverbios, Conectores, Adjetivos)
- Tarjetas expandibles con ejemplos
- Botón "Marcar aprendida" con progreso persistente en localStorage
- Búsqueda en tiempo real
- Filtros: Todas / Pendientes / Aprendidas
- Conmutador de temas

## Estructura de datos

Cada archivo HTML define un objeto `DATA` con la siguiente estructura:

```javascript
const DATA = {
  blocks: [
    {
      id: 'grammar',
      label: 'Gramática',
      title: 'Peculiaridades del [idioma]',
      desc: 'Descripción',
      grammar: [
        { title: 'Tema', content: '<p>HTML con tablas y explicaciones</p>' }
      ]
    },
    {
      id: 'verb1',
      label: 'Verbos 1-50',
      title: 'Verbos esenciales (1-50)',
      desc: 'Descripción',
      words: [
        {
          id: 'v1',
          num: 1,
          word: 'être',
          translation: 'ser/estar',
          examples: ['Je suis fatigué. — Estoy cansado.', ...]
        }
      ]
    },
    // ... más bloques
  ]
};
initStudy('fr', DATA);  // 'fr' = código de idioma para localStorage
```

## Lógica de funcionamiento

### 1. Inicialización

```javascript
initStudy(langCode, DATA)
```

- Lee el progreso guardado en `localStorage` bajo claves `study-{lang}-{blockId}`
- Renderiza la barra de progreso global
- Genera la navegación por bloques
- Renderiza las tarjetas de palabras

### 2. Progreso

- Cada palabra tiene un botón "Marcar aprendida"
- Al marcarla, se agrega el `id` al array de aprendidas en `localStorage`
- La barra de progreso se actualiza en tiempo real
- El index.html lee el progreso de todos los idiomas y muestra el porcentaje general

### 3. Temas

- Los botones de tema (Claro/Oscuro/E-Ink) guardan la preferencia en `localStorage`
- El tema se aplica vía atributo `data-theme` en `<body>`
- CSS usa variables y selectores `[data-theme="..."]` para cambiar colores

## Cómo agregar un nuevo idioma

### Paso 1: Crear el material fuente (Markdown)

Crear `mpruhhvt-{idioma}.md` con:

1. **Peculiaridades gramaticales** (7 temas máximo)
   - Tablas comparativas con el español
   - Ejemplos con traducción
   - Trampas y falsos amigos

2. **200 verbos** (4 bloques de 50)
   - Bloque 1 (1-50): formato multi-línea con 3 ejemplos cada uno
   - Bloques 2-4 (51-200): formato inline con 3 ejemplos separados por ` / `
   - Formato: `**N. verbo** (traducción) — ejemplo1 / ejemplo2 / ejemplo3`

3. **50 adverbios**
   - Formato: `**N. adverbio** (traducción) — ejemplo1 / ejemplo2 / ejemplo3`

4. **50 conectores**
   - Formato: `**N. conector** (traducción) — ejemplo`

5. **10 adjetivos** (opcional)
   - Formato: `**N. adjetivo** (traducción) — ejemplo1 / ejemplo2 / ejemplo3`

### Paso 2: Generar el HTML

**Opción A: Script de Python (recomendado)**

```python
import re, json

# 1. Parsear el MD
md = open('mpruhhvt-{idioma}.md', 'r').read()

# 2. Extraer verbos, adverbios, conectores, adjetivos con regex
# Ver el script usado para portugues.html en el historial

# 3. Generar el JSON de DATA
data = {
    'verbs1': [...],  # 1-50
    'verbs2': [...],  # 51-100
    'verbs3': [...],  # 101-150
    'verbs4': [...],  # 151-200
    'adverbs': [...],
    'connectors': [...],
    'adjectives': [...]
}

# 4. Inyectar en la plantilla HTML
html = f'''<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{idioma} — Guía de Vocabulario</title>
<link rel="stylesheet" href="study.css">
</head>
<body>
<div class="app">
  <header>
    <a href="index.html" class="logo">Vocab</a>
    <div class="theme-toggle">
      <button class="theme-btn" data-theme="light">Claro</button>
      <button class="theme-btn" data-theme="dark">Oscuro</button>
      <button class="theme-btn" data-theme="eink">E-Ink</button>
    </div>
  </header>
  <p class="progress-text">0 de 0 palabras aprendidas (0%)</p>
  <div class="progress-bar"><div class="progress-fill" style="width:0%"></div></div>
  <nav class="nav-blocks"></nav>
  <div class="controls">
    <input class="search-box" type="text" placeholder="Buscar palabra o traducción...">
    <button class="filter-btn active" data-filter="all">Todas</button>
    <button class="filter-btn" data-filter="pending">Pendientes</button>
    <button class="filter-btn" data-filter="learned">Aprendidas</button>
  </div>
  <div class="blocks-container"></div>
</div>
<script src="study.js"></script>
<script>
const DATA = {{
  blocks: [
    // ... bloques generados
  ]
}};
initStudy('{codigo}', DATA);
</script>
</body>
</html>'''

with open('{idioma}.html', 'w') as f:
    f.write(html)
```

**Opción B: Copiar y editar manualmente**

1. Copiar `frances.html` como `{idioma}.html`
2. Reemplazar el objeto `DATA` con el contenido del nuevo idioma
3. Cambiar el código de idioma en `initStudy('{codigo}', DATA)`

### Paso 3: Actualizar index.html

Agregar la tarjeta del nuevo idioma en el launcher:

```html
<a class="lang-card" href="{idioma}.html" id="card-{codigo}">
  <span class="lang-flag">🇧🇷</span>  <!-- Emoji de la bandera -->
  <span class="lang-name">{Idioma}</span>
  <span class="lang-stats" id="stats-{codigo}">Cargando...</span>
  <div class="lang-progress"><div class="lang-progress-fill" id="prog-{codigo}" style="width:0%"></div></div>
</a>
```

Y actualizar los objetos `LANGS` y `WORD_COUNTS`:

```javascript
const LANGS = {
  fr: { blocks: ['verb1','verb2','verb3','verb4','adv','conn','adj'] },
  en: { blocks: ['verb1','verb2','verb3','verb4','adv','conn','adj'] },
  ja: { blocks: ['verb1','verb2','verb3','verb4','adv','conn'] },
  pt: { blocks: ['verb1','verb2','verb3','verb4','adv','conn','adj'] },
  {codigo}: { blocks: ['verb1','verb2','verb3','verb4','adv','conn','adj'] }
};

const WORD_COUNTS = { fr: 288, en: 292, ja: 265, pt: 305, {codigo}: {total} };
```

## Peculiaridades por idioma

### Francés
- Partitivos (du, de la, des)
- Pronombres tónicos (moi, toi, lui, elle, nous, vous, eux, elles)
- Tiempos verbales (passé composé vs imparfait)

### Inglés
- Tabla de 60 verbos irregulares (arise/arose/arisen, etc.)
- 30 phrasal verbs comunes (get up, give up, look after, etc.)
- Falsos amigos y pronunciación

### Japonés
- Romaji completo en todos los verbos (forma diccionario + -masu)
- Kanji/kana + romaji + traducción
- Tabla de partículas (wa, ga, wo, ni, de, to, e, kara, made)
- Sin bloque de adjetivos (se integran en la gramática)

### Portugués
- Vocales nasales (ã, õ, am, em, im, om, um)
- Contracciones obligatorias (do/da, no/na, ao/à, pelo/pela)
- Ser vs Estar con diferencias clave (ficar para ubicación, ser para estado civil)
- Você vs Tu (niveles de formalidad)
- Infinitivo personal (único en lenguas romances)
- Colocación de pronombres (próclisis, énclisis, mesóclisis)
- Ventaja para hispanohablantes: ~85% de vocabulario compartido

## Extensiones futuras

### Pronunciación (Web Speech API)

Agregar botón de speaker en cada tarjeta:

```javascript
function speak(text, lang) {
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;  // 'fr-FR', 'en-US', 'ja-JP', 'pt-BR'
  utterance.rate = 0.8;
  speechSynthesis.speak(utterance);
}
```

### Modo de repaso espaciado

- Algoritmo SM-2 o similar
- Programar repasos basados en dificultad
- Notificaciones de palabras a repasar

### Exportar progreso

- Descargar JSON con palabras aprendidas
- Sincronizar entre dispositivos

### Tests interactivos

- Modo quiz: mostrar traducción, adivinar palabra
- Modo flashcard: mostrar palabra, pensar traducción, revelar
- Modo escucha: reproducir audio, escribir palabra

## Licencia y uso

Este proyecto es de uso libre para estudio personal. El material de vocabulario está curado para hispanohablantes y puede adaptarse a otros idiomas base siguiendo la misma estructura.

## Contacto y contribuciones

Para agregar nuevos idiomas o mejorar el material:
1. Seguir la estructura de Markdown descrita arriba
2. Generar el HTML con el script de Python o manualmente
3. Actualizar index.html
4. Probar en los 3 temas (claro, oscuro, e-ink)
5. Verificar que el progreso se guarde correctamente
