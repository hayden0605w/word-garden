let gardenRoundId=null,gardenRoundWords=new Set(),gardenRoundCredited=new Set(),gardenRoundStartBadges=[],gardenRoundStartFlowers=0,gardenRoundStartRare=0,gardenRoundStartFood=0,gardenRoundFinished=false;
function beginGardenRound(){gardenRoundId='r:'+(typeof crypto.randomUUID==='function'?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('').replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/,'$1-$2-$3-$4-$5'));gardenRoundWords=new Set();gardenRoundCredited=new Set();gardenRoundFinished=false;const p=gardenProgress(db.garden,day());const rewards=gardenRewardSnapshot(p);gardenRoundStartBadges=rewards.badges.filter(b=>b.earned).map(b=>b.id);gardenRoundStartFood=rewards.wildlife.earned;gardenRoundStartFlowers=p.flowers;gardenRoundStartRare=p.target.rareCount}
function rewardGardenPractice(word,grade){const before=gardenProgress(db.garden,day());db.garden=gardenPractice(db.garden,word,day(),grade);const after=gardenProgress(db.garden,day());gardenRoundWords.add(word.toLowerCase());if(after.water>before.water)gardenRoundCredited.add(word.toLowerCase())}
function finishGardenRound(){if(!gardenRoundId||gardenRoundFinished||!done)return;gardenRoundFinished=true;if(gardenRoundWords.size>=5&&gardenRoundCredited.size){db.garden.events[gardenRoundId]={type:'round',day:day(),count:gardenRoundWords.size};save()}}
const bloomNames = [
  'sunflower','cherry-blossom','daisy','tulip','clover','lavender',
  'forget-me-not','strawberry','lotus','hydrangea','wisteria','rainbow-tree'
];

