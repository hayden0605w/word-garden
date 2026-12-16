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
for (const row of expansion) {
  const key=row.word.toLowerCase();
  assert(!existingWords.has(key), 'Duplicated expansion entry: '+row.word);
  existingWords.add(key);
  assert.match(row.word,/^[A-Za-z][A-Za-z .'-]{0,59}$/);
  assert(row.zh.trim()&&row.zh.length<=100,row.word);
  assert(['常用詞擴充','閱讀詞擴充'].includes(row.category),row.word);
  const picture = fs.readFileSync(`_site/assets/expansion-art/${encodeURIComponent(key)}.webp`);
  assert.equal(picture.toString('ascii', 8, 12), 'WEBP', row.word);
  expansionImages.add(createHash('sha256').update(picture).digest('hex'));
}
assert(expansionImages.size > expansion.length * 0.85, 'Expansion illustrations reuse too few distinct scenes');
assert(expansion.some(card=>card.word==='abandon'&&card.zh.includes('放棄')));
assert(expansion.some(card=>card.word==='sustainable'&&card.zh.includes('永續')));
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
console.log(`PASS: ${expansion.length} expansion picture files, ${expansionImages.size} distinct scenes and legacy card rendering`);
console.log('PASS: all 1211 cards covered and renderable; scenario replacements, distinct numbers/dates, May/may, old meaning corrections and custom content preservation');
