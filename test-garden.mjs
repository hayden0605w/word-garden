import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {gardenPlantProgress,gardenProgress,gardenPractice,mergeGardenEvents,cleanGardenEvents,mergeFlowerbeds,flowerbedChallenges,flowerbedPlants,gardenExpedition,gardenAnimalProgress,gardenAnimalFeedKey,gardenAchievements,NEW_FOOD_RULES_DAY,FOOD_LIMIT_INCREASE_DAY,GARDEN_ANIMALS} from './source/garden-core.mjs';
import {cleanLearning,emptyDevice,recordChanges,materialize,mergeOwnDevice,mergePracticeHistory,seal,unseal,bytesToBase64} from './source/gist-core.mjs';
const date='2026-11-01';const base={cards:[{id:'card1',word:'river',zh:'河流',reps:0,due:0,interval:0}],history:{}};
const firstHistory = {'2025-02-28':3,'2025-12-10':8};
const historyBackup = {'2025-02-28':2,'2025-12-10':10,'2026-01-02':4,'2025-02-30':5,'2026-01-01':-3};
const restoredHistory = mergePracticeHistory(firstHistory,historyBackup);
assert.deepEqual(restoredHistory,{'2025-02-28':3,'2025-12-10':10,'2026-01-02':4});
assert.deepEqual(mergePracticeHistory(restoredHistory,historyBackup),restoredHistory);
const historyBase = {...base,history:firstHistory};
const firstHistoryDevice = recordChanges(emptyDevice('history-a'),historyBase,{...historyBase,history:restoredHistory});
const secondHistoryDevice = recordChanges(emptyDevice('history-b'),historyBase,{
  ...historyBase,history:{...firstHistory,'2026-02-01':2}
});
assert.deepEqual(materialize(historyBase,[firstHistoryDevice,secondHistoryDevice]).history,
  {...restoredHistory,'2026-02-01':2});
console.log('PASS: historical backup recovery, repeat import deduplication and retained cross-device history');
assert.deepEqual(cleanLearning(base).garden,{events:{}});let g=gardenPractice(null,'river',date,0);assert.equal(gardenProgress(g,date).water,1);assert(!gardenProgress(g,date).badges.find(b=>b.id==='helper').earned);
g=gardenPractice(g,'river',date,2);assert.equal(gardenProgress(g,date).water,1);assert(gardenProgress(g,date).badges.find(b=>b.id==='helper').earned);
g=gardenPractice(g,'river',date,2);assert.equal(gardenProgress(g,date).water,1);
const alpha=n=>String.fromCharCode(97+Math.floor(n/26))+String.fromCharCode(97+n%26);
const expeditionDays=['2026-12-14','2026-12-15','2026-12-16'];
const expeditionEvents=Object.fromEntries(Array.from({length:20},(_,i)=>{
  const day=expeditionDays[i % 3], word='trail'+alpha(i);
  return [`p:${day}:${word}`,{type:'practice',day,word,correct:true}];
}));
const extraPractice=gardenPractice({events:expeditionEvents},'trailaa',expeditionDays[2],2);
const expedition=gardenExpedition(extraPractice,expeditionDays[2]);
assert.equal(expedition.start,'2026-12-14');
assert.equal(expedition.end,'2026-12-20');
assert.equal(expedition.wordCount,20);
assert.equal(expedition.dayCount,3);
assert.equal(expedition.completed,true);
assert.equal(expedition.stars,1);
const nextExpedition=gardenExpedition(extraPractice,'2026-12-21');
assert.equal(nextExpedition.stars,1);
assert.equal(nextExpedition.wordCount,0);
assert.equal(nextExpedition.completed,false);
assert.notEqual(nextExpedition.name,expedition.name);
const worldA={choices:{'scene-light':{at:21,value:2},'decor-pond':{at:22,value:-1}}};
const worldB={choices:{'decor-lantern':{at:23,value:1},'scene-light':{at:20,value:1}}};
assert.deepEqual(mergeFlowerbeds(worldA,worldB),mergeFlowerbeds(worldB,worldA));
const worldDocuments=[worldA,worldB].map((flowerbed,i)=>recordChanges(emptyDevice('world-test-'+i),base,
  {...base,garden:{events:{},flowerbed}},25));
