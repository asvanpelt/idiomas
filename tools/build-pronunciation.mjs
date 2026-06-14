#!/usr/bin/env node
// build-pronunciation.mjs — Genera el respelling fonético hispano (campo `pron` / `p`)
// para los datos de estudio, de forma DETERMINISTA y AUDITABLE.
//
// Flujo:
//   1. eSpeak NG convierte cada palabra/frase del idioma destino a IPA (consistente).
//   2. Una tabla de mapeo IPA -> ortografía española (que vos controlás) produce el respelling.
//   3. Se reescribe data/<lang>.js con el `pron` ya horneado.
//
// El proyecto sigue 100% estático: eSpeak y este script son SOLO de build (dev).
// Nada de esto corre en el navegador.
//
// Uso:
//   node tools/build-pronunciation.mjs            # todos los idiomas
//   node tools/build-pronunciation.mjs fr en      # solo algunos
//
// Requiere eSpeak NG instalado:  brew install espeak-ng   /   apt install espeak-ng
//
// Para cambiar una convención (ej. ʒ -> "zh" en vez de "y"): editás UNA línea en MAPS
// y reregenerás todo el dataset. Ver PRONUNCIATION.md.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = join(ROOT, 'data');

// --- Configuración por idioma --------------------------------------------------
// voice: voz de eSpeak. romaji: si true, el respelling sale del romaji ya incrustado
// entre paréntesis (japonés) en vez de eSpeak.
const LANGS = {
  fr: { voice: 'fr' },
  en: { voice: 'en-us' },
  pt: { voice: 'pt-br' },
  ja: { romaji: true },
  // Chino (Taiwán): el pinyin ya viene incrustado entre paréntesis en la cabecera
  // (學 (xué)). El respelling al español se deriva del pinyin de forma determinista
  // (sin eSpeak), igual de auditable. Los ejemplos conservan su pinyin tal cual.
  zh: { pinyin: true },
  // Guaraní: ortografía ~fonética (se lee como se escribe). No lleva línea de
  // pronunciación; el build no lo toca (no aparece en data salvo que se agregue aquí).
};

// --- Tablas de mapeo IPA -> respelling español ---------------------------------
// Cada tabla es { tokenIPA: 'respelling' }. Las claves multi-carácter (nasales,
// diptongos) se prueban primero (longest-match). `vowels` marca qué tokens reciben
// la tilde de la sílaba tónica.
//
// Público objetivo: hispanohablante de Paraguay/rioplatense.
//   ʒ -> "y"  (je francés = "ye", no "she")        ʃ -> "sh"  (chez = "she")
//   y(fr) -> "ü" (tu = "tü")    ɥ -> "ü" (suis = "süi")    ø/œ -> "ë" (deux = "dë")
//   ɛ̃ -> "en"  ɑ̃ -> "an"  ɔ̃ -> "on"   ʁ -> "r"   ɲ -> "ñ"

