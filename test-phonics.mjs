import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {bytesToBase64, seal, unseal} from './source/gist-core.mjs';
const bundle=JSON.parse(fs.readFileSync('source/phonics-data.json','utf8'));
const data=Object.fromEntries(Object.entries(bundle.entries).map(([w,e])=>{const segments=e[0].map(([letters,ipa,cue,phones])=>({letters,ipa,cue:bundle.texts[cue],phones:phones?phones.split(' '):[]}));return [w,{segments,parts:segments.map(s=>s.letters),phonemes:segments.flatMap(s=>s.phones),note:bundle.texts[e[1]],kind:e[2]}]}));
const catalog=JSON.parse(fs.readFileSync('_site/assets/catalog.json','utf8'));
for(const card of catalog.words.filter(card=>!card.expanded))assert(data[card.word.toLowerCase()],card.word);
const reference=JSON.parse(fs.readFileSync('source/phonics-reference.json','utf8'));for(const [word,aid] of Object.entries(data))assert.deepEqual(aid.phonemes,reference.phonemes[word],word);
for(const [word,aid] of Object.entries(data)){
 assert.equal(aid.parts.join('').toLowerCase(),word,word);assert(aid.note.trim(),word);assert(aid.segments?.length,word);
 assert.equal(aid.segments.map(s=>s.letters).join('').toLowerCase(),word);
 assert.deepEqual(aid.segments.flatMap(s=>s.phones),aid.phonemes,word);
 for(const s of aid.segments){assert(s.cue.trim(),word);assert.equal(Boolean(s.ipa),s.phones.length>0,word)}
}
assert.deepEqual(data.river.parts,['r','i','v','er']);assert.deepEqual(data.river.segments.map(x=>x.ipa),['r','ɪ','v','ɚ']);
assert.deepEqual(data.teacher.parts,['t','ea','ch','er']);assert.deepEqual(data.blue.parts,['b','l','ue']);
assert.equal(data.cake.segments.at(-1).ipa,'');assert.equal(data.give.segments.find(x=>x.letters==='i').ipa,'ɪ');assert.equal(data.said.segments.find(x=>x.letters==='ai').ipa,'e');assert.equal(data.busy.segments.find(x=>x.letters==='u').ipa,'ɪ');
assert.equal(data.happy.segments.at(-1).ipa, 'i');
assert.equal(data.bird.segments.find(part => part.letters === 'ir').ipa, 'ɝː');
assert.equal(data.boy.segments.at(-1).ipa, 'ɔɪ');
assert.deepEqual(data.mountain.parts, ['m','ou','n','t','ain']);
assert.equal(data.mountain.segments[2].ipa, 'n');
assert.equal(data.mountain.segments.at(-1).ipa, 'ən');
assert.deepEqual(data.nine.segments.map(part => part.ipa), ['n','aɪ','n','']);

assert.equal(data['a.m.'].kind,'abbreviation');assert.equal(data['mr.'].segments.length,1);assert.equal(data['t-shirt'].segments[0].cue,'這裡唸字母名稱。');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const expansion = JSON.parse(fs.readFileSync('source/phonics-expansion.json', 'utf8'));
const ctx={esc,zhText:esc,reviewedWord:()=>undefined,document:{getElementById(){return null}},checked:false,current:null};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('source/phonics-client.js','utf8')
  .replace('/* PHONICS_DATA */',JSON.stringify(bundle))
  .replace('/* PHONICS_EXPANSION */',JSON.stringify(expansion)),ctx);
