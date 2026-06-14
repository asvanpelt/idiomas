const LANG_KEY = 'study-lang';
const THEME_KEY = 'study-theme';

// --- Web Speech API: pronunciación ---
const SPEECH_LOCALE = { fr: 'fr-FR', en: 'en-US', ja: 'ja-JP', pt: 'pt-BR', zh: 'zh-TW', gn: 'gn-PY' };
let cachedVoices = [];

function refreshVoices() {
  if (typeof speechSynthesis === 'undefined') return;
  cachedVoices = speechSynthesis.getVoices() || [];
}

function pickVoice(locale) {
  if (!cachedVoices.length) refreshVoices();
  const lang = locale.toLowerCase();
  const base = lang.split('-')[0];
  const matches = cachedVoices.filter(v => {
    const vl = (v.lang || '').toLowerCase();
    return vl === lang || vl.startsWith(base + '-') || vl === base;
  });
  if (!matches.length) return null;
  // Preferir voces de mayor calidad cuando el OS las expone.
  const preferred = matches.find(v =>
    /enhanced|neural|natural|premium|google/i.test(v.name)
  );
  return preferred || matches[0];
}

function speak(text, lang) {
  if (typeof speechSynthesis === 'undefined') return;
  const locale = SPEECH_LOCALE[lang] || lang;
  speechSynthesis.cancel();
  const utt = new SpeechSynthesisUtterance(text);
  utt.lang = locale;
  utt.rate = 0.8;
  const voice = pickVoice(locale);
  if (voice) utt.voice = voice;
  speechSynthesis.speak(utt);
}

if (typeof speechSynthesis !== 'undefined') {
  refreshVoices();
  speechSynthesis.addEventListener('voiceschanged', refreshVoices);
}