const MAPS = {
  fr: {
    vowels: new Set(['a', 'ɑ', 'e', 'ɛ', 'ə', 'i', 'o', 'ɔ', 'ø', 'œ', 'u', 'y', 'ɛ̃', 'ɑ̃', 'ɔ̃', 'œ̃']),
    // Reglas posicionales al final de palabra (más intuitivas para el lector hispano):
    //  ʒ -> "sh"  (rouge -> "rúsh", mange -> "mánsh");  inicio/medio sigue "y" (je -> "ye").
    //  ʁ -> "g" solo si va tras vocal (la r gutural francesa: pour -> "pug", mer -> "meg");
    //       en grupos consonánticos se mantiene "r" (être -> "étr", mettre -> "métr").
    final: { 'ʒ': 'sh', 'ʁ': { to: 'g', afterVowel: true } },
    table: {
      'ɛ̃': 'en', 'ɑ̃': 'an', 'ɔ̃': 'on', 'œ̃': 'en',
      'a': 'a', 'ɑ': 'a', 'e': 'e', 'ɛ': 'e', 'ə': 'e', 'i': 'i', 'o': 'o', 'ɔ': 'o',
      'ø': 'ë', 'œ': 'ë', 'u': 'u', 'y': 'ü',
      'ɥ': 'ü', 'w': 'u', 'j': 'i',
      'ʒ': 'y', 'ʃ': 'sh', 'ʁ': 'r', 'ɲ': 'ñ', 'ŋ': 'n', 'ɡ': 'g', 'g': 'g',
      'k': 'k', 's': 's', 'z': 'z', 't': 't', 'd': 'd', 'p': 'p', 'b': 'b',
      'f': 'f', 'v': 'v', 'l': 'l', 'm': 'm', 'n': 'n', 'ʔ': '',
    },
  },
  en: {
    vowels: new Set(['aɪ', 'eɪ', 'ɔɪ', 'aʊ', 'oʊ', 'əʊ', 'iː', 'uː', 'ɔː', 'ɑː', 'ɜː',
      'æ', 'ʌ', 'ɑ', 'ɒ', 'ɔ', 'ə', 'ɚ', 'ɝ', 'ɪ', 'i', 'ʊ', 'u', 'e', 'ɛ', 'o', 'ɐ']),
    table: {
      'aɪ': 'ai', 'eɪ': 'ei', 'ɔɪ': 'oi', 'aʊ': 'au', 'oʊ': 'ou', 'əʊ': 'ou',
      'iː': 'i', 'uː': 'u', 'ɔː': 'o', 'ɑː': 'a', 'ɜː': 'er',
      'tʃ': 'ch', 'dʒ': 'y', 'θ': 'z', 'ð': 'd', 'ʃ': 'sh', 'ʒ': 'y', 'ŋ': 'ng',
      'æ': 'a', 'ʌ': 'a', 'ɑ': 'a', 'ɒ': 'o', 'ɔ': 'o', 'ə': 'e', 'ɚ': 'er', 'ɝ': 'er',
      'ɪ': 'i', 'i': 'i', 'ʊ': 'u', 'u': 'u', 'e': 'e', 'ɛ': 'e', 'o': 'o', 'ɐ': 'a',
      'ɹ': 'r', 'ɾ': 'r', 'r': 'r', 'j': 'i', 'w': 'u', 'h': 'j',
      'k': 'k', 'ɡ': 'g', 'g': 'g', 's': 's', 'z': 'z', 't': 't', 'd': 'd',
      'p': 'p', 'b': 'b', 'f': 'f', 'v': 'v', 'l': 'l', 'm': 'm', 'n': 'n', 'ʔ': '',
    },
  },
  pt: {
    vowels: new Set(['ɐ̃ʊ̃', 'ɐ̃', 'õ', 'ẽ', 'ĩ', 'ũ', 'eʊ', 'ow', 'aw', 'aj',
      'ɐ', 'a', 'e', 'ɛ', 'i', 'o', 'ɔ', 'u', 'ʊ', 'ɪ', 'ə']),
    table: {
      'ɐ̃ʊ̃': 'au', 'ɐ̃': 'an', 'õ': 'on', 'ẽ': 'en', 'ĩ': 'in', 'ũ': 'un',
      'eʊ': 'eu', 'ow': 'o', 'aw': 'au', 'aj': 'ai',
      'tʃ': 'ch', 'dʒ': 'y', 'ʃ': 'sh', 'ʒ': 'y', 'ʎ': 'y', 'lj': 'y', 'ɲ': 'ñ', 'nj': 'ñ',
      'ɐ': 'a', 'a': 'a', 'e': 'e', 'ɛ': 'e', 'i': 'i', 'o': 'o', 'ɔ': 'o',
      'u': 'u', 'ʊ': 'u', 'ɪ': 'i', 'ə': 'e',
      'ʁ': 'r', 'x': 'j', 'ɾ': 'r', 'r': 'r', 'j': 'i', 'w': 'u',
      'k': 'k', 'ɡ': 'g', 'g': 'g', 's': 's', 'z': 'z', 't': 't', 'd': 'd',
      'p': 'p', 'b': 'b', 'f': 'f', 'v': 'v', 'l': 'l', 'm': 'm', 'n': 'n', 'ŋ': 'n', 'ʔ': '',
    },
  },
};

