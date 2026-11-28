const PHONICS_BUNDLE=/* PHONICS_DATA */;
const PHONICS_DATA=Object.fromEntries(Object.entries(PHONICS_BUNDLE.entries).map(([word,entry])=>{const segments=entry[0].map(([letters,ipa,cue,phones])=>({letters,ipa,cue:PHONICS_BUNDLE.texts[cue],phones:phones?phones.split(' '):[]}));return [word,{segments,parts:segments.map(s=>s.letters),focus:[],phonemes:segments.flatMap(s=>s.phones),note:PHONICS_BUNDLE.texts[entry[1]],kind:entry[2]}]}));
function spellingAid(word){const key=String(word||'').trim().toLowerCase();if(PHONICS_DATA[key])return PHONICS_DATA[key];return {parts:Array.from(String(word)),focus:[],kind:'spelling',note:'這個自訂字尚未有核對過的拆音資料。先看清楚字母順序，再跟整字錄音練習。'}}
function highlightSpelling(part,focus){const tokens=focus.filter(Boolean).slice().sort((a,b)=>b.length-a.length);let html='',i=0;while(i<part.length){const token=tokens.find(t=>part.slice(i,i+t.length).toLowerCase()===t.toLowerCase());if(token){html+='<mark>'+esc(part.slice(i,i+token.length))+'</mark>';i+=token.length}else{html+=esc(part[i]===' '?'␣':part[i]);i++}}return html}
function phonicsHtml(word){const aid=spellingAid(word);if(!aid.segments)return `<aside class="phonics-help" id="phonics-help"><h3>🧩 拼寫小提示</h3><div class="phonics-parts">${aid.parts.map(p=>`<span>${esc(p)}</span>`).join('')}</div><p>${zhText(aid.note)}</p></aside>`;const first=aid.segments.findIndex(s=>s.letters.trim()&&s.letters!=='-'),segment=aid.segments[first];return `<aside class="phonics-help" id="phonics-help"><div class="phonics-heading"><h3>🧩 ${aid.kind==='abbreviation'?'縮寫怎麼唸':'拆開拼讀'}</h3><button type="button" class="phonics-replay" data-word="${esc(encodeURIComponent(word))}" onclick="speak(decodeURIComponent(this.dataset.word))">🔊 再聽整字</button></div><div class="phonics-parts" aria-label="字母與聲音的對應">${aid.segments.map((part,i)=>part.letters===' '?'<i class="phonics-space" aria-label="單字間隔">／</i>':`<button type="button" class="phonics-segment ${part.ipa?'':'is-silent'}" data-word="${esc(encodeURIComponent(word))}" data-part="${i}" aria-pressed="${i===first}" onclick="showPhonicPart(this)"><b>${esc(part.letters)}</b><small>${part.ipa?'🔊 /'+esc(part.ipa)+'/':'不發音'}</small></button>`).join('')}</div><div class="phonics-cue" aria-live="polite"><strong>${esc(segment.letters)} ${segment.ipa?'/'+esc(segment.ipa)+'/':'不發音'}</strong> ${zhText(segment.cue)}</div><div class="phonics-tip">點字母或音標聽示範。</div><details class="phonics-notes"><summary>拼寫重點</summary><p>${zhText(aid.note)}</p></details></aside>`}
function showPhonicPart(button){const aid=spellingAid(decodeURIComponent(button.dataset.word)),segment=aid.segments?.[Number(button.dataset.part)];if(!segment)return;const box=button.closest('.phonics-help');box.querySelectorAll('.phonics-segment').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));box.querySelector('.phonics-cue').innerHTML=`<strong>${esc(segment.letters)} ${segment.ipa?'/'+esc(segment.ipa)+'/':'不發音'}</strong> ${zhText(segment.cue)}`;playPhonicSegment(segment)}
function showPhonics(button){if(!checked||!current||document.getElementById('phonics-help'))return;document.getElementById('feedback').insertAdjacentHTML('beforeend',phonicsHtml(current.word));placePhonicsAid();if(button){button.disabled=true;button.textContent='已顯示拼讀提示'}}

function placePhonicsAid(){if(typeof window==='undefined')return;const aid=document.getElementById('phonics-help'),slot=document.getElementById('study-phonics-slot'),feedback=document.getElementById('feedback');if(!aid||!slot||!feedback)return;const landscape=window.matchMedia('(orientation:landscape) and (min-width:760px) and (any-pointer:coarse)').matches;const target=landscape?slot:feedback;if(aid.parentElement!==target)target.appendChild(aid)}
if(typeof window!=='undefined')window.addEventListener('resize',placePhonicsAid);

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
  const fileCodes = soundCodes.join(' ') === 'aa r' ? ['ar'] : soundCodes;
  const clips = fileCodes.map(code =>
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