// --- Helpers de pronunciación / parseo ---
// Quita el contenido entre paréntesis (ej. romaji japonés) para no leerlo en voz alta.
function stripParens(s) {
  return s.replace(/\s*[（(][^（()）]*[)）]\s*/g, ' ').trim();
}
// Devuelve el primer contenido entre paréntesis (romaji japonés inline), o ''.
function extractParens(s) {
  const m = s.match(/[（(]([^（()）]*)[)）]/);
  return m ? m[1].trim() : '';
}
function escapeAttr(s) {
  return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
// Normaliza un ejemplo (string "destino — español" u objeto {t,es,p}) a una forma única.
// target: texto en idioma destino para mostrar | speak: texto limpio para TTS
// pron: respelling/romaji visible | es: traducción al español
function parseExample(ex) {
  if (ex && typeof ex === 'object') {
    const target = ex.t || '';
    return { target, es: ex.es || '', pron: ex.p || extractParens(target), speak: stripParens(target) };
  }
  const str = String(ex);
  const idx = str.indexOf(' — ');
  const target = idx >= 0 ? str.slice(0, idx).trim() : str.trim();
  const es = idx >= 0 ? str.slice(idx + 3).trim() : '';
  return { target, es, pron: extractParens(target), speak: stripParens(target) };
}
// Markup de un ejemplo (botón de audio + frase destino + pronunciación + traducción).
// Compartido por las tarjetas de palabra y por las secciones de gramática.
function exampleHtml(ex, idx) {
  const e = parseExample(ex);
  return `<div class="example">
    <button class="ex-speak" data-speak="${escapeAttr(e.speak)}" aria-label="Pronunciar ejemplo ${idx + 1}" title="Pronunciar">▶</button>
    <span class="example-body">
      <span class="example-target">${e.pron ? e.speak : e.target}</span>
      ${e.pron ? `<span class="example-pron">${e.pron}</span>` : ''}
      ${e.es ? `<span class="example-es">${e.es}</span>` : ''}
    </span>
  </div>`;
}

function getStorageKey(lang, type) {
  return `study-${lang}-${type}`;
}

function getLearned(lang, blockId) {
  const key = getStorageKey(lang, blockId);
  const stored = localStorage.getItem(key);
  return stored ? new Set(JSON.parse(stored)) : new Set();
}

function saveLearned(lang, blockId, learned) {
  const key = getStorageKey(lang, blockId);
  localStorage.setItem(key, JSON.stringify([...learned]));
}

function getTheme() {
  return localStorage.getItem(THEME_KEY) || 'light';
}

function setTheme(theme) {
  localStorage.setItem(THEME_KEY, theme);
  document.documentElement.setAttribute('data-theme', theme);
  document.querySelectorAll('.theme-btn').forEach(btn => {
    const isActive = btn.dataset.theme === theme;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', String(isActive));
  });
}

function initTheme() {
  const theme = getTheme();
  setTheme(theme);
  document.querySelectorAll('.theme-btn').forEach(btn => {
    btn.addEventListener('click', () => setTheme(btn.dataset.theme));
  });
}

function initStudy(lang, data) {
  initTheme();

  const navContainer = document.querySelector('.nav-blocks');
  const blocksContainer = document.querySelector('.blocks-container');
  const progressFill = document.querySelector('.progress-fill');
  const progressText = document.querySelector('.progress-text');
  const searchBox = document.querySelector('.search-box');
  const filterBtns = document.querySelectorAll('.filter-btn');

  let activeBlock = data.blocks[0].id;
  let filterMode = 'all';
  let searchTerm = '';

  function getTotalWords() {
    return data.blocks.reduce((sum, b) => sum + (b.words ? b.words.length : 0), 0);
  }

  function getTotalLearned() {
    return data.blocks.reduce((sum, b) => {
      if (!b.words) return sum;
      return sum + getLearned(lang, b.id).size;
    }, 0);
  }

  function updateProgress() {
    const total = getTotalWords();
    const learned = getTotalLearned();
    const pct = total > 0 ? (learned / total) * 100 : 0;
    progressFill.style.width = `${pct}%`;
    progressText.textContent = `${learned} de ${total} palabras aprendidas (${Math.round(pct)}%)`;
  }

  function renderNav() {
    navContainer.innerHTML = data.blocks.map(b => `
      <button class="nav-btn ${b.id === activeBlock ? 'active' : ''}" data-block="${b.id}" aria-pressed="${b.id === activeBlock}">
        ${b.label}
      </button>
    `).join('');

    navContainer.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeBlock = btn.dataset.block;
        renderNav();
        renderBlock();
      });
    });
  }

  function renderBlock() {
    const block = data.blocks.find(b => b.id === activeBlock);
    if (!block) return;

    blocksContainer.innerHTML = `
      <div class="block active">
        <h2 class="block-title">${block.title}</h2>
        <p class="block-desc">${block.desc || ''}</p>
        ${block.grammar ? renderGrammar(block.grammar) : ''}
        ${block.words ? renderWords(block) : ''}
      </div>
    `;

    if (block.words) {
      attachWordEvents(block);
    }
    bindExampleSpeak();
  }

  function renderGrammar(grammar) {
    return grammar.map(g => `
      <div class="grammar-section">
        <h3 class="grammar-title">${g.title}</h3>
        <div class="grammar-content">${g.content}</div>
        ${g.examples ? `
          <div class="grammar-examples">
            <p class="grammar-examples-label">Ejemplos</p>
            ${g.examples.map((ex, j) => exampleHtml(ex, j)).join('')}
          </div>
        ` : ''}
      </div>
    `).join('');
  }

  function bindExampleSpeak() {
    blocksContainer.querySelectorAll('.ex-speak').forEach(btn => {
      btn.addEventListener('click', () => speak(btn.dataset.speak, lang));
    });
  }

  function renderWords(block) {
    const learned = getLearned(lang, block.id);
    let words = block.words;

    if (filterMode === 'learned') {
      words = words.filter(w => learned.has(w.id));
    } else if (filterMode === 'pending') {
      words = words.filter(w => !learned.has(w.id));
    }

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      words = words.filter(w =>
        w.word.toLowerCase().includes(term) ||
        w.translation.toLowerCase().includes(term) ||
        (w.examples && w.examples.some(e => e.toLowerCase().includes(term)))
      );
    }

    if (words.length === 0) {
      return '<p class="block-desc">No hay palabras que coincidan.</p>';
    }

    return `
      <div class="word-list">
        ${words.map((w, i) => {
          const wordPron = w.pron || extractParens(w.word);
          return `
          <div class="word-card ${learned.has(w.id) ? 'learned' : ''}" data-id="${w.id}">
            <div class="word-header">
              <div>
                <span class="word-main">${wordPron ? stripParens(w.word) : w.word}</span>
                <span class="word-translation">— ${w.translation}</span>
                ${wordPron ? `<span class="word-pron">${wordPron}</span>` : ''}
              </div>
              <span class="word-num">${w.num || (i + 1)}</span>
            </div>
            ${w.examples ? `
              <div class="word-examples">
                ${w.examples.map((ex, j) => exampleHtml(ex, j)).join('')}
              </div>
            ` : ''}
            <div class="word-actions">
              <button class="btn btn-speak" aria-label="Pronunciar ${w.word}" title="Pronunciar">🔊</button>
              <button class="btn btn-expand" aria-expanded="false">${learned.has(w.id) ? 'Repasar' : 'Ver ejemplos'}</button>
              <button class="btn btn-learn" aria-pressed="${learned.has(w.id)}">${learned.has(w.id) ? 'Aprendida' : 'Marcar aprendida'}</button>
            </div>
          </div>
        `;
        }).join('')}
      </div>
    `;
  }

  function attachWordEvents(block) {
    const learned = getLearned(lang, block.id);

    blocksContainer.querySelectorAll('.word-card').forEach(card => {
      const id = card.dataset.id;
      const expandBtn = card.querySelector('.btn-expand');
      const learnBtn = card.querySelector('.btn-learn');
      const speakBtn = card.querySelector('.btn-speak');
      const word = block.words.find(w => w.id === id);

      if (speakBtn && word) {
        speakBtn.addEventListener('click', () => speak(stripParens(word.word), lang));
      }

      expandBtn.addEventListener('click', () => {
        const expanded = card.classList.toggle('expanded');
        expandBtn.textContent = expanded ? 'Ocultar' : 'Ver ejemplos';
        expandBtn.setAttribute('aria-expanded', String(expanded));
      });

      learnBtn.addEventListener('click', () => {
        if (learned.has(id)) {
          learned.delete(id);
          card.classList.remove('learned');
          learnBtn.textContent = 'Marcar aprendida';
          learnBtn.setAttribute('aria-pressed', 'false');
        } else {
          learned.add(id);
          card.classList.add('learned');
          learnBtn.textContent = 'Aprendida';
          learnBtn.setAttribute('aria-pressed', 'true');
        }
        saveLearned(lang, block.id, learned);
        updateProgress();
      });
    });
  }

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterMode = btn.dataset.filter;
      filterBtns.forEach(b => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-pressed', String(b === btn));
      });
      renderBlock();
    });
  });

  if (searchBox) {
    searchBox.addEventListener('input', (e) => {
      searchTerm = e.target.value;
      renderBlock();
    });
  }

  renderNav();
  renderBlock();
  updateProgress();
}