// --- Pinyin -> respelling español (chino mandarín) -----------------------------
// Determinista, sin eSpeak. Quita el tono (el pinyin con tono ya se muestra aparte),
// y reescribe iniciales/finales con la ortografía española aproximada para Paraguay:
//   x -> sh (xué -> shüé)   q/j -> ch    zh/ch -> ch    r -> r    z/c -> ts    h -> j
//   ju/qu/xu/yu -> la "u" es realmente "ü"      ian -> ien   ui -> uei   iu -> iou
const PINYIN_TONE = {
  'ā': 'a', 'á': 'a', 'ǎ': 'a', 'à': 'a',
  'ē': 'e', 'é': 'e', 'ě': 'e', 'è': 'e',
  'ī': 'i', 'í': 'i', 'ǐ': 'i', 'ì': 'i',
  'ō': 'o', 'ó': 'o', 'ǒ': 'o', 'ò': 'o',
  'ū': 'u', 'ú': 'u', 'ǔ': 'u', 'ù': 'u',
  'ǖ': 'ü', 'ǘ': 'ü', 'ǚ': 'ü', 'ǜ': 'ü', 'ü': 'ü',
};
const PINYIN_INITIALS = ['zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l',
  'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's', 'y', 'w'];
const PINYIN_INITIAL_MAP = {
  b: 'b', p: 'p', m: 'm', f: 'f', d: 'd', t: 't', n: 'n', l: 'l',
  g: 'g', k: 'k', h: 'j', j: 'ch', q: 'ch', x: 'sh',
  zh: 'ch', ch: 'ch', sh: 'sh', r: 'r', z: 'ts', c: 'ts', s: 's', y: 'y', w: 'u',
};
function pinyinSyllable(syl) {
  let s = syl.split('').map(c => PINYIN_TONE[c] || c).join('').toLowerCase();
  if (!s) return '';
  // 'v' es la convención ASCII de ü
  s = s.replace(/v/g, 'ü');
  let initial = '';
  for (const ini of PINYIN_INITIALS) { if (s.startsWith(ini)) { initial = ini; break; } }
  let final = s.slice(initial.length);
  // Tras j/q/x/y la "u" escrita es en realidad "ü"
  if (['j', 'q', 'x', 'y'].includes(initial)) final = final.replace(/^u/, 'ü');
  // Ajustes de finales para acercarlos al oído hispano
  final = final
    .replace(/^iu$/, 'iou').replace(/^ui$/, 'uei')
    .replace(/ian$/, 'ien').replace(/üan$/, 'üen');
  return (PINYIN_INITIAL_MAP[initial] || initial) + final;
}
function pinyinRespell(pinyin) {
  return String(pinyin).trim().split(/\s+/).filter(Boolean).map(pinyinSyllable).join(' ');
}

const ACCENT = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú' };
function accentFirstVowel(rep) {
  const m = rep.match(/[aeiou]/);
  if (!m) return rep;
  const i = m.index;
  return rep.slice(0, i) + ACCENT[rep[i]] + rep.slice(i + 1);
}

// Limpieza de diacríticos IPA que no afectan el respelling (largo, tono, etc.)
const STRIP = /[‍ːˑ̞̝̟̠̪̬̥̩̻̈ᵝ˞ึ̆-]/g;

function tokenizeRespell(ipa, langKey) {
  const map = MAPS[langKey];
  const keys = Object.keys(map.table).sort((a, b) => b.length - a.length);
  let s = ipa.replace(STRIP, '');
  let out = '';
  let stress = false;
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === 'ˈ') { stress = true; i++; continue; }
    if (ch === 'ˌ') { i++; continue; }
    let matched = null;
    for (const k of keys) { if (s.startsWith(k, i)) { matched = k; break; } }
    if (!matched) { i++; continue; }
    let rep = map.table[matched];
    // Override posicional: token al final de palabra (ej. ʒ -> "sh" en francés).
    if (map.final && map.final[matched] !== undefined && i + matched.length === s.length) {
      const rule = map.final[matched];
      if (typeof rule === 'string') rep = rule;
      else if (!rule.afterVowel || /[aeiouáéíóúüë]$/i.test(out)) rep = rule.to;
    }
    if (map.vowels.has(matched)) {
      if (stress) { rep = accentFirstVowel(rep); stress = false; }
    }
    out += rep;
    i += matched.length;
  }
  // Colapsa nasales dobles que surgen de "vocal nasal + ŋ/n" (ej. kannsádu -> kansádu).
  return out.replace(/n{2,}/g, 'n').replace(/m{2,}/g, 'm');
}

