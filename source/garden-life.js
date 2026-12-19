const gardenRoaming = {
  butterfly: {x:19,y:31,bounds:[12,83,27,58],flight:true,speed:12},
  bird: {x:86,y:41,bounds:[18,76,37,55],flight:true,perch:true,speed:13},
  rabbit: {x:19,y:88,bounds:[10,86,64,92],hop:true,speed:9},
  squirrel: {bounds:[12,79,61,90],speed:12},
  hedgehog: {bounds:[30,85,73,91],speed:4},
  duck: {bounds:[66,88,51,65],speed:5},
  cat: {bounds:[13,83,64,91],speed:7},
  turtle: {bounds:[53,87,69,91],speed:3.5},
  owl: {bounds:[12,67,36,66],flight:true,speed:8},
  'mian-mian': {bounds:[12,88,64,92],hop:true,speed:9},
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
  friend.button.style.setProperty('--creature-depth',Math.round(y)+3);
}

function turnGardenFriend(friend,x) {
  if (Math.abs(x-friend.x)>1) friend.button.dataset.facing=x<friend.x?'left':'right';
}

function gardenEase(t) { return t*t*(3-2*t); }
function gardenUnit(value) { return Math.max(0,Math.min(1,value)); }

function gardenStep(leg,time) {
  const t=gardenUnit(time/leg.duration);
  let travel=gardenEase(t), rise=0, pose='';
  if (leg.hops) {
    const step=t*leg.hops, phase=step%1;
    const air=gardenUnit((phase-.18)/.6);
    travel=(Math.floor(step)+gardenEase(air))/leg.hops;
    if (air>0 && air<1) {
      rise=Math.sin(Math.PI*air)*18;
      pose='air';
    } else if (phase>.06 && phase<=.18) pose='crouch';
  }
  const x=t===1?leg.x:leg.fromX+(leg.x-leg.fromX)*travel;
  const baseY=t===1?leg.y:leg.fromY+(leg.y-leg.fromY)*travel;
  const lift=Math.sin(Math.PI*t)**2*leg.lift;
  return {x,y:baseY-Math.min(lift,Math.max(0,baseY-leg.airTop)),rise,pose,t};
}

function fenWalkFrame(dx,dy,width,progress) {
  const distance=Math.hypot(dx,dy);
  if (!distance) return {left:[0,0],right:[0,0],lift:0,lean:0};
  const steps=Math.max(2,Math.round(distance/(width*.135)));
  const stride=distance/steps;
  const step=Math.min(steps-1,Math.floor(progress*steps));
  const phase=progress*steps-step;
  const swing=gardenEase(gardenUnit((phase-.09)/.81));
  const contact=index=>index<0 ? 0 : index>=steps-2 ? distance : (index+1.35)*stride;
  const travelled=distance*progress;
  // The supporting paw stays at its last contact point as the body moves over it.
  const planted=contact(step-1)-travelled;
  const landing=contact(step);
  const stepping=contact(step-2)+(landing-contact(step-2))*swing-travelled;
  const lift=Math.sin(Math.PI*swing)**1.5*Math.min(width*.042,stride*.36);
  const leftSteps=(step%2===0)===(dx<0);
  const support=[dx/distance*planted,dy/distance*planted];
  const moving=[dx/distance*stepping,dy/distance*stepping-lift];
  return {
    left:leftSteps?moving:support,
    right:leftSteps?support:moving,
    lift:-width*.015*Math.sin(Math.PI*phase)**2,
    lean:(leftSteps?1:-1)*1.8*Math.sin(Math.PI*phase)**2
  };
}

function poseFenWalk(friend,fromX,fromY,toX,toY,progress) {
  if (!friend.fenWalkSize) return;
  const {x,y,width}=friend.fenWalkSize;
  const {left,right,lift,lean}=fenWalkFrame((toX-fromX)*x,(toY-fromY)*y,width,progress);
  const legLength=width*.23;
  const pose=([offsetX,offsetY])=>{
    // Keep the ankle at its contact point and the upper end tucked into the torso.
    const reach=Math.max(legLength*.65,legLength+offsetY);
    const angle=Math.atan2(offsetX,reach)*180/Math.PI;
    return `translate(${offsetX.toFixed(2)}px,${offsetY.toFixed(2)}px) skewX(${angle.toFixed(2)}deg) scaleY(${(reach/legLength).toFixed(3)})`;
  };
  const {button}=friend;
  button.dataset.fenWalk='';
  button.style.setProperty('--fen-step-left',pose(left));
  button.style.setProperty('--fen-step-right',pose(right));
  button.style.setProperty('--fen-weight-lift',lift.toFixed(2)+'px');
  button.style.setProperty('--fen-weight-lean',lean.toFixed(2)+'deg');
}

