const gardenRoaming = {
  butterfly: {x:19,y:31,bounds:[12,83,27,58],flight:true,speed:12},
  bird: {x:86,y:41,bounds:[18,87,28,58],flight:true,speed:13},
  rabbit: {x:19,y:88,bounds:[10,86,70,91],speed:10},
  squirrel: {bounds:[12,79,61,90],speed:12},
  hedgehog: {bounds:[30,85,73,91],speed:4},
  duck: {bounds:[66,88,51,65],speed:5},
  cat: {bounds:[13,83,64,91],speed:7},
  turtle: {bounds:[53,87,69,91],speed:3.5},
  owl: {bounds:[12,67,36,66],flight:true,speed:8},
  'mian-mian': {bounds:[12,88,68,92],speed:11},
  'fen-fen': {bounds:[13,87,64,89],flightSpeed:8,speed:5.2},
  'lan-lan': {bounds:[13,87,63,89],flightSpeed:8,speed:5.2},
  'share-bear': {bounds:[14,75,62,89],speed:4.6},
  'hopeful-heart-bear': {bounds:[23,86,61,89],speed:4.6}
};
const animalCalls = new Map([
  ['bird',{file:'bird.mp3?v=robin-song'}],
  ['duck',{file:'duck.mp3'}],
  ['cat',{file:'cat.mp3'}],
  ['squirrel',{file:'squirrel.mp3'}],
  ['owl',{file:'owl.mp3'}],
  ['rabbit',{file:'rabbit.mp3'}],
  ['fen-fen',{file:'fen-fen.mp3',tapOnly:true}]
]);
const fenFenTaps = new WeakMap();
let gardenLife, gardenCall, gardenSoundUnlocked = false;
let gardenSoundOn = true;
try { gardenSoundOn = localStorage.getItem('wordgarden-garden-sound') !== 'off'; } catch {}

function gardenRandom(min,max) { return min + (max-min)*Math.random(); }

function stopGardenCall() {
  gardenCall?.pause();
  gardenCall = undefined;
}

function toggleGardenSound(button) {
  gardenSoundOn = !gardenSoundOn;
  try { localStorage.setItem('wordgarden-garden-sound',gardenSoundOn?'on':'off'); } catch {}
  if (gardenSoundOn) gardenSoundUnlocked = true;
  else stopGardenCall();
  button.setAttribute('aria-pressed',String(gardenSoundOn));
  button.textContent = gardenSoundOn?'🔊 動物聲音':'🔇 動物聲音';
}

function playGardenCall(id, tapped = false) {
  if (tapped) gardenSoundUnlocked = true;
  const clip = animalCalls.get(id);
  if (!gardenSoundOn || !gardenSoundUnlocked || !clip || clip.tapOnly && !tapped) return;
  const url = `assets/garden/calls/${clip.file}`;
  if (clip.tapOnly && gardenCall?.getAttribute('src')===url && !gardenCall.paused) return;
  if (!tapped && (gardenCall && !gardenCall.paused || playingAudio || window.speechSynthesis?.speaking)) return;
  if (tapped) stopPronunciation();
  else stopGardenCall();
  const call = new Audio(url);
  call.volume = tapped ? .65 : .3;
  gardenCall = call;
  call.play().catch(()=>{if (gardenCall===call) gardenCall=undefined;});
}

function placeGardenFriend(friend,x,y) {
  friend.x=x;
  friend.y=y;
  friend.button.style.left=x.toFixed(2)+'%';
  friend.button.style.top=y.toFixed(2)+'%';
}

function turnGardenFriend(friend,x) {
  if (Math.abs(x-friend.x)>1) friend.button.dataset.facing=x<friend.x?'left':'right';
}

