const selectedCatalogCards = new Set();
let catalogPageCards = [];

function matchPastedWords(input, catalog) {
  const bySpelling = new Map(catalog.map(card => [card.word, card]));
  const byLowercase = new Map();
  const byAlias = new Map();
  for (const card of catalog) {
    const key = card.word.toLowerCase();
    if (!byLowercase.has(key)) byLowercase.set(key, []);
    byLowercase.get(key).push(card);
    for (const alias of card.aliases) {
      const name = alias.toLowerCase();
      if (!byAlias.has(name)) byAlias.set(name, new Set());
      byAlias.get(name).add(card);
    }
  }
  function resolve(text) {
    if (bySpelling.has(text)) return bySpelling.get(text);
    const key = text.toLowerCase();
    const headwords = byLowercase.get(key);
    const aliases = byAlias.get(key);
    if (headwords) return headwords.length === 1 ? headwords[0] : null;
    return aliases?.size === 1 ? [...aliases][0] : null;
  }
  const matched = new Map();
  const unresolved = new Set();
  for (const group of input.split(/[\r\n,，、;；\t]+/)) {
    const text = group.trim().replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
    if (!text) continue;
    const whole = resolve(text);
    if (whole) {
      matched.set(whole.id, whole);
      continue;
    }
    for (const term of text.split(' ')) {
      const card = resolve(term);
      if (card) matched.set(card.id, card);
      else unresolved.add(term);
    }
  }
  return {matched:[...matched.values()],unresolved:[...unresolved]};
}

function refreshCatalogSelection() {
  const counter = document.getElementById('catalog-selection-count');
  if (!counter) return;
  const collected = new Set(db.cards.map(card => card.word));
  for (const card of catalogData.words) {
    if (collected.has(card.word)) selectedCatalogCards.delete(card.id);
  }
  const count = selectedCatalogCards.size;
  counter.textContent = count ? `已選 ${count} 張` : '勾選想一起加入的字卡';
  document.getElementById('catalog-add-selected').disabled = !count;
  document.getElementById('catalog-clear-selected').hidden = !count;
  const uncollected = catalogPageCards.filter(card => !collected.has(card.word));
  const selectPage = document.getElementById('catalog-select-page');
  const allSelected = uncollected.length > 0 && uncollected.every(card => selectedCatalogCards.has(card.id));
  selectPage.disabled = !uncollected.length;
  selectPage.textContent = allSelected ? '取消本頁勾選' : '勾選本頁未加入';
  selectPage.setAttribute('aria-pressed', String(allSelected));
  for (const input of document.querySelectorAll('[data-select-card]')) {
    input.checked = selectedCatalogCards.has(input.dataset.selectCard);
  }
}

function toggleCatalogPage() {
  const collected = new Set(db.cards.map(card => card.word));
  const cards = catalogPageCards.filter(card => !collected.has(card.word));
  const selecting = cards.some(card => !selectedCatalogCards.has(card.id));
  for (const card of cards) {
    if (selecting) selectedCatalogCards.add(card.id);
    else selectedCatalogCards.delete(card.id);
  }
  refreshCatalogSelection();
}

function addCatalogCards(ids) {
  if (!catalogData) return {count:0,message:'字庫仍在讀取，請稍後再試。'};
  const wanted = new Set(ids);
  const existing = new Set(db.cards.map(card => card.word));
  const additions = catalogData.words.filter(card => wanted.has(card.id) && !existing.has(card.word));
  if (!additions.length) return {count:0,message:'這些字卡已在收藏裡。'};
  const available = Math.max(0, 2000 - db.cards.length);
  if (additions.length > available) {
    return {count:0,message:`收藏目前還可加入 ${available} 張，請減少這次的選取數量。`};
  }
  if (!cloudReady) return {count:0,message:'正在讀取收藏，請稍後再試。'};
  db.cards.push(...additions.map(card => ({
    id:makeDeviceId(), catalogId:card.id, word:card.word, zh:card.zh, emoji:card.emoji,
    image:'', due:0, interval:0, reps:0
  })));
  const saved = save();
  for (const card of additions) selectedCatalogCards.delete(card.id);
  const count = additions.length;
  const message = saved ? (count === 1 ? `✓ ${additions[0].word} 已加入練習。` : `✓ 已加入 ${count} 張字卡。`) :
    `已加入 ${count} 張字卡，本機儲存空間不足。`;
  return {count,message};
}

function addSelectedCatalogCards() {
  const result = addCatalogCards(selectedCatalogCards);
  if (result.count) catalogList();
  audioStatus(result.message);
}

async function openCatalogPaste() {
  const dialog = document.getElementById('catalog-paste');
  if (dialog.open) return;
  const input = document.getElementById('catalog-paste-input');
  input.value = '';
  updateCatalogPaste();
  dialog.showModal();
  input.focus();
  try {
    await loadCatalog();
    if (dialog.open) updateCatalogPaste();
  } catch {
    document.getElementById('catalog-paste-results').textContent = '字庫暫時無法載入。請關閉後再試一次。';
  }
}

let pastedCatalogIds = [];
function updateCatalogPaste() {
  const input = document.getElementById('catalog-paste-input');
  const results = document.getElementById('catalog-paste-results');
  const button = document.getElementById('catalog-paste-add');
  pastedCatalogIds = [];
  button.disabled = true;
  button.textContent = '加入練習';
  results.replaceChildren();
  if (!catalogData) {
    results.textContent = '正在讀取字庫…';
    return;
  }
  if (!input.value.trim()) return;
  const {matched,unresolved} = matchPastedWords(input.value,catalogData.words);
  const existing = new Set(db.cards.map(card => card.word));
  const newCards = matched.filter(card => !existing.has(card.word));
  const skipped = matched.length - newCards.length;
  pastedCatalogIds = newCards.map(card => card.id);
  const sections = [];
  if (newCards.length) sections.push(`<p><strong>可加入 ${newCards.length} 張</strong> ${newCards.map(card => esc(card.word)).join('、')}</p>`);
  if (skipped) sections.push(`<p>已有 ${skipped} 張，會自動略過。</p>`);
  if (unresolved.length) sections.push(`<p><strong>找不到或需確認大小寫</strong> ${unresolved.map(esc).join('、')}</p>`);
  results.innerHTML = sections.join('');
  button.disabled = !pastedCatalogIds.length;
  if (pastedCatalogIds.length) button.textContent = `加入 ${pastedCatalogIds.length} 張`;
}

function confirmCatalogPaste(event) {
  event.preventDefault();
  updateCatalogPaste();
  const result = addCatalogCards(pastedCatalogIds);
  if (!result.count) {
    document.getElementById('catalog-paste-results').insertAdjacentHTML('beforeend',`<p>${esc(result.message)}</p>`);
    return;
  }
  document.getElementById('catalog-paste').close();
  if (page === 'catalog') catalogList();
  if (page === 'cards') renderCards(document.getElementById('search')?.value ?? '');
  audioStatus(result.message);
}
