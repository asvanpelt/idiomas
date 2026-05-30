# Plan: Modo Audio-First / Accesible para aprendizaje sin pantalla

## Contexto

- Proyecto estático: HTML + CSS + JS vanilla, sin backend ni dependencias
- 3 idiomas: francés, inglés, japonés (~900 palabras + ~2000 frases)
- Objetivo: permitir aprender sin usar la vista, pensado para no videntes o uso hands-free
- Depende del Plan 1 (Web Speech API / pronunciación) como base

## Arquitectura

- Archivo separado: `study-a11y.js` — se carga con `<script>` después de `study.js`
- No modifica `study.js` existente, se engancha a los eventos y DOM ya renderizado
- Se activa con un toggle visible en la UI + shortcut `Shift+A`

## 1. Navegación completa por teclado

| Tecla | Acción |
|---|---|
| `←` `→` | Palabra anterior / siguiente |
| `↑` `↓` | Bloque anterior / siguiente |
| `Space` | Pronunciar palabra actual |
| `Enter` | Marcar/desmarcar como aprendida |
| `E` | Expandir/colapsar ejemplos |
| `1-8` | Saltar a bloque directo |
| `R` | Repetir pronunciación |
| `N` | Pronunciar siguiente ejemplo |
| `B` | Pronunciar ejemplo anterior |
| `T` | Pronunciar traducción |
| `Shift+A` | Activar/desactivar modo a11y |
| `P` | Iniciar/pausar auto-play |
| `Esc` | Detener auto-play |

## 2. Modo Auto-Play (podcast interactivo)

Secuencia completa por palabra:
1. Anuncia contexto: "Verbo 47 de 200"
2. Pronuncia la palabra en idioma destino
3. Pronuncia la traducción al español
4. Pronuncia ejemplo 1 (idioma destino)
5. Pronuncia traducción ejemplo 1
6. Pronuncia ejemplo 2 (idioma destino)
7. Pronuncia traducción ejemplo 2
8. Pausa configurable (1-3 seg)
9. Avanza a la siguiente palabra

Controles durante auto-play:
- `Space` — pausa/reanuda
- `→` — salta a siguiente palabra
- `←` — vuelve a palabra anterior
- `Esc` — detiene auto-play
- `+` `-` — ajusta velocidad de lectura (rate)
- `[` `]` — ajusta pausa entre palabras

Al llegar al final del bloque:
- Sonido de "fin de bloque"
- Anuncia: "Fin del bloque Verbos 1 a 50. ¿Siguiente bloque?"
- `→` avanza al siguiente bloque, `Esc` detiene

## 3. Gestos táctiles (mobile, sin mirar)

| Gesto | Acción |
|---|---|
| Swipe derecha | Siguiente palabra |
| Swipe izquierda | Palabra anterior |
| Swipe arriba | Siguiente bloque |
| Swipe abajo | Bloque anterior |
| Tap | Pronunciar palabra |
| Double tap | Marcar como aprendida |
| Triple tap | Pronunciar traducción |
| Long press (1s) | Iniciar/pausar auto-play |
| Dos dedos swipe derecha | Siguiente ejemplo |
| Dos dedos swipe izquierda | Ejemplo anterior |
| Dos dedos tap | Repetir última pronunciación |

Implementación con eventos `touchstart`/`touchend` nativos, sin librerías.
Umbral de swipe: 50px mínimo.
Zona de gestos: toda la pantalla (no requiere apuntar a botones).

## 4. Compatibilidad con screen readers

- `aria-live="polite"` en la región de la palabra actual
- `aria-live="assertive"` para anuncios de cambio de bloque y estado de auto-play
- `role="region"` con `aria-label` descriptivo en cada bloque
- `aria-label` en todos los botones (speaker, learned toggle, etc.)
- Focus management: al cambiar de palabra, foco se mueve al card container
- Skip links: "Saltar al contenido", "Saltar a navegación de bloques"
- `tabindex` correcto para navegación Tab lógica
- Alto contraste mantenido en los 3 temas (light, dark, eink)

