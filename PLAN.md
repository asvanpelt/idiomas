# Plan: Botón de pronunciación en tarjetas de vocabulario

## Contexto

- Proyecto estático: HTML + CSS + JS vanilla, sin backend ni dependencias
- 3 idiomas: francés, inglés, japonés (~900 palabras + ~2000 frases)
- Archivos: `frances.html`, `ingles.html`, `japones.html`, `study.css`, `study.js`

## Decisión: Web Speech API (SpeechSynthesis)

### Por qué

- Gratis, sin dependencias, nativo del browser
- Funciona offline (voces del OS)
- ~20 líneas de JS
- Soporta `fr-FR`, `en-US`, `ja-JP`

### Implementación

1. Agregar botón con icono de speaker en cada word card en `study.js`
2. Al hacer click: `speechSynthesis.speak()` con la palabra en el idioma correspondiente
3. Configurar `lang` por idioma (`fr-FR`, `en-US`, `ja-JP`) y `rate: 0.8`
4. Seleccionar la mejor voz disponible del sistema (preferir neurales/enhanced)
5. Estilizar botón en `study.css` (integrado con los 3 temas: light, dark, eink)

### Alternativa descartada: audios pregenerados con edge-tts

- Calidad superior (especialmente japonés)
- Contra: ~3000 archivos .mp3 (~50-100MB), pierde simplicidad del proyecto
- Reservar como paso 2 si la calidad del browser no es suficiente

### No consideradas

- Servicios externos (Google TTS, ElevenLabs): requiere API key + backend, rompe la naturaleza estática
- Librerías JS de terceros: son wrappers de Web Speech API, no agregan valor