function moveGardenFriend(friend,elapsed) {
  if (friend.button.matches('[data-greeting], :focus-visible, :disabled') || friend.button.matches(':hover') && matchMedia('(hover: hover)').matches) return;
  if (!friend.leg) {
    friend.rest-=elapsed;
    if (friend.rest>0) return;
    const {bounds,flightSpeed,flight,speed}=friend.route;
    const [left,right,top,bottom]=bounds;
    const winged=flight || flightSpeed && Math.random()<.26;
    let x,y,distance;
    for (let attempt=0;attempt<4;attempt++) {
      x=gardenRandom(left,right);
      y=gardenRandom(top,bottom);
      if (friend.id==='bird' && friend.x<77 && Math.random()<.64) {x=gardenRandom(83,89);y=41;}
      distance=Math.hypot(x-friend.x,(y-friend.y)*.8);
      if (distance>11) break;
    }
    turnGardenFriend(friend,x);
    const travelSpeed=winged ? (flightSpeed ?? speed) : speed;
    const duration=Math.max(1.25,distance/travelSpeed*gardenRandom(.85,1.16));
    delete friend.button.dataset.backFromFlight;
    friend.button.dataset.motion=winged?'fly':'walk';
    friend.leg={fromX:friend.x,fromY:friend.y,x,y,duration,progress:0,lift:winged?gardenRandom(flightSpeed?23:6,flightSpeed?36:17):0};
  }
  const leg=friend.leg;
  leg.progress+=elapsed;
  const t=Math.min(1,leg.progress/leg.duration);
  const ease=t*t*(3-2*t);
  placeGardenFriend(friend,leg.fromX+(leg.x-leg.fromX)*ease,
    leg.fromY+(leg.y-leg.fromY)*ease-Math.sin(Math.PI*t)*leg.lift);
  if (t===1) {
    friend.leg=null;
    friend.rest=friend.id==='bird' && friend.x<77 ? gardenRandom(.55,1.4) : gardenRandom(1.4,5.5);
    friend.button.dataset.motion='idle';
  }
}

function callGardenSaucer() {
  const life=gardenLife;
  if (!life?.saucer) return '';
  if (life.reduced.matches) return '裝置已開啟減少動態效果。';
  if (life.flight) return '飛碟已經來接粉粉了。';
  life.nextSaucer=0;
  startGardenSaucer(life);
  return life.scene.dataset.paused==='true'?'恢復動畫後，飛碟就會飛過來。':'🛸 粉粉呼叫了飛碟！';
}

function tapFenFen(button) {
  const now=performance.now();
  const previous=fenFenTaps.get(button);
  const taps=previous && now-previous.started<=1500
    ? {...previous,count:previous.count+1} : {started:now,count:1};
  if (taps.count<3) {fenFenTaps.set(button,taps);return false;}
  fenFenTaps.delete(button);
  document.getElementById('flowerbed-status').textContent=callGardenSaucer();
  return true;
}

function startGardenSaucer(life) {
  const fen=life?.friends.find(friend=>friend.id==='fen-fen');
  if (!fen || !life.saucer || life.flight || fen.button.dataset.motion==='fly' || life.scene.dataset.paused==='true' || life.reduced.matches) return;
  const side=Math.random()<.5?-1:1;
  const x=Math.max(24,Math.min(76,fen.x+(fen.x<50?14:-14)));
  const y=Math.max(65,Math.min(82,fen.y+3));
  fen.leg=null;
  delete fen.button.dataset.backFromFlight;
  fen.button.dataset.motion='idle';
  life.flight={fen,x,y,side,time:0,fromX:fen.x,fromY:fen.y};
  moveGardenSaucer(life,0);
}