for (const card of catalog.words.filter(card => card.expanded)) {
  const word = card.word.toLowerCase();
  const aid = ctx.spellingAid(word);
  assert(aid.segments?.length, `${word} is missing phonics`);
  assert.equal(aid.parts.join('').toLowerCase(), word);
  assert(aid.note.trim(), word);
  assert.equal(aid.segments.flatMap(segment => segment.phones).join(' '), aid.phonemes.join(' '), word);
  for (const segment of aid.segments) {
    assert(segment.cue.trim(), word);
    assert.equal(Boolean(segment.ipa), segment.phones.length > 0, word);
    for (const phone of segment.phones) {
      const code = (phone === 'AH0' ? 'ax' : phone.replace(/[012]$/, '')).toLowerCase();
      assert(fs.existsSync('_site/assets/phonemes/' + code + '.mp3'), `${word}: missing ${code} audio`);
    }
  }
}
for (const [word, expected] of [
  ['abandon', 'a:ə b:b a:æ n:n d:d o:ə n:n'],
  ['sustainable', 's:s u:ə s:s t:t ai:eɪ n:n a:ə b:b le:əl'],
  ['debt', 'd:d e:e b: t:t'],
  ['iron', 'i:aɪ ro:ɚ n:n'],
  ['bass', 'b:b a:eɪ ss:s'],
  ['record', 'r:r e:e c:k or:ɚ d:d'],
]) {
  assert.equal(ctx.spellingAid(word).segments.map(({letters, ipa}) => `${letters}:${ipa}`).join(' '), expected, word);
}
const html=vm.runInContext('phonicsHtml("river")',ctx);assert.equal((html.match(/data-part=/g)||[]).length,4);assert(html.includes('/ɪ/'));assert(html.includes('/ɚ/'));assert(html.includes('showPhonicPart(this)'));assert(!vm.runInContext('phonicsHtml("<script>")',ctx).includes('<script>'));
const buttons=[0,1,2,3].map(i=>({dataset:{word:'river',part:String(i)},setAttribute(k,v){this[k]=v;}}));let cue={innerHTML:''};const box={querySelectorAll:()=>buttons,querySelector:()=>cue};for(const b of buttons)b.closest=()=>box;const realPhonicPlayer=ctx.playPhonicSegment;let selectedSound=null;ctx.playPhonicSegment=segment=>{selectedSound=segment};ctx.testButton=buttons[3];vm.runInContext('showPhonicPart(testButton)',ctx);assert(cue.innerHTML.includes('/ɚ/'));assert(cue.innerHTML.includes('捲舌'));assert.equal(buttons[3]['aria-pressed'],'true');assert.equal(buttons[0]['aria-pressed'],'false');assert.equal(selectedSound.ipa,'ɚ');
assert(vm.runInContext('phonicsHtml("constructor")',ctx).includes('拼寫小提示'));
assert(ctx.phonicsHtml('sustainable').includes('拆開拼讀'));
const template = fs.readFileSync('source/index.template.html', 'utf8');
assert(template.includes('ontoggle="expandCatalogPhonics(this)"><summary>拼讀提示</summary>'));
for (const [word, target] of [['mountain','/ən/'],['nine','/n/'],['sustainable','/eɪ/']]) {
  const card = {
    open:false, dataset:{word}, body:'',
    querySelector() {return this.body || null;},
    insertAdjacentHTML(_where, html) {this.body += html;}
  };
  ctx.expandCatalogPhonics(card);
  assert.equal(card.body, '');
  card.open = true;
  ctx.expandCatalogPhonics(card);
  ctx.expandCatalogPhonics(card);
  assert(card.body.includes(target));
  assert(!card.body.includes('id="phonics-help"'), 'Catalog cards must not use the study panel ID');
  assert.equal(card.body.match(/class="phonics-help"/g)?.length, 1);
}

const keyboardFunctions = template.slice(template.indexOf('function focusAnswer('), template.indexOf('function setKeyboardMode('));
const answerFunctions = template.slice(template.indexOf('function showLetterHints('), template.indexOf('function rate('));
assert(!template.includes('看提示'));
const exampleRows = fs.readFileSync('source/card-examples.tsv','utf8').trimEnd().split(/\r?\n/)
  .map(line => {const [word,en,zh] = line.split('\t'); return [word,{en,zh}];});
