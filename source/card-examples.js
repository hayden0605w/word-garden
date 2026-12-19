const builtInExamples = new Map(/* CARD_EXAMPLE_DATA */);
const builtInExampleAudio = new Map(/* CARD_EXAMPLE_AUDIO */);
const capitalizedExampleWords = new Map();
for (const word of builtInExamples.keys()) {
  const lower = word.toLowerCase();
  if (word !== lower) capitalizedExampleWords.set(lower,word);
}

function builtInCardExample(word) {
  const key = String(word || '').trim();
  const lower = key.toLowerCase();
  return builtInExamples.get(key) ?? builtInExamples.get(reviewedWord(key) ?? lower) ??
    builtInExamples.get(capitalizedExampleWords.get(lower));
}

function cardExample(card) {
  const example = card.example?.en ? card.example : builtInCardExample(card.word);
  return example?.en ? example : undefined;
}

function cardExampleHtml(card, answer = false) {
  const example = cardExample(card);
  if (!example) return '';
  const en = esc(example.en);
  const sound = `<button type="button" class="example-audio" data-example="${en}" onclick="speakCardExample(this)" aria-label="聽例句">🔊 聽例句</button>`;
  const translation = example.zh ? `<p class="example-meaning">${zhText(example.zh)}</p>` : '';
  const sentence = `<p class="example-sentence" lang="en-US">${en}</p>`;
  if (answer) return `<aside class="card-example answer-example" aria-label="例句">
    <div class="example-top">${sentence}${sound}</div>
    ${translation}
  </aside>`;
  return `<details class="card-example"><summary>例句</summary>${sentence}${translation}${sound}</details>`;
}

function speakCardExample(button) {
  stopPronunciation();
  speakExample(button.dataset.example,++speechRequest);
}

function exampleAudioPath(sentence) {
  const file = builtInExampleAudio.get(sentence);
  return file ? `assets/example-audio/${file}` : undefined;
}

function showExampleFields(example) {
  document.getElementById('card-example-en').value = example?.en ?? '';
  document.getElementById('card-example-zh').value = example?.zh ?? '';
}

function exampleFromForm(word) {
  const example = normalizeCardExample({en:document.getElementById('card-example-en').value,
    zh:document.getElementById('card-example-zh').value});
  const builtIn = builtInCardExample(word);
  if (!example.en || (example.en === builtIn?.en && example.zh === builtIn?.zh)) return undefined;
  return example;
}

function hasRequiredExample(word,example) {
  return (!example && !!builtInCardExample(word)) || !!(example?.en && example.zh);
}