function moveGardenSaucer(life,elapsed) {
  const {flight,saucer}=life;
  const {x,y,side,fen}=flight;
  flight.time+=elapsed;
  const time=flight.time;
  const smooth=t=>t*t*(3-2*t);
  // Leave a full half-saucer beyond each edge before hiding the sprite.
  const entryX=50+side*77, exitX=50-side*77;
  const cruiseY=Math.min(53,y-13);
  const returnX=Math.max(22,Math.min(78,x-side*12));
  const returnY=y;
  let shipX=x,shipY=y,tilt=0;
  let phase,rider=false,visible=true;
  if (time<3.4) {
    const t=smooth(time/3.4);
    shipX=entryX+(x-entryX)*t;
    shipY=cruiseY+(y-cruiseY)*t;
    tilt=side*12*Math.sin(t*Math.PI);
    phase='arriving';
  } else if (time<5.75) {
    const t=Math.min(1,(time-3.65)/1.35);
    const seatTime=Math.max(0,Math.min(1,(time-5)/.75));
    if (t>0) {
      turnGardenFriend(fen,x);
      fen.button.dataset.motion=t<1?'walk':'idle';
      if (seatTime>0) fen.button.dataset.boarding='';
      const rampX=x+(flight.fromX<x?-9:9);
      const rampY=y+1;
      placeGardenFriend(fen,flight.fromX+(rampX-flight.fromX)*smooth(t)+(x-rampX)*seatTime,
        flight.fromY+(rampY-flight.fromY)*smooth(t)-seatTime*17-Math.sin(Math.PI*seatTime)*8);
    }
    phase='landed';
  } else if (time<9.55) {
    fen.button.hidden=true;
    delete fen.button.dataset.boarding;
    rider=true;
    phase='riding';
    const t=smooth(Math.max(0,(time-6.4)/3.15));
    shipX=x+(exitX-x)*t;
    shipY=y+(cruiseY-y)*smooth(Math.min(1,t*2.5));
    tilt=-side*15*Math.sin(t*Math.PI/2);
  } else if (time<13.55) {
    phase='away';
    shipX=exitX;
    shipY=cruiseY;
    visible=false;
  } else if (time<16.95) {
    const t=smooth((time-13.55)/3.4);
    phase='returning';
    rider=true;
    shipX=exitX+(returnX-exitX)*t;
    shipY=cruiseY+(returnY-cruiseY)*t;
    tilt=-side*12*Math.sin(t*Math.PI);
  } else if (time<18.8) {
    phase='disembarking';
    shipX=returnX;
    shipY=returnY;
    const hopStart=17.55;
    rider=time<hopStart;
    if (!rider) {
      const t=smooth(Math.min(1,(time-hopStart)/.9));
      fen.button.dataset.boarding='';
      fen.button.hidden=false;
      fen.button.dataset.facing=side<0?'left':'right';
      placeGardenFriend(fen,returnX+side*12*t,returnY-17*(1-t)-Math.sin(Math.PI*t)*7+t*2);
    }
  } else if (time<21.5) {
    const t=smooth((time-18.8)/2.7);
    keepFenFenOnGround(fen,returnX+side*12,returnY+2);
    phase='leaving-empty';
    shipX=returnX+(entryX-returnX)*t;
    shipY=returnY+(cruiseY-returnY)*smooth(Math.min(1,t*2.5));
    tilt=side*12*Math.sin(t*Math.PI/2);
  } else {
    saucer.hidden=true;
    keepFenFenOnGround(fen,returnX+side*12,returnY+2);
    fen.rest=gardenRandom(6,8);
    life.nextSaucer=gardenRandom(55,100);
    life.flight=null;
    return;
  }
  saucer.hidden=!visible;
  saucer.dataset.phase=phase;
  saucer.dataset.rider=String(rider);
  saucer.style.left=shipX.toFixed(2)+'%';
  saucer.style.top=shipY.toFixed(2)+'%';
  saucer.style.setProperty('--ship-tilt',tilt.toFixed(1)+'deg');
}

function keepFenFenOnGround(fen,x,y) {
  delete fen.button.dataset.boarding;
  fen.button.hidden=false;
  fen.button.dataset.motion='idle';
  fen.button.dataset.backFromFlight='';
  placeGardenFriend(fen,x,y);
}

function startGardenLife() {
  gardenLife?.stop();
  const scene=document.getElementById('flowerbed-scene');
  if (!scene) return;
  const friends=[...scene.querySelectorAll('[data-creature]')].map(button=>{
    const id=button.dataset.creature, route=gardenRoaming[id];
    const friend={id,button,route,rest:gardenRandom(.7,4)};
    placeGardenFriend(friend,route.x ?? Number(button.dataset.x),route.y ?? Number(button.dataset.y));
    return friend;
  });
  if (!friends.length) return;
  let frame=0, previous=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const observer=new IntersectionObserver(([entry])=>{
    cancelAnimationFrame(frame);
    previous=0;
    scene.dataset.inView=String(entry.isIntersecting);
    if(entry.isIntersecting) frame=requestAnimationFrame(tick);
    else stopGardenCall();
  });
  const life={scene,friends,reduced,saucer:scene.querySelector('.garden-saucer'),nextSaucer:gardenRandom(24,52),
    nextCall:gardenRandom(28,54),flight:null,
    stop(){
      observer.disconnect();
      cancelAnimationFrame(frame);
      stopGardenCall();
      if(gardenLife===life) gardenLife=undefined;
    }};
  gardenLife=life;
  observer.observe(scene);

  function tick(now) {
    if (!scene.isConnected) {life.stop();return;}
    frame=requestAnimationFrame(tick);
    const elapsed=previous?Math.min(.25,(now-previous)/1000):0;
    previous=now;
    if (document.hidden || scene.dataset.paused==='true' || scene.closest('[data-editing="true"]')) return;
    life.nextCall-=elapsed;
    if (life.nextCall<=0 && gardenSoundUnlocked && gardenSoundOn) {
      const audible=friends.filter(friend=>animalCalls.has(friend.id) && !animalCalls.get(friend.id).tapOnly);
      if (audible.length) playGardenCall(audible[Math.floor(Math.random()*audible.length)].id);
      life.nextCall=gardenRandom(28,62);
    }
    if (reduced.matches) return;
    if (life.flight) moveGardenSaucer(life,elapsed);
    else if (life.saucer && (life.nextSaucer-=elapsed)<=0) startGardenSaucer(life);
    for(const friend of friends){
      if (life.flight?.fen===friend) continue;
      moveGardenFriend(friend,elapsed);
    }
  }
}
