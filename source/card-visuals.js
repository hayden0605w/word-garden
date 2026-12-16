const CARD_REVIEW=/* CARD_REVIEW_DATA */;
const illustratedExpansionWords = new Set(/* EXPANSION_ART_WORDS */);
const legacySeedEmoji = new Map([['bush', '🌿'], ['ocean', '🌊'], ['sky', '🌤️']]);
const REVIEW_LOWER = new Map();
for (const word of Object.keys(CARD_REVIEW)) {
  const key = word.toLowerCase();
  if (!REVIEW_LOWER.has(key)) REVIEW_LOWER.set(key, word);
}

function reviewedWord(word) {
  const key = word.toLowerCase();
  if (Object.hasOwn(CARD_REVIEW, word)) return word;
  if (Object.hasOwn(CARD_REVIEW, key)) return key;
  return REVIEW_LOWER.get(key);
}
function reviewedEntry(word) {return CARD_REVIEW[reviewedWord(String(word || '').trim())];}

function catalogArt(card, eager) {
  const word = String(card.word || '').trim();
  const key = word.toLowerCase();
  const original = reviewedWord(word);
  if (!original && !illustratedExpansionWords.has(key)) return '';
  const defaultEmoji = original ? CARD_REVIEW[original].originalEmoji : '📘';
  if (card.emoji && card.emoji !== defaultEmoji && card.emoji !== legacySeedEmoji.get(key)) return '';
  const folder = original ? 'base-art' : 'expansion-art';
  const filename = original ? original.replace(/[A-Z]/g, letter => '_' + letter.toLowerCase()) : key;
  const src = `assets/${folder}/${encodeURIComponent(filename)}.webp`;
  return `<img class="concept-illustration catalog-illustration" src="${esc(src)}" alt="" width="256" height="164" loading="${eager ? 'eager' : 'lazy'}" decoding="async">`;
}
function cardMeaning(card){const review=reviewedEntry(card.word);return review&&(!card.zh||card.zh===review.originalZh)?review.zh:card.zh}
function reviewSVG(content){return `<svg class="concept-illustration" viewBox="0 0 280 180" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><rect x="6" y="6" width="268" height="168" rx="22" fill="#f2f5e8"/>${content}</svg>`}
function numericArt(type,value){if(type==='number'){const n=Number(value),dots=n<=10?Array.from({length:n},(_,i)=>`<circle cx="${100+(i%5)*20}" cy="${126+Math.floor(i/5)*18}" r="6" fill="#dc8469"/>`).join(''):'';return reviewSVG(`<text x="140" y="${n<=10?96:116}" text-anchor="middle" fill="#285c45" font-size="${n>=1000000?44:66}" font-weight="700">${n.toLocaleString('zh-TW')}</text>${dots}`)}if(type==='ordinal')return reviewSVG([1,2,3].map((n,i)=>`<rect x="${32+i*76}" y="55" width="64" height="73" rx="12" fill="${n===Number(value)?'#285c45':'#dfe7d3'}"/><text x="${64+i*76}" y="103" text-anchor="middle" font-size="37" font-weight="700" fill="${n===Number(value)?'#fffdf6':'#89957c'}">${n}</text>`).join(''));if(type==='fraction'){const half=value==='2';return reviewSVG(`<circle cx="140" cy="90" r="58" fill="#dfe7d3"/><path d="M140 90V32A58 58 0 ${half?'0 1 140 148':'0 1 198 90'}Z" fill="#dc8469"/><path d="M140 32v116${half?'':'M82 90h116'}" stroke="#fffdf6" stroke-width="4"/>`)}return ''}
function calendarArt(type,value){const n=Number(value);if(type==='month')return reviewSVG(`<rect x="69" y="24" width="142" height="132" rx="13" fill="#fffdf6" stroke="#c7d5b8" stroke-width="3"/><path d="M70 55h140" stroke="#285c45" stroke-width="27"/><text x="140" y="118" text-anchor="middle" fill="#285c45" font-size="48" font-weight="700">${n}</text><path d="M98 20v19m84-19v19" stroke="#91a780" stroke-width="7" stroke-linecap="round"/>`);return reviewSVG(`${['1','2','3','4','5','6','7'].map((label,i)=>`<rect x="${17+i*35}" y="75" width="31" height="44" rx="8" fill="${i+1===n?'#285c45':'#dfe7d3'}"/><text x="${32.5+i*35}" y="105" text-anchor="middle" font-size="21" fill="${i+1===n?'#fffdf6':'#819074'}">${label}</text>`).join('')}`)}
function reviewedArt(card){const review=reviewedEntry(card.word);if(!review)return '';if(card.emoji&&card.emoji!==review.originalEmoji)return '';const complete=unifiedSceneArt(card.word);if(complete)return complete;let visual='';if(review.symbol.startsWith('@')){const [type,value]=review.symbol.slice(1).split(':');visual=type==='object'?objectArt(value):type==='color'?reviewSVG(`<circle cx="140" cy="90" r="55" fill="${esc(value)}" stroke="#b8c4af" stroke-width="3"/>`):type==='spatial'?spatialArt(card.word):['number','ordinal','fraction'].includes(type)?numericArt(type,value):calendarArt(type,value)}else visual=`<span class="review-symbol" style="--symbol-count:${visualSymbolCount(review.symbol)}" aria-hidden="true">${esc(review.symbol)}</span>`;return visual}

