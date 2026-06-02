# Plan: Botón de pronunciación en tarjetas de vocabulario

## Contexto

- Proyecto estático: HTML + CSS + JS vanilla, sin backend ni dependencias
- 4 idiomas: francés, inglés, japonés, portugués (~1380 palabras + ejemplos)
- Datos por idioma en `data/<lang>.js` (`window.STUDY_DATA`), consumidos por `study.js`
- Archivos: `frances.html`, `ingles.html`, `japones.html`, `portugues.html`, `study.css`, `study.js`, `data/*.js`

## Decisión: Web Speech API (SpeechSynthesis)

### Por qué

- Gratis, sin dependencias, nativo del browser
- Funciona offline (voces del OS)
- ~20 líneas de JS
- Soporta `fr-FR`, `en-US`, `ja-JP`, `pt-BR`

### Implementación — ✅ hecho

1. ✅ Botón 🔊 (`.btn-speak`) en cada word card, renderizado en `study.js`
2. ✅ Al hacer click: `speak(word, lang)` → `speechSynthesis.speak()` en el idioma correspondiente
3. ✅ `lang` por idioma (`fr-FR`, `en-US`, `ja-JP`, `pt-BR`) y `rate: 0.8`
4. ✅ Selección de mejor voz: cache de `getVoices()` + evento `voiceschanged`, prefiere enhanced/neural/natural/google del locale, con fallback
5. ✅ Botón estilizado en `study.css`, integrado con los 3 temas (light, dark, eink) y `:focus-visible`

### Alternativa descartada: audios pregenerados con edge-tts

- Calidad superior (especialmente japonés)
- Contra: ~3000 archivos .mp3 (~50-100MB), pierde simplicidad del proyecto
- Reservar como paso 2 si la calidad del browser no es suficiente

### No consideradas

- Servicios externos (Google TTS, ElevenLabs): requiere API key + backend, rompe la naturaleza estática
- Librerías JS de terceros: son wrappers de Web Speech API, no agregan valor
