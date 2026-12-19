const PHONICS_BUNDLE=/* PHONICS_DATA */;
const PHONICS_EXPANSION=/* PHONICS_EXPANSION */;
const PHONICS_DATA=Object.fromEntries(Object.entries(PHONICS_BUNDLE.entries).map(([word,entry])=>{const segments=entry[0].map(([letters,ipa,cue,phones])=>({letters,ipa,cue:PHONICS_BUNDLE.texts[cue],phones:phones?phones.split(' '):[]}));return [word,{segments,parts:segments.map(s=>s.letters),focus:[],phonemes:segments.flatMap(s=>s.phones),note:PHONICS_BUNDLE.texts[entry[1]],kind:entry[2]}]}));

const weakPhonicVowels = new Set(['AH0', 'ER0', 'IY0', 'UW0']);

function expandedSpellingAid([pronunciation, groups, hasVariants]) {
  const phonemes = pronunciation.split(' ');
  let offset = 0;
  const segments = groups.map(([letters, length]) => {
    const phones = phonemes.slice(offset, offset + length);
    offset += length;
    const sounds = phones.map(phone =>
      PHONICS_EXPANSION.sounds[weakPhonicVowels.has(phone) ? phone : phone.replace(/[012]$/, '')]
    );
    const ipa = sounds.map(([symbol]) => symbol).join('');
    const cue = sounds.length === 1 ? PHONICS_BUNDLE.texts[sounds[0][1]] :
      sounds.length ? `把 ${sounds.map(([symbol]) => `/${symbol}/`).join('、')} 接起來唸。` :
        (/[a-z]/i.test(letters) ? '這裡不發音，拼寫時要記得寫。' : '這是拼寫符號，不另外發音。');
    return {letters, ipa, cue, phones};
  });
  let note = '先聽整字，再依順序把每段聲音接起來。';
  const silent = segments.filter(segment => !segment.ipa && /[a-z]/i.test(segment.letters));
  if (silent.length) note += `不發音的 ${silent.map(segment => segment.letters).join('、')} 也要寫出來。`;
  if (hasVariants) note += '這裡示範其中一種美式讀音。';
  return {segments, parts:segments.map(segment => segment.letters), focus:[], phonemes, note, kind:'phonics'};
}

function spellingAid(word) {
  const key = String(word || '').trim().toLowerCase();
  if (Object.hasOwn(PHONICS_DATA, key)) return PHONICS_DATA[key];
  if (Object.hasOwn(PHONICS_EXPANSION.entries, key)) return expandedSpellingAid(PHONICS_EXPANSION.entries[key]);
  return {parts:Array.from(String(word)), focus:[], kind:'spelling', note:'這個字目前提供拼寫順序。先看清楚字母，再跟著整字發音練習。'};
}
function highlightSpelling(part,focus){const tokens=focus.filter(Boolean).slice().sort((a,b)=>b.length-a.length);let html='',i=0;while(i<part.length){const token=tokens.find(t=>part.slice(i,i+t.length).toLowerCase()===t.toLowerCase());if(token){html+='<mark>'+esc(part.slice(i,i+token.length))+'</mark>';i+=token.length}else{html+=esc(part[i]===' '?'␣':part[i]);i++}}return html}
function phonicsHtml(word, forStudy=false){
  const aid=spellingAid(word), studyId=forStudy?' id="phonics-help"':'';
  if(!aid.segments)return `<aside class="phonics-help"${studyId}><h3>🧩 拼寫小提示</h3><div class="phonics-parts">${aid.parts.map(p=>`<span>${esc(p)}</span>`).join('')}</div><p>${zhText(aid.note)}</p></aside>`;const first=aid.segments.findIndex(s=>s.letters.trim()&&s.letters!=='-'),segment=aid.segments[first];return `<aside class="phonics-help"${studyId}><div class="phonics-heading"><h3>🧩 ${aid.kind==='abbreviation'?'縮寫怎麼唸':'拆開拼讀'}</h3><button type="button" class="phonics-replay" data-word="${esc(encodeURIComponent(word))}" onclick="speak(decodeURIComponent(this.dataset.word))">🔊 再聽整字</button></div><div class="phonics-parts" aria-label="字母與聲音的對應">${aid.segments.map((part,i)=>part.letters===' '?'<i class="phonics-space" aria-label="單字間隔">／</i>':`<button type="button" class="phonics-segment ${part.ipa?'':'is-silent'}" data-word="${esc(encodeURIComponent(word))}" data-part="${i}" aria-pressed="${i===first}" onclick="showPhonicPart(this)"><b>${esc(part.letters)}</b><small>${part.ipa?'🔊 /'+esc(part.ipa)+'/':'不發音'}</small></button>`).join('')}</div><div class="phonics-cue" aria-live="polite"><strong>${esc(segment.letters)} ${segment.ipa?'/'+esc(segment.ipa)+'/':'不發音'}</strong> ${zhText(segment.cue)}</div><div class="phonics-tip">點字母或音標聽示範。</div><details class="phonics-notes"><summary>拼寫重點</summary><p>${zhText(aid.note)}</p></details></aside>`}
function showPhonicPart(button){const aid=spellingAid(decodeURIComponent(button.dataset.word)),segment=aid.segments?.[Number(button.dataset.part)];if(!segment)return;const box=button.closest('.phonics-help');box.querySelectorAll('.phonics-segment').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));box.querySelector('.phonics-cue').innerHTML=`<strong>${esc(segment.letters)} ${segment.ipa?'/'+esc(segment.ipa)+'/':'不發音'}</strong> ${zhText(segment.cue)}`;playPhonicSegment(segment)}

function expandCatalogPhonics(details) {
  if (details.open && !details.querySelector('.phonics-help')) {
    details.insertAdjacentHTML('beforeend', phonicsHtml(decodeURIComponent(details.dataset.word)));
  }
}

function placePhonicsAid(){if(typeof window==='undefined')return;const aid=document.getElementById('phonics-help'),slot=document.getElementById('study-phonics-slot'),feedback=document.getElementById('feedback');if(!aid||!slot||!feedback)return;const landscape=window.matchMedia('(orientation:landscape) and (min-width:760px) and (any-pointer:coarse)').matches;const target=landscape?slot:feedback;if(aid.parentElement!==target)target.appendChild(aid)}
if(typeof window!=='undefined')window.addEventListener('resize',placePhonicsAid);

async function playPhonicSegment(segment) {
  stopPronunciation();
  if (!segment.ipa) {
    audioStatus('這一段不發音。', 1600);
    return;
  }
  const request = ++speechRequest;
  const url = new URL('assets/ipa/' + encodeURIComponent(segment.ipa) + '.mp3?v=kokoro-combinations', document.baseURI).href;
  try {
    await playPronunciationClip(url, false, request);
  } catch {
    if (request === speechRequest) audioStatus('這段暫時無法播放，請再點一次音標。', 3500);
  }
}