## 5. Feedback sonoro (earcons)

Generados con Web Audio API (OscillatorNode), sin archivos externos:

| Evento | Sonido |
|---|---|
| Marcar como aprendida | Tono grave corto (200Hz, 100ms) |
| Desmarcar | Tono medio corto (300Hz, 80ms) |
| Fin de bloque | Acorde ascendente (300→500Hz, 300ms) |
| Inicio auto-play | Tono suave ascendente (250→400Hz, 200ms) |
| Pausa auto-play | Tono descendente (400→250Hz, 200ms) |
| Error / límite | Dos tonos graves (150Hz, 50ms x2) |

## 6. Anuncio de contexto automático

Al cambiar de palabra (manual o auto-play):
> "Verbo 47 de 200. Apprendre. Aprender."

Al cambiar de bloque:
> "Bloque: Adverbios. 50 palabras."

Al activar modo a11y:
> "Modo accesible activado. Usá las flechas para navegar, espacio para pronunciar."

Al desactivar:
> "Modo accesible desactivado."

## 7. Comandos de voz (Web Speech Recognition API)

Activación: botón de micrófono o shortcut `V` (push-to-talk).

| Comando | Acción |
|---|---|
| "siguiente" / "next" | Siguiente palabra |
| "anterior" / "previous" | Palabra anterior |
| "repetí" / "repeat" | Repetir pronunciación |
| "aprendida" / "learned" | Marcar como aprendida |
| "ejemplo" / "example" | Pronunciar ejemplo |
| "play" / "dale" | Iniciar auto-play |
| "pará" / "stop" / "pausa" | Pausar auto-play |
| "bloque arriba" | Siguiente bloque |
| "bloque abajo" | Bloque anterior |
| "velocidad más" | Aumentar rate |
| "velocidad menos" | Disminuir rate |

Notas:
- Usa `webkitSpeechRecognition` / `SpeechRecognition` (soportado en Chrome/Edge)
- Idioma de reconocimiento: español (`es-AR`) ya que el usuario es hispanohablante
- Fallback: si el browser no soporta Speech Recognition, mostrar mensaje y deshabilitar
- Indicador visual de micrófono activo (pulso rojo) + earcon de inicio/fin de escucha
- Timeout de 5 segundos sin input → desactiva escucha automática

## Implementación por prioridad

| Prioridad | Feature | Complejidad |
|---|---|---|
| P0 | Navegación por teclado completa | Baja |
| P0 | ARIA labels + roles semánticos + focus management | Baja |
| P1 | Modo Auto-Play secuencial (palabra + traducción + ejemplos) | Media |
| P1 | Gestos táctiles | Media |
| P2 | Feedback sonoro (earcons con Web Audio API) | Baja |
| P2 | Anuncio de contexto automático | Baja |
| P3 | Comandos de voz (Speech Recognition) | Alta |

## Orden de implementación sugerido

1. Plan 1: botón de pronunciación (Web Speech API base)
2. P0: teclado + ARIA
3. P1: auto-play
4. P1: gestos táctiles
5. P2: earcons + anuncios
6. P3: comandos de voz

## Archivos

| Archivo | Rol |
|---|---|
| `study-a11y.js` | Nuevo — toda la lógica de accesibilidad |
| `study.js` | Sin cambios — expone hooks si es necesario |
| `study.css` | Agregar estilos para indicador de micrófono y focus visible |
| `*.html` | Agregar `<script src="study-a11y.js">` y toggle de activación |

## Dependencias con Plan 1

- Plan 1 (pronunciación) es prerrequisito: provee la capa de Web Speech API
- `study-a11y.js` reutiliza la función de pronunciación del Plan 1
- El auto-play es una extensión del botón de pronunciación en modo secuencial
