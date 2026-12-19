import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {createHash} from 'node:crypto';
const expandedCatalog=JSON.parse(fs.readFileSync('_site/assets/catalog.json','utf8'));
const catalog=expandedCatalog.words.filter(card=>!card.expanded);
const expansion=expandedCatalog.words.filter(card=>card.expanded);
assert.equal(expandedCatalog.reviewedCount,catalog.length);
assert.equal(expandedCatalog.expandedCount,expansion.length);
assert(expandedCatalog.words.length>=5000);
assert.equal(new Set(expandedCatalog.words.map(card=>card.id)).size,expandedCatalog.words.length);
const existingWords=new Set(catalog.map(card=>card.word.toLowerCase()));
const expansionImages = new Set();
const pronunciations = JSON.parse(fs.readFileSync('_site/assets/pronunciations.json','utf8'));
const kokoroWords = new Set();
for (const row of expansion) {
  const key=row.word.toLowerCase();
  assert(!existingWords.has(key), 'Duplicated expansion entry: '+row.word);
  existingWords.add(key);
  assert.match(row.word,/^[A-Za-z][A-Za-z .'-]{0,59}$/);
  assert(row.zh.trim()&&row.zh.length<=100,row.word);
  assert(['常用詞擴充','閱讀詞擴充'].includes(row.category),row.word);
  assert.equal(row.audioReady,true,row.word);
  assert(fs.statSync('_site/' + pronunciations[key].url).size>500,row.word);
  if (row.audioMode === 'kokoro') {
    assert.equal(pronunciations[key].kind,'kokoro',row.word);
    assert.equal(pronunciations[key].url,`assets/word-audio/${key}.mp3`,row.word);
    kokoroWords.add(key);
  }
  const picture = fs.readFileSync(`_site/assets/expansion-art/${encodeURIComponent(key)}.webp`);
  assert.equal(picture.toString('ascii', 8, 12), 'WEBP', row.word);
  expansionImages.add(createHash('sha256').update(picture).digest('hex'));
}
assert(kokoroWords.has('abandon') && kokoroWords.has('my') && kokoroWords.has('false'));
for (const word of ['bush','ocean']) assert.notEqual(pronunciations[word].kind,'kokoro',word);
for (const card of catalog) {
  const word = card.word.toLowerCase();
  const filename = createHash('sha256').update(word).digest('hex').slice(0, 20) + '.mp3';
  assert.equal(card.audioMode,'kokoro',card.word);
  assert.equal(pronunciations[word].kind,'kokoro',card.word);
  assert.equal(pronunciations[word].url,'assets/base-word-audio/'+filename,card.word);
  assert(fs.statSync('_site/' + pronunciations[word].url).size>500,card.word);
}
assert(expansionImages.size > expansion.length * 0.85, 'Expansion illustrations reuse too few distinct scenes');
assert(expansion.some(card=>card.word==='abandon'&&card.zh.includes('放棄')));
assert(expansion.some(card=>card.word==='sustainable'&&card.zh.includes('永續')));
const myCard = expansion.find(card => card.word === 'my');
assert.equal(myCard.zh, '我的');
assert(!catalog.find(card => card.word === 'I').aliases.includes('my'));
assert(catalog.some(card=>card.word==='May')&&catalog.some(card=>card.word==='may'));
const review=JSON.parse(fs.readFileSync('source/card-review.json','utf8'));
const template=fs.readFileSync('source/index.template.html','utf8');
const visuals=fs.readFileSync('source/card-visuals.js','utf8')
  .replace('/* CARD_REVIEW_DATA */',JSON.stringify(review))
  .replace('/* EXPANSION_ART_WORDS */',JSON.stringify(expansion.map(card => card.word.toLowerCase())));
const spatial=template.slice(template.indexOf('const spatialScenes='),template.indexOf('const pronunciationCache='));
const ctx={Map,esc:s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),zhText:s=>s};vm.createContext(ctx);vm.runInContext(fs.readFileSync('source/scene-art.js','utf8').replace('/* SCENE_PLAN */',fs.readFileSync('source/scene-plan.json','utf8'))+'\n'+visuals+'\n'+spatial,ctx);
assert.equal(Object.keys(review).length,1211);
for(const row of catalog){assert(review[row.word],row.word);const html=vm.runInContext('reviewedArt('+JSON.stringify({...row,emoji:review[row.word].originalEmoji})+')',ctx);assert(html.length>20,row.word);assert(!html.includes('undefined'),row.word);assert(!/[\u3400-\u9fff]/.test(html),'Chinese caption remains: '+row.word);assert(review[row.word].zh.trim(),row.word)}
const baseImages = new Map();
for (const row of catalog) {
  const html = ctx.art(row);
  const match = html.match(/src="(assets\/base-art\/[^"<>]+\.webp)"/);
  assert(match, `${row.word} must render its new illustration`);
  const picture = fs.readFileSync('_site/' + decodeURIComponent(match[1]));
  assert.equal(picture.toString('ascii', 8, 12), 'WEBP', row.word);
  assert(html.includes('alt=""'), row.word);
  baseImages.set(row.word, createHash('sha256').update(picture).digest('hex'));
}
assert(new Set(baseImages.values()).size > catalog.length * .9, 'Base illustrations reuse too few distinct scenes');
for (const [first, second] of [['May','may'], ['Miss','miss'], ['above','below'], ['across','through'],
                              ['a few','a lot'], ['first','second'], ['blue','red'], ['July','June']]) {
  assert.notEqual(baseImages.get(first), baseImages.get(second), `${first} and ${second} have different meanings`);
}
const savedBaseCard = {word:'sky',emoji:'🌤️',image:''};
assert(ctx.art(savedBaseCard, true).includes('base-art/sky.webp'));
assert(ctx.art(savedBaseCard, true).includes('loading="eager"'));
assert.equal(ctx.art({...savedBaseCard,emoji:'🌟'}), '🌟');
assert(ctx.art({...savedBaseCard,image:'https://example.com/custom.png'}).includes('custom.png'));
for(const word of ['actress','actually','after','afternoon']){const art=vm.runInContext('reviewedArt('+JSON.stringify({word})+')',ctx);assert(!art.includes('visual-context'),word);assert(!art.includes('🔄'),word)}
assert.notEqual(vm.runInContext("reviewedArt({word:'January'})",ctx),vm.runInContext("reviewedArt({word:'February'})",ctx));assert.notEqual(vm.runInContext("reviewedArt({word:'Monday'})",ctx),vm.runInContext("reviewedArt({word:'Friday'})",ctx));assert.notEqual(vm.runInContext("reviewedArt({word:'five'})",ctx),vm.runInContext("reviewedArt({word:'ten'})",ctx));assert.notEqual(vm.runInContext("reviewedArt({word:'May'})",ctx),vm.runInContext("reviewedArt({word:'may'})",ctx));
assert.equal(vm.runInContext("cardMeaning({word:'download',zh:'解除安裝'})",ctx),'下載');assert.equal(vm.runInContext("cardMeaning({word:'download',zh:'我的自訂意思'})",ctx),'我的自訂意思');assert.equal(vm.runInContext("reviewedArt({word:'apple',emoji:'🌟'})",ctx),'');assert(vm.runInContext("art({word:'after',image:'https://example.com/photo.png'})",ctx).includes('photo.png'));
for (const row of expansion) {
  const img = ctx.art(row);
  assert(img.includes(`assets/expansion-art/${encodeURIComponent(row.word.toLowerCase())}.webp`), row.word);
  assert(img.includes('alt=""'), row.word);
}
const oldExpansionCard = {word:'sustainable',emoji:'📘',image:''};
assert(ctx.art(oldExpansionCard, true).includes('loading="eager"'));
assert(ctx.art({word:'FALSE',emoji:'📘'}).includes('assets/expansion-art/false.webp'));
assert(ctx.art({...oldExpansionCard,image:'https://example.com/custom.png'}).includes('custom.png'));
assert.equal(ctx.art({...oldExpansionCard,emoji:'🌟'}), '🌟');
vm.runInContext(fs.readFileSync('source/catalog-batch.js','utf8'),ctx);
const pasted = ctx.matchPastedWords('my, MY, I; May may MAY\na few\nriver\nzzunknown',expandedCatalog.words);
assert.equal(pasted.matched.map(card => card.word).join(','), 'my,I,May,may,a few,river');
assert.equal(pasted.unresolved.join(','), 'MAY,zzunknown');
const baseCard = {id:'existing-river',word:'river',reps:8};
let saves = 0;
let ids = 0;
Object.assign(ctx,{catalogData:expandedCatalog,db:{cards:[baseCard]},cloudReady:true,
  save:()=>{saves++;return true;},makeDeviceId:()=>`batch-id-${++ids}`});