const recordedExamples = Object.entries(JSON.parse(fs.readFileSync('example-audio-parts/catalog.json','utf8')));
vm.runInContext(fs.readFileSync('source/card-examples.js','utf8')
  .replace('/* CARD_EXAMPLE_DATA */',JSON.stringify(exampleRows))
  .replace('/* CARD_EXAMPLE_AUDIO */',JSON.stringify(recordedExamples.map(([,clip])=>[clip.sentence,clip.file]))),ctx);
const voices = {female:0,male:0};
assert.equal(recordedExamples.length,exampleRows.length);
for (const [word,{sentence,file,voice}] of recordedExamples) {
  voices[voice]++;
  assert.equal(ctx.cardExample({word}).en,sentence,word);
  const path = `assets/example-audio/${file}`;
  assert.equal(ctx.exampleAudioPath(sentence),path,word);
  assert(fs.statSync(`_site/${path}`).size>500,word);
}
assert(Math.abs(voices.female-voices.male)<=1);
const birdExample = ctx.cardExample({word:'bird'}).en;
const birdPath = ctx.exampleAudioPath(birdExample);
assert.equal(ctx.exampleAudioPath('A custom example.'), undefined);
assert.equal(ctx.exampleAudioPath(birdExample),birdPath);
console.log(`PASS: ${recordedExamples.length} fixed example recordings (${voices.female} female, ${voices.male} male)`);
assert.equal(ctx.cardExample({word:'my'}).en,'This is my blue bag.');
assert.notEqual(ctx.cardExample({word:'May'}).en,ctx.cardExample({word:'may'}).en);
assert.equal(ctx.cardExample({word:'false'}).en,ctx.cardExample({word:'FALSE'}).en);
for (const card of catalog.words) assert(ctx.cardExample(card)?.zh, `${card.word} is missing a bilingual example`);
assert.equal(ctx.cardExample({word:'river',example:{en:'',zh:''}}).en,ctx.cardExample({word:'river'}).en);
assert(ctx.cardExampleHtml({word:'river',example:{en:'<b>River</b>',zh:'河流'}}).includes('&lt;b&gt;'));
const revealedExample = ctx.cardExampleHtml({word:'river'},true);
assert(revealedExample.includes('example-meaning'));
assert(!revealedExample.includes('<details'));
assert.equal(ctx.hasRequiredExample('my',undefined),true);
assert.equal(ctx.hasRequiredExample('hello there',undefined),false);
assert.equal(ctx.hasRequiredExample('hello there',{en:'Hello there!',zh:''}),false);
assert.equal(ctx.hasRequiredExample('hello there',{en:'Hello there!',zh:'你好！'}),true);
vm.runInContext(keyboardFunctions + answerFunctions, ctx);