function plantArt(index,stage=3,animate=false,planted=false) {
  const plant = GARDEN_PLANTS[index];
  const artClass = 'garden-plant-art' + (plant.cost ? ' garden-rare-art' : '') + (animate ? ' plant-growing' : '');
  const label = plant.name + '，' + ['種子','發芽','長葉','開花'][stage];
  if (stage === 3) {
    const src = 'assets/garden/plants/' + bloomNames[index] + '.webp';
    if (planted) return `<img class="${artClass} garden-bloom" src="${src}" alt="">`;
    return `<span class="${artClass} potted-bloom" role="img" aria-label="${label}"><img src="${src}" alt="" loading="lazy" decoding="async"></span>`;
  }
  const pot = '<ellipse cx="140" cy="229" rx="65" ry="9" fill="#6c895626"/><path d="M87 175h106l-14 52H101z" fill="#bc8063"/><path d="M94 178h49l-4 46h-34Z" fill="#e0aa83"/><ellipse cx="140" cy="175" rx="53" ry="9" fill="#a36e52"/><ellipse cx="140" cy="174" rx="47" ry="6" fill="#6c4937"/>';
  return `<svg class="${artClass}" viewBox="0 0 280 250" role="img" aria-label="${label}">${pot}
    ${stage===0 ? '<ellipse cx="140" cy="171" rx="10" ry="6" fill="#d5bc83"/>' :
      `<path d="M140 173V${stage===1?126:84}" stroke="#6c9851" stroke-width="8" stroke-linecap="round" fill="none"/><path d="M140 148C102 152 94 129 96 119c30-2 44 12 44 29" fill="#94bd67"/><path d="M140 136c37 1 49-22 45-33-29-1-45 15-45 33" fill="#b2d37d"/>
        ${stage===2?'<path d="M139 111c-30-3-41-18-37-27 24 1 37 13 37 27" fill="#83ad59"/><path d="M140 92c-22-14-20-34 0-40 21 6 23 26 0 40" fill="'+plant.color+'"/>':''}`}
  </svg>`;
}
function growthStage(p){return ['種子休息中','小芽冒出來了','正在長葉子'][p.stage]}
function gardenSidebar(){const p=gardenProgress(db.garden,day());return `<span class="eyebrow">LITTLE GARDENER</span><h3>今天也有小小進步</h3><div class="garden-water-number">💧 ${p.todayWater}<small> / ${DAILY_WATER_LIMIT} 滴</small></div><p class="note">水滴會自動澆灌植物。<br>今天再認真練一點就好。</p><div class="days">${Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return `<span class="${db.history[d.toLocaleDateString('en-CA')]?'yes':''}">${['日','一','二','三','四','五','六'][d.getDay()]}</span>`}).join('')}</div><div class="hint">💚 答錯也沒關係<br>完成練習就有水滴，訂正還能收集徽章。漏練不扣點，植物也不會枯死。</div>`}
function gardenSection(){const p=gardenProgress(db.garden,day()),target=p.target,rewards=gardenRewardSnapshot(p);return `<section class="garden-section" aria-labelledby="garden-title"><div class="garden-title-row"><div><div class="eyebrow">YOUR GROWING GARDEN</div><h2 id="garden-title">我的小花園</h2></div><span class="tag">💧 累積 ${p.water} 滴 · 🌼 ${p.flowers+target.rareCount} 株開花</span></div>${renderFlowerbed(p,rewards)}<div class="garden-display-grid"><article class="panel garden-current">${plantArt(target.index,target.stage)}<div><span class="tag">${target.rareTarget?'特色植物':'一般植物'} · ${growthStage(target)}</span><h3>${GARDEN_PLANTS[target.index].name}</h3><div class="garden-growth-track" role="progressbar" aria-label="植物開花進度" aria-valuemin="0" aria-valuemax="${target.goal}" aria-valuenow="${target.drops}"><i style="width:${target.drops/target.goal*100}%"></i></div><p><b>${target.drops} / ${target.goal}</b> 滴水 · 還差 ${target.goal-target.drops} 滴開花</p><div class="growth-stages"><span class="${target.stage===0?'current':''}">種子</span><span class="${target.stage===1?'current':''}">發芽</span><span class="${target.stage===2?'current':''}">長葉</span><span>開花</span></div></div></article><article class="panel"><h3>我的植物收藏 <small>${target.available} / ${GARDEN_PLANTS.length} 種</small></h3><div class="plant-collection">${GARDEN_PLANTS.map((plant,i)=>{const count=i<BASIC_PLANT_COUNT?(p.flowers>i?Math.floor((p.flowers-1-i)/BASIC_PLANT_COUNT)+1:0):Number(i<target.available);return `<div class="plant-collection-item ${plant.cost?'plant-rare ':''}${count?'':'plant-locked'}">${count?plantArt(i,3):'<div class="seed-mystery" aria-hidden="true">🌰</div>'}<strong>${count||plant.cost?plant.name:'神祕種子'}</strong><small>${count?'已養成 '+count+' 株':plant.cost?plant.cost+' 滴':i===target.index?'正在照顧':'尚未種下'}</small></div>`}).join('')}</div></article></div>${renderGardenBadges(rewards.badges)}<details class="garden-rules"><summary>水滴與獎勵怎麼獲得？</summary><p>每個不同單字每天第一次完成練習，獲得 1 滴水；答錯也有，每天最多 ${DAILY_WATER_LIMIT} 滴。每 30 滴會養成一株一般植物。集滿 8 種後，累積的水滴也會依序澆灌特色植物。重複練同一字不會重複集點，但仍會更新複習進度。回合徽章需完成至少 5 個不同單字，且這回有獲得新水滴。水滴從這次更新後的練習開始累積。水滴、植物和徽章會跟著學習進度同步。</p></details></section>`}
function gardenRoundSummary(){const p=gardenProgress(db.garden,day()),rewards=gardenRewardSnapshot(p),{expedition,wildlife}=rewards,food=Math.max(0,wildlife.earned-gardenRoundStartFood),newBadges=rewards.badges.filter(b=>b.earned&&!gardenRoundStartBadges.includes(b.id)),rareBloom=p.target.rareCount>gardenRoundStartRare,bloom=rareBloom||p.flowers>gardenRoundStartFlowers;return `<div class="garden-round-reward" role="status"><div class="round-plant">${plantArt(rareBloom?BASIC_PLANT_COUNT+p.target.rareCount-1:bloom?(p.flowers-1)%BASIC_PLANT_COUNT:p.target.index,bloom?3:p.target.stage,true)}${gardenRoundCredited.size?'<div class="reward-drops" aria-hidden="true"><span>💧</span><span>💧</span><span>💧</span></div>':''}</div><h2>${bloom?'新的花朵開了！':gardenRoundCredited.size?'小花園收到你的照顧了！':'今天的努力，也都記住了！'}</h2><strong class="water-earned">${gardenRoundCredited.size?'💧 ＋'+gardenRoundCredited.size+' 滴水':'💚 複習進度已保存'}</strong><p>${rareBloom?'特色植物已加入收藏，也可以種進溪畔花園。':bloom?'一般植物已加入收藏。':gardenRoundCredited.size?`再 ${p.target.goal-p.target.drops} 滴水，${GARDEN_PLANTS[p.target.index].name}就會開花。`:'這些單字今天已領過水滴，或今日水滴已集滿。'}</p>${newBadges.length?`<div class="new-badges">${newBadges.map(b=>`<span>新徽章 ${b.icon} ${b.name}</span>`).join('')}</div>`:''}${food?`<strong class="water-earned">🌾 ＋${food} 份飼料</strong>`:''}<p>${expedition.completed?'⭐ 這週的花園探險已完成。':`🧭 每週探險 · 答對 ${Math.min(expedition.wordCount,expedition.words)} / ${expedition.words} 個字 · ${Math.min(expedition.dayCount,expedition.days)} / ${expedition.days} 天`}</p></div>`}

let flowerbedEditing = false;
let flowerbedPlant = -1;
let flowerbedMoving = null;
let flowerbedMotionPaused = false;
const gardenGreetingTimers = new WeakMap();

function renderGardenBadges(badges) {return `<div class="panel garden-badges"><h3>我的成就徽章 <small>${badges.filter(b=>b.earned).length} / ${badges.length}</small></h3><div class="badge-collection">${badges.map(b=>`<div class="garden-badge ${b.earned?'earned':''}"><span aria-hidden="true">${b.earned?b.icon:'🔒'}</span><strong>${b.name}</strong><small>${b.text}</small><em>${b.earned?'已獲得':'繼續探索'}</em></div>`).join('')}</div></div>`;}

function gardenRewardSnapshot(progress) {
  const today = day();
  const expedition = gardenExpedition(db.garden,today);
  const wildlife = gardenAnimalProgress(db.garden,today);
  const visitors = flowerbedChallenges(db.garden,today);
  return {expedition,wildlife,visitors,badges:gardenAchievements(progress,expedition,wildlife)};
}

