let gardenRoundId=null,gardenRoundWords=new Set(),gardenRoundCredited=new Set(),gardenRoundStartBadges=[],gardenRoundStartFlowers=0,gardenRoundStartRare=0,gardenRoundStartFood=0,gardenRoundFinished=false;
function beginGardenRound(){gardenRoundId='r:'+(typeof crypto.randomUUID==='function'?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('').replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/,'$1-$2-$3-$4-$5'));gardenRoundWords=new Set();gardenRoundCredited=new Set();gardenRoundFinished=false;const p=gardenProgress(db.garden,day());const rewards=gardenRewardSnapshot(p);gardenRoundStartBadges=rewards.badges.filter(b=>b.earned).map(b=>b.id);gardenRoundStartFood=rewards.wildlife.earned;gardenRoundStartFlowers=p.flowers;gardenRoundStartRare=p.target.rareCount}
function rewardGardenPractice(word,grade){const before=gardenProgress(db.garden,day());db.garden=gardenPractice(db.garden,word,day(),grade);const after=gardenProgress(db.garden,day());gardenRoundWords.add(word.toLowerCase());if(after.water>before.water)gardenRoundCredited.add(word.toLowerCase())}
function finishGardenRound(){if(!gardenRoundId||gardenRoundFinished||!done)return;gardenRoundFinished=true;if(gardenRoundWords.size>=5&&gardenRoundCredited.size){db.garden.events[gardenRoundId]={type:'round',day:day(),count:gardenRoundWords.size};save()}}
function plantArt(index,stage=3,animate=false,planted=false){if(index>=BASIC_PLANT_COUNT)return rarePlantArt(index,stage,animate,planted);const p=GARDEN_PLANTS[index%GARDEN_PLANTS.length],petals=Array.from({length:index%3===0?10:6},(_,i)=>{const angle=i*360/(index%3===0?10:6);return `<ellipse cx="140" cy="55" rx="14" ry="28" transform="rotate(${angle} 140 82)" fill="${p.color}" stroke="#385b3820" stroke-width="1"/>`}).join('');let bloom=petals+'<circle cx="140" cy="82" r="20" fill="'+p.center+'"/><circle cx="134" cy="79" r="2.5" fill="#fff8dc"/><circle cx="146" cy="79" r="2.5" fill="#fff8dc"/><path d="M134 88q6 5 12 0" fill="none" stroke="#fff8dc" stroke-width="2" stroke-linecap="round"/>';
if(index%8===3)bloom='<path d="M102 63l20 11 18-27 18 27 20-11c0 43-15 59-38 59s-38-16-38-59" fill="'+p.color+'"/><path d="M140 61v47" stroke="#bf685d" stroke-width="3"/>';
if(index%8===4)bloom=Array.from({length:4},(_,i)=>'<path d="M140 84c-37-8-38-39-20-39 10 0 17 9 20 17 4-8 10-17 20-17 18 0 17 31-20 39" transform="rotate('+i*90+' 140 84)" fill="'+(i%2?'#8dbd6a':'#6ba858')+'"/>').join('');
if(index%8===5)bloom='<path d="M140 108V44m-12 66V59m24 49V59" stroke="#6c9851" stroke-width="4"/>'+Array.from({length:5},(_,i)=>'<ellipse cx="140" cy="'+(46+i*11)+'" rx="11" ry="8" fill="'+(i%2?'#aa91d1':'#c1ade0')+'"/>').join('')+'<ellipse cx="125" cy="77" rx="9" ry="18" fill="#bda4dc"/><ellipse cx="155" cy="77" rx="9" ry="18" fill="#bda4dc"/>';
if(index%8===7)bloom+='<path d="M168 132q17-9 25 6c3 12-16 27-16 27s-18-14-16-25q1-6 7-8" fill="#e98075"/><path d="M162 136l8-10 5 8 8-8 5 10" fill="#779f57"/><circle cx="171" cy="144" r="1.5" fill="#f9e5a2"/><circle cx="181" cy="147" r="1.5" fill="#f9e5a2"/>';
const base=planted?'<ellipse cx="140" cy="174" rx="49" ry="11" fill="#799b5555"/><ellipse cx="140" cy="174" rx="28" ry="5" fill="#857448"/>':'<ellipse cx="140" cy="229" rx="75" ry="9" fill="#6c89561c"/><path d="M87 175h106l-14 52H101z" fill="#cb9677"/><path d="M85 173h110v14H85z" rx="5" fill="#ddb292"/><ellipse cx="140" cy="175" rx="51" ry="7" fill="#8c684c"/>';
return `<svg class="garden-plant-art ${animate?'plant-growing':''}" viewBox="${planted?'46 13 188 177':'0 0 280 250'}" role="img" aria-label="${p.name}，${['種子','發芽','長葉','開花'][stage]}">${base}${stage===0?'<ellipse cx="140" cy="171" rx="10" ry="6" fill="#d5bc83"/>':`<path d="M140 173V${stage===1?126:84}" stroke="#6c9851" stroke-width="8" stroke-linecap="round" fill="none"/><path d="M140 148C102 152 94 129 96 119c30-2 44 12 44 29" fill="#94bd67"/><path d="M140 136c37 1 49-22 45-33-29-1-45 15-45 33" fill="#b2d37d"/>${stage>=2?'<path d="M139 111c-30-3-41-18-37-27 24 1 37 13 37 27" fill="#83ad59"/>':''}${stage===2?'<path d="M140 92c-22-14-20-34 0-40 21 6 23 26 0 40" fill="'+p.color+'"/>':''}${stage===3?bloom:''}`}</svg>`}
function growthStage(p){return ['種子休息中','小芽冒出來了','正在長葉子'][p.stage]}
function gardenSidebar(){const p=gardenProgress(db.garden,day());return `<span class="eyebrow">LITTLE GARDENER</span><h3>今天也有小小進步</h3><div class="garden-water-number">💧 ${p.todayWater}<small> / ${DAILY_WATER_LIMIT} 滴</small></div><p class="note">水滴會自動澆灌植物。<br>今天再認真練一點就好。</p><div class="days">${Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return `<span class="${db.history[d.toLocaleDateString('en-CA')]?'yes':''}">${['日','一','二','三','四','五','六'][d.getDay()]}</span>`}).join('')}</div><div class="hint">💚 答錯也沒關係<br>完成練習就有水滴，訂正還能收集徽章。漏練不扣點，植物也不會枯死。</div>`}
function gardenSection(){const p=gardenProgress(db.garden,day()),target=p.target,rewards=gardenRewardSnapshot(p);return `<section class="garden-section" aria-labelledby="garden-title"><div class="garden-title-row"><div><div class="eyebrow">YOUR GROWING GARDEN</div><h2 id="garden-title">我的小花園</h2></div><span class="tag">💧 累積 ${p.water} 滴 · 🌼 ${p.flowers+target.rareCount} 株開花</span></div>${renderFlowerbed(p,rewards)}<div class="garden-display-grid"><article class="panel garden-current">${plantArt(target.index,target.stage)}<div><span class="tag">${target.rareTarget?'特色植物':'一般植物'} · ${growthStage(target)}</span><h3>${GARDEN_PLANTS[target.index].name}</h3><div class="garden-growth-track" role="progressbar" aria-label="植物開花進度" aria-valuemin="0" aria-valuemax="${target.goal}" aria-valuenow="${target.drops}"><i style="width:${target.drops/target.goal*100}%"></i></div><p><b>${target.drops} / ${target.goal}</b> 滴水 · 還差 ${target.goal-target.drops} 滴開花</p><div class="growth-stages"><span class="${target.stage===0?'current':''}">種子</span><span class="${target.stage===1?'current':''}">發芽</span><span class="${target.stage===2?'current':''}">長葉</span><span>開花</span></div></div></article><article class="panel"><h3>我的植物收藏 <small>${target.available} / ${GARDEN_PLANTS.length} 種</small></h3><div class="plant-collection">${GARDEN_PLANTS.map((plant,i)=>{const count=i<BASIC_PLANT_COUNT?(p.flowers>i?Math.floor((p.flowers-1-i)/BASIC_PLANT_COUNT)+1:0):Number(i<target.available);return `<div class="plant-collection-item ${plant.cost?'plant-rare ':''}${count?'':'plant-locked'}">${count?plantArt(i,3):'<div class="seed-mystery" aria-hidden="true">🌰</div>'}<strong>${count||plant.cost?plant.name:'神祕種子'}</strong><small>${count?'已養成 '+count+' 株':plant.cost?plant.cost+' 滴':i===target.index?'正在照顧':'尚未種下'}</small></div>`}).join('')}</div></article></div>${renderGardenBadges(rewards.badges)}<details class="garden-rules"><summary>水滴與獎勵怎麼獲得？</summary><p>每個不同單字每天第一次完成練習，獲得 1 滴水；答錯也有，每天最多 ${DAILY_WATER_LIMIT} 滴。每 30 滴會養成一株一般植物。集滿 8 種後，累積的水滴也會依序澆灌特色植物。重複練同一字不會重複集點，但仍會更新複習進度。回合徽章需完成至少 5 個不同單字，且這回有獲得新水滴。水滴從這次更新後的練習開始累積。水滴、植物和徽章會跟著學習進度同步。</p></details></section>`}
function gardenRoundSummary(){const p=gardenProgress(db.garden,day()),rewards=gardenRewardSnapshot(p),{expedition,wildlife}=rewards,food=Math.max(0,wildlife.earned-gardenRoundStartFood),newBadges=rewards.badges.filter(b=>b.earned&&!gardenRoundStartBadges.includes(b.id)),rareBloom=p.target.rareCount>gardenRoundStartRare,bloom=rareBloom||p.flowers>gardenRoundStartFlowers;return `<div class="garden-round-reward" role="status"><div class="round-plant">${plantArt(rareBloom?BASIC_PLANT_COUNT+p.target.rareCount-1:bloom?(p.flowers-1)%BASIC_PLANT_COUNT:p.target.index,bloom?3:p.target.stage,true)}${gardenRoundCredited.size?'<div class="reward-drops" aria-hidden="true"><span>💧</span><span>💧</span><span>💧</span></div>':''}</div><h2>${bloom?'新的花朵開了！':gardenRoundCredited.size?'小花園收到你的照顧了！':'今天的努力，也都記住了！'}</h2><strong class="water-earned">${gardenRoundCredited.size?'💧 ＋'+gardenRoundCredited.size+' 滴水':'💚 複習進度已保存'}</strong><p>${rareBloom?'特色植物已加入收藏，也可以種進溪畔花園。':bloom?'一般植物已加入收藏。':gardenRoundCredited.size?`再 ${p.target.goal-p.target.drops} 滴水，${GARDEN_PLANTS[p.target.index].name}就會開花。`:'這些單字今天已領過水滴，或今日水滴已集滿。'}</p>${newBadges.length?`<div class="new-badges">${newBadges.map(b=>`<span>新徽章 ${b.icon} ${b.name}</span>`).join('')}</div>`:''}${food?`<strong class="water-earned">🌾 ＋${food} 份飼料</strong>`:''}<p>${expedition.completed?'⭐ 這週的花園探險已完成。':`🧭 每週探險 · 答對 ${Math.min(expedition.wordCount,expedition.words)} / ${expedition.words} 個字 · ${Math.min(expedition.dayCount,expedition.days)} / ${expedition.days} 天`}</p></div>`}