for (const [answers, continueAction] of [
  [['blue'], 'rate(2)">我記住了！'],
  [['blu', 'blue'], 'rate(1)">提示後想起來了'],
  [['blu', 'blou'], 'rate(0)">等一下再練一次']
]) {
  const plays = [];
  const nodes = Object.fromEntries(['answer','garden-keyboard','keyboard-mode','feedback','actions'].map(id => [id, {
    innerHTML: '',
    insertAdjacentHTML(where, html) { this.innerHTML += html; }
  }]));
  Object.assign(nodes.answer, {value: '', disabled: false, focus() { this.focused = true; }});
  nodes['garden-keyboard'].hidden = true;
  const keys = [...'ableu'].map(key => ({
    dataset: {key},
    classList: {toggle(name, active) { this[name] = active; }},
    setAttribute() {},
    removeAttribute() {},
    disabled: false
  }));
  Object.assign(ctx, {
    checked: false, usedLetterHint: false, current: {word:'blue', zh:'藍色'},
    cardMeaning: card => card.zh,
    speak(...args) { plays.push(args); },
    document: {getElementById: id => nodes[id], querySelectorAll: () => keys}
  });

  nodes.answer.value = ' ';
  ctx.check();
  assert.equal(ctx.usedLetterHint, false);
  assert.equal(ctx.checked, false);
  nodes.answer.value = answers[0];
  ctx.check();
  if (answers.length === 2) {
    assert.equal(ctx.usedLetterHint, true);
    assert.equal(ctx.checked, false);
    assert.equal(nodes.answer.disabled, false);
    assert.equal(nodes.answer.value, '');
    assert(nodes.answer.focused);
    assert.equal(nodes['garden-keyboard'].hidden, false);
    assert.equal(keys.filter(key => key.classList['hint-key']).map(key => key.dataset.key).join(''), 'bleu');
    assert(keys.every(key => !key.disabled));
    assert.match(nodes.feedback.innerHTML, /再試一次/);
    assert(!nodes.feedback.innerHTML.includes('answer-word'));
    assert(!nodes.feedback.innerHTML.includes('phonics-help'));
    assert(!nodes.feedback.innerHTML.includes('The sky is blue today.'));
    assert.equal(plays.length, 0);
    ctx.enterGardenKey('enter');
    assert.equal(ctx.checked, false);
    nodes.answer.value = answers[1];
    ctx.enterGardenKey('enter');
  }

  ctx.check();
  assert.equal(ctx.checked, true);
  assert.equal(nodes.answer.disabled, true);
  assert.equal((nodes.feedback.innerHTML.match(/id="phonics-help"/g)||[]).length,1);
  assert.match(nodes.feedback.innerHTML, />blue</);
  assert.match(nodes.feedback.innerHTML, /The sky is blue today\./);
  assert(nodes.actions.innerHTML.includes(continueAction));
  assert.deepEqual(plays, [['blue',false,'The sky is blue today.']]);
}
console.log('PASS: 1211 catalog entries; '+Object.keys(data).length+' complete sound hints; segments, exceptions, abbreviations, interactive cues, safe fallback and retry flow');

const recordings = [];
const utterances = [];
class WordAudio {
  constructor(url) { this.url = url; recordings.push(this); }
  play() { this.onplaying?.(); return Promise.resolve(); }
  pause() { this.onpause?.(); }
  end() { this.ended = true; this.onpause?.(); this.onended?.(); }
}
const speechSynthesis = {
  getVoices: () => [],
  speak: utterance => utterances.push(utterance),
  cancel() {}
};
const wordSpeech = vm.createContext({
  Audio:WordAudio, setTimeout, clearTimeout, speechSynthesis, window:{speechSynthesis},
  SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
  exampleAudioPath: () => undefined,
  stopGardenCall() {},
  catalogData:{words:[{word:'stroll',expanded:true,audioReady:false}]},
  document:{getElementById:()=>null}, console:{warn() {}}
});
vm.runInContext('let speechRequest=0, playingAudio=null;' +
  template.slice(template.indexOf('let audioStatusTimer='),template.indexOf('let navigationId=')),wordSpeech);
wordSpeech.audioStatus = () => {};
wordSpeech.lookupAudio = async word => {
  if (word === 'stroll') throw Error('no recording');
  return [{url:word === 'abandon' ? '/assets/word-audio/abandon.mp3' : `/audio/${word}.mp3`}];
};
const phrase = 'The sky is blue today.';
async function beginWordRecording(example) {
  const finished = wordSpeech.speak('blue',false,example);
  await new Promise(setImmediate);
  return {finished,audio:recordings.at(-1)};
}
const wordPlayback = await beginWordRecording(phrase);
assert.equal(wordPlayback.audio.url,'/audio/blue.mp3');
assert.deepEqual(utterances,[]);
wordPlayback.audio.end();
await wordPlayback.finished;
assert.deepEqual(utterances.map(utterance=>utterance.text),[phrase]);
assert.equal(utterances.at(-1).lang,'en-US');

await wordSpeech.speak('stroll',false,'Let’s stroll by the river.');
assert.equal(utterances.at(-1).text,'stroll');
utterances.at(-1).onend();
assert.equal(utterances.at(-1).text,'Let’s stroll by the river.');

const interruptedWord = await beginWordRecording(phrase);
const endedAfterStop = interruptedWord.audio.onended;
wordSpeech.stopPronunciation();
endedAfterStop();
await interruptedWord.finished;
assert.equal(utterances.length,3);