assert.deepEqual(materialize(base,worldDocuments).garden.flowerbed,mergeFlowerbeds(worldA,worldB));
assert.equal(mergeFlowerbeds({choices:{'scene-light':{at:30,value:3}}}).choices['scene-light'],undefined);
console.log('PASS: weekly expedition reset, retained stars, distinct words and cross-device garden appearance');
const sameDay = NEW_FOOD_RULES_DAY;
const priorDay = new Date(Date.parse(sameDay) - 86400000).toISOString().slice(0,10);
let foodGarden = {events:{}};
for (let i=0;i<4;i++) foodGarden = gardenPractice(foodGarden,'food'+alpha(i),sameDay,2);
foodGarden = gardenPractice(foodGarden,'foodaa',sameDay,2);
foodGarden = gardenPractice(foodGarden,'wrong',sameDay,0);
assert.equal(gardenAnimalProgress(foodGarden,sameDay).todayFood,0);
foodGarden = gardenPractice(foodGarden,'foodae',sameDay,2);
assert.equal(gardenAnimalProgress(foodGarden,sameDay).todayFood,1);
for (let i=5;i<14;i++) foodGarden = gardenPractice(foodGarden,'food'+alpha(i),sameDay,2);
assert.equal(gardenAnimalProgress(foodGarden,sameDay).todayFood,2);
foodGarden = gardenPractice(foodGarden,'foodao',sameDay,2);
assert.equal(gardenAnimalProgress(foodGarden,sameDay).todayFood,3);
for (let i=15;i<25;i++) foodGarden = gardenPractice(foodGarden,'food'+alpha(i),sameDay,i<20?2:0);
foodGarden = gardenPractice(foodGarden,'foodaa',sameDay,2);
assert.equal(gardenAnimalProgress(foodGarden,sameDay).earned,3);
assert.equal(gardenAnimalProgress(foodGarden,priorDay).earned,0);
assert.equal(gardenAnimalProgress(foodGarden,sameDay).animals[0].ready,false);
for (let i=0;i<9;i++) foodGarden = gardenPractice(foodGarden,'food'+alpha(i),priorDay,2);
assert.equal(gardenAnimalProgress(foodGarden,priorDay).earned,3);
assert.equal(gardenAnimalProgress(foodGarden,sameDay).earned,6);
assert.equal(gardenAnimalProgress(foodGarden,sameDay).animals[0].ready,true);
assert.equal(gardenAnimalProgress(foodGarden,sameDay).animals[1].ready,false);
let raisedFoodGarden = foodGarden;
for (let i=0;i<32;i++) {
  raisedFoodGarden=gardenPractice(raisedFoodGarden,'food'+alpha(i),FOOD_LIMIT_INCREASE_DAY,2);
  const progress=gardenAnimalProgress(raisedFoodGarden,FOOD_LIMIT_INCREASE_DAY);
  assert.equal(progress.todayFood,Math.min(5,Math.floor((i+1)/5)));
  assert.equal(progress.todayFoodLimit,5);
}
raisedFoodGarden=gardenPractice(raisedFoodGarden,'foodaa',FOOD_LIMIT_INCREASE_DAY,2);
assert.equal(gardenAnimalProgress(raisedFoodGarden,FOOD_LIMIT_INCREASE_DAY).earned,11);
assert.equal(gardenAnimalProgress(raisedFoodGarden,sameDay).todayFood,3);
assert.equal(gardenAnimalProgress(raisedFoodGarden,sameDay).todayFoodLimit,3);
const feedBase = {...base,garden:foodGarden};
const feedOnDevice = (id,at) => recordChanges(emptyDevice(id),feedBase,{...feedBase,garden:{
  ...foodGarden,flowerbed:{choices:{'feed-squirrel':{at,value:1}}}}},at);