let flowerbedEditing = false;
let flowerbedPlant = -1;
let flowerbedMoving = null;
let flowerbedMotionPaused = false;
let gardenBreezeTimer = null;

function renderGardenBadges(badges) {return `<div class="panel garden-badges"><h3>我的成就徽章 <small>${badges.filter(b=>b.earned).length} / ${badges.length}</small></h3><div class="badge-collection">${badges.map(b=>`<div class="garden-badge ${b.earned?'earned':''}"><span aria-hidden="true">${b.earned?b.icon:'🔒'}</span><strong>${b.name}</strong><small>${b.text}</small><em>${b.earned?'已獲得':'繼續探索'}</em></div>`).join('')}</div></div>`;}

function gardenRewardSnapshot(progress) {
  const today = day();
  const expedition = gardenExpedition(db.garden,today);
  const wildlife = gardenAnimalProgress(db.garden,today);
  return {expedition,wildlife,badges:gardenAchievements(progress,expedition,wildlife)};
}

function renderGardenAnimals(wildlife) {
  return `<details class="garden-animal-section" ${wildlife.animals.some(animal => animal.ready)?'open':''}>
    <summary><span>🐾 動物朋友</span><span class="animal-summary">🌾 ${wildlife.available} 份飼料 · ${wildlife.collected} / ${wildlife.animals.length} 種</span></summary>
    <p class="flowerbed-guide">每天答對 ${CORRECT_WORDS_PER_FOOD} 個不同單字，就收下 1 份飼料。每天最多 ${DAILY_FOOD_LIMIT} 份，今天已收下 ${wildlife.todayFood} 份。</p>
    <div class="garden-projects">${wildlife.animals.map((animal,index) => {
      const next = index === wildlife.collected;
      return `<article class="garden-project-card animal-card" data-completed="${animal.collected}">
        <h4><span aria-hidden="true">${animal.icon}</span> ${animal.name}</h4>
        <p>${animal.collected ? (animal.visiting?'正在花園裡玩。':'正在休息。') : `${animal.foodIcon} ${animal.food} · ${animal.cost} 份飼料`}</p>
        ${animal.collected ? `<button type="button" data-animal-action="${animal.id}" onclick="toggleGardenAnimal('${animal.id}')" aria-label="${animal.visiting?'讓':'邀請'}${animal.name}${animal.visiting?'休息':'回花園'}">${animal.visiting?'讓牠休息':'邀牠回來'}</button>` :
          next ? `<button class="primary" type="button" data-animal-action="${animal.id}" onclick="feedGardenAnimal('${animal.id}')" ${animal.ready?'':'disabled'} aria-label="招待${animal.name}">${animal.ready?`用 ${animal.cost} 份飼料招待`:`還差 ${animal.cost - wildlife.available} 份飼料`}</button>` : '<span class="tag">依序來拜訪</span>'}
      </article>`;
    }).join('')}</div>
  </details>`;
}

