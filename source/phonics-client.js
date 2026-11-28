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

let privatePhonicsUrls = new Map();

function privatePhonicsStorage(mode, action) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('wordgarden-private-phonics', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('packs');
    open.onblocked = () => reject(new Error('請關閉其他單字小花園分頁後再試。'));
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const transaction = db.transaction('packs', mode);
      const request = action(transaction.objectStore('packs'));
      transaction.oncomplete = () => {
        db.close();
        resolve(request.result);
      };
      transaction.onabort = () => {
        db.close();
        reject(transaction.error);
      };
    };
  });
}

function parsePrivatePhonicsPack(text) {
  const pack = JSON.parse(text);
  if (pack?.format !== 'wordgarden-private-ipa-v1' || !pack.clips ||
      typeof pack.clips !== 'object' || Array.isArray(pack.clips)) {
    throw new Error('請選擇單字小花園的個人 IPA 音檔包。');
  }
  const sounds = new Set(Object.values(PHONICS_DATA).flatMap(aid =>
    aid.segments.filter(segment => segment.ipa).map(segment => segment.ipa)));
  const clips = {};
  for (const ipa of sounds) {
    const hasClip = Object.hasOwn(pack.clips, ipa);
    // Packs generated before the connected /ən/ sample can still supply all their original sounds.
    if (!hasClip && ipa === 'ən') continue;
    const encoded = hasClip && pack.clips[ipa];
    if (typeof encoded !== 'string' || encoded.length > 320000) {
      throw new Error('這份音檔包缺少拼讀音檔或格式不正確。');
    }
    const bytes = Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
    const hasId3 = bytes[0] === 73 && bytes[1] === 68 && bytes[2] === 51;
    const hasMp3Frame = bytes[0] === 255 && (bytes[1] & 224) === 224;
    if (bytes.length < 256 || (!hasId3 && !hasMp3Frame)) {
      throw new Error('這份音檔包含有無法辨識的 MP3。');
    }
    clips[ipa] = new Blob([bytes], {type: 'audio/mpeg'});
  }
  return clips;
}

function setPrivatePhonicsPack(clips) {
  for (const url of privatePhonicsUrls.values()) URL.revokeObjectURL(url);
  privatePhonicsUrls = new Map(Object.entries(clips ?? {}).map(([ipa, sound]) =>
    [ipa, URL.createObjectURL(sound)]));
}

function updatePrivatePhonicsStatus(message) {
  document.getElementById('private-phonics-status').textContent = message ??
    (privatePhonicsRecord?.change ? '個人音檔等待加密同步。' :
      privatePhonicsUrls.size ? (privatePhonicsAccount ? '目前使用已同步的個人拼讀音檔。' :
        '目前使用本機個人拼讀音檔。') : '目前使用網站內建的拼讀音檔。');
  document.getElementById('private-phonics-remove').hidden = !privatePhonicsUrls.size;
}

function showPrivatePhonicsSettings() {
  const dialog = document.getElementById('private-phonics-settings');
  if (!dialog.open) dialog.showModal();
}

async function importPrivatePhonics(file) {
  if (!file) return;
  if (file.size > 8 * 1024 * 1024) throw new Error('音檔包太大，請選擇個人 IPA 的 JSON 檔。');
  const clips = parsePrivatePhonicsPack(await file.text());
  await storePrivatePhonicsChoice(clips);
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  window.addEventListener('DOMContentLoaded', async () => {
    const input = document.getElementById('private-phonics-file');
    const remove = document.getElementById('private-phonics-remove');
    if (!input || !remove) return;
    if (new URL(document.URL).searchParams.get('audio') === 'import') showPrivatePhonicsSettings();
    input.addEventListener('change', async () => {
      input.disabled = true;
      remove.disabled = true;
      try {
        await importPrivatePhonics(input.files[0]);
        updatePrivatePhonicsStatus();
      } catch (error) {
        updatePrivatePhonicsStatus(error.message || '無法儲存音檔包，請再試一次。');
      } finally {
        input.value = '';
        input.disabled = false;
        remove.disabled = false;
      }
    });
    remove.addEventListener('click', async () => {
      input.disabled = true;
      remove.disabled = true;
      try {
        await storePrivatePhonicsChoice(null);
        updatePrivatePhonicsStatus();
      } catch {
        updatePrivatePhonicsStatus('無法移除個人音檔，請再試一次。');
      } finally {
        input.disabled = false;
        remove.disabled = false;
      }
    });
  }, {once: true});
}

const connectedPhonicFiles = new Map([
  ['aa r', 'ar'],
  ['ax n', 'schwa-n']
]);

function playPhonicSegment(segment) {
  stopPronunciation();
  if (!segment.phones.length) {
    audioStatus('這一段不發音。', 1600);
    return;
  }
  const request = ++speechRequest;
  const soundCodes = segment.phones.map(phone =>
    phone === 'AH0' ? 'ax' : phone.replace(/[012]/g, '').toLowerCase()
  );
  const connectedFile = connectedPhonicFiles.get(soundCodes.join(' '));
  const fileCodes = connectedFile ? [connectedFile] : soundCodes;
  const privateClip = privatePhonicsUrls.get(segment.ipa);
  const clips = privateClip ? [privateClip] : fileCodes.map(code =>
    new URL('assets/phonemes/' + code + '.mp3?v=ar-l-v5-20261128', document.baseURI).href
  );
  const audio = new Audio();
  let clipIndex = 0;
  let timeout = null;
  let finished = false;
  playingAudio = audio;

  function finish() {
    finished = true;
    clearTimeout(timeout);
    if (request !== speechRequest) return;
    if (playingAudio === audio) playingAudio = null;
    clearAudioStatus();
  }

  function failed() {
    if (finished || request !== speechRequest) return;
    finish();
    audio.pause();
    audioStatus('這段暫時無法播放，請再點一次音標。', 3500);
  }

  function playNext() {
    clearTimeout(timeout);
    if (finished || request !== speechRequest) return;
    if (clipIndex === clips.length) {
      finish();
      return;
    }
    audio.src = clips[clipIndex++];
    timeout = setTimeout(() => {
      if (request !== speechRequest) return;
      audio.pause();
      failed();
    }, 15000);
    try {
      const playback = audio.play();
      if (playback) playback.catch(failed);
    } catch {
      failed();
    }
  }

  audio.onplaying = () => {
    if (!finished && request === speechRequest) audioStatus('🔊 發音示範播放中', 0);
  };
  audio.onended = playNext;
  audio.onerror = failed;
  audio.onpause = () => {
    if (request !== speechRequest) clearTimeout(timeout);
  };
  playNext();
}