await wordSpeech.speak('stroll',false,'Let’s stroll by the river.');
wordSpeech.stopPronunciation();
utterances.at(-1).onend();
assert.equal(utterances.length,4);

const manualReplay = await beginWordRecording();
manualReplay.audio.end();
await manualReplay.finished;
assert.equal(utterances.length,4);

const brokenRecording = await beginWordRecording(phrase);
brokenRecording.audio.onerror();
await brokenRecording.finished;
assert.equal(utterances.at(-1).text,'blue');
utterances.at(-1).onend();
assert.equal(utterances.at(-1).text,phrase);
wordSpeech.exampleAudioPath = sentence => sentence===phrase ? '/examples/blue.mp3' : undefined;
const naturalExample = await beginWordRecording(phrase);
naturalExample.audio.end();
await naturalExample.finished;
const naturalClip = recordings.at(-1);
assert.equal(naturalClip.url,'/examples/blue.mp3');
assert.equal(utterances.length,6);
naturalClip.onerror();
await new Promise(setImmediate);
assert.equal(utterances.length,7);
assert.equal(utterances.at(-1).text,phrase);

// A saved card or an out-of-date catalog must still use the indexed audio.
wordSpeech.catalogData.words.push({word:'abandon',expanded:true,audioReady:false});
const expansionSentence = 'We had to abandon our tent in the storm.';
wordSpeech.exampleAudioPath = sentence => sentence===expansionSentence ? '/examples/abandon.mp3' : undefined;
const expansionSpeech = wordSpeech.speak('abandon',false,expansionSentence);
await new Promise(setImmediate);
assert.equal(recordings.at(-1).url,'/assets/word-audio/abandon.mp3');
recordings.at(-1).end();
await expansionSpeech;
assert.equal(recordings.at(-1).url,'/examples/abandon.mp3');
recordings.at(-1).end();
assert.equal(utterances.length,7);
console.log('PASS: answer plays word then English example, with saved example audio, fallback, replay and cancellation');

const audioInstances = [];
const playbackTimers = new Map();
let timerId = 0;
class PhonicAudio {
  constructor() { this.played = []; this.paused = false; audioInstances.push(this); }
  play() {
    this.played.push(this.src);
    this.onplaying?.();
    return Promise.resolve();
  }
  pause() { this.paused = true; this.onpause?.(); }
}
Object.assign(ctx, {
  Audio:PhonicAudio, URL, speechRequest:0, playingAudio:null,
  stopPronunciation() {
    ctx.speechRequest++;
    ctx.playingAudio?.pause();
    ctx.playingAudio = null;
  },
  audioStatus(message) { ctx.status = message; },
  clearAudioStatus() { ctx.status = null; },
  setTimeout(callback) { playbackTimers.set(++timerId, callback); return timerId; },
  clearTimeout(id) { playbackTimers.delete(id); },
  document:{baseURI:'https://example.test/word-garden/'},
  playPhonicSegment:realPhonicPlayer
});
ctx.playPhonicSegment(data.river.segments[0]);
assert(audioInstances[0].src.split('?')[0].endsWith('/r.mp3'));
ctx.playPhonicSegment(data.river.segments[1]);
assert(audioInstances[0].paused);
assert(audioInstances[1].src.split('?')[0].endsWith('/ih.mp3'));
audioInstances[0].onended();
assert.equal(audioInstances[0].played.length,1);
assert.equal(ctx.playingAudio,audioInstances[1]);
audioInstances[1].onended();
assert.equal(ctx.playingAudio,null);
assert.equal(ctx.status,null);
ctx.playPhonicSegment(data.river.segments[3]);
assert(audioInstances.at(-1).src.split('?')[0].endsWith('/er.mp3'));
ctx.playPhonicSegment({phones:['AH0']});
assert(audioInstances.at(-1).src.split('?')[0].endsWith('/ax.mp3'));
ctx.playPhonicSegment({phones:['Y','UW1']});
const combined = audioInstances.at(-1);
assert(combined.src.split('?')[0].endsWith('/y.mp3'));
combined.onended();
assert(combined.src.split('?')[0].endsWith('/uw.mp3'));
combined.onended();
assert.equal(ctx.playingAudio,null);
for (const word of ['car', 'heart', 'postcard']) {
  const segment = data[word].segments.find(part => part.ipa === 'ɑːr');
  assert(segment, word + ' should contain /ɑːr/');
  ctx.playPhonicSegment(segment);
  const rhoticVowel = audioInstances.at(-1);
  assert.equal(new URL(rhoticVowel.src).pathname, '/word-garden/assets/phonemes/ar.mp3');
  rhoticVowel.onended();
  assert.equal(rhoticVowel.played.length, 1, word + ' should not play a separate /ɹ/');
  assert.equal(ctx.playingAudio, null);
}
assert(fs.existsSync('_site/assets/phonemes/ar.mp3'), 'missing /ɑːr/ recording');
for (const [part, file] of [[data.mountain.segments.at(-1),'schwa-n'],[data.nine.segments[2],'n']]) {
  ctx.playPhonicSegment(part);
  const example = audioInstances.at(-1);
  assert.equal(new URL(example.src).pathname, '/word-garden/assets/phonemes/'+file+'.mp3');
  assert(fs.existsSync('_site/assets/phonemes/'+file+'.mp3'));
  example.onended();
  assert.equal(example.played.length, 1);
}
ctx.playPhonicSegment(ctx.spellingAid('sustainable').segments.find(part => part.letters === 'ai'));
const expansionAudio = audioInstances.at(-1);
assert.equal(new URL(expansionAudio.src).pathname, '/word-garden/assets/phonemes/ey.mp3');
expansionAudio.onended();