function feedGardenAnimal(id) {
  const animal = gardenAnimalProgress(db.garden,day()).animals.find(item => item.id === id);
  if (!animal?.ready || !cloudReady) return;
  const progress = gardenProgress(db.garden,day());
  const before = gardenRewardSnapshot(progress).badges;
  const saved = saveFlowerbedChoice('feed-'+id,1);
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
  if (animal) flowerbedReaction(button,animal.reaction,'translateY(-9px) rotate(8deg) scale(1.09)');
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

function gardenBreeze() {
  const scene = document.getElementById('flowerbed-scene');
  document.getElementById('flowerbed-status').textContent = '一陣風穿過草地，在池塘推開了小波紋。';
  if (flowerbedMotionPaused || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  scene.classList.remove('garden-breeze');
  void scene.offsetWidth;
  scene.classList.add('garden-breeze');
  clearTimeout(gardenBreezeTimer);
  gardenBreezeTimer = setTimeout(() => scene.classList.remove('garden-breeze'),1300);
}

const flowerbedVisitorMoves = {
  butterfly: {reaction:'蝴蝶拍了拍翅膀！', jump:'translateY(-12px) rotate(8deg)'},
  bird: {reaction:'小鳥歪了歪頭，跟你打招呼！', jump:'translateY(-5px) rotate(8deg)'},
  rabbit: {reaction:'兔子豎起耳朵，往上蹦了一下！', jump:'translateY(-17px) rotate(-7deg)'}
};

function flowerbedVisitorArt(id) {
  if (id === 'butterfly') {
    const wing = `<path d="M54 51C45 20 22 7 11 18 1 30 17 50 37 55 15 54 12 75 25 82 35 88 50 74 54 60Z" fill="#f6ac50" stroke="#784b55" stroke-width="3"/>
      <path d="M50 51C35 44 22 32 15 21c1 17 18 29 34 32m1 7C39 65 29 69 23 76c10 7 22-3 28-12" fill="#e67b66"/>
      <path d="M22 27q9 0 16 12-11-3-16-12m7 43q4-5 12-6-4 7-12 6" fill="#fff0b0"/>
      <circle cx="21" cy="35" r="2" fill="#fff6da"/>`;
    return `<svg class="flowerbed-critter" viewBox="0 0 112 100">
      <g class="flowerbed-motion-layer butterfly-wing butterfly-wing-left">${wing}</g>
      <g transform="translate(112 0) scale(-1 1)"><g class="flowerbed-motion-layer butterfly-wing butterfly-wing-right">${wing}</g></g>
      <path d="M53 47q-2-10-7-12m13 12q2-10 7-12" fill="none" stroke="#744c51" stroke-width="2.5" stroke-linecap="round"/>
      <ellipse cx="56" cy="58" rx="4.5" ry="14" fill="#744c51"/><circle cx="56" cy="47" r="5.5" fill="#744c51"/>
    </svg>`;
  }
  if (id === 'bird') {
    return `<svg class="flowerbed-critter flowerbed-motion-layer" viewBox="0 0 112 100">
      <g class="flowerbed-motion-layer bird-far-wing">
        <path d="M57 53Q34 40 32 22q19 3 31 24Z" fill="#348174" stroke="#2e6c61" stroke-width="2"/>
      </g>
      <g class="flowerbed-motion-layer bird-tail">
        <path d="M38 58 13 50q-1 11 15 15l-10 4q12 7 28-3" fill="#347d71" stroke="#2c675d" stroke-width="2" stroke-linejoin="round"/>
      </g>
      <g class="flowerbed-motion-layer bird-feet" fill="none" stroke="#98663d" stroke-width="2.8" stroke-linecap="round">
        <path d="m51 67-1 15m-7 1 7-1 6 2m7-16 3 13m-4 2 4-2 6 2"/>
      </g>
      <path d="M31 57c1-15 17-24 34-20 14 4 22 16 14 29-11 17-48 11-48-9Z" fill="#55a999" stroke="#326f63" stroke-width="2"/>
      <path d="M50 70q24-2 29-25c13 12 1 33-21 31Z" fill="#f4d799"/>
      <g class="flowerbed-motion-layer bird-head">
        <path d="M82 37l15 5-13 7" fill="#e4a057" stroke="#99663f" stroke-width="2" stroke-linejoin="round"/>
        <path d="M61 42c-5-10 1-23 13-24 10-1 18 6 17 16 0 11-11 17-22 15Z" fill="#72bdab" stroke="#326f63" stroke-width="2"/>
        <path d="M69 19q-6-6-10-5l5 9" fill="#4a9c89"/>
        <circle cx="81" cy="31" r="3.5" fill="#263c36"/><circle cx="82" cy="30" r="1" fill="white"/><ellipse cx="82" cy="41" rx="3.5" ry="2" fill="#f2a692"/>
      </g>
      <g class="flowerbed-motion-layer bird-wing">
        <path d="M63 48Q43 35 34 50q1 18 19 18 12-4 13-15Z" fill="#419886" stroke="#326f63" stroke-width="2"/>
        <path d="M40 53q5 8 14 8m-11-11q7 8 15 8" fill="none" stroke="#7ac0ad" stroke-width="2.5" stroke-linecap="round"/>
      </g>
    </svg>`;
  }
  return `<svg class="flowerbed-critter" viewBox="0 0 112 100">
    <ellipse class="flowerbed-motion-layer rabbit-shadow" cx="55" cy="91" rx="34" ry="5" fill="#526347" opacity=".21"/>
    <g class="flowerbed-motion-layer rabbit-facing">
      <g class="flowerbed-motion-layer rabbit-body">
        <path d="M30 70q-18 5-18-6c0-10 14-15 21-4" fill="#f3e7d5" stroke="#9d745e" stroke-width="2"/>
        <ellipse cx="46" cy="69" rx="23" ry="16" fill="#dbb292" stroke="#9d745e" stroke-width="2.1"/>
        <path d="M42 76q15 4 24-9 2 15-20 16" fill="#f2dcc0"/>
        <g class="flowerbed-motion-layer rabbit-hindfoot"><path d="M42 74q8 1 10 8l9 2q4 4-3 5l-24-1q-7-7 8-14Z" fill="#c99b7b" stroke="#9d745e" stroke-width="2"/></g>
        <g class="flowerbed-motion-layer rabbit-forefoot"><path d="M65 68q9 4 7 14l8 2q5 5-3 5H62l-2-15" fill="#e4bd9d" stroke="#9d745e" stroke-width="2"/></g>
        <g class="flowerbed-motion-layer rabbit-head">
          <g class="flowerbed-motion-layer rabbit-ear">
            <path d="M64 50C51 45 48 21 56 18c9-2 17 15 16 27" fill="#cda280" stroke="#9d745e" stroke-width="2"/>
            <path d="M69 50c-7-14-4-42 5-42 10 1 10 22 3 40" fill="#edc6a7" stroke="#9d745e" stroke-width="2.2"/>
            <path d="M73 41q-5-21 1-26 6 4-1 26" fill="#e8a29d"/>
          </g>
          <path d="M58 58c1-14 14-23 25-18 8 4 12 17 7 25-7 11-31 6-32-7Z" fill="#e9c3a4" stroke="#9d745e" stroke-width="2.1"/>
          <path d="M88 56q13 3 4 10-10 5-16 0" fill="#f5e3c9"/>
          <circle cx="82" cy="51" r="3.5" fill="#513c37"/><circle cx="83" cy="50" r="1" fill="white"/>
          <ellipse cx="81" cy="60" rx="4.3" ry="2.6" fill="#e7a4a0"/>
          <path d="M94 54q5 3 0 6-5-3 0-6" fill="#9a6964"/>
          <path d="M89 63q2 2 5 0" fill="none" stroke="#9d745e" stroke-width="1.4" stroke-linecap="round"/>
        </g>
      </g>
    </g>
  </svg>`;
}

function renderFlowerbed(progress,rewards = gardenRewardSnapshot(progress)) {
  const bed = mergeFlowerbeds(db.garden?.flowerbed);
  const visitors = flowerbedChallenges(db.garden,day());
  const {expedition,wildlife} = rewards;
  const lightIndex = bed.choices['scene-light']?.value ?? 0;
  const decorations = GARDEN_DECORATIONS.filter(item => expedition.stars >= item.weeks && bed.choices['decor-'+item.id]?.value !== -1);
  const available = progress.target.available;
  const visiting = visitors.filter(visitor => visitor.visiting);
  const editing = flowerbedEditing && available > 0;
  const plants = flowerbedPlants(bed).sort((a,b) => a.y-b.y);
  const moving = plants.find(plant => plant.id===flowerbedMoving);
  const sparkle = '<span class="flowerbed-sparkles" aria-hidden="true"><i>✦</i><i>✧</i><i>✦</i></span>';
  const plantsHtml = plants.map(({id,plant,x,y},index) => {
    const name = GARDEN_PLANTS[plant].name;
    const size = (.78+(y-FLOWERBED_GROUND.top)*.008)*(plant>=BASIC_PLANT_COUNT?1.17:1);
    return `<button type="button" class="flowerbed-plot" data-flowerbed-plant="${id}"
      style="--x:${x}%;--y:${y}%;--plant-size:${size.toFixed(2)};--plant-delay:${-(index%7)*.83}s"
      aria-label="${editing?'移動':''}${name}" ${editing?'aria-pressed="'+(id===flowerbedMoving)+'"':''}
      onclick="tapFlowerbedPlant(this,'${id}')" onkeydown="moveFlowerbedWithKeys(event,'${id}')">
      <span class="flowerbed-art" aria-hidden="true">${plantArt(plant,3,false,true)}</span>${sparkle}
    </button>`;
  }).join('');
  const status = editing
    ? moving?'點草地，把'+GARDEN_PLANTS[moving.plant].name+'搬過去。'
      : plants.length>=FLOWERBED_PLANT_LIMIT?'花園已種滿。點一株花，就能移動或收回。'
      : flowerbedPlant>=0?'點草地，種下'+GARDEN_PLANTS[flowerbedPlant].name+'。':'選一株花來種，或點花園裡的花來搬動。'
    : visiting.length?visiting.map(visitor => visitor.name).join('、')+(visiting.length===1?'來拜訪了！點牠打個招呼。':'來拜訪了！點牠們打個招呼。')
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
      <button class="flowerbed-motion" type="button" onclick="gardenBreeze()" ${editing?'disabled':''}>🌬 吹一陣風</button>
    </div>
    <div class="flowerbed-scene flowerbed-world" id="flowerbed-scene" data-paused="${flowerbedMotionPaused}" data-light="${GARDEN_LIGHTS[lightIndex].id}" onclick="plantFlowerbedAt(event)"
      style="--ground-left:${FLOWERBED_GROUND.left}%;--ground-top:${FLOWERBED_GROUND.top}%;--ground-width:${FLOWERBED_GROUND.right-FLOWERBED_GROUND.left}%;--ground-height:${FLOWERBED_GROUND.bottom-FLOWERBED_GROUND.top}%">
      <div class="flowerbed-landscape" aria-hidden="true">
        ${visiting.some(visitor => visitor.id==='bird')?'<span class="flowerbed-perch"></span>':''}
      </div>
      <div class="flowerbed-world-effects" aria-hidden="true">${'<i class="world-glint"></i>'.repeat(8)}<i class="world-ripple"></i></div>
      ${decorations.map(item=>`<span class="world-decoration" data-decoration="${item.id}" aria-hidden="true">${gardenDecorationArt(item.id)}</span>`).join('')}
      ${editing?'<span class="flowerbed-planting-area" aria-hidden="true"></span>':''}
      ${plantsHtml}
      ${visiting.map(visitor => `<button type="button" class="flowerbed-buddy flowerbed-motion-layer flowerbed-buddy-${visitor.id}" onclick="greetFlowerbedVisitor(this,'${visitor.id}')" aria-label="跟${visitor.name}打招呼" ${editing?'disabled':''}><span class="flowerbed-art" aria-hidden="true">${flowerbedVisitorArt(visitor.id)}</span>${sparkle}</button>`).join('')}
      ${wildlife.animals.filter(animal=>animal.visiting).map(animal=>`<button type="button" class="habitat-buddy" style="--animal-x:${animal.x}%;--animal-y:${animal.y}%" onclick="greetGardenAnimal(this,'${animal.id}')" aria-label="跟${animal.name}打招呼" ${editing?'disabled':''}><span class="flowerbed-art" aria-hidden="true">${animal.icon}</span>${sparkle}</button>`).join('')}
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
    ${renderGardenAnimals(wildlife)}
    <h4>訪客圖鑑</h4>
    <p class="flowerbed-guide">${bed.started?'每項任務中，同一個字只計一次。達標後就能邀請訪客。':'放入第一株花後，隔天開始累計挑戰。'}</p>
    <div class="flowerbed-visitors">${visitors.map(visitor => `
      <article class="flowerbed-visitor">
        <strong><span aria-hidden="true">${visitor.icon}</span> ${visitor.name}</strong>
        <p>${visitor.corrected?'訂正':'成功拼出'} <b>${visitor.words}</b> 個不同單字，分至少 <b>${visitor.days}</b> 天完成。</p>
        <p>${Math.min(visitor.wordCount,visitor.words)} / ${visitor.words} 字 · ${Math.min(visitor.dayCount,visitor.days)} / ${visitor.days} 天</p>
        ${visitor.unlocked?`<button type="button" data-visitor-choice="${visitor.id}" aria-label="${visitor.visiting?'送'+visitor.name+'回家':'邀請'+visitor.name+'拜訪'}" onclick="chooseFlowerbedVisitor('${visitor.id}')">${visitor.visiting?'送牠回家':'邀請拜訪'}</button>${visitor.visiting?'<span class="tag">拜訪中</span>':''}`:'<span class="tag">等待解鎖</span>'}
      </article>`).join('')}</div>
  </section>`;
}

function redrawFlowerbed(focusSelector) {
  const current = document.querySelector('.flowerbed');
  const decorationsOpen = current.querySelector('.garden-decoration-list')?.open;
  const animalsOpen = current.querySelector('.garden-animal-section')?.open;
  current.outerHTML = renderFlowerbed(gardenProgress(db.garden,day()));
  if (decorationsOpen) document.querySelector('.garden-decoration-list').open = true;
  if (animalsOpen || focusSelector?.includes('data-animal-action')) document.querySelector('.garden-animal-section').open = true;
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
  flowerbedReaction(button,move.reaction,move.jump);
}

function flowerbedReaction(button,message,jump) {
  document.getElementById('flowerbed-status').textContent = message;
  if (flowerbedMotionPaused || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const art = button.querySelector('.flowerbed-art');
  const sparkles = button.querySelector('.flowerbed-sparkles');
  for (const element of [art,sparkles]) element.getAnimations().forEach(animation => animation.cancel());
  art.animate([{transform:'none'},{transform:jump},{transform:'none'}],{duration:580,easing:'ease-in-out'});
  sparkles.animate([
    {opacity:0,transform:'translateY(8px) scale(.55)'},
    {opacity:1,transform:'translateY(-9px) scale(1)',offset:.3},
    {opacity:0,transform:'translateY(-30px) scale(1.2)'}
  ],{duration:720,easing:'ease-out'});
}

function toggleFlowerbedMotion(button) {
  flowerbedMotionPaused = !flowerbedMotionPaused;
  const scene = document.getElementById('flowerbed-scene');
  scene.dataset.paused = String(flowerbedMotionPaused);
  if (flowerbedMotionPaused) scene.classList.remove('garden-breeze');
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
  if (saved) flowerbedReaction(buddy,'歡迎'+visitor.name+'來玩！',flowerbedVisitorMoves[id].jump);
  else document.getElementById('flowerbed-status').textContent = '目前無法儲存花圃。';
}

function saveFlowerbedChoice(id,value) {
  const bed = mergeFlowerbeds(db.garden.flowerbed);
  bed.choices[id] = {value,at:Math.max(Date.now(),(bed.choices[id]?.at||0)+1)};
  db.garden.flowerbed = bed;
  return save();
}

function rarePlantArt(index,stage,animate,planted=false){
  const plant=GARDEN_PLANTS[index],type=index-BASIC_PLANT_COUNT;
  const colors=['#f2ad93','#edbc55','#9abf78','#8cb9d7','#bc9bd9'];
  const dots=(points,radius,palette)=>points.map(([x,y],i)=>
    `<circle cx="${x}" cy="${y}" r="${radius}" fill="${palette[i%palette.length]}"/>`).join('');
  const stems='<path d="M140 212V92m0 55l-45-36m45 32l45-41" fill="none" stroke="#729458" stroke-width="9" stroke-linecap="round"/>';
  const leaves='<path d="M140 181q-47 3-57-36 40-5 57 36m0-9q44 0 57-38-39-4-57 38" fill="#9abc73"/>';
  let crown='';
  if(type===0){
    crown=Array.from({length:7},(_,i)=>`<ellipse cx="140" cy="77" rx="19" ry="46" fill="${i%2?'#f5bdce':plant.color}" stroke="#cf7f9c" transform="rotate(${(i-3)*24} 140 122)"/>`).join('')+'<ellipse cx="140" cy="119" rx="25" ry="13" fill="#edc56c"/>';
  }else if(type===1){
    crown=dots([[86,93],[103,63],[123,87],[151,61],[170,91],[196,73],[151,108],[114,114],[183,116],[128,61]],22,['#9fb7e4','#859dd8','#bea4db','#a68acb']);
    crown+=dots([[86,93],[103,63],[123,87],[151,61],[170,91],[196,73],[151,108],[114,114],[183,116],[128,61]],4,['#ecedf8']);
  }else if(type===2){
    crown='<path d="M140 97q-34-73-85-32m85 32q34-73 85-32" fill="none" stroke="#779563" stroke-width="9" stroke-linecap="round"/>';
    for(const x of [61,93,127,153,187,219]){
      crown+=dots([[x,67],[x-5,85],[x+4,99],[x,113],[x,125]],10,['#ae90d7','#bc9cde','#c8abe7','#d6bef0']);
    }
  }else{
    crown='<path d="M140 212q-10-58 0-106m0 45l-41-45m40 39l42-42" fill="none" stroke="#8b664c" stroke-width="14" stroke-linecap="round"/>';
    crown+=dots([[69,103],[93,74],[124,56],[156,52],[187,72],[212,101],[175,112],[143,96],[110,110]],24,colors);
    crown+=dots([[69,103],[93,74],[124,56],[156,52],[187,72],[212,101],[175,112],[143,96],[110,110]],5,['#fff5d4']);
  }
  return `<svg class="garden-plant-art garden-rare-art ${animate?'plant-growing':''}" viewBox="${planted?'26 15 228 211':'0 0 280 250'}" role="img" aria-label="${plant.name}，${['種子','發芽','長葉','開花'][stage]}">
    ${planted?'<ellipse cx="140" cy="214" rx="67" ry="9" fill="#799b5555"/><ellipse cx="140" cy="214" rx="35" ry="4" fill="#857448"/>':'<ellipse cx="140" cy="229" rx="94" ry="10" fill="#789b622a"/><path d="M84 198q56-35 112 0l-11 23H95z" fill="#c49a73"/>'}
    ${stage===0?'<ellipse cx="140" cy="194" rx="13" ry="7" fill="#e0bc7d"/>':stage===1?
      '<path d="M140 198v-30m0 17q-32 0-39-26 30-1 39 26m0-8q30-2 36-24-25-2-36 24" fill="#9abb7b" stroke="#779a5a" stroke-width="4"/>':
      stems+leaves+(stage===3?crown:'<ellipse cx="140" cy="91" rx="17" ry="25" fill="'+plant.color+'"/>')}
  </svg>`;
}