assert.equal(ctx.addCatalogCards(pasted.matched.map(card => card.id)).count,5);
assert.equal(saves,1);
assert.equal(ctx.db.cards[0],baseCard);
assert.equal(ctx.addCatalogCards([myCard.id]).count,0);
assert.equal(saves,1);
ctx.db.cards = Array.from({length:2000},(_,index)=>({word:'existing'+index}));
assert.equal(ctx.addCatalogCards([myCard.id]).count,0);
assert.equal(ctx.db.cards.length,2000);
vm.runInContext(fs.readFileSync('source/stats-client.js','utf8'),ctx);
const summary = ctx.learningCardCounts([
  {reps:0, interval:0, due:0},
  {reps:0, interval:0, due:1760000000000},
  {reps:1, interval:1},
  {reps:2, interval:3},
  {reps:3, interval:7},
  {reps:4, interval:16},
  {reps:5}
]);
assert.deepEqual({...summary},{unseen:1,repeat:3,growing:1,familiar:2,practiced:6});
assert.deepEqual({...ctx.learningCardCounts([])},{unseen:0,repeat:0,growing:0,familiar:0,practiced:0});
const history = {'2025-12-28':8,'2025-12-30':2,'2026-01-02':17,'2026-01-03':3,'2026-01-04':30};
const practiceWeek = ctx.dailyPracticeSeries(history,'2026-01-03',7);
assert.equal(practiceWeek.map(day=>day.date).join(','),'2025-12-28,2025-12-29,2025-12-30,2025-12-31,2026-01-01,2026-01-02,2026-01-03');
assert.equal(practiceWeek.map(day=>day.count).join(','),'8,0,2,0,0,17,3');
assert.equal(ctx.dailyPracticeSeries(history,'2026-01-03',30)[0].date,'2025-12-05');
assert.match(ctx.dailyPracticeFigure(practiceWeek), /aria-label="1\/2，練習 17 次"/);
const earlierHistory = {...history,'2025-09-01':6,'2025-09-30':3,'2025-11-15':7};
const historySummary = ctx.practiceHistorySummary(earlierHistory,'2026-01-03');
assert.deepEqual({...historySummary},{firstDay:'2025-09-01',total:46,activeDays:7});
assert.equal(ctx.practiceMonths(historySummary.firstDay,'2026-01-03').join(','),
  '2026-01,2025-12,2025-11,2025-10,2025-09');