const animalGarden = materialize(feedBase,[feedOnDevice('animal-device-a',40),feedOnDevice('animal-device-b',41)]).garden;
const wildlife = gardenAnimalProgress(animalGarden,sameDay);
assert.equal(wildlife.used,4);
assert.equal(wildlife.available,2);
assert.equal(wildlife.collected,1);
assert.equal(wildlife.animals[0].visiting,true);
assert.equal(gardenAnimalProgress({...animalGarden,flowerbed:mergeFlowerbeds(animalGarden.flowerbed,{choices:{'show-squirrel':{at:42,value:-1}}})},sameDay).animals[0].visiting,false);
assert(gardenAchievements(gardenProgress(animalGarden,sameDay),expedition,wildlife).find(badge=>badge.id==='first-animal').earned);
assert(!gardenAnimalProgress({...foodGarden,flowerbed:{choices:{'feed-hedgehog':{at:40,value:1}}}},sameDay).collected);
const regularAnimals = GARDEN_ANIMALS.slice(0,6);
const sixAnimalChoices = Object.fromEntries(regularAnimals.map(({id},i)=>['feed-'+id,{at:100+i,value:1}]));
const returningGarden = {...animalGarden,flowerbed:{choices:sixAnimalChoices}};
const returningWildlife = gardenAnimalProgress(returningGarden,sameDay);
assert.equal(returningWildlife.collected,6);
assert.equal(returningWildlife.available,0);
assert.equal(returningWildlife.animals.at(-1).ready,false);
assert(gardenAchievements(gardenProgress(returningGarden,sameDay),expedition,returningWildlife).find(badge=>badge.id==='all-animals').earned);
const specialAnimals = GARDEN_ANIMALS.slice(6);
const [blue,cotton,pink,share,hope] = specialAnimals;
assert.deepEqual(specialAnimals.map(animal=>animal.name),['藍藍','趴趴兔','粉粉','Share Bear','Hopeful Bear']);
assert.deepEqual(specialAnimals.map(animal=>animal.cost),[36,48,72,96,120]);
const fullCost = GARDEN_ANIMALS.reduce((total,animal)=>total+animal.cost,0);
const plushEvents = Object.fromEntries(Array.from({length:fullCost*3},(_,i)=>{
  const day = new Date(Date.parse(sameDay)-(Math.floor(i/15)+1)*86400000).toISOString().slice(0,10);
  const word = 'food'+alpha(i%15);
  return [`p:${day}:${word}`,{type:'practice',day,word,correct:true}];
}));
const plushGarden = {...returningGarden,events:plushEvents};
const plushBase = {...base,garden:plushGarden};
const claimPlush = (device,choices,at) => recordChanges(emptyDevice(device),plushBase,{
  ...plushBase,garden:{...plushGarden,flowerbed:{choices:{...sixAnimalChoices,...choices}}}
},at);
const plushDevices = [];
const progressWith = documents => gardenAnimalProgress(materialize(plushBase,documents).garden,sameDay);
let remaining = specialAnimals.reduce((total,animal)=>total+animal.cost,0);
for (const [index,animal] of specialAnimals.entries()) {
  const before = progressWith(plushDevices);
  assert.equal(before.available,remaining);
  assert.deepEqual(before.animals.filter(readyAnimal=>readyAnimal.ready).map(({id})=>id),[animal.id]);
  const at = 200+index;
  plushDevices.push(claimPlush('plush-'+animal.id,{[gardenAnimalFeedKey(animal)]:{at,value:1}},at));
  remaining -= animal.cost;
}
assert.equal(progressWith(plushDevices).collected,GARDEN_ANIMALS.length);
assert.equal(progressWith(plushDevices).available,0);
assert.equal(progressWith(plushDevices.toReversed()).used,fullCost);
assert.equal(progressWith([plushDevices[2]]).animals.find(({id})=>id===pink.id).collected,false);
const afterShare = materialize(plushBase,plushDevices.slice(0,-1)).garden;
const oneFoodShort = {...afterShare,events:Object.fromEntries(Object.entries(afterShare.events).slice(3))};
assert.equal(gardenAnimalProgress(oneFoodShort,sameDay).available,hope.cost-1);
assert.equal(gardenAnimalProgress(oneFoodShort,sameDay).animals.at(-1).ready,false);
const oldPlush = claimPlush('earlier-plush',{
  'feed-mian-mian':{at:197,value:1},'feed-fen-fen-v2':{at:198,value:1},'show-fen-fen':{at:199,value:-1}
},199);
const keptPlush = progressWith([oldPlush]);
assert.equal(keptPlush.collected,8);
assert.equal(keptPlush.used,regularAnimals.reduce((total,animal)=>total+animal.cost,0)+cotton.cost+pink.cost);
assert.equal(keptPlush.animals.find(({id})=>id===cotton.id).visiting,true);
assert.equal(keptPlush.animals.find(({id})=>id===pink.id).visiting,false);
assert.deepEqual(keptPlush.animals.filter(animal=>animal.ready).map(({id})=>id),[blue.id]);
assert.deepEqual(progressWith([oldPlush,plushDevices[0]]).animals.filter(animal=>animal.ready).map(({id})=>id),[share.id]);
const firstPink = claimPlush('first-era-pink',{'feed-fen-fen':{at:196,value:1}},196);
assert.equal(progressWith([firstPink]).animals.find(({id})=>id===pink.id).collected,true);
const acrossVersions = progressWith([...plushDevices,oldPlush,firstPink]);
assert.equal(acrossVersions.collected,GARDEN_ANIMALS.length);
assert.equal(acrossVersions.available,pink.cost-48);
assert.equal(acrossVersions.animals.find(({id})=>id===pink.id).visiting,false);
const withExample = {...base,cards:[{...base.cards[0],example:{en:'  The river is wide. ',zh:'這條河很寬。'}}]};
const exampleDevice = recordChanges(emptyDevice('example-device'),base,withExample,42);
const syncedExample = materialize(base,[exampleDevice]);
assert.deepEqual(syncedExample.cards[0].example,{en:'The river is wide.',zh:'這條河很寬。'});
const clearedExample = recordChanges(exampleDevice,syncedExample,{...syncedExample,cards:[{...base.cards[0]}]},43);
assert.equal(materialize(base,[clearedExample]).cards[0].example,undefined);
console.log('PASS: food cap, repeat suppression, idempotent animal feeding, new badge and example synchronization');
for(let i=0;i<50;i++)g=gardenPractice(g,'word'+alpha(i),date,2);
assert.equal(gardenProgress(g,date).water,20);assert(gardenProgress(g,date).badges.find(b=>b.id==='words').earned);
for(let i=0;i<10;i++)g=gardenPractice(g,'word'+alpha(i),'2026-11-02',1);
assert.equal(gardenProgress(g,date).water,30);assert.equal(gardenProgress(g,date).flowers,1);assert.equal(gardenProgress(g,date).growth,0);
assert.equal(gardenProgress(g,'2030-01-01').water,30);assert.equal(gardenProgress(g,'2030-01-01').flowers,1);
const laterCorrection=gardenPractice(gardenPractice(null,'moon',date,0),'moon','2026-11-02',2);assert(gardenProgress(laterCorrection,'2026-11-02').badges.find(b=>b.id==='helper').earned);
const a=gardenPractice(null,'river',date,0),b=gardenPractice(null,'river',date,2);const merged=mergeGardenEvents(a.events,b.events);assert.equal(gardenProgress({events:merged},date).water,1);assert.deepEqual(mergeGardenEvents(merged,a.events,b.events),merged);
let devA=recordChanges(emptyDevice('device-aaaa'),base,{...base,garden:a},10),devB=recordChanges(emptyDevice('device-bbbb'),base,{...base,garden:b},11);
let material=materialize(base,[devA,devB]);assert.equal(gardenProgress(material.garden,date).water,1);assert.equal(material.cards[0].word,'river');assert.deepEqual(materialize(base,[devB,devA]),material);
const corrected=gardenPractice(material.garden,'river',date,2);devA=recordChanges(devA,material,{...material,garden:corrected},12);material=materialize(base,[devA,devB]);assert(gardenProgress(material.garden,date).badges.find(b=>b.id==='helper').earned);
const remote=structuredClone(devA);remote.gardenEvents={...remote.gardenEvents,...gardenPractice(null,'star',date,2).events};const own=mergeOwnDevice(devA,remote);assert.equal(gardenProgress({events:own.gardenEvents},date).water,2);assert.deepEqual(mergeOwnDevice(own,remote),own);
const rid='r:11111111-1111-1111-1111-111111111111';const rounds={...merged,[rid]:{type:'round',day:date,count:5}};assert.equal(gardenProgress({events:mergeGardenEvents(rounds,rounds)},date).rounds,1);
assert.throws(()=>cleanGardenEvents({'p:wrong':{type:'practice',day:date,word:'river'}}));assert.throws(()=>cleanGardenEvents({'r:bad':{type:'round',day:date,count:5}}));
const key=bytesToBase64(crypto.getRandomValues(new Uint8Array(32)));assert.deepEqual(await unseal(await seal(material,key),key),material);
console.log('PASS: legacy migration, wrong-answer reward, daily dedup/cap, correction badge, growth, no inactivity penalty, two-device merge, own-device recovery, round dedup, validation and encrypted round trip');

