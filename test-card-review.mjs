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
console.log(`PASS: ${expansion.length} expansion picture files, ${expansionImages.size} distinct scenes and legacy card rendering`);
console.log(`PASS: ${catalog.length} base picture files, ${new Set(baseImages.values()).size} distinct scenes, case variants and custom content preservation`);