function gardenCreatureArt(creature,portrait=false) {
  const walking='<span class="plush-steps"><span class="plush-foot plush-foot-left"></span><span class="plush-foot plush-foot-right"></span><span class="plush-body"></span></span>';
  if (creature.image) {
    if (portrait) return `<img class="animal-portrait" src="${creature.image}" alt="">`;
    if (creature.id==='fen-fen') return fenFenArt();
    return `<span class="alien-turn"><span class="alien-idle"></span>${walking}<span class="alien-flight"></span><span class="alien-wave"></span></span>`;
  }
  const bear=creature.id==='share-bear'||creature.id==='hopeful-heart-bear';
  return `<span class="garden-critter-sprite${portrait?' animal-portrait':''}${creature.id==='mian-mian'?' mian-mian-sprite':''}${bear?' plush-bear':''}"
    style="--critter-image:url('assets/garden/animals/${creature.id}.webp')"${portrait?'':' aria-hidden="true"'}>${!portrait&&bear?walking:''}</span>`;
}

function fenFenArt(passenger=false) {
  const part = (name,style='') => `<img class="fen-part ${style}" src="assets/garden/fen-fen/${name}.webp" alt="" draggable="false">`;
  const face = ['neutral','smile','wink','surprised','blink'].map(name=>part(name,`fen-face fen-face-${name}`)).join('');
  return `<span class="fen-puppet${passenger?' garden-saucer-passenger':''}" aria-hidden="true"><span class="fen-pose">
    ${part('foot','fen-foot fen-foot-left')}${part('foot','fen-foot fen-foot-right')}
    <span class="fen-torso">${part('arm','fen-arm')}${part('body','fen-body')}<span class="fen-head">${face}</span></span>
  </span></span>`;
}

function gardenAnimalHeading(animal) {
  return `<h4><span aria-hidden="true">${gardenCreatureArt(animal,true)}</span> ${animal.name}</h4>`;
}

function renderGardenMissionAnimal(visitor,started) {
  return `<article class="garden-project-card animal-card" data-completed="${visitor.unlocked}">
    ${gardenAnimalHeading(visitor)}
    ${visitor.unlocked
      ? `<p>${visitor.visiting?'正在花園裡玩。':'已解鎖，可以邀請來玩。'}</p>
        <button type="button" data-visitor-choice="${visitor.id}" aria-label="${visitor.visiting?'讓'+visitor.name+'休息':'邀請'+visitor.name+'來玩'}" onclick="chooseFlowerbedVisitor('${visitor.id}')">${visitor.visiting?'讓牠休息':'邀請來玩'}</button>`
      : `<p>${visitor.corrected?'訂正':'拼對'} ${visitor.words} 個不同單字，分至少 ${visitor.days} 天完成。</p>
        <p>${Math.min(visitor.wordCount,visitor.words)} / ${visitor.words} 字 · ${Math.min(visitor.dayCount,visitor.days)} / ${visitor.days} 天</p>
        <span class="tag">${started?'完成任務解鎖':'種下第一株花後，隔天開始累計'}</span>`}
  </article>`;
}

function renderGardenAnimals(wildlife,visitors,started) {
  const nextFood = CORRECT_WORDS_PER_FOOD - wildlife.todayCorrect % CORRECT_WORDS_PER_FOOD;
  const foodStatus = wildlife.todayFood >= wildlife.todayFoodLimit
    ? '今天的飼料集滿了！' : `今天已收下 ${wildlife.todayFood} 份，再拼對 ${nextFood} 個不同單字就有下一份。`;
  const collected = wildlife.collected + visitors.filter(visitor => visitor.unlocked).length;
  const total = wildlife.animals.length + visitors.length;
  const nextAnimal = wildlife.animals.find(animal => !animal.collected);
  const open = visitors.some(visitor => visitor.unlocked || visitor.wordCount > 0) || wildlife.animals.some(animal => animal.ready);
  return `<details class="garden-animal-section" ${open?'open':''}>
    <summary><span>🐾 動物朋友</span><span class="animal-summary">🌾 ${wildlife.available} 份飼料 · 已收集 ${collected} / ${total} 種</span></summary>
    <p class="flowerbed-guide">每拼對 ${CORRECT_WORDS_PER_FOOD} 個不同單字，就收下 1 份飼料。每天最多 ${wildlife.todayFoodLimit} 份。${foodStatus}</p>
    <div class="garden-projects">${visitors.map(visitor => renderGardenMissionAnimal(visitor,started)).join('')}${wildlife.animals.map((animal,index) => {
      const next = animal === nextAnimal;
      return `<article class="garden-project-card animal-card" data-completed="${animal.collected}" data-animal="${animal.id}">
        ${gardenAnimalHeading(animal)}
        <p>${animal.collected ? (animal.visiting?'正在花園裡玩。':'正在休息。') : `${animal.foodIcon} ${animal.food} · ${animal.cost} 份飼料`}</p>
        ${animal.collected ? `<button type="button" data-animal-action="${animal.id}" onclick="toggleGardenAnimal('${animal.id}')" aria-label="${animal.visiting?'讓':'邀請'}${animal.name}${animal.visiting?'休息':'回花園'}">${animal.visiting?'讓牠休息':'邀牠回來'}</button>` :
          next ? `<button class="primary" type="button" data-animal-action="${animal.id}" onclick="feedGardenAnimal('${animal.id}')" ${animal.ready?'':'disabled'} aria-label="招待${animal.name}">${animal.ready?`用 ${animal.cost} 份飼料招待`:`還差 ${animal.cost - wildlife.available} 份飼料`}</button>` :
          '<span class="tag">依序來拜訪</span>'}
      </article>`;
    }).join('')}</div>
  </details>`;
}