const beforeSilent = audioInstances.length;
ctx.playPhonicSegment({phones:[]});
assert.equal(audioInstances.length,beforeSilent);
assert(ctx.status.includes('不發音'));
ctx.playPhonicSegment({phones:['V']});
const failedAudio = audioInstances.at(-1);
failedAudio.onerror();
assert.equal(ctx.playingAudio,null);
assert(ctx.status.includes('無法播放'));
const codes = new Set(Object.values(data).flatMap(aid=>aid.phonemes).map(phone=>
  phone === 'AH0' ? 'ax' : phone.replace(/[012]/g,'').toLowerCase()));
for (const code of codes) {
  assert(fs.existsSync('_site/assets/phonemes/'+code+'.mp3'), 'missing phoneme audio '+code);
}
console.log('PASS: segment audio, rapid click cancellation, weak vowels, multiple sounds, silence, errors and all phoneme assets');

// A complete local pack takes priority. Its connected clips play exactly once.
Object.assign(ctx, {Blob, atob});
const symbols = new Set(Object.values(data).flatMap(entry => entry.segments.map(part => part.ipa)).filter(Boolean));
const mp3 = fs.readFileSync('_site/assets/phonemes/ar.mp3').toString('base64');
const privatePack = {format: 'wordgarden-private-ipa-v1',
  clips: Object.fromEntries([...symbols].map(ipa => [ipa, mp3]))};
assert.throws(() => ctx.parsePrivatePhonicsPack('{"format":"wordgarden-private-ipa-v1","clips":{}}'), /缺少/);
const blobs = ctx.parsePrivatePhonicsPack(JSON.stringify(privatePack));
assert.equal(Object.keys(blobs).length, symbols.size);
assert.equal(blobs['ɑːr'].type, 'audio/mpeg');
ctx.setPrivatePhonicsPack(blobs);
ctx.playPhonicSegment(data.car.segments.find(part => part.ipa === 'ɑːr'));
const privatePlayback = audioInstances.at(-1);
assert(privatePlayback.src.startsWith('blob:'));
privatePlayback.onended();
assert.equal(privatePlayback.played.length, 1);
assert.equal(ctx.playingAudio, null);
ctx.setPrivatePhonicsPack();
ctx.playPhonicSegment(data.river.segments[0]);
assert(new URL(audioInstances.at(-1).src).pathname.endsWith('/r.mp3'));
console.log('PASS: complete personal IPA pack validation, playback priority, single-clip playback and built-in fallback');

