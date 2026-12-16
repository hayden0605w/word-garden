const builtInExamples = new Map(/* CARD_EXAMPLE_DATA */);

function builtInCardExample(word) {
  const key = String(word || '').trim();
  return builtInExamples.get(key) ?? builtInExamples.get(reviewedWord(key) ?? key.toLowerCase());
}

function cardExample(card) {
  const example = card.example ?? builtInCardExample(card.word);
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
    ${translation ? `<details><summary>中文意思</summary>${translation}</details>` : ''}
  </aside>`;
  return `<details class="card-example"><summary>例句</summary>${sentence}${translation}${sound}</details>`;
}

function speakCardExample(button) {
  stopPronunciation();
  fallbackSpeech(button.dataset.example,false,++speechRequest,'no recording');
}

function showExampleFields(example) {
  document.getElementById('card-example-en').value = example?.en ?? '';
  document.getElementById('card-example-zh').value = example?.zh ?? '';
}

function exampleFromForm(word) {
  const example = normalizeCardExample({en:document.getElementById('card-example-en').value,
    zh:document.getElementById('card-example-zh').value});
  const builtIn = builtInCardExample(word);
  if ((!example.en && !builtIn) || (example.en === builtIn?.en && example.zh === builtIn?.zh)) return undefined;
  return example;
}
