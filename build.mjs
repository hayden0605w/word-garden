import fs from 'node:fs';
const expansionWords = fs.readFileSync('source/catalog-expansion.tsv','utf8').trimEnd()
  .split(/\r?\n/).slice(1).map(line => line.split('\t', 1)[0]);
const illustratedWords = expansionWords.map(word=>word.toLowerCase());
const baseWords = Object.keys(JSON.parse(fs.readFileSync('source/card-review.json','utf8')));
const vocabulary = new Set([...baseWords,...expansionWords]);
const examples = new Map();
for (const line of fs.readFileSync('source/card-examples.tsv','utf8').trimEnd().split(/\r?\n/)) {
  const [word,en,zh,...extra] = line.split('\t');
  if (extra.length || !vocabulary.has(word) || examples.has(word) || !en?.trim() || !zh?.trim() || en.length > 160 || zh.length > 100) {
    throw new Error(`Invalid example for ${word}`);
  }
  examples.set(word,{en,zh});
}
for (const word of vocabulary) if (!examples.has(word)) throw new Error(`Missing example for ${word}`);
const html=fs.readFileSync('source/index.template.html','utf8')
.replace('/* GARDEN_WORLD_CSS */',()=>fs.readFileSync('source/garden-world.css','utf8'))
.replace('/* GARDEN_CLIENT */',fs.readFileSync('source/garden-client.js','utf8'))
.replace('/* CATALOG_BATCH */',()=>fs.readFileSync('source/catalog-batch.js','utf8'))
.replace('/* EXAMPLES_CLIENT */',()=>fs.readFileSync('source/card-examples.js','utf8')
  .replace('/* CARD_EXAMPLE_DATA */',()=>JSON.stringify([...examples]).replaceAll('<','\\u003c')))
.replace('/* PHONICS_CLIENT */',fs.readFileSync('source/phonics-client.js','utf8')
  .replace('/* PHONICS_DATA */',fs.readFileSync('source/phonics-data.json','utf8'))
  .replace('/* PHONICS_EXPANSION */',fs.readFileSync('source/phonics-expansion.json','utf8')))
.replace('/* SCENE_ART */',fs.readFileSync('source/scene-art.js','utf8').replace('/* SCENE_PLAN */',fs.readFileSync('source/scene-plan.json','utf8')))
.replace('/* CARD_VISUALS */',fs.readFileSync('source/card-visuals.js','utf8')
  .replace('/* CARD_REVIEW_DATA */',fs.readFileSync('source/card-review.json','utf8'))
  .replace('/* EXPANSION_ART_WORDS */',JSON.stringify(illustratedWords)))
.replace('/* SYNC_CLIENT */',fs.readFileSync('source/garden-core.mjs','utf8').replace(/^export /gm,'')+'\n'+fs.readFileSync('source/gist-core.mjs','utf8').replace(/^import .*$/gm,'').replace(/^export /gm,'')+'\n'+fs.readFileSync('source/gist-sync.js','utf8')+'\n'+fs.readFileSync('source/private-phonics-sync.js','utf8')+'\n'+fs.readFileSync('source/pairing-core.mjs','utf8').replace(/^export /gm,'')+'\n'+fs.readFileSync('source/pairing-client.js','utf8'))
.replace('/* ZHUYIN_CLIENT */',fs.readFileSync('source/zhuyin.js','utf8').replace('/* ZHUYIN_DATA */',fs.readFileSync('source/zhuyin-data.json','utf8')));
new Function(html.match(/<script>([\s\S]*)<\/script>/)[1]);
fs.writeFileSync('index.html',html);
console.log('Rebuilt GitHub Pages index.html');
