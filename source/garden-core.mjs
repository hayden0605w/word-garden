// Preserve water earned before the daily cap increased on 2026-11-22.
export const DAILY_WATER_LIMIT = 30;
export function dailyWaterLimit(date) {
  return date < '2026-11-22' ? 20 : DAILY_WATER_LIMIT;
}
export const GARDEN_PLANTS=[{name:'向日葵',color:'#efbd43',center:'#80583c',icon:'🌻'},{name:'櫻花',color:'#f2abc5',center:'#e3b453',icon:'🌸'},{name:'小雛菊',color:'#fff8e9',center:'#e5b742',icon:'🌼'},{name:'鬱金香',color:'#e98879',center:'#e98879',icon:'🌷'},{name:'幸運草',color:'#83b76e',center:'#e1cb65',icon:'🍀'},{name:'薰衣草',color:'#b4a1da',center:'#8f79bf',icon:'🪻'},{name:'藍色小花',color:'#94b9df',center:'#f1d074',icon:'💠'},{name:'草莓花',color:'#fff6f1',center:'#e7bd62',icon:'🍓'}];
export const BASIC_PLANT_COUNT = GARDEN_PLANTS.length;
GARDEN_PLANTS.push(
  {name:'巨型蓮花', icon:'🪷', color:'#e992af', center:'#f4c960', cost:90},
  {name:'藍紫繡球花', icon:'💠', color:'#849dd6', center:'#ad86c4', cost:120},
  {name:'垂枝紫藤', icon:'🪻', color:'#a68bd3', center:'#d6b5ea', cost:150},
  {name:'彩虹花樹', icon:'🌈', color:'#ec9d80', center:'#f4c96e', cost:180}
);

export function gardenPlantProgress(water) {
  const basicWater = BASIC_PLANT_COUNT * 30;
  let threshold = basicWater;
  let rareCount = 0;
  for (const plant of GARDEN_PLANTS.slice(BASIC_PLANT_COUNT)) {
    if (water < threshold + plant.cost) break;
    threshold += plant.cost;
    rareCount++;
  }
  const nextRareIndex = BASIC_PLANT_COUNT + rareCount;
  const rareTarget = water >= basicWater && nextRareIndex < GARDEN_PLANTS.length;
  const index = rareTarget ? nextRareIndex : Math.floor(water / 30) % BASIC_PLANT_COUNT;
  const goal = rareTarget ? GARDEN_PLANTS[index].cost : 30;
  const drops = rareTarget ? water - threshold : water % 30;
  return {
    index, goal, drops, rareCount, rareTarget,
    available:Math.min(Math.floor(water / 30), BASIC_PLANT_COUNT) + rareCount,
    stage:drops * 6 < goal ? 0 : drops * 2 < goal ? 1 : 2
  };
}