function feedGardenAnimal(id) {
  const animal = gardenAnimalProgress(db.garden,day()).animals.find(item => item.id === id);
  if (!animal?.ready || !cloudReady) return;
  const progress = gardenProgress(db.garden,day());
  const before = gardenRewardSnapshot(progress).badges;
  const saved = saveFlowerbedChoice(gardenAnimalFeedKey(animal),1);
  redrawFlowerbed(`[data-animal-action="${id}"]`);
  const after = gardenRewardSnapshot(progress).badges;
  const badgePanel = document.querySelector('.garden-badges');
  if (badgePanel) badgePanel.outerHTML = renderGardenBadges(after);
  const earned = after.filter((badge,index) => badge.earned && !before[index].earned);
  document.getElementById('flowerbed-status').textContent = saved ?
    `${animal.name}成為你的花園朋友了！${earned.length ? ' 獲得徽章「'+earned.map(badge=>badge.name).join('、')+'」。' : ''}` : '目前無法儲存花園。';
}

function toggleGardenAnimal(id) {
  const animal = gardenAnimalProgress(db.garden,day()).animals.find(item => item.id === id);
  if (!animal?.collected || !cloudReady) return;
  const saved = saveFlowerbedChoice('show-'+id,animal.visiting ? -1 : 1);
  redrawFlowerbed(`[data-animal-action="${id}"]`);
  document.getElementById('flowerbed-status').textContent = saved ?
    (animal.visiting ? `${animal.name}去休息一下。` : `${animal.name}回花園囉！`) : '目前無法儲存花園。';
}

function greetGardenAnimal(button,id) {
  const animal = GARDEN_ANIMALS.find(item => item.id === id);
  if (!animal) return;
  if (id==='fen-fen') {
    if (tapFenFen(button)) return;
    playGardenCall(id,true);
    const gesture = greetFenFen(button);
    flowerbedReaction(button,gesture?.message ?? animal.reaction);
    return;
  }
  playGardenCall(id,true);
  greetGardenCreature(button,animal.reaction,gardenAnimalGestures[id]);
}

const gardenAnimalGestures = {
  squirrel:'translateY(-11px) rotate(-9deg)',
  hedgehog:'translateY(-3px) scale(1.09,.94)',
  duck:'translateY(-5px) rotate(8deg)',
  cat:'translateY(-5px) rotate(-7deg) scale(1.05)',
  turtle:'translate(4px,-2px) scale(1.07)',
  owl:'translateY(-7px) rotate(-6deg)',
  'lan-lan':'translateY(-10px) rotate(-8deg) scale(1.08)',
  'mian-mian':'translateY(-13px) rotate(-6deg) scale(1.06,.99)',
  'share-bear':'translateY(-5px) rotate(-5deg) scale(1.08)',
  'hopeful-heart-bear':'translateY(-9px) scale(1.09)'
};

function greetGardenCreature(button,message,jump) {
  if (button.dataset.hop==='air' || button.dataset.motion==='fly') {
    flowerbedReaction(button,message);
    return;
  }
  button.dataset.greeting = '';
  clearTimeout(gardenGreetingTimers.get(button));
  gardenGreetingTimers.set(button,setTimeout(()=>delete button.dataset.greeting,1200));
  flowerbedReaction(button,message,jump);
}