// --- eSpeak (memoizado) --------------------------------------------------------
const ipaCache = new Map();
function espeakIPA(text, voice) {
  const clean = text.replace(/[«»"]/g, '').trim();
  if (!clean) return [];
  const key = voice + '|' + clean;
  if (ipaCache.has(key)) return ipaCache.get(key);
  let out;
  try {
    out = execFileSync('espeak-ng', ['-v', voice, '--ipa=3', '-q', clean], { encoding: 'utf8' });
  } catch (e) {
    console.error('espeak fallo para:', clean, e.message);
    out = '';
  }
  const words = out.trim().split(/\s+/).filter(Boolean);
  ipaCache.set(key, words);
  return words;
}

function respell(text, langKey, cfg) {
  const words = espeakIPA(text, cfg.voice);
  return words.map(w => tokenizeRespell(w, langKey)).join(' ').trim();
}

// --- Helpers de datos ----------------------------------------------------------
function stripParens(s) { return String(s).replace(/\s*[（(][^（()）]*[)）]\s*/g, ' ').trim(); }
function extractParens(s) { const m = String(s).match(/[（(]([^（()）]*)[)）]/); return m ? m[1].trim() : ''; }

function loadData(file) {
  const src = readFileSync(file, 'utf8');
  const sandbox = { STUDY_DATA: null };
  new Function('window', src)(sandbox);
  return sandbox.STUDY_DATA;
}
function saveData(file, data) {
  writeFileSync(file, 'window.STUDY_DATA = ' + JSON.stringify(data, null, 1) + ';\n');
}

// Calcula el pron para una pieza de texto destino segun el idioma.
function pronFor(targetText, langKey, cfg) {
  if (cfg.romaji) return extractParens(targetText); // japonés: romaji Hepburn inline
  if (cfg.pinyin) {
    // chino: la cabecera trae el pinyin entre paréntesis (學 (xué)).
    // pron = "pinyin · respelling español"  (xué · shüé).
    const py = extractParens(targetText);
    return py ? `${py} · ${pinyinRespell(py)}` : '';
  }
  return respell(stripParens(targetText), langKey, cfg);
}

// Normaliza un ejemplo (string "destino — español" u objeto {t,es,p}) a {t,es,p}.
function normalizeExample(ex, langKey, cfg) {
  let t, es;
  if (ex && typeof ex === 'object') {
    t = ex.t || ''; es = ex.es || '';
    // chino: el ejemplo ya trae el pinyin escrito a mano en `p`; lo conservamos
    // (el respelling al español solo se aplica a las cabeceras, no a frases largas).
    if (cfg.pinyin) return { t, es, p: ex.p || '' };
  }
  else {
    const str = String(ex);
    // El separador destino—español varía por idioma: em-dash " — " (fr/en/ja),
    // flecha " → " (pt) o " -> ". Partimos en la primera ocurrencia de cualquiera.
    const m = str.match(/\s+(?:—|→|->)\s+/);
    if (m) { t = str.slice(0, m.index).trim(); es = str.slice(m.index + m[0].length).trim(); }
    else { t = str.trim(); es = ''; }
  }
  return { t, es, p: pronFor(t, langKey, cfg) };
}

// --- Build por idioma ----------------------------------------------------------
function buildLang(langKey) {
  const cfg = LANGS[langKey];
  const file = join(DATA_DIR, `${langKey}.js`);
  if (!existsSync(file)) { console.error(`(skip) no existe ${file}`); return; }
  const data = loadData(file);
  let words = 0, examples = 0, grammarEx = 0;

  for (const block of data.blocks) {
    if (block.words) {
      for (const w of block.words) {
        w.pron = pronFor(w.word, langKey, cfg);
        words++;
        if (w.examples) {
          w.examples = w.examples.map(ex => normalizeExample(ex, langKey, cfg));
          examples += w.examples.length;
        }
      }
    }
    if (block.grammar) {
      for (const g of block.grammar) {
        if (g.examples) {
          g.examples = g.examples.map(ex => normalizeExample(ex, langKey, cfg));
          grammarEx += g.examples.length;
        }
      }
    }
  }

  saveData(file, data);
  console.log(`${langKey}: ${words} palabras, ${examples} ejemplos, ${grammarEx} ejemplos de gramática → ${file}`);
}

// --- Main ----------------------------------------------------------------------
const args = process.argv.slice(2);
const targets = args.length ? args : Object.keys(LANGS);
for (const t of targets) {
  if (!LANGS[t]) { console.error(`idioma desconocido: ${t}`); continue; }
  buildLang(t);
}
console.log('listo.');