export function cleanGardenEvents(input={}){if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length>40000)throw Error('花園進度格式不正確');const out={};for(const [id,e] of Object.entries(input)){if(!e||!/^\d{4}-\d{2}-\d{2}$/.test(e.day))throw Error('花園日期錯誤');if(e.type==='practice'){if(typeof e.word!=='string'||!/^[a-z][a-z .'-]{0,59}$/.test(e.word)||id!==`p:${e.day}:${e.word}`)throw Error('花園練習紀錄錯誤');out[id]={type:'practice',day:e.day,word:e.word,correct:e.correct===true,needsHelp:e.needsHelp===true,corrected:e.corrected===true}}else if(e.type==='round'){if(!/^r:[a-f0-9-]{36}$/.test(id)||!Number.isSafeInteger(e.count)||e.count<1||e.count>2000)throw Error('花園回合紀錄錯誤');out[id]={type:'round',day:e.day,count:e.count}}else throw Error('花園紀錄類型錯誤')}return out}
export function mergeGardenEvents(...sources){const merged={};for(const source of sources)for(const [id,e] of Object.entries(cleanGardenEvents(source||{}))){const old=merged[id];if(!old)merged[id]=e;else if(e.type==='practice')merged[id]={...e,correct:old.correct||e.correct,needsHelp:old.needsHelp||e.needsHelp,corrected:old.corrected||e.corrected};else merged[id]={...old,count:Math.max(old.count,e.count)}}return cleanGardenEvents(merged)}
export function gardenProgress(input,today){const events=cleanGardenEvents(input?.events||{}),days={},words=new Set(),corrected=new Set();let rounds=0;for(const e of Object.values(events)){if(e.type==='round'){rounds++;continue}days[e.day]=(days[e.day]||0)+1;if(e.correct)words.add(e.word);if(e.corrected)corrected.add(e.word)}const water=Object.entries(days).reduce((n,[date,count])=>n+Math.min(count,dailyWaterLimit(date)),0),flowers=Math.floor(water/30),growth=water%30;const badges=[{id:'first',icon:'🌱',name:'第一滴水',text:'完成第一張練習',earned:water>=1},{id:'helper',icon:'🦁',name:'勇敢訂正',text:'答錯後再答對一個單字',earned:corrected.size>=1},{id:'bloom',icon:'🌼',name:'第一朵花',text:'養成第一株植物',earned:flowers>=1},{id:'days',icon:'☀️',name:'三日園丁',text:'在不同的三天照顧花園',earned:Object.keys(days).length>=3},{id:'rounds',icon:'🏅',name:'練習小能手',text:'完成五個有新水滴的回合',earned:rounds>=5},{id:'words',icon:'📚',name:'單字探險家',text:'答對五十個不同單字',earned:words.size>=50},{id:'collector',icon:'🌷',name:'花園收藏家',text:'養成三株植物',earned:flowers>=3},{id:'care',icon:'💚',name:'訂正小高手',text:'訂正十個不同單字',earned:corrected.size>=10}];return {water,todayWater:Math.min(days[today]||0,dailyWaterLimit(today)),flowers,growth,stage:growth<5?0:growth<15?1:2,plant:GARDEN_PLANTS[flowers%BASIC_PLANT_COUNT],target:gardenPlantProgress(water),badges,rounds,words:words.size}}
export function gardenPractice(garden,word,today,grade){const events=mergeGardenEvents(garden?.events),key=`p:${today}:${word.toLowerCase()}`,old=events[key],pendingHelp=Object.values(events).some(e=>e.type==='practice'&&e.word===word.toLowerCase()&&e.needsHelp&&!e.corrected);events[key]={type:'practice',day:today,word:word.toLowerCase(),correct:grade>0||old?.correct===true,needsHelp:grade===0||old?.needsHelp===true,corrected:old?.corrected===true||grade>0&&(old?.needsHelp===true||pendingHelp)};return {...garden,events:cleanGardenEvents(events)}}

export const FLOWERBED_VISITORS = [
  {id:'butterfly', name:'蝴蝶', icon:'🦋', words:5, days:3, corrected:true},
  {id:'bird', name:'小鳥', icon:'🐦', words:20, days:4, corrected:false},
  {id:'rabbit', name:'兔子', icon:'🐇', words:10, days:5, corrected:true}
];

export const GARDEN_LIGHTS = [
  {id:'day', name:'白天', icon:'☀️'},
  {id:'golden', name:'黃昏', icon:'🌇'},
  {id:'moon', name:'月夜', icon:'🌙'}
];

export const GARDEN_DECORATIONS = [
  {id:'pond', name:'池邊睡蓮', icon:'🪷', weeks:1},
  {id:'lantern', name:'月光燈', icon:'🏮', weeks:2},
  {id:'bench', name:'野餐座椅', icon:'🪑', weeks:3},
  {id:'arch', name:'花藤拱門', icon:'🌿', weeks:5},
  {id:'fountain', name:'小噴泉', icon:'⛲', weeks:7},
  {id:'house', name:'林間小屋', icon:'🛖', weeks:10}
];

export const GARDEN_ANIMALS = [
  {id:'squirrel', name:'小松鼠', icon:'🐿️', food:'堅果', foodIcon:'🌰', cost:4, x:23, y:83, reaction:'小松鼠把堅果藏進了草叢。'},
  {id:'hedgehog', name:'小刺蝟', icon:'🦔', food:'刺蝟飼料', foodIcon:'🥣', cost:7, x:68, y:88, reaction:'小刺蝟伸伸懶腰，露出小鼻子。'},
  {id:'duck', name:'小鴨', icon:'🦆', food:'穀物', foodIcon:'🌾', cost:10, x:85, y:58, reaction:'小鴨拍了拍翅膀，水面泛起波紋。'},
  {id:'cat', name:'小貓', icon:'🐈', food:'貓咪飼料', foodIcon:'🥣', cost:14, x:41, y:91, reaction:'小貓抬起尾巴和你打招呼。'},
  {id:'turtle', name:'小烏龜', icon:'🐢', food:'嫩葉', foodIcon:'🥬', cost:20, x:82, y:79, reaction:'小烏龜從殼裡探出頭看你。'},
  {id:'owl', name:'小貓頭鷹', icon:'🦉', food:'貓頭鷹飼料', foodIcon:'🥣', cost:27, x:12, y:43, reaction:'小貓頭鷹眨了眨圓圓的眼睛。'},
  {id:'lan-lan', name:'藍藍', image:'assets/lan-lan.webp', food:'藍莓點心', foodIcon:'🫐', cost:36, x:65, y:78, reaction:'藍藍抱著小被子，開心地朝你揮手！'},
  {id:'mian-mian', name:'趴趴兔', feedKey:'feed-mian-mian-v2', food:'苜蓿點心', foodIcon:'☘️', cost:48, x:31, y:90, reaction:'趴趴兔蹦了一下，垂耳朵也跟著晃了晃！'},
  {id:'fen-fen', name:'粉粉', image:'assets/fen-fen.webp', feedKey:'feed-fen-fen-v3', food:'星星點心', foodIcon:'⭐', cost:72, x:43, y:84, reaction:'粉粉抱著小被子，笑著揮揮手！'},
  {id:'share-bear', name:'Share Bear', food:'愛心棒棒糖', foodIcon:'🍭', cost:96, x:25, y:70, reaction:'Share Bear 伸出雙手，想和你分享甜點！'},
  {id:'hopeful-heart-bear', name:'Hopeful Bear', food:'彩虹心餅乾', foodIcon:'🌈', cost:120, x:69, y:72, reaction:'Hopeful Bear 張開雙手，給你一個大大的擁抱！'}
];

const earlierAnimalPurchases = [
  {id:'mian-mian', key:'feed-mian-mian', cost:48},
  {id:'fen-fen', key:'feed-fen-fen', cost:48},
  {id:'fen-fen', key:'feed-fen-fen-v2', cost:72}
];

export function gardenAnimalFeedKey(animal) {
  return animal.feedKey ?? 'feed-' + animal.id;
}

export const CORRECT_WORDS_PER_FOOD = 5;
export const DAILY_FOOD_LIMIT = 5;
// Keep food earned before the new rules took effect.
export const NEW_FOOD_RULES_DAY = '2026-12-17';
export const FOOD_LIMIT_INCREASE_DAY = '2026-12-19';

function dailyFoodLimit(date) {
  if (date < NEW_FOOD_RULES_DAY) return 5;
  if (date < FOOD_LIMIT_INCREASE_DAY) return 3;
  return DAILY_FOOD_LIMIT;
}

export function gardenAnimalProgress(garden,today) {
  const correctByDay = new Map();
  for (const event of Object.values(garden?.events || {})) {
    if (event.type !== 'practice' || !event.correct || event.day > today) continue;
    if (!correctByDay.has(event.day)) correctByDay.set(event.day,new Set());
    correctByDay.get(event.day).add(event.word);
  }
  const foodForDay = (date,count) => Math.min(
    dailyFoodLimit(date),
    Math.floor(count / (date < NEW_FOOD_RULES_DAY ? 3 : CORRECT_WORDS_PER_FOOD))
  );
  let earned = 0;
  for (const [date,words] of correctByDay) earned += foodForDay(date,words.size);
  const todayCorrect = correctByDay.get(today)?.size ?? 0;
  const {choices} = mergeFlowerbeds(garden?.flowerbed);
  // Count earlier purchases once, at the price the learner already paid.
  const prepaid = new Map();
  for (const {id,key,cost} of earlierAnimalPurchases) {
    if (choices[key]?.value === 1 && !prepaid.has(id)) prepaid.set(id,cost);
  }
  let used = [...prepaid.values()].reduce((sum,cost) => sum+cost,0);
  let nextFound = false;
  const animals = GARDEN_ANIMALS.map(animal => {
    // Only the first uncollected animal can be fed. Concurrent feeds for it
    // converge to the same claim, so the food is spent once across devices.
    // A saved claim stays owned even if this device has yet to sync all earning events.
    const paidEarlier = prepaid.has(animal.id);
    const collected = paidEarlier || (!nextFound && choices[gardenAnimalFeedKey(animal)]?.value === 1);
    if (collected && !paidEarlier) used += animal.cost;
    const ready = !nextFound && !collected && earned - used >= animal.cost;
    if (!collected) nextFound = true;
    return {...animal,collected,ready,visiting:collected && choices['show-'+animal.id]?.value !== -1};
  });
  return {earned,used,available:Math.max(0,earned-used),todayFood:foodForDay(today,todayCorrect),
    todayFoodLimit:dailyFoodLimit(today),todayCorrect,animals,
    collected:animals.filter(animal => animal.collected).length};
}

export function gardenAchievements(progress,expedition,wildlife) {
  return [...progress.badges,
    {id:'trail',icon:'🧭',name:'探險第一站',text:'完成一次每週花園探險',earned:expedition.stars>=1},
    {id:'trail-three',icon:'🌟',name:'溪畔嚮導',text:'累積三顆探險星',earned:expedition.stars>=3},
    {id:'first-animal',icon:'🐾',name:'第一位動物朋友',text:'用飼料招待一隻小動物',earned:wildlife.collected>=1},
    {id:'animal-family',icon:'🦔',name:'動物好鄰居',text:'用飼料招待三種小動物',earned:wildlife.collected>=3},
    {id:'all-animals',icon:'🏡',name:'溪畔大家庭',text:'用飼料招待六種小動物',earned:wildlife.collected>=6},
    {id:'spelling-hundred',icon:'📖',name:'百字拼讀家',text:'答對一百個不同單字',earned:progress.words>=100}
  ];
}

const expeditionRoutes = [
  {name:'溪畔散步', words:12, days:3},
  {name:'花田迴廊', words:17, days:2},
  {name:'林間遠足', words:15, days:3},
  {name:'月光小徑', words:20, days:3}
];
const daysToMilliseconds = 86_400_000;

function expeditionWeek(date) {
  const time = new Date(`${date}T00:00:00Z`);
  if (!Number.isFinite(+time) || time.toISOString().slice(0,10) !== date) return null;
  return +time - (time.getUTCDay() + 6) % 7 * daysToMilliseconds;
}

function expeditionRoute(week) {
  const number = Math.floor(week / (7 * daysToMilliseconds));
  return expeditionRoutes[((number % expeditionRoutes.length) + expeditionRoutes.length) % expeditionRoutes.length];
}

export function gardenExpedition(garden,today) {
  const thisWeek = expeditionWeek(today);
  const route = expeditionRoute(thisWeek);
  const weeks = new Map();
  for (const event of Object.values(garden?.events || {})) {
    if (event.type !== 'practice' || !event.correct || event.day > today) continue;
    const week = expeditionWeek(event.day);
    if (week === null) continue;
    if (!weeks.has(week)) weeks.set(week,{words:new Set(),days:new Set()});
    const progress = weeks.get(week);
    progress.words.add(event.word);
    progress.days.add(event.day);
  }
  let stars = 0;
  for (const [week,progress] of weeks) {
    const goal = expeditionRoute(week);
    if (progress.words.size >= goal.words && progress.days.size >= goal.days) stars++;
  }
  const current = weeks.get(thisWeek);
  const wordCount = current?.words.size ?? 0;
  const dayCount = current?.days.size ?? 0;
  return {...route,wordCount,dayCount,stars,
    completed:wordCount >= route.words && dayCount >= route.days,
    start:new Date(thisWeek).toISOString().slice(0,10),
    end:new Date(thisWeek + 6 * daysToMilliseconds).toISOString().slice(0,10)};
}

export const FLOWERBED_PLANT_LIMIT = 12;
export const FLOWERBED_GROUND = {left:8,right:92,top:47,bottom:82};
const oldFlowerbedSpots = [
  {x:19,y:67},
  {x:51,y:76},
  {x:81,y:67}
];

export function flowerbedPlants(bed) {
  const plantings = {...bed?.plantings};
  for (const [slot,point] of oldFlowerbedSpots.entries()) {
    const legacy = bed?.choices?.[slot];
    const id = 'plot-'+slot;
    if (legacy && !(id in plantings)) plantings[id] = {plant:legacy.value,at:legacy.at,...point};
  }
  return Object.entries(plantings)
    .filter(([,planting]) => planting.plant>=0)
    .map(([id,planting]) => ({id,...planting}));
}

const flowerbedVisitorIds = FLOWERBED_VISITORS.map(visitor => visitor.id);
const flowerbedDecorationIds = GARDEN_DECORATIONS.map(item => 'decor-' + item.id);
const animalFeedChoices = new Set([...GARDEN_ANIMALS.map(gardenAnimalFeedKey),...earlierAnimalPurchases.map(({key})=>key)]);
const animalVisitChoices = GARDEN_ANIMALS.map(animal => 'show-' + animal.id);
const binaryFlowerbedChoices = new Set([...flowerbedVisitorIds,...flowerbedDecorationIds,...animalVisitChoices]);

export function mergeFlowerbeds(...beds) {
  const result = {started:'', choices:{}};
  for (const bed of beds) {
    if (!bed || typeof bed !== 'object') continue;
    if (typeof bed.started === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(bed.started)) {
      if (!result.started || bed.started < result.started) result.started = bed.started;
    }
    for (const key of ['0','1','2','visitor',...binaryFlowerbedChoices,...animalFeedChoices,'scene-light']) {
      const choice = bed.choices?.[key];
      if (!choice || !Number.isSafeInteger(choice.at) || choice.at < 1 || !Number.isInteger(choice.value)) continue;
      const max = key === 'visitor' ? FLOWERBED_VISITORS.length : GARDEN_PLANTS.length;
      const validValue = animalFeedChoices.has(key) ? choice.value === 1 : binaryFlowerbedChoices.has(key)
        ? choice.value === 1 || choice.value === -1
        : key === 'scene-light' ? choice.value >= 0 && choice.value < GARDEN_LIGHTS.length
          : choice.value >= -1 && choice.value < max;
      if (!validValue) continue;
      const previous = result.choices[key];
      if (!previous || choice.at > previous.at ||
          (choice.at === previous.at && choice.value > previous.value)) {
        result.choices[key] = {at:choice.at, value:choice.value};
      }
    }

    for (const [id,placement] of Object.entries(bed.plantings || {})) {
      if (!/^(?:plot-[0-2]|flower-[a-f0-9]{32})$/.test(id) || !placement) continue;
      const {at,plant,x,y} = placement;
      if (!Number.isSafeInteger(at) || at<1 || !Number.isInteger(plant) || plant< -1 || plant>=GARDEN_PLANTS.length ||
          !Number.isInteger(x) || x<FLOWERBED_GROUND.left || x>FLOWERBED_GROUND.right ||
          !Number.isInteger(y) || y<FLOWERBED_GROUND.top || y>FLOWERBED_GROUND.bottom) continue;
      result.plantings ||= {};
      const previous = result.plantings[id];
      if (!previous || at>previous.at ||
          at===previous.at && (plant>previous.plant || plant===previous.plant && (x>previous.x || x===previous.x && y>previous.y))) {
        result.plantings[id] = {at,plant,x,y};
      }
    }
  }
  return result;
}

export function flowerbedChallenges(garden, today) {
  const {started,choices} = mergeFlowerbeds(garden?.flowerbed);
  const events = Object.values(garden?.events || {}).filter(event =>
    event.type === 'practice' && started && event.day > started && event.day <= today
  );
  return FLOWERBED_VISITORS.map((visitor,index) => {
    const firstDayByWord = new Map();
    for (const event of events) {
      if (!(visitor.corrected ? event.corrected : event.correct)) continue;
      const firstDay = firstDayByWord.get(event.word);
      if (!firstDay || event.day < firstDay) firstDayByWord.set(event.word,event.day);
    }
    const words = firstDayByWord.size;
    const days = new Set(firstDayByWord.values()).size;
    const legacyInvited = choices.visitor?.value === index;
    const choice = choices[visitor.id];
    // A recorded invitation or dismissal means this companion was already unlocked.
    const unlocked = !!choice || legacyInvited || (words >= visitor.words && days >= visitor.days);
    const invited = choice?.value ?? (legacyInvited ? 1 : -1);
    return {...visitor, wordCount:words, dayCount:days, unlocked, visiting:unlocked && invited === 1};
  });
}
