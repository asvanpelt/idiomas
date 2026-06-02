# Pronunciación (respelling fonético hispano)

Cómo se genera y mantiene el campo de **pronunciación** que aparece en color/negrita en
cada palabra y ejemplo de la app.

## Qué es

Un **respelling fonético hispano**: escribir el sonido extranjero con las reglas
ortográficas del español, como los diccionarios de viaje. Ejemplos (francés, lectura
paraguaya/rioplatense):

| Escritura | Pronunciación |
|---|---|
| `être` | `étr` |
| `Je suis fatigué.` | `ye süi fatigé` |
| `rouge` | `ruy` |
| `chez` | `she` |

En la UI, **la pronunciación es lo más prominente** (color de acento, grande, negrita) y
la **escritura real** queda secundaria (gris, itálica). Hay una leyenda en cada página.

## Principio: determinista y auditable

No se usa un LLM para "adivinar" la pronunciación (es inconsistente y alucina: `je` puede
salir distinto en cada frase). En su lugar:

1. **eSpeak NG** convierte el texto destino a **IPA** (mismo input → mismo output, siempre).
2. Una **tabla de mapeo IPA → ortografía española** (que vos controlás) produce el respelling.
3. Se hornea el resultado en `data/<lang>.js`.

**El proyecto sigue 100% estático.** eSpeak y el script son solo de *build* (desarrollo);
nada de esto corre en el navegador. Los `data/*.js` quedan con el `pron` ya calculado.

## Convención (público: Paraguay / rioplatense)

| IPA | Respelling | Por qué |
|---|---|---|
| `ʒ` | `y` | `je` → `ye` (no `she`) |
| `ʃ` | `sh` | `chez` → `she` |
| `y` (fr) | `ü` | `tu` → `tü` |
| `ɥ` | `ü` | `suis` → `süi` |
| `ø`, `œ` | `ë` | `deux` → `dë` |
| `ɛ̃` | `en` | `vin` → `ven` |
| `ɑ̃` | `an` | `sans` → `san` |
| `ɔ̃` | `on` | `bon` → `bon` |
| `ʁ` | `r` | `Paris` → `parí` |
| `ɲ` | `ñ` | |
| sílaba tónica | tilde (´) | `fatigué` → `fatigé` |

Las tablas completas por idioma (fr/en/pt) viven en `MAPS` dentro de
`tools/build-pronunciation.mjs`. **Para cambiar una convención** (ej. `ʒ` → `zh` en vez de
`y`), editás una línea de la tabla y reregenerás todo el dataset.

### Japonés

eSpeak no maneja bien los kanji (los lee como chino). El japonés ya trae **romaji Hepburn**
incrustado entre paréntesis (`する (suru / shimasu)`); de ahí sale el respelling
directamente, sin eSpeak. Es igual de determinista.

## Cómo correrlo

Requiere eSpeak NG:

```bash
brew install espeak-ng      # macOS
sudo apt install espeak-ng  # Debian/Ubuntu
```

Regenerar el `pron` de todos los idiomas (o algunos):

```bash
node tools/build-pronunciation.mjs           # fr, en, pt, ja
node tools/build-pronunciation.mjs fr         # solo francés
node tools/build-pronunciation.mjs en pt
```

El script:
- recorre `data/<lang>.js` (palabras, ejemplos y ejemplos de gramática),
- normaliza cada ejemplo a `{ t (escritura), es (traducción), p (pronunciación) }`,
- detecta el separador destino↔español (` — ` em-dash o ` → ` flecha, según el idioma),
- escribe el `pron` de cada palabra y la `p` de cada ejemplo.

## Agregar un idioma nuevo

eSpeak soporta decenas de idiomas. Para sumar, p. ej., italiano o alemán:

1. Agregá la entrada a `LANGS` en `tools/build-pronunciation.mjs` con su `voice` de eSpeak
   (`espeak-ng --voices` lista las disponibles).
2. Agregá su tabla `MAPS.<lang>` (vocales tónicas + mapeo IPA → español).
3. Creá `data/<lang>.js` con la misma estructura (`window.STUDY_DATA`).
4. Corré `node tools/build-pronunciation.mjs <lang>`.

## Limitaciones conocidas

- El respelling es una **aproximación legible**, no IPA exacto. Es a propósito.
- Monosílabos reciben tilde igual (`pén`, `étr`) porque eSpeak marca acento; es inocuo y
  consistente. Si molesta, se ajusta en `accentFirstVowel`.
- El inglés es el caso más difícil (ortografía no fonética); el respelling se apoya en el
  IPA de eSpeak, que es bueno pero no infalible. Revisá y corregí la tabla `MAPS.en` según
  haga falta — al ser determinista, un cambio se propaga a todo el dataset.