const bed = {started:date,choices:{0:{at:100,value:0}}};
const challengeDays = ['2026-11-02','2026-11-03','2026-11-04'];
let challenge = gardenPractice({events:{},flowerbed:bed},'old',date,2);
for(const day of challengeDays){
  challenge = gardenPractice(challenge,'river',day,0);
  challenge = gardenPractice(challenge,'river',day,2);
}
assert.equal(flowerbedChallenges(challenge,challengeDays[2])[0].dayCount,1);
assert.equal(flowerbedChallenges(challenge,challengeDays[2])[1].wordCount,1);
for(const [i,word] of ['star','sun','moon','tree'].entries()){
  const day=challengeDays[i%3];
  challenge=gardenPractice(challenge,word,day,0);
  challenge=gardenPractice(challenge,word,day,2);
}
assert.equal(flowerbedChallenges(challenge,challengeDays[2])[0].unlocked,true);
assert.equal(flowerbedChallenges(challenge,challengeDays[1])[0].unlocked,false);
const plotA=recordChanges(emptyDevice('plot-device-a'),base,{...base,garden:challenge},100);
const plotB=recordChanges(emptyDevice('plot-device-b'),base,{...base,garden:{events:{},flowerbed:{started:challengeDays[0],choices:{1:{at:101,value:2}}}}},101);
const flowerbedState=materialize(base,[plotA,plotB]);
assert.equal(flowerbedState.garden.flowerbed.started,date);
assert.equal(flowerbedState.garden.flowerbed.choices[0].value,0);
assert.equal(flowerbedState.garden.flowerbed.choices[1].value,2);
assert.equal(mergeFlowerbeds(bed,{choices:{0:{at:101,value:-1}}}).choices[0].value,-1);
assert.equal(mergeOwnDevice(plotA,{...plotA,flowerbed:undefined}).flowerbed.started,date);
console.log('PASS: challenge start and distinct days, placement and removal, cross-device merge');