// Allow animals on separate paths to pass behind one another. Keep their feet apart.
function gardenClearance(friend,x,y,other,otherX,otherY) {
  return Math.hypot((x-otherX)/(friend.spaceX+other.spaceX),(y-otherY)/(friend.spaceY+other.spaceY));
}

function gardenRouteIsClear(friend,leg,friends,winged) {
  if (friend.route.flight) return true;
  for (const other of friends) {
    if (other===friend || other.button.hidden || other.route.flight) continue;
    if (winged) {
      // A walker might stop before its destination. Reserve a landing away from both points.
      const target=other.leg ?? other;
      if (gardenClearance(friend,leg.x,leg.y,other,other.x,other.y)<1 ||
          gardenClearance(friend,leg.x,leg.y,other,target.x,target.y)<1) return false;
      continue;
    }
    const start=gardenClearance(friend,friend.x,friend.y,other,other.x,other.y);
    let gap=Math.min(1,start);
    const steps=Math.max(4,Math.ceil(leg.duration/.35));
    for (let sample=1;sample<=steps;sample++) {
      const time=leg.duration*sample/steps;
      const {x,y}=gardenStep(leg,time);
      const ahead=other.leg && !other.yielding ? gardenStep(other.leg,other.leg.progress+time) : other;
      const clearance=gardenClearance(friend,x,y,other,ahead.x,ahead.y);
      if (clearance+0.015<gap) return false;
      gap=Math.min(1,Math.max(gap,clearance));
    }
  }
  return true;
}

function canAdvanceOnGround(friend,step,friends) {
  for (const other of friends) {
    if (other===friend || other.button.hidden || other.route.flight) continue;
    // Leave space where a flying visitor is about to touch down.
    const point=other.button.dataset.motion==='fly' && other.leg ? other.leg : other;
    const limit=Math.min(.96,gardenClearance(friend,friend.x,friend.y,other,point.x,point.y));
    if (gardenClearance(friend,step.x,step.y,other,point.x,point.y)<limit-.0001) return false;
  }
  return true;
}

function planGardenLeg(friend,friends) {
  const {bounds,flightSpeed,flight,hop,perch,speed}=friend.route;
  const [left,right,top,bottom]=bounds;
  const returnToPerch=perch && friend.x!==friend.route.x;
  let winged=flight || flightSpeed && Math.random()<.23;
  for (let attempt=0;attempt<10;attempt++) {
    if (attempt===6 && flightSpeed) winged=false;
    const x=returnToPerch ? friend.route.x : gardenRandom(Math.max(left,friend.edge),Math.min(right,100-friend.edge));
    const y=returnToPerch ? friend.route.y : gardenRandom(winged ? Math.min(bottom,Math.max(top,friend.airTop)) : top,bottom);
    const distance=Math.hypot(x-friend.x,(y-friend.y)*.8);
    if (distance<(attempt<5?10:3) && !returnToPerch) continue;
    const travelSpeed=winged ? (flightSpeed ?? speed) : speed;
    const duration=Math.max(1.3,distance/travelSpeed*gardenRandom(.9,1.13));
    const lift=winged?Math.min(duration*7,gardenRandom(flightSpeed?20:4,flightSpeed?31:14)):0;
    const leg={fromX:friend.x,fromY:friend.y,x,y,duration,lift,airTop:friend.airTop,progress:0,
      hops:hop?Math.max(1,Math.round(duration/.83)):0};
    if (!gardenRouteIsClear(friend,leg,friends,winged)) continue;
    turnGardenFriend(friend,x);
    delete friend.button.dataset.backFromFlight;
    friend.button.dataset.motion=winged?'fly':hop?'hop':'walk';
    return leg;
  }
  return null;
}