assert.equal(ctx.practiceMonths('','2026-01-03').join(','),'2026-01');
const oldest = ctx.monthlyPracticeSeries(earlierHistory,'2025-09','2026-01-03');
assert.equal(oldest.length,30);
assert.equal(oldest[0].count,6);
assert.equal(oldest.at(-1).count,3);
assert(ctx.monthlyPracticeSeries(earlierHistory,'2025-10','2026-01-03').every(entry=>entry.count===0));
assert.equal(ctx.monthlyPracticeSeries({},'2024-02','2026-01-03').at(-1).date,'2024-02-29');
assert.equal(ctx.monthlyPracticeSeries({},'2025-02','2026-01-03').at(-1).date,'2025-02-28');
const currentMonth = ctx.monthlyPracticeSeries(earlierHistory,'2026-01','2026-01-03');
assert.equal(currentMonth.length,3);
assert.equal(currentMonth.at(-1).date,'2026-01-03');
assert.match(ctx.dailyPracticeFigure(currentMonth,'2026-01-02'), /1\/2，練習 17 次" aria-pressed="true"/);
assert.match(template, /data-page="stats">學習統計/);
console.log('PASS: daily and monthly review counts from the first saved day, leap years, and card familiarity');
console.log('PASS: multi-card add, exact spelling, case, phrases, duplicate prevention and existing collection limit');
console.log(`PASS: ${kokoroWords.size} Kokoro word clips and complete expansion audio coverage`);
console.log(`PASS: ${expansion.length} expansion picture files, ${expansionImages.size} distinct scenes and legacy card rendering`);
console.log(`PASS: ${catalog.length} base picture files, ${new Set(baseImages.values()).size} distinct scenes, case variants and custom content preservation`);