function gardenDecorationArt(id) {
  const shapes = {
    pond:'<ellipse cx="50" cy="56" rx="35" ry="15" fill="#77b75f"/><path d="M51 59C28 51 27 32 33 26c12 3 18 12 20 27 0-16 8-27 18-31 6 14-4 30-20 37Z" fill="#f399bc"/><path d="M53 53q-11-17-1-34 12 11 8 29" fill="#fbc6dc"/>',
    lantern:'<path d="M35 94V22q0-8 10-8h27" fill="none" stroke="#805a42" stroke-width="6"/><path d="M69 16v10" stroke="#795642" stroke-width="4"/><rect x="50" y="25" width="32" height="39" rx="9" fill="#f4bb68" stroke="#985230" stroke-width="4"/><path d="M60 35v18m12-18v18m-6 12v8" stroke="#9f553d" stroke-width="3"/><rect x="47" y="19" width="39" height="7" rx="3" fill="#8a654c"/>',
    bench:'<path d="M21 66v18m56-18v18m-55-42V26m55 16V26" stroke="#695744" stroke-width="6"/><rect x="15" y="27" width="70" height="26" rx="5" fill="#bf8e5d"/><path d="M18 40h64" stroke="#8d5d41" stroke-width="2"/><rect x="10" y="57" width="80" height="13" rx="5" fill="#d5a571"/>',
    arch:'<path d="M19 95V52a31 31 0 0 1 62 0v43" stroke="#926d52" stroke-width="6" fill="none"/><path d="M17 89q14-18 4-34C16 36 36 7 61 20c17 7 19 28 18 57" stroke="#7aac62" stroke-width="7" fill="none"/><g fill="#e79ab7"><circle cx="24" cy="65" r="7"/><circle cx="23" cy="40" r="6"/><circle cx="46" cy="18" r="8"/><circle cx="71" cy="30" r="7"/><circle cx="78" cy="57" r="6"/></g>',
    fountain:'<ellipse cx="50" cy="78" rx="40" ry="16" fill="#a4bdb0"/><ellipse cx="50" cy="74" rx="32" ry="10" fill="#90cdde"/><path d="M49 76V48m-11 30h24" stroke="#c9ddcf" stroke-width="9"/><path d="M26 62q4-21 22-18m28 19q-5-23-23-19m-2 17V24" stroke="#82cde2" stroke-width="5" fill="none" stroke-linecap="round"/>',
    house:'<path d="M24 48h53v42H24Z" fill="#dda87e"/><path d="M13 53 50 20l39 33Z" fill="#a55e54"/><path d="M45 90V69a9 9 0 0 1 18 0v21Z" fill="#865a41"/><rect x="29" y="58" width="12" height="14" rx="2" fill="#ffdc80"/><path d="M69 38V23h8v24" fill="#b8806d"/>'
  };
  return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${shapes[id]}</svg>`;
}

function renderGardenExpedition(expedition,bed) {
  const {name,words,days,wordCount,dayCount,stars,completed,start,end} = expedition;
  const shortDate = date => date.slice(5).replace('-', '/');
  const next = GARDEN_DECORATIONS.find(item => item.weeks > stars);
  const progress = (label,value,goal) => `<label>
    <span>${label} <b>${Math.min(value,goal)} / ${goal}</b></span>
    <progress aria-label="${label}" value="${Math.min(value,goal)}" max="${goal}"></progress>
  </label>`;
  return `<div class="garden-projects" aria-label="每週花園探險">
    <article class="garden-project-card" data-completed="${completed}">
      <h4>🧭 每週探險 · ${name}</h4>
      <p>${shortDate(start)}–${shortDate(end)}　完成兩個目標就能收下一顆探險星。</p>
      ${progress('答對不同單字',wordCount,words)}${progress('答對的天數',dayCount,days)}
      ${completed?'<strong>★ 這週完成了！下週會有新路線。</strong>':''}
    </article>
    <article class="garden-project-card">
      <h4>⭐ 花園布置 · ${stars} 顆探險星</h4>
      <p>${next?`累積 ${next.weeks} 顆就能布置${next.name}。`:'布置已集齊，每週仍有新路線可以挑戰。'}</p>
      <details class="garden-decoration-list"><summary>查看花園布置</summary>
        <div class="garden-decoration-buttons">${GARDEN_DECORATIONS.map(item => {
          const unlocked = stars >= item.weeks;
          const visible = unlocked && bed.choices['decor-'+item.id]?.value !== -1;
          return `<button type="button" data-garden-decor="${item.id}" ${unlocked?'':'disabled'} aria-pressed="${visible}"
            aria-label="${item.name}${unlocked?'':`，需要 ${item.weeks} 顆星`}" onclick="toggleGardenDecoration('${item.id}')">
            ${item.icon} ${item.name} ${unlocked?(visible?'✓':''):`· ${item.weeks} 星`}</button>`;
        }).join('')}</div>
      </details>
    </article>
  </div>`;
}

function setGardenLight(index) {
  const light = GARDEN_LIGHTS[index];
  if (!light) return;
  const saved = saveFlowerbedChoice('scene-light',index);
  document.getElementById('flowerbed-scene').dataset.light = light.id;
  for (const button of document.querySelectorAll('[data-garden-light]')) {
    button.setAttribute('aria-pressed',String(Number(button.dataset.gardenLight) === index));
  }
  document.getElementById('flowerbed-status').textContent = saved ? `花園換成${light.name}了。` : '目前無法儲存花園。';
}

function toggleGardenDecoration(id) {
  const item = GARDEN_DECORATIONS.find(decoration => decoration.id === id);
  if (!item || gardenExpedition(db.garden,day()).stars < item.weeks) return;
  const key = 'decor-' + id;
  const showing = mergeFlowerbeds(db.garden.flowerbed).choices[key]?.value === -1;
  const saved = saveFlowerbedChoice(key,showing ? 1 : -1);
  redrawFlowerbed(`[data-garden-decor="${id}"]`);
  document.getElementById('flowerbed-status').textContent = saved ?
    (showing ? `把${item.name}擺好了！` : `把${item.name}收起來了。`) : '目前無法儲存花園。';
}

const flowerbedVisitorMoves = {
  butterfly: {reaction:'蝴蝶拍了拍翅膀！', jump:'translateY(-12px) rotate(8deg)'},
  bird: {reaction:'小鳥歪了歪頭，跟你打招呼！', jump:'translateY(-5px) rotate(8deg)'},
  rabbit: {reaction:'兔子豎起耳朵，往上蹦了一下！', jump:'translateY(-17px) rotate(-7deg)'}
};

function renderFlowerbed(progress,rewards = gardenRewardSnapshot(progress)) {
  const bed = mergeFlowerbeds(db.garden?.flowerbed);
  const {expedition,wildlife,visitors} = rewards;
  const lightIndex = bed.choices['scene-light']?.value ?? 0;
  const decorations = GARDEN_DECORATIONS.filter(item => expedition.stars >= item.weeks && bed.choices['decor-'+item.id]?.value !== -1);
  const available = progress.target.available;
  const visiting = visitors.filter(visitor => visitor.visiting);
  const activeAnimals = wildlife.animals.filter(animal => animal.visiting);
  const activeCount = visiting.length + activeAnimals.length;
  const editing = flowerbedEditing && available > 0;
  const plants = flowerbedPlants(bed).sort((a,b) => a.y-b.y);
  const moving = plants.find(plant => plant.id===flowerbedMoving);
  const sparkle = '<span class="flowerbed-sparkles" aria-hidden="true"><i>✦</i><i>✧</i><i>✦</i></span>';
  const plantsHtml = plants.map(({id,plant,x,y}) => {
    const name = GARDEN_PLANTS[plant].name;
    const size = (.78+(y-FLOWERBED_GROUND.top)*.008)*(plant>=BASIC_PLANT_COUNT?1.17:1);
    return `<button type="button" class="flowerbed-plot" data-flowerbed-plant="${id}"
      style="--x:${x}%;--y:${y}%;--plant-size:${size.toFixed(2)};--plant-delay:${(x*.065-y*.031).toFixed(2)}s;--plant-pace:${17+plant%4*2}s"
      aria-label="${editing?'移動':''}${name}" ${editing?'aria-pressed="'+(id===flowerbedMoving)+'"':''}
      onclick="tapFlowerbedPlant(this,'${id}')" onkeydown="moveFlowerbedWithKeys(event,'${id}')">
      <span class="flowerbed-art" aria-hidden="true">${plantArt(plant,3,false,true)}</span>${sparkle}
    </button>`;
  }).join('');
  const status = editing
    ? moving?'點草地，把'+GARDEN_PLANTS[moving.plant].name+'搬過去。'
      : plants.length>=FLOWERBED_PLANT_LIMIT?'花園已種滿。點一株花，就能移動或收回。'
      : flowerbedPlant>=0?'點草地，種下'+GARDEN_PLANTS[flowerbedPlant].name+'。':'選一株花來種，或點花園裡的花來搬動。'
    : activeCount?`有 ${activeCount} 位動物朋友在花園玩，點牠${activeCount===1?'':'們'}打個招呼！`
    : plants.length?'點點你的花，看看它有什麼反應。'
    : available?'點「布置花圃」，種下第一株花。':'養出第一朵花，就能布置花圃。';
  return `<section class="panel flowerbed garden-world-panel" aria-labelledby="flowerbed-title" data-editing="${editing}">
    <div class="flowerbed-heading">
      <h3 id="flowerbed-title">🦋 溪畔花園</h3>
      <div class="flowerbed-tools">
        ${editing?`<span class="tag">${plants.length} / ${FLOWERBED_PLANT_LIMIT} 株</span>`:''}
        ${available?`<button class="flowerbed-edit" type="button" onclick="toggleFlowerbedEditing()" aria-expanded="${editing}" aria-controls="flowerbed-palette">${editing?'完成布置':'布置花圃'}</button>`:''}
      </div>
    </div>
    <div id="flowerbed-palette" class="flowerbed-palette" ${editing?'':'hidden'} aria-label="可布置的植物">${editing?GARDEN_PLANTS.slice(0,available).map((plant,index)=>
      `<button type="button" data-plant-choice="${index}" aria-pressed="${flowerbedPlant===index}" ${plants.length>=FLOWERBED_PLANT_LIMIT?'disabled':''} onclick="selectFlowerbedPlant(${index})"><span aria-hidden="true">${plant.icon}</span> ${plant.name}</button>`).join(''):''}</div>
    <div class="garden-world-toolbar">
      <div class="garden-light-controls" role="group" aria-label="花園光景">${GARDEN_LIGHTS.map((light,index) =>
        `<button type="button" data-garden-light="${index}" aria-pressed="${index===lightIndex}" onclick="setGardenLight(${index})">${light.icon} ${light.name}</button>`).join('')}</div>
      <button type="button" class="garden-sound" aria-pressed="${gardenSoundOn}" onclick="toggleGardenSound(this)">${gardenSoundOn?'🔊 動物聲音':'🔇 動物聲音'}</button>
    </div>
    <div class="flowerbed-scene flowerbed-world" id="flowerbed-scene" data-paused="${flowerbedMotionPaused}" data-light="${GARDEN_LIGHTS[lightIndex].id}" data-crowded="${activeCount>=11}" onclick="plantFlowerbedAt(event)"
      style="--ground-left:${FLOWERBED_GROUND.left}%;--ground-top:${FLOWERBED_GROUND.top}%;--ground-width:${FLOWERBED_GROUND.right-FLOWERBED_GROUND.left}%;--ground-height:${FLOWERBED_GROUND.bottom-FLOWERBED_GROUND.top}%">
      <div class="flowerbed-landscape" aria-hidden="true">
        ${visiting.some(visitor => visitor.id==='bird')?'<span class="flowerbed-perch"></span>':''}
      </div>
      <div class="flowerbed-world-effects" aria-hidden="true">${'<i class="world-glint"></i>'.repeat(8)}<i class="world-ripple"></i></div>
      ${decorations.map(item=>`<span class="world-decoration" data-decoration="${item.id}" aria-hidden="true">${gardenDecorationArt(item.id)}</span>`).join('')}
      ${editing?'<span class="flowerbed-planting-area" aria-hidden="true"></span>':''}
      ${plantsHtml}
      ${visiting.map(visitor => `<button type="button" class="flowerbed-buddy flowerbed-buddy-${visitor.id}" data-creature="${visitor.id}" onclick="greetFlowerbedVisitor(this,'${visitor.id}')" aria-label="跟${visitor.name}打招呼" ${editing?'disabled':''}><span class="flowerbed-art" aria-hidden="true"><span class="creature-facing">${gardenCreatureArt(visitor)}</span></span>${sparkle}</button>`).join('')}
      ${activeAnimals.map(animal=>`<button type="button" class="habitat-buddy${animal.image?' alien-roamer':''}" data-creature="${animal.id}" data-x="${animal.x}" data-y="${animal.y}" style="--animal-x:${animal.x}%;--animal-y:${animal.y}%" onclick="greetGardenAnimal(this,'${animal.id}')" aria-label="跟${animal.name}打招呼" ${animal.id==='fen-fen'?'aria-description="快速連點三下呼叫飛碟"':''} ${editing?'disabled':''}><span class="flowerbed-art" aria-hidden="true"><span class="creature-facing">${gardenCreatureArt(animal)}</span></span>${sparkle}</button>`).join('')}
      ${activeAnimals.some(animal=>animal.id==='fen-fen')?`<span class="garden-saucer" aria-hidden="true" hidden><img class="garden-saucer-hull" src="assets/garden/fen-fen-saucer.webp" alt="">${fenFenArt(true)}</span>`:''}
    </div>
    <div class="flowerbed-caption">
      <p id="flowerbed-status" role="status">${status}</p>
      <button type="button" class="flowerbed-motion" onclick="toggleFlowerbedMotion(this)" aria-controls="flowerbed-scene">${flowerbedMotionPaused?'播放動畫':'暫停動畫'}</button>
    </div>
    ${editing?`<div class="flowerbed-edit-actions">
      <button type="button" onclick="autoPlaceFlowerbedPlant()" ${!moving&&(flowerbedPlant<0||plants.length>=FLOWERBED_PLANT_LIMIT)?'disabled':''}>自動找空位</button>
      ${moving?'<button type="button" onclick="removeFlowerbedPlant()">收回這株花</button>':''}
    </div>`:''}
    ${renderGardenExpedition(expedition,bed)}
    ${renderGardenAnimals(wildlife,visitors,bed.started)}
  </section>`;
}

function redrawFlowerbed(focusSelector) {
  const current = document.querySelector('.flowerbed');
  const decorationsOpen = current.querySelector('.garden-decoration-list')?.open;
  const animalsOpen = current.querySelector('.garden-animal-section')?.open;
  current.outerHTML = renderFlowerbed(gardenProgress(db.garden,day()));
  startGardenLife();
  if (decorationsOpen) document.querySelector('.garden-decoration-list').open = true;
  document.querySelector('.garden-animal-section').open = !!(animalsOpen || focusSelector?.includes('data-animal-action'));
  document.querySelector('.flowerbed '+focusSelector)?.focus({preventScroll:true});
}

function toggleFlowerbedEditing() {
  flowerbedEditing = !flowerbedEditing;
  flowerbedPlant = -1;
  flowerbedMoving = null;
  redrawFlowerbed('.flowerbed-edit');
}

function selectFlowerbedPlant(index) {
  flowerbedPlant = index;
  flowerbedMoving = null;
  redrawFlowerbed('[data-plant-choice="'+index+'"]');
}

function tapFlowerbedPlant(button,id) {
  const plant = flowerbedPlants(mergeFlowerbeds(db.garden?.flowerbed)).find(item => item.id===id);
  if (!plant) return;
  const name = GARDEN_PLANTS[plant.plant].name;
  if (flowerbedEditing) {
    flowerbedMoving = id;
    flowerbedPlant = -1;
    redrawFlowerbed('[data-flowerbed-plant="'+id+'"]');
    return;
  }
  flowerbedReaction(button,name+'搖了搖葉子，亮起小星光！','translateY(-9px) rotate(-8deg) scale(1.08)');
}

function plantFlowerbedAt(event) {
  if (!flowerbedEditing || event.target.closest('button')) return;
  const rect = event.currentTarget.getBoundingClientRect();
  const x = Math.round((event.clientX-rect.left)/rect.width*100);
  const y = Math.round((event.clientY-rect.top)/rect.height*100);
  const {left,right,top,bottom} = FLOWERBED_GROUND;
  if (x<left || x>right || y<top || y>bottom) {
    document.getElementById('flowerbed-status').textContent = '點虛線框裡的草地。';
    return;
  }
  placeFlowerbedAt(x,y);
}

function autoPlaceFlowerbedPlant() {
  const plants = flowerbedPlants(mergeFlowerbeds(db.garden?.flowerbed));
  const candidates = [55,68,80].flatMap(y => [13,37,63,87].map(x => ({x,y})));
  const clearance = ({x,y}) => Math.min(Infinity,...plants.map(plant =>
    (plant.x-x)**2+(plant.y-y)**2));
  const point = candidates.reduce((best,candidate) => clearance(candidate)>clearance(best)?candidate:best);
  placeFlowerbedAt(point.x,point.y);
}

function moveFlowerbedWithKeys(event,id) {
  if (!flowerbedEditing || !event.key.startsWith('Arrow')) return;
  const plant = flowerbedPlants(mergeFlowerbeds(db.garden?.flowerbed)).find(item => item.id===id);
  if (!plant) return;
  event.preventDefault();
  const dx = event.key==='ArrowLeft'?-5:event.key==='ArrowRight'?5:0;
  const dy = event.key==='ArrowUp'?-5:event.key==='ArrowDown'?5:0;
  const {left,right,top,bottom} = FLOWERBED_GROUND;
  const x = Math.min(right,Math.max(left,plant.x+dx));
  const y = Math.min(bottom,Math.max(top,plant.y+dy));
  flowerbedMoving = id;
  flowerbedPlant = -1;
  placeFlowerbedAt(x,y);
}

function placeFlowerbedAt(x,y) {
  const bed = mergeFlowerbeds(db.garden?.flowerbed);
  const plants = flowerbedPlants(bed);
  const moving = plants.find(plant => plant.id===flowerbedMoving);
  if (!moving && flowerbedPlant<0) {
    document.getElementById('flowerbed-status').textContent = '先選一株花，或點場景裡的花來搬動。';
    return;
  }
  if (!moving && plants.length>=FLOWERBED_PLANT_LIMIT) {
    document.getElementById('flowerbed-status').textContent = '花園已種滿，先收回一株花就能再種。';
    return;
  }
  if (!moving && flowerbedPlant>=gardenProgress(db.garden,day()).target.available) return;
  const plant = moving?.plant ?? flowerbedPlant;
  const id = moving?.id ?? 'flower-'+makeDeviceId();
  if (!bed.started) bed.started = day();
  const saved = saveFlowerbedPlanting(bed,id,{x,y,plant,at:Math.max(Date.now(),(moving?.at||0)+1)});
  redrawFlowerbed('[data-flowerbed-plant="'+id+'"]');
  const name = GARDEN_PLANTS[plant].name;
  document.getElementById('flowerbed-status').textContent = saved
    ? moving?name+'搬到新位置了！':name+'在草地上種好了！'
    : '目前無法儲存花圃。';
}

function removeFlowerbedPlant() {
  const bed = mergeFlowerbeds(db.garden?.flowerbed);
  const moving = flowerbedPlants(bed).find(plant => plant.id===flowerbedMoving);
  if (!moving) return;
  const {id,x,y,at} = moving;
  const saved = saveFlowerbedPlanting(bed,id,{x,y,plant:-1,at:Math.max(Date.now(),at+1)});
  flowerbedMoving = null;
  redrawFlowerbed('.flowerbed-edit');
  document.getElementById('flowerbed-status').textContent = saved ? '花收回收藏了。' : '目前無法儲存花圃。';
}

function saveFlowerbedPlanting(bed,id,planting) {
  bed.plantings ||= {};
  bed.plantings[id] = planting;
  db.garden.flowerbed = bed;
  return save();
}

function greetFlowerbedVisitor(button,id) {
  const move = flowerbedVisitorMoves[id];
  playGardenCall(id,true);
  greetGardenCreature(button,move.reaction,move.jump);
}

function flowerbedReaction(button,message,jump) {
  document.getElementById('flowerbed-status').textContent = message;
  if (flowerbedMotionPaused || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const art = button.querySelector('.flowerbed-art');
  const sparkles = button.querySelector('.flowerbed-sparkles');
  for (const element of [art,sparkles]) {
    element.getAnimations().filter(animation=>animation.id==='garden-greeting').forEach(animation=>animation.cancel());
  }
  if (jump) art.animate([{transform:'none'},{transform:jump},{transform:'none'}],{id:'garden-greeting',duration:580,easing:'ease-in-out'});
  sparkles.animate([
    {opacity:0,transform:'translateY(8px) scale(.55)'},
    {opacity:1,transform:'translateY(-9px) scale(1)',offset:.3},
    {opacity:0,transform:'translateY(-30px) scale(1.2)'}
  ],{id:'garden-greeting',duration:720,easing:'ease-out'});
}

function toggleFlowerbedMotion(button) {
  flowerbedMotionPaused = !flowerbedMotionPaused;
  const scene = document.getElementById('flowerbed-scene');
  scene.dataset.paused = String(flowerbedMotionPaused);
  button.textContent = flowerbedMotionPaused?'播放動畫':'暫停動畫';
}

function chooseFlowerbedVisitor(id) {
  const visitor = flowerbedChallenges(db.garden,day()).find(item => item.id===id);
  if (!visitor?.unlocked) return;
  const saved = saveFlowerbedChoice(id,visitor.visiting?-1:1);
  if (visitor.visiting) {
    redrawFlowerbed('[data-visitor-choice="'+id+'"]');
    document.getElementById('flowerbed-status').textContent = saved ? visitor.name+'回家了，下次再來玩！' : '目前無法儲存花圃。';
    return;
  }
  const selector = '.flowerbed-buddy-'+id;
  redrawFlowerbed(selector);
  const buddy = document.querySelector(selector);
  document.getElementById('flowerbed-scene').scrollIntoView({block:'center'});
  if (saved) greetGardenCreature(buddy,'歡迎'+visitor.name+'來玩！',flowerbedVisitorMoves[id].jump);
  else document.getElementById('flowerbed-status').textContent = '目前無法儲存花圃。';
}

function saveFlowerbedChoice(id,value) {
  const bed = mergeFlowerbeds(db.garden.flowerbed);
  bed.choices[id] = {value,at:Math.max(Date.now(),(bed.choices[id]?.at||0)+1)};
  db.garden.flowerbed = bed;
  return save();
}