function moveGardenFriend(friend,elapsed,friends) {
  const {button}=friend;
  friend.yielding=button.matches('[data-greeting], [data-fen-hold], :focus-visible, :disabled') ||
    button.matches(':hover') && matchMedia('(hover: hover)').matches;
  // Finish the current hop or flight before stopping for a pointer or keyboard focus.
  if (friend.yielding && button.dataset.hop!=='air' && button.dataset.motion!=='fly') {
    if (friend.id==='fen-fen' && button.dataset.motion==='walk') {
      friend.leg=null;
      friend.rest=.3;
      button.dataset.motion='idle';
      delete button.dataset.fenWalk;
    }
    return;
  }
  if (!friend.leg) {
    friend.rest-=elapsed;
    if (friend.rest>0) return;
    friend.leg=planGardenLeg(friend,friends);
    if (!friend.leg) {
      friend.rest=gardenRandom(.45,1.4);
      return;
    }
  }
  const leg=friend.leg;
  leg.progress+=elapsed;
  const step=gardenStep(leg,leg.progress);
  const walking=button.dataset.motion!=='fly';
  if (walking && !leg.blocked && !canAdvanceOnGround(friend,step,friends)) leg.blocked=true;
  if (!leg.blocked) {
    placeGardenFriend(friend,step.x,step.y);
    if (friend.id==='fen-fen' && walking) {
      poseFenWalk(friend,leg.fromX,leg.fromY,leg.x,leg.y,gardenEase(step.t));
    }
  }
  if (leg.hops) {
    button.dataset.hop=step.pose;
    button.style.setProperty('--hop-lift',(-step.rise).toFixed(2)+'%');
  }
  if (step.t===1 || leg.blocked && step.pose!=='air') {
    friend.leg=null;
    if (friend.route.perch && friend.x!==friend.route.x) {
      friend.rest=0;
      return;
    }
    friend.rest=leg.blocked?gardenRandom(.4,1.2):gardenRandom(1.4,5.5);
    button.dataset.motion='idle';
    delete button.dataset.hop;
    delete button.dataset.fenWalk;
  }
}

const fenFenGestures = [
  {name:'wave',duration:1.65,face:'smile',message:'粉粉揮揮手，跟你打招呼！'},
  {name:'hug',duration:1.8,face:'blink',message:'粉粉抱緊點點小被子。'},
  {name:'bounce',duration:1.34,face:'wink',message:'粉粉開心地跳了一下！'},
  {name:'look',duration:2.2,face:'surprised'}
];

function greetFenFen(button) {
  const friend = gardenLife?.friends.find(item=>item.button===button);
  if (!friend || gardenLife.flight || gardenLife.reduced.matches || gardenLife.scene.dataset.paused==='true') return;
  const index = friend.fenGreetings ?? 0;
  friend.fenGreetings = (index+1)%3;
  return poseFenFen(friend,fenFenGestures[index],true);
}

function poseFenFen(friend,gesture,hold=false) {
  const {button} = friend;
  const name = button.dataset.motion==='fly' ? 'wave' : gesture.name;
  friend.fenGesture = {gesture,remaining:gesture.duration};
  button.dataset.fenGesture = name;
  if (hold) button.dataset.fenHold = '';
  return gesture;
}

function clearFenFenGesture(friend) {
  friend.fenGesture = null;
  delete friend.button.dataset.fenHold;
  delete friend.button.dataset.fenGesture;
}

function advanceFenFen(friend,elapsed,flight) {
  const {button} = friend;
  friend.fenBlink = (friend.fenBlink ?? 2.5) - elapsed;
  if (friend.fenBlink < -.16) friend.fenBlink = gardenRandom(3.2,6.5);
  let face = friend.fenBlink<0 ? 'blink' : 'neutral';
  if (flight) {
    if (flight.time<3.4) face = flight.time<1.45 ? 'surprised' : 'smile';
    if (button.dataset.boarding!==undefined) face='smile';
    if (flight.time>=18.8 && !flight.waved) {
      poseFenFen(friend,fenFenGestures[0]);
      flight.waved=true;
    }
  } else {
    friend.fenIdle = (friend.fenIdle ?? 5) - elapsed;
    if (!friend.fenGesture && !friend.leg && friend.fenIdle<=0) {
      const idleGestures = [fenFenGestures[3],fenFenGestures[1],fenFenGestures[0]];
      poseFenFen(friend,idleGestures[Math.floor(Math.random()*idleGestures.length)],true);
      friend.fenIdle = gardenRandom(7,13);
    }
  }
  const act = friend.fenGesture;
  if (act) {
    act.remaining-=elapsed;
    if (act.remaining<=0) clearFenFenGesture(friend);
    else if (act.remaining>0.18 && act.remaining<act.gesture.duration-.08) face=act.gesture.face;
  }
  if (face==='neutral' && button.dataset.motion==='fly') face='smile';
  if (button.dataset.fenFace!==face) button.dataset.fenFace=face;
}