const progressId = 'a'.repeat(32);
const audioId = 'b'.repeat(32);
const key = bytesToBase64(webcrypto.getRandomValues(new Uint8Array(32)));
const config = {gistId: progressId, key};
const remoteFiles = Object.create(null);
const packFile = 'wordgarden-private-ipa.json';
let creates = 0;
let audioDownloads = 0;
let failNextPointerWrite = true;
async function mockGithub(path, options, account) {
  assert.equal(account, config);
  if (path === '/gists' && options.method === 'POST') {
    const request = JSON.parse(options.body);
    assert.equal(request.public, false);
    assert(Object.values(request.files).every(file => {
      const envelope = JSON.parse(file.content);
      return envelope.format === 'wordgarden-encrypted-v1' && file.content.length < 1000000;
    }));
    creates++;
    remoteFiles[audioId] = request.files;
    return {id: audioId};
  }
  if (path === '/gists/' + progressId && options.method === 'PATCH') {
    if (failNextPointerWrite) {
      failNextPointerWrite = false;
      throw new Error('connection interrupted');
    }
    Object.assign(remoteFiles, JSON.parse(options.body).files);
    return {};
  }
  assert.equal(path, '/gists/' + audioId);
  audioDownloads++;
  return {files: remoteFiles[audioId]};
}
const audioBody = new Uint8Array(10000);
audioBody.set([73, 68, 51]);
const testSound = new Blob([audioBody], {type: 'audio/mpeg'});
const legacySymbols = [...symbols].filter(ipa => ipa !== 'ən');
const legacyClips = Object.fromEntries(legacySymbols.map(ipa => [ipa, testSound]));
function audioDevice(legacy) {
  const local = new Map(legacy ? [['active', legacy]] : []);
  const device = vm.createContext({
    Blob, atob, Date, crypto: webcrypto, gistConfig: config,
    githubRequest: mockGithub, gistFileText: file => file.content, bytesToBase64, seal, unseal,
    privatePhonicsStorage: async (_mode, action) => action({
      get: key => local.get(key), put: (value, key) => local.set(key, value), delete: key => local.delete(key)
    }),
    setPrivatePhonicsPack: clips => {device.activeClips = clips;},
    updatePrivatePhonicsStatus() {}, stopPronunciation() {},
    parsePrivatePhonicsPack: ctx.parsePrivatePhonicsPack
  });
  vm.runInContext(fs.readFileSync('source/private-phonics-sync.js', 'utf8'), device);
  return device;
}
const desktop = audioDevice(legacyClips);
await desktop.activatePrivatePhonics(config);
await assert.rejects(desktop.reconcilePrivatePhonics(null, config), /interrupted/);
await desktop.reconcilePrivatePhonics(null, config);
assert.equal(creates, 1, 'Retry must reuse uploaded audio');
assert(Object.keys(remoteFiles[audioId]).length > 1);
const tablet = audioDevice();
await tablet.activatePrivatePhonics(config);
await tablet.reconcilePrivatePhonics(remoteFiles[packFile], config);
assert.equal(Object.keys(tablet.activeClips).length, legacySymbols.length);
assert.equal(tablet.activeClips['ən'], undefined);
assert.deepEqual(new Uint8Array(await tablet.activeClips['ɑːr'].arrayBuffer()), audioBody);
await tablet.reconcilePrivatePhonics(remoteFiles[packFile], config);
assert.equal(audioDownloads, 1, 'Unchanged audio should not download again');
const tombstone = {format: 'wordgarden-private-ipa-link-v1', removed: true, revision: webcrypto.randomUUID()};
await tablet.reconcilePrivatePhonics({content: await seal(tombstone, key)}, config);
assert.equal(tablet.activeClips, null);
console.log('PASS: local audio migrates to encrypted Gist, retry reuses upload, second device downloads once, and removal syncs');