const visitDays = ['2026-11-02','2026-11-03','2026-11-04','2026-11-05','2026-11-06'];
const visitDate = visitDays.at(-1);
let visitGarden = {events:{},flowerbed:{started:date,choices:{visitor:{at:200,value:1}}}};
for (const [index,day] of visitDays.entries()) {
  for (let n=0;n<4;n++) {
    const word = 'visit'+alpha(index*4+n);
    visitGarden = gardenPractice(gardenPractice(visitGarden,word,day,0),word,day,2);
  }
}
const visitingIds = garden => flowerbedChallenges(garden,visitDate)
  .filter(visitor => visitor.visiting).map(visitor => visitor.id);
assert.deepEqual(visitingIds(visitGarden),['bird']);
const visitBase = {...base,garden:visitGarden};
const visitRecord = (device,id,value,at) => {
  const flowerbed = mergeFlowerbeds(visitGarden.flowerbed,{choices:{[id]:{at,value}}});
  return recordChanges(emptyDevice(device),visitBase,{...visitBase,garden:{...visitGarden,flowerbed}},at);
};
const butterflyInvite = visitRecord('butterfly-device','butterfly',1,201);
const rabbitInvite = visitRecord('rabbit-device','rabbit',1,202);
const birdDismissal = visitRecord('bird-device','bird',-1,203);
assert.deepEqual(visitingIds(materialize(visitBase,[butterflyInvite,rabbitInvite]).garden),['butterfly','bird','rabbit']);
assert.deepEqual(visitingIds(materialize(visitBase,[birdDismissal,rabbitInvite,butterflyInvite]).garden),['butterfly','rabbit']);
const rabbitDismissal = visitRecord('rabbit-device','rabbit',-1,204);
const mergedVisits = mergeOwnDevice(rabbitInvite,rabbitDismissal);
assert.equal(mergedVisits.flowerbed.choices.rabbit.value,-1);
assert.deepEqual(visitingIds(materialize(visitBase,[butterflyInvite,mergedVisits]).garden),['butterfly','bird']);
assert.deepEqual(mergeFlowerbeds({choices:{rabbit:{at:400,value:2}}}).choices,{});
const partialVisitorState = await unseal(await seal(materialize(base,[
  {...butterflyInvite,gardenEvents:{}},
  {...rabbitDismissal,gardenEvents:{}}
]),key),key);
const partialVisitors = flowerbedChallenges(partialVisitorState.garden,visitDate);
assert.deepEqual(partialVisitors.map(({id,unlocked,visiting})=>[id,unlocked,visiting]),[
  ['butterfly',true,true],['bird',true,true],['rabbit',true,false]
]);
assert.equal(gardenAnimalProgress(partialVisitorState.garden,visitDate).collected,0);
assert.equal(gardenAnimalProgress(partialVisitorState.garden,visitDate).used,0);
console.log('PASS: legacy visitor carries over, separate invitations sync together, and dismissals persist');

