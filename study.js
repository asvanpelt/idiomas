const LANG_KEY = 'study-lang';
const THEME_KEY = 'study-theme';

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
    btn.classList.toggle('active', btn.dataset.theme === theme);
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
      <button class="nav-btn ${b.id === activeBlock ? 'active' : ''}" data-block="${b.id}">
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
  }

  function renderGrammar(grammar) {
    return grammar.map(g => `
      <div class="grammar-section">
        <h3 class="grammar-title">${g.title}</h3>
        <div class="grammar-content">${g.content}</div>
      </div>
    `).join('');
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
        ${words.map((w, i) => `
          <div class="word-card ${learned.has(w.id) ? 'learned' : ''}" data-id="${w.id}">
            <div class="word-header">
              <div>
                <span class="word-main">${w.word}</span>
                <span class="word-translation">— ${w.translation}</span>
              </div>
              <span class="word-num">${w.num || (i + 1)}</span>
            </div>
            ${w.examples ? `
              <div class="word-examples">
                ${w.examples.map(ex => `<div class="example">${ex}</div>`).join('')}
              </div>
            ` : ''}
            <div class="word-actions">
              <button class="btn btn-expand">${learned.has(w.id) ? 'Repasar' : 'Ver ejemplos'}</button>
              <button class="btn btn-learn">${learned.has(w.id) ? 'Aprendida' : 'Marcar aprendida'}</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function attachWordEvents(block) {
    const learned = getLearned(lang, block.id);

    blocksContainer.querySelectorAll('.word-card').forEach(card => {
      const id = card.dataset.id;
      const expandBtn = card.querySelector('.btn-expand');
      const learnBtn = card.querySelector('.btn-learn');

      expandBtn.addEventListener('click', () => {
        card.classList.toggle('expanded');
        expandBtn.textContent = card.classList.contains('expanded') ? 'Ocultar' : 'Ver ejemplos';
      });

      learnBtn.addEventListener('click', () => {
        if (learned.has(id)) {
          learned.delete(id);
          card.classList.remove('learned');
          learnBtn.textContent = 'Marcar aprendida';
        } else {
          learned.add(id);
          card.classList.add('learned');
          learnBtn.textContent = 'Aprendida';
        }
        saveLearned(lang, block.id, learned);
        updateProgress();
      });
    });
  }

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterMode = btn.dataset.filter;
      filterBtns.forEach(b => b.classList.toggle('active', b === btn));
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