const OBJECT_SCENES={
 sugar:'<path d="M90 84l31-15 30 15-30 17Z" fill="white" stroke="#9ca98f" stroke-width="3"/><path d="M90 84v34l31 17v-34m0 34 30-17V84" fill="#eef0e7" stroke="#9ca98f" stroke-width="3"/><path d="M139 108l29-14 29 14-29 16Z" fill="white" stroke="#9ca98f" stroke-width="3"/><path d="M139 108v29l29 15v-28m0 28 29-15v-29" fill="#eef0e7" stroke="#9ca98f" stroke-width="3"/>',
 guava:'<path d="M89 47C46 66 55 142 108 147c56 5 86-61 47-94-21-18-46-20-66-6" fill="#a6cb6d"/><path d="M159 46c-31 8-48 74-4 101 40 13 71-20 59-63-8-26-35-45-55-38" fill="#f0f2cc" stroke="#83ad54" stroke-width="6"/><ellipse cx="175" cy="98" rx="18" ry="27" fill="#f4bfd0"/><g fill="#b99078"><circle cx="168" cy="92" r="2"/><circle cx="177" cy="104" r="2"/><circle cx="179" cy="87" r="2"/><circle cx="169" cy="112" r="2"/></g><path d="M115 40q-12-28 28-19-7 23-28 19" fill="#709d45"/>',
 papaya:'<path d="M135 28c-12 24-53 64-41 103 12 34 70 31 88 1 22-38-18-80-23-105Z" fill="#ef9f4b" stroke="#8faf50" stroke-width="7"/><ellipse cx="140" cy="104" rx="20" ry="37" fill="#e6b06c"/><g fill="#483d36"><circle cx="134" cy="85" r="4"/><circle cx="145" cy="92" r="4"/><circle cx="131" cy="104" r="4"/><circle cx="147" cy="109" r="4"/><circle cx="138" cy="118" r="4"/><circle cx="142" cy="130" r="4"/></g>',
 bun:'<path d="M62 114c-2-92 157-92 156 0v20H62Z" fill="#dbad70"/><path d="M84 86q53-29 109 0m-91-21 12 22m25-29 2 21m24-17-9 21" fill="none" stroke="#f4d5a5" stroke-width="8" stroke-linecap="round"/>',
 seesaw:'<path d="M140 104l-28 49h56Z" fill="#9eb47c"/><path d="M54 100l174-33" stroke="#b18c66" stroke-width="12" stroke-linecap="round"/><circle cx="72" cy="68" r="15" fill="#df8c75"/><path d="M72 84v13" stroke="#df8c75" stroke-width="9"/><circle cx="209" cy="36" r="15" fill="#83aabf"/><path d="M209 52v17" stroke="#83aabf" stroke-width="9"/>',
 swing:'<path d="M78 152V37h125v115" fill="none" stroke="#a7b580" stroke-width="10" stroke-linecap="round"/><path d="M106 38v84m70-84v84" stroke="#b18c66" stroke-width="4"/><path d="M97 123h89" stroke="#df8c75" stroke-width="10" stroke-linecap="round"/>',
 stairs:'<path d="M54 149h40v-30h40V89h40V59h49" fill="none" stroke="#91a580" stroke-width="13" stroke-linejoin="round"/><path d="M54 156h175" stroke="#c9d5b8" stroke-width="3"/>',
 refrigerator:'<rect x="94" y="24" width="93" height="132" rx="9" fill="#e9eeea" stroke="#91a8a7" stroke-width="5"/><path d="M95 73h90" stroke="#91a8a7" stroke-width="4"/><path d="M109 42v16m0 32v32" stroke="#527c57" stroke-width="6" stroke-linecap="round"/>',
 eraser:'<path d="M72 108l45-51h91l-46 67H90Z" fill="#e8a19b"/><path d="M72 108l18 16h72l-16 22H88l-26-22Z" fill="#f2d4ce"/><path d="M145 57h63l-46 67h-63Z" fill="#8cb2bb"/>',
 tape:'<ellipse cx="120" cy="82" rx="49" ry="42" fill="#dcc899"/><ellipse cx="120" cy="82" rx="24" ry="20" fill="#f2f5e8"/><path d="M157 110q29 35 65 16v20q-53 16-76-29Z" fill="#e6d6b2"/><path d="M79 106q36 45 80 0" fill="none" stroke="#baa779" stroke-width="5"/>',
 towel:'<path d="M79 33h107v118H79Z" fill="#8fbfc0"/><path d="M79 126h107m-107 9h107" stroke="#e8f0e7" stroke-width="5"/><path d="M79 151v9m13-9v9m13-9v9m13-9v9m13-9v9m13-9v9m13-9v9m13-9v9" stroke="#8fbfc0" stroke-width="3"/>',
 glue:'<path d="M119 28h42v35h-42Z" fill="#dc8d6b"/><path d="M108 59h64l16 30v61H92V89Z" fill="#e2ebe1" stroke="#99ad92" stroke-width="4"/>',
 bottle:'<rect x="123" y="25" width="34" height="19" rx="4" fill="#7395a0"/><path d="M124 44v28L99 92v56h82V92l-25-20V44Z" fill="#bbd8db" stroke="#7ca8ae" stroke-width="4"/><path d="M110 100v35" stroke="#e9f3ed" stroke-width="7" stroke-linecap="round"/>',
 lake:'<path d="M53 116c-3-49 37-77 86-59 31-33 89-11 88 31 29 35-27 79-61 56-49 24-102 4-113-28" fill="#9dc6ce"/><path d="M76 32l-34 34h68Z" fill="#abc58b"/><path d="M180 32l-27 28h55Z" fill="#abc58b"/><path d="M91 100h42m18 18h42m-89 15h32" stroke="#d4e8e5" stroke-width="4" stroke-linecap="round"/>',
 river:'<path d="M53 12h174v156H53Z" fill="#dce8cc"/><path d="M138 12c-83 43 95 58 3 96-47 20-15 43-1 60" fill="none" stroke="#9dc6ce" stroke-width="37"/><path d="M136 48l-6 10m28 22-6 10m-30 46 6 10" stroke="#e6f1eb" stroke-width="5" stroke-linecap="round"/>'
};
function objectArt(name){return OBJECT_SCENES[name]?reviewSVG(OBJECT_SCENES[name]):''}

function visualSymbolCount(text){try{return Math.max(1,[...new Intl.Segmenter('zh',{granularity:'grapheme'}).segment(text)].length)}catch{return Math.max(1,Array.from(text).length)}}