const plantedGarden = {...visitGarden, flowerbed:{
  started:date, choices:{0:{at:100,value:6},1:{at:100,value:3},2:{at:100,value:-1}}
}};
const plantingBase = {...base,garden:plantedGarden};
const branchPlanting = (device,id,planting) => {
  const flowerbed = mergeFlowerbeds(plantedGarden.flowerbed,{plantings:{[id]:planting}});
  return recordChanges(emptyDevice(device),plantingBase,{...plantingBase,garden:{...plantedGarden,flowerbed}},planting.at);
};
const plantedIds = flowerbed => Object.fromEntries(flowerbedPlants(flowerbed).map(({id,...plant}) => [id,plant]));
assert.deepEqual(plantedIds(plantedGarden.flowerbed),{
  'plot-0':{at:100,plant:6,x:19,y:67},
  'plot-1':{at:100,plant:3,x:51,y:76}
});
const additionalA = 'flower-'+'a'.repeat(32);
const additionalB = 'flower-'+'b'.repeat(32);
const branchA = branchPlanting('plant-device-a',additionalA,{at:300,plant:1,x:22,y:71});
const branchB = branchPlanting('plant-device-b',additionalB,{at:301,plant:2,x:68,y:77});
const moveLegacy = branchPlanting('plant-device-c','plot-0',{at:301,plant:6,x:54,y:61});
const removeLegacy = branchPlanting('plant-device-d','plot-1',{at:302,plant:-1,x:51,y:76});
const mergedPlants = plantedIds(materialize(plantingBase,[branchA,branchB,moveLegacy,removeLegacy]).garden.flowerbed);
assert.deepEqual(mergedPlants, {
  [additionalA]:{at:300,plant:1,x:22,y:71},
  [additionalB]:{at:301,plant:2,x:68,y:77},
  'plot-0':{at:301,plant:6,x:54,y:61}
});
assert.deepEqual(plantedIds(materialize(plantingBase,[removeLegacy,moveLegacy,branchB,branchA]).garden.flowerbed),mergedPlants);
const invalidSpot = mergeFlowerbeds({plantings:{'plot-0':{at:400,plant:1,x:24,y:96}}});
assert.equal(invalidSpot.plantings,undefined);
console.log('PASS: free plant positions merge, old plots migrate, and moved or removed plants persist');

for (const [water,count] of [[239,7],[240,8],[329,8],[330,9],[449,9],[450,10],[599,10],[600,11],[779,11],[780,12]]) {
  assert.equal(gardenPlantProgress(water).available,count);
}
assert.deepEqual(gardenPlantProgress(300),{index:8,goal:90,drops:60,rareCount:0,rareTarget:true,available:8,stage:2});
assert.equal(gardenPlantProgress(330).goal,120);
assert.equal(gardenPlantProgress(780).index,2);
assert.equal(mergeFlowerbeds({choices:{0:{at:200,value:11}}}).choices[0].value,11);
console.log('PASS: rare plant thresholds, retroactive water and flowerbed slots');

let increasedCapGarden = null;
for (let index = 0; index < 35; index++) {
  increasedCapGarden = gardenPractice(increasedCapGarden, 'new' + alpha(index), '2026-11-22', 2);
  assert.equal(gardenProgress(increasedCapGarden, '2026-11-22').todayWater, Math.min(index + 1, 30));
}
increasedCapGarden = gardenPractice(increasedCapGarden, 'newaa', '2026-11-22', 2);
assert.equal(gardenProgress(increasedCapGarden, '2026-11-22').water, 30);
for (let index = 0; index < 25; index++) {
  increasedCapGarden = gardenPractice(increasedCapGarden, 'old' + alpha(index), '2026-11-21', 2);
}
assert.equal(gardenProgress(increasedCapGarden, '2026-11-22').water, 50);
assert.equal(gardenProgress(increasedCapGarden, '2026-11-23').todayWater, 0);
console.log('PASS: daily cap raised to 30, duplicate prevention and historical water preservation');