function callGardenSaucer() {
  const life=gardenLife;
  if (!life?.saucer) return '';
  if (life.reduced.matches) return '裝置已開啟減少動態效果。';
  if (life.flight) return '飛碟已經來接粉粉了。';
  life.saucerRequested=true;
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
  if (!fen || !life.saucer || !life.saucerRequested || life.flight || fen.button.dataset.motion==='fly' ||
      life.scene.dataset.paused==='true' || life.scene.closest('[data-editing="true"]') || life.reduced.matches) return;
  const side=Math.random()<.5?-1:1;
  const x=Math.max(24,Math.min(76,fen.x+(fen.x<50?14:-14)));
  const y=Math.max(65,Math.min(82,fen.y+3));
  fen.leg=null;
  delete fen.button.dataset.fenWalk;
  clearFenFenGesture(fen);
  delete fen.button.dataset.backFromFlight;
  fen.button.dataset.motion='idle';
  life.saucerRequested=false;
  life.flight={fen,x,y,side,time:0,fromX:fen.x,fromY:fen.y};
  moveGardenSaucer(life,0);
}

function moveGardenSaucer(life,elapsed) {
  const {flight,saucer}=life;
  const {x,y,side,fen}=flight;
  const seat = flight.seat ??= gardenSaucerSeat(life);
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
    const seatTime=smooth(gardenUnit((time-5)/.75));
    if (t>0) {
      turnGardenFriend(fen,x);
      fen.button.dataset.motion=t<1?'walk':'idle';
      if (seatTime>0) poseGardenSaucerSeat(fen,seat,seatTime);
      const rampX=x+(flight.fromX<x?-9:9);
      const rampY=y+1;
      const walk=smooth(t);
      if (t<1) poseFenWalk(fen,flight.fromX,flight.fromY,rampX,rampY,walk);
      else delete fen.button.dataset.fenWalk;
      placeGardenFriend(fen,flight.fromX+(rampX-flight.fromX)*walk+(x-rampX)*seatTime,
        flight.fromY+(rampY-flight.fromY)*walk+(seat.rise-1)*seatTime-Math.sin(Math.PI*seatTime)*5);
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
      poseGardenSaucerSeat(fen,seat,1-t);
      fen.button.hidden=false;
      fen.button.dataset.facing=side<0?'left':'right';
      placeGardenFriend(fen,returnX+side*12*t,returnY+seat.rise*(1-t)-Math.sin(Math.PI*t)*5+t*2);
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

function gardenSaucerSeat({scene,flight}) {
  const button=flight.fen.button;
  const width=button.clientWidth-8;
  if (!width || !scene.clientHeight) return {rise:-7,scale:.62};
  // The approaching ship may still be hidden on its first frame.
  const shipWidth=Math.max(108,Math.min(205,scene.clientWidth*.22));
  const rise=(button.offsetHeight*.75-2-shipWidth/1.74*1.01)*100/scene.clientHeight;
  return {rise,scale:shipWidth*.42/width};
}

function poseGardenSaucerSeat(fen,seat,amount) {
  const {button}=fen;
  button.dataset.boarding='';
  button.style.setProperty('--fen-seat-scale',1+(seat.scale-1)*amount);
  button.style.setProperty('--fen-seat-clip',36*amount+'%');
  button.style.setProperty('--fen-seat-lean',-Math.sin(Math.PI*amount)*9+'deg');
}

function keepFenFenOnGround(fen,x,y) {
  delete fen.button.dataset.boarding;
  fen.button.hidden=false;
  fen.button.dataset.motion='idle';
  fen.button.dataset.backFromFlight='';
  placeGardenFriend(fen,x,y);
}

function measureGardenFriends(scene,friends) {
  const width=scene.clientWidth, height=scene.clientHeight;
  if (!width || !height) return;
  for (const friend of friends) {
    const size=friend.button.offsetWidth;
    if (!size) continue;
    friend.edge=(size*.54+4)/width*100;
    friend.airTop=(size*(friend.id==='butterfly'?.54:.82)+4)/height*100;
    friend.spaceX=size*.36/width*100;
    friend.spaceY=size*(friend.route.hop?.25:.2)/height*100;
    if (friend.id==='fen-fen') friend.fenWalkSize={x:width/100,y:height/100,width:size-8};
  }
}

function introduceGardenFriend(friend,friends) {
  const {route,button}=friend;
  let x=route.x ?? Number(button.dataset.x), y=route.y ?? Number(button.dataset.y);
  if (!route.flight) {
    const left=Math.max(route.bounds[0],friend.edge), right=Math.min(route.bounds[1],100-friend.edge);
    const [, ,top,bottom]=route.bounds;
    x=Math.min(right,Math.max(left,x));
    const clearance=(x,y)=>Math.min(1,...friends.filter(other=>other!==friend && !other.route.flight &&
      Number.isFinite(other.x) && !other.button.hidden).map(other=>gardenClearance(friend,x,y,other,other.x,other.y)));
    let best=clearance(x,y);
    if (best<1) {
      const startX=x, startY=y;
      for (const candidateY of [bottom,(top+bottom)/2,top]) {
        for (let i=0;i<=8;i++) {
          const candidateX=left+(right-left)*i/8;
          const score=clearance(candidateX,candidateY)-Math.hypot(candidateX-startX,candidateY-startY)*.0025;
          if (score<=best) continue;
          x=candidateX;
          y=candidateY;
          best=score;
        }
      }
    }
  }
  placeGardenFriend(friend,x,y);
}

function startGardenLife() {
  const oldLife=gardenLife;
  const scene=document.getElementById('flowerbed-scene');
  if (!scene) {oldLife?.stop();return;}
  if (oldLife?.scene===scene) return;
  const friends=[...scene.querySelectorAll('[data-creature]')].map(button=>{
    const id=button.dataset.creature, route=gardenRoaming[id];
    const oldFriend=oldLife?.friends.find(friend=>friend.id===id);
    if (!oldFriend) return {id,button,route,rest:gardenRandom(.7,4),edge:0,airTop:0,spaceX:4,spaceY:6};
    // Reuse visible visitors when a sync or a garden edit refreshes the page.
    oldFriend.button.disabled=button.disabled;
    button.replaceWith(oldFriend.button);
    return oldFriend;
  });
  let saucer=scene.querySelector('.garden-saucer');
  if (saucer && oldLife?.saucer) {
    saucer.replaceWith(oldLife.saucer);
    saucer=oldLife.saucer;
  }
  oldLife?.stop(!!friends.length);
  if (!friends.length) return;
  measureGardenFriends(scene,friends);
  for (const friend of friends) {
    if (!Number.isFinite(friend.x)) introduceGardenFriend(friend,friends);
  }
  let frame=0, previous=0, stopped=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const resize=new ResizeObserver(()=>{
    measureGardenFriends(scene,friends);
    if (life.flight) life.flight.seat=gardenSaucerSeat(life);
  });
  resize.observe(scene);
  const observer=new IntersectionObserver(([entry])=>{
    if (stopped) return;
    cancelAnimationFrame(frame);
    previous=0;
    scene.dataset.inView=String(entry.isIntersecting);
    if(entry.isIntersecting) frame=requestAnimationFrame(tick);
    else stopGardenCall();
  });
  const life={scene,friends,reduced,saucer,saucerRequested:!!saucer && !!oldLife?.saucerRequested,
    nextCall:oldLife?.nextCall ?? gardenRandom(28,54),flight:saucer && oldLife?.flight || null,
    stop(keepSound=false){
      stopped=true;
      observer.disconnect();
      resize.disconnect();
      cancelAnimationFrame(frame);
      if (!keepSound) stopGardenCall();
      if(gardenLife===life) gardenLife=undefined;
    }};
  gardenLife=life;
  observer.observe(scene);

  function tick(now) {
    if (!scene.isConnected) {life.stop();return;}
    frame=requestAnimationFrame(tick);
    const elapsed=previous?Math.min(.08,(now-previous)/1000):0;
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
    else if (life.saucerRequested) startGardenSaucer(life);
    for(const friend of friends){
      const trip = life.flight?.fen===friend ? life.flight : null;
      if (friend.id==='fen-fen') advanceFenFen(friend,elapsed,trip);
      if (!trip) moveGardenFriend(friend,elapsed,friends);
    }
  }
}