const makeMotionNode = hidden => ({hidden,dataset:{},style:{setProperty(name,value){this[name]=value;}}});
const fenButton = makeMotionNode(false);
const shuttle = makeMotionNode(true);
const status = {textContent:''};
const life = {friends:[{id:'fen-fen',button:fenButton,x:43,y:80}],saucer:shuttle,flight:null,
  scene:{dataset:{paused:'false'},closest(){return null;}},reduced:{matches:false}};
let tapTime=0;
const motion = createContext({life,performance:{now:()=>tapTime},document:{getElementById:()=>status}});
runInContext(readFileSync('source/garden-life.js','utf8')+'\ngardenLife=life;',motion);
motion.startGardenSaucer(life);
assert(shuttle.hidden && !life.flight,'A saucer should never start without a triple tap');
assert.equal(motion.tapFenFen(fenButton),false);
tapTime=400;
assert.equal(motion.tapFenFen(fenButton),false);
assert(shuttle.hidden);
tapTime=800;
assert.equal(motion.tapFenFen(fenButton),true);
assert.match(status.textContent,/呼叫了飛碟/);
assert.equal(shuttle.dataset.phase,'arriving');
let flightTime=0;
for (const [time,phase,rider,shipHidden,fenHidden] of [
  [4,'landed','false',false,false],
  [7,'riding','true',false,true],
  [8.2,'riding','true',false,true],
  [11,'away','false',true,true],
  [15,'returning','true',false,true],
  [17.25,'disembarking','true',false,true],
  [18,'disembarking','false',false,false],
  [20,'leaving-empty','false',false,false]
]) {
  motion.moveGardenSaucer(life,time-flightTime);
  flightTime=time;
  assert.deepEqual([shuttle.dataset.phase,shuttle.dataset.rider,shuttle.hidden,fenButton.hidden],
    [phase,rider,shipHidden,fenHidden]);
  assert(parseFloat(shuttle.style.top)>=52,'The saucer should leave through the side with its hull in view');
  if (phase==='away') assert(Math.abs(parseFloat(shuttle.style.left)-50)>=77);
}
motion.moveGardenSaucer(life,2);
assert.equal(life.flight,null);
assert(shuttle.hidden && !fenButton.hidden);
assert.equal(fenButton.dataset.motion,'idle');
assert.equal(fenButton.dataset.backFromFlight,'');
assert(life.friends[0].rest>=6);
assert(parseFloat(fenButton.style.left)>=13 && parseFloat(fenButton.style.left)<=87);
motion.startGardenSaucer(life);
assert(shuttle.hidden && !life.flight,'A completed flight cannot trigger another visit');
tapTime=4100;
assert.equal(motion.tapFenFen(fenButton),false);
tapTime=6000;
assert.equal(motion.tapFenFen(fenButton),false);
tapTime=6150;
assert.equal(motion.tapFenFen(fenButton),false);
assert(shuttle.hidden);
console.log('PASS: triple tap calls the saucer, which departs and returns with Fen Fen before leaving empty');

fenButton.dataset.motion='fly';
tapTime=6300;
assert.equal(motion.tapFenFen(fenButton),true);
assert(life.saucerRequested && shuttle.hidden && !life.flight,'Queue the call until Fen Fen lands');
fenButton.dataset.motion='idle';
motion.startGardenSaucer(life);
assert(life.flight && !life.saucerRequested && !shuttle.hidden);

const hopLeg={fromX:20,fromY:80,x:50,y:80,duration:2.4,progress:0,hops:3,lift:0,airTop:25};
const crouch=motion.gardenStep(hopLeg,.09);
const midHop=motion.gardenStep(hopLeg,.40);
const landed=motion.gardenStep(hopLeg,.78);
assert.deepEqual([crouch.x,crouch.rise,crouch.pose],[20,0,'crouch']);
assert(midHop.x>20 && midHop.rise>16 && midHop.pose==='air');
assert.deepEqual([landed.x,landed.rise,landed.pose],[30,0,'']);
const walker={x:20,y:80,route:{},spaceX:4,spaceY:5};
const neighbor={x:33,y:80,route:{},button:makeMotionNode(false),spaceX:4,spaceY:5};
assert.equal(motion.gardenRouteIsClear(walker,hopLeg,[walker,neighbor],false),false);
assert.equal(motion.gardenRouteIsClear(walker,hopLeg,[walker,{...neighbor,y:61}],false),true);
assert.equal(motion.gardenRouteIsClear(walker,hopLeg,[walker,{...neighbor,x:52}],true),false);
assert.equal(motion.gardenRouteIsClear(walker,hopLeg,[walker,{...neighbor,leg:{x:52,y:80}}],true),false);
assert.equal(motion.canAdvanceOnGround(walker,{x:27,y:80},[walker,neighbor]),false);
assert.equal(motion.canAdvanceOnGround(walker,{x:25,y:79},[walker,neighbor]),true);
console.log('PASS: saucer waits for a landing, rabbit takes off and lands in phase, and routes avoid occupied ground');

life.flight=null;
const fenFriend=life.friends[0];
assert.equal(motion.greetFenFen(fenButton).name,'wave');
assert.equal(fenButton.dataset.fenHold,'');
motion.advanceFenFen(fenFriend,.2,null);
assert.equal(fenButton.dataset.fenFace,'smile');
motion.advanceFenFen(fenFriend,1.5,null);
assert.equal(fenButton.dataset.fenGesture,undefined);
assert.equal(fenButton.dataset.fenHold,undefined);
assert.equal(motion.greetFenFen(fenButton).name,'hug');
motion.advanceFenFen(fenFriend,.2,null);
assert.equal(fenButton.dataset.fenFace,'blink');
assert.equal(motion.greetFenFen(fenButton).name,'bounce');
motion.advanceFenFen(fenFriend,.2,null);
assert.equal(fenButton.dataset.fenFace,'wink');
life.scene.dataset.paused='true';
assert.equal(motion.greetFenFen(fenButton),undefined);
life.scene.dataset.paused='false';
console.log('PASS: Fen Fen greeting poses expire, change expression, and respect pause');

for (const [dx,dy] of [[120,0],[-120,-42],[2,35]]) {
  const width=100;
  const length=Math.hypot(dx,dy);
  const steps=Math.max(2,Math.round(length/(width*.135)));
  for (const end of [0,1]) {
    const frame=motion.fenWalkFrame(dx,dy,width,end);
    for(const paw of [frame.left,frame.right]) assert(Math.hypot(...paw)<1e-6);
  }
  for (let step=0;step<steps;step++) {
    const leftSteps=(step%2===0)===(dx<0);
    const paws=(progress)=>{
      const frame=motion.fenWalkFrame(dx,dy,width,progress);
      const planted=leftSteps?frame.right:frame.left;
      return [dx*progress+planted[0],dy*progress+planted[1]];
    };
    const first=paws((step+.2)/steps);
    const second=paws((step+.8)/steps);
    assert(Math.hypot(first[0]-second[0],first[1]-second[1])<1e-6);
    if (step===0) continue;
    const end=step/steps;
    const previous=motion.fenWalkFrame(dx,dy,width,end-1e-6);
    const next=motion.fenWalkFrame(dx,dy,width,end);
    for (const paw of ['left','right']) {
      assert(Math.hypot(previous[paw][0]-next[paw][0],previous[paw][1]-next[paw][1])<.001);
    }
  }
}
console.log('PASS: Fen Fen keeps one paw planted on diagonal and level routes and settles both at stops');

const playedGardenCalls = [];
Object.assign(motion,{
  Audio:class {
    constructor(src){this.src=src;this.paused=true;}
    getAttribute(name){return name==='src' ? this.src : null;}
    play(){this.paused=false;playedGardenCalls.push(this.src);return Promise.resolve();}
    pause(){this.paused=true;}
  },
  stopPronunciation:()=>motion.stopGardenCall(),
  playingAudio:null,
  window:{}
});
motion.playGardenCall('bird',true);
motion.stopGardenCall();
motion.playGardenCall('rabbit');
motion.stopGardenCall();
motion.playGardenCall('fen-fen');
motion.playGardenCall('fen-fen',true);
motion.playGardenCall('fen-fen',true);
motion.toggleGardenSound({setAttribute(){}});
motion.playGardenCall('rabbit',true);
assert.deepEqual(playedGardenCalls,[
  'assets/garden/calls/bird.mp3?v=robin-song',
  'assets/garden/calls/rabbit.mp3',
  'assets/garden/calls/fen-fen.mp3'
]);
console.log('PASS: updated bird song, rabbit call, tap-only Fen Fen voice and mute');
