import {sound,startMusic,audioControls} from '/audio.js';
import {portrait,flag} from '/portraits.js';

import * as THREE from 'three';

const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (matchMedia('(pointer: coarse)').matches && matchMedia('(hover: none)').matches);

document.addEventListener('DOMContentLoaded',()=>{try{document.getElementById('peaceTokens').textContent=String(Number(localStorage.getItem('hydraPeaceTokens')||0));}catch(e){}});

// ---- Audio ----
const actx = new (window.AudioContext||window.webkitAudioContext)();
function beep(freq=440,dur=0.08,type='square',vol=0.08){
  try{
    const o=actx.createOscillator(), g=actx.createGain();
    o.type=type; o.frequency.value=freq; g.gain.value=vol;
    o.connect(g); g.connect(actx.destination);
    o.start(); g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime+dur);
    o.stop(actx.currentTime+dur);
  }catch(e){}
}
function sfxShoot(){beep(880,0.05,'square',0.07);}
function sfxHit(){beep(220,0.1,'sawtooth',0.09);}
function sfxThunder(){beep(120,0.25,'sawtooth',0.12); setTimeout(()=>beep(80,0.3,'sawtooth',0.1),80);}
function sfxPickup(){beep(660,0.08,'sine',0.08); setTimeout(()=>beep(880,0.08,'sine',0.06),60);}
function sfxHurt(){beep(140,0.15,'sawtooth',0.1);}
function sfxMyth(){beep(300,0.15,'sine',0.1); setTimeout(()=>beep(400,0.2,'sine',0.08),100);}

let ambientNodes=[],ambientTimer=null;
function startAmbientBgm(){if(ambientTimer||actx.state==='suspended')return;const master=actx.createGain();master.gain.value=.12;master.connect(actx.destination);ambientNodes.push(master);
  for(const [freq,type,gain] of [[48,'sine',.35],[49.2,'sawtooth',.10],[72,'triangle',.055]]){const o=actx.createOscillator(),g=actx.createGain();o.type=type;o.frequency.value=freq;g.gain.value=gain;o.connect(g);g.connect(master);o.start();ambientNodes.push(o,g);}
  const lfo=actx.createOscillator(),lg=actx.createGain();lfo.frequency.value=.16;lg.gain.value=.035;lfo.connect(lg);lg.connect(master.gain);lfo.start();ambientNodes.push(lfo,lg);
  const modes=[[55,58.27,65.41,73.42,82.41],[55,58.27,61.74,73.42,82.41],[49,55,61.74,65.41,73.42],[51.91,58.27,69.3,77.78,87.31]];let motif=-1,tick=0;
  const playNote=(freq,when,duration,gain,type)=>{const o=actx.createOscillator(),g=actx.createGain();o.type=type;o.frequency.setValueAtTime(freq,when);g.gain.setValueAtTime(.0001,when);g.gain.exponentialRampToValueAtTime(gain,when+.08);g.gain.exponentialRampToValueAtTime(.0001,when+duration);o.connect(g);g.connect(master);o.start(when);o.stop(when+duration+.03);};
  ambientTimer=setInterval(()=>{if(actx.state!=='running')return;if(tick%8===0)motif=(motif+1+Math.floor(Math.random()*3))%modes.length;const scale=modes[motif],now=actx.currentTime;const base=scale[Math.floor(Math.random()*scale.length)]*(Math.random()<.22?2:1);playNote(base,now,.55+Math.random()*1.8,.025+Math.random()*.035,['sine','triangle','sawtooth'][Math.floor(Math.random()*3)]);if(Math.random()<.36)playNote(base*(Math.random()<.5?1.414:.667),now+.18,.5,.012,'sine');if(Math.random()<.18)playNote(38+Math.random()*10,now,.22,.07,'sine');tick++;},1800+Math.random()*1700);
}
function playCelebrationBgm(){if(actx.state!=='running')return;const seq=[523.25,659.25,783.99,1046.5,783.99,880,1046.5,1318.5];seq.forEach((f,i)=>{const t=actx.currentTime+i*.18,o=actx.createOscillator(),g=actx.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.16,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+.28);o.connect(g);g.connect(actx.destination);o.start(t);o.stop(t+.3);});}


// ---- Scene ----
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8ea5b4);
scene.fog = new THREE.Fog(0x87939a, 100, 260);

const cam = new THREE.PerspectiveCamera(70, innerWidth/innerHeight, 0.1, 400);
const ren = new THREE.WebGLRenderer({antialias:true});
ren.setSize(innerWidth, innerHeight);
ren.setPixelRatio(Math.min(devicePixelRatio, 1.6));
document.body.appendChild(ren.domElement);

scene.add(new THREE.HemisphereLight(0xd0e8ff, 0x4a6a38, 0.95));
const sun = new THREE.DirectionalLight(0xfff5e0, 1.15);
sun.position.set(60, 80, 30); scene.add(sun);

const skyGeo = new THREE.SphereGeometry(280, 16, 12);
const skyMat = new THREE.MeshBasicMaterial({color:0x7aa8d8, side:THREE.BackSide});
scene.add(new THREE.Mesh(skyGeo, skyMat));

// ---- Metropolitan Map ----
const MAP = 360;
const lakeC = new THREE.Vector3(55, 0, -40); // flooded civic plaza; retains the original brief stealth refuge
const lakeR = 10;
const trees = [];
const ground = new THREE.Mesh(new THREE.PlaneGeometry(MAP, MAP), new THREE.MeshLambertMaterial({color:0x69716e}));
ground.rotation.x=-Math.PI/2; scene.add(ground);
// Four broad avenues and a tiled grid of asphalt side streets.
const roadMat = new THREE.MeshLambertMaterial({color:0x30363a});
function road(x,z,w,d){const m=new THREE.Mesh(new THREE.BoxGeometry(w,0.035,d),roadMat);m.position.set(x,0.02,z);scene.add(m);}
for(let p=-150;p<=150;p+=48){road(p,0,11,MAP);road(0,p,MAP,11);}
const lineMat=new THREE.MeshBasicMaterial({color:0xe4c968});
for(let p=-150;p<=150;p+=48){for(let z=-170;z<170;z+=8){const l=new THREE.Mesh(new THREE.BoxGeometry(.17,.04,3.2),lineMat);l.position.set(p,0.05,z);scene.add(l);}for(let x=-170;x<170;x+=8){const l=new THREE.Mesh(new THREE.BoxGeometry(3.2,.04,.17),lineMat);l.position.set(x,0.05,p);scene.add(l);}}
const buildingColors=[0xb9aaa0,0x8f9ca2,0xb6a37e,0x737f87,0xc2b8a1,0x8f887b];
function building(x,z,w,d,h,idx){
  const group=new THREE.Group();
  const body=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color:buildingColors[idx%buildingColors.length],flatShading:true}));body.position.y=h/2;group.add(body);
  const roof=new THREE.Mesh(new THREE.BoxGeometry(w+.25,.35,d+.25),new THREE.MeshLambertMaterial({color:0x45484a}));roof.position.y=h+.18;group.add(roof);
  const rows=Math.max(2,Math.floor(h/3));
  for(let y=1;y<rows;y++)for(let side=-1;side<=1;side+=2)for(let k=-1;k<=1;k++){
    const win=new THREE.Mesh(new THREE.BoxGeometry(.55,.85,.05),new THREE.MeshBasicMaterial({color:(idx+y+k)%4===0?0xffda84:0x48616c}));
    win.position.set(k*(w*.28),y*2.5,side*(d/2+.03));group.add(win);
  }
  group.position.set(x,0,z);scene.add(group);trees.push({x,z,w,d});
}
// Two blocks between each avenue, leaving broad driveable lanes and an open central square.
let bi=0;
for(let gx=-2;gx<=2;gx++)for(let gz=-2;gz<=2;gz++){
 if(gx===0&&gz===0)continue;
 const x=gx*48+(gx<0?-13:13),z=gz*48+(gz<0?-13:13);
 const w=12+Math.random()*8,d=12+Math.random()*8,h=8+Math.random()*19;
 building(x,z,w,d,h,bi++);
 if(Math.abs(gx)<2&&Math.abs(gz)<2&&Math.random()>.38)building(x+(gx===0?19:0),z+(gz===0?19:0),9,10,7+Math.random()*10,bi++);
}
// Open pedestrian square, a small reflective fountain and readable skyline silhouettes.
const plaza=new THREE.Mesh(new THREE.BoxGeometry(34,.06,34),new THREE.MeshLambertMaterial({color:0x96958d}));plaza.position.set(0,.035,0);scene.add(plaza);
const fountain=new THREE.Mesh(new THREE.CylinderGeometry(5,5,.45,20),new THREE.MeshLambertMaterial({color:0x687e82}));fountain.position.set(lakeC.x,.25,lakeC.z);scene.add(fountain);
const water=new THREE.Mesh(new THREE.CircleGeometry(lakeR,32),new THREE.MeshLambertMaterial({color:0x398da8,transparent:true,opacity:.82}));water.rotation.x=-Math.PI/2;water.position.set(lakeC.x,.49,lakeC.z);scene.add(water);
// Distant blocks form a recognizable metropolitan skyline.
for(let i=0;i<20;i++){const a=i/20*Math.PI*2,r=166;const h=22+Math.random()*42;const m=new THREE.Mesh(new THREE.BoxGeometry(10+Math.random()*8,h,10+Math.random()*8),new THREE.MeshLambertMaterial({color:buildingColors[i%buildingColors.length]}));m.position.set(Math.cos(a)*r,h/2,Math.sin(a)*r);scene.add(m);trees.push({x:m.position.x,z:m.position.z,w:m.geometry.parameters.width,d:m.geometry.parameters.depth});}


// ---- Irregular Safe Zone ----
// Use a center that slowly drifts + multi-lobe radius (noise-based irregular boundary)
let zoneCenter = new THREE.Vector3(0,0,0);
let zoneBaseR = 95;
let zoneTime = 0;
// Visual ring (approximate circle for now, but collision uses irregular test)
const zoneMesh = new THREE.Mesh(new THREE.RingGeometry(93,96,64), new THREE.MeshBasicMaterial({color:0x44ff88, side:THREE.DoubleSide, transparent:true, opacity:0.22}));
zoneMesh.rotation.x=-Math.PI/2; zoneMesh.position.y=0.45; scene.add(zoneMesh);
const dangerMesh = new THREE.Mesh(new THREE.RingGeometry(96,99,64), new THREE.MeshBasicMaterial({color:0xff3333, side:THREE.DoubleSide, transparent:true, opacity:0.16}));
dangerMesh.rotation.x=-Math.PI/2; dangerMesh.position.y=0.4; scene.add(dangerMesh);

// Irregular distance test: base radius + 3 sine lobes + slow center drift
function zoneRadiusAt(wx, wz){
  const dx = wx - zoneCenter.x;
  const dz = wz - zoneCenter.z;
  const ang = Math.atan2(dz, dx);
  const lobe = Math.sin(ang*2.3 + zoneTime*0.15)*0.18 + Math.sin(ang*3.7 - zoneTime*0.1)*0.12 + Math.sin(ang*1.1 + zoneTime*0.08)*0.1;
  return zoneBaseR * (1 + lobe);
}
function inSafeZone(x,z){
  const d = Math.hypot(x - zoneCenter.x, z - zoneCenter.z);
  return d <= zoneRadiusAt(x,z);
}
function distOutside(x,z){
  const d = Math.hypot(x - zoneCenter.x, z - zoneCenter.z);
  return Math.max(0, d - zoneRadiusAt(x,z));
}

function blocked(x,z,rad=0.65){
  for(const t of trees){if(t.w?Math.abs(x-t.x)<t.w/2+rad&&Math.abs(z-t.z)<t.d/2+rad:Math.hypot(x-t.x,z-t.z)<t.r+rad)return true;}
  if(Math.abs(x)>MAP/2-5 || Math.abs(z)>MAP/2-5) return true;
  return false;
}

// ---- Player ----
const P = {x:0,y:2,z:18,yaw:0,pitch:0,hp:100,cd:0,kills:0,bullets:24,arrows:7,magic:1,potions:0,shields:1,weapon:0,autoRun:false,outT:0,inWater:false,iframes:0,vy:0,grounded:true,dashT:0,lakeHideT:0};
const move={x:0,y:0};
const keys=new Set();
window.addEventListener('keydown',e=>{
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();
  const k=e.key.toLowerCase();if(keys.has(k))return;keys.add(k);
  if(k==='g'){setWeapon(0);shoot();} if(k==='e'){setWeapon(1);shoot();} if(k==='r'){setWeapon(2);shoot();}
  if(k==='p')givePotion(); if(k==='b')giftShield(3); if(k==='n')giftShield(2); if(k==='m')giftShield(1);
  if(k==='f')doBackstep(); if(k==='q')quickTurn(); if(e.code==='Space')shoot();
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>keys.clear());
let mouseDrag=false, lastMX=0, lastMY=0;
ren.domElement.addEventListener('mousedown',e=>{if(isMobile)return;mouseDrag=true;lastMX=e.clientX;lastMY=e.clientY;});
window.addEventListener('mouseup',()=>mouseDrag=false);
window.addEventListener('mousemove',e=>{
  if(isMobile)return;
  if(document.pointerLockElement===ren.domElement){P.yaw-=e.movementX*0.0025;P.pitch-=e.movementY*0.002;}
  else if(mouseDrag){P.yaw-=(e.clientX-lastMX)*0.006;P.pitch-=(e.clientY-lastMY)*0.004;lastMX=e.clientX;lastMY=e.clientY;}
  P.pitch=Math.max(-1.2,Math.min(1.2,P.pitch));
});
ren.domElement.addEventListener('click',()=>{if(started&&!clashPaused&&!isMobile&&!document.pointerLockElement&&ren.domElement.requestPointerLock)ren.domElement.requestPointerLock()?.catch(()=>{});});
ren.domElement.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('mousedown',e=>{if(!isMobile&&e.button===0&&e.target===ren.domElement)shoot();});
scene.add(cam);

function joy(el,st,inp,sens){
  let on=false,ox,oy,R=36;
  function s(e){e.preventDefault();on=true;const r=el.getBoundingClientRect();ox=r.left+r.width/2;oy=r.top+r.height/2;m(e);}
  function m(e){if(!on)return;const t=e.touches?e.touches[0]:e;let dx=t.clientX-ox,dy=t.clientY-oy;const l=Math.hypot(dx,dy);if(l>R){dx*=R/l;dy*=R/l;}st.style.transform=`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`;inp.x=(dx/R)*sens;inp.y=(dy/R)*sens;}
  function e(){on=false;st.style.transform='translate(-50%,-50%)';inp.x=0;inp.y=0;}
  el.addEventListener('touchstart',s,{passive:false}); el.addEventListener('mousedown',s);
  window.addEventListener('touchmove',m,{passive:false}); window.addEventListener('mousemove',m);
  window.addEventListener('touchend',e); window.addEventListener('mouseup',e);
}
joy(document.getElementById('jl'),document.getElementById('sl'),move,1.25);
// Mobile camera look: drag/swipe the open play area; joystick/actions keep their own touch handling.
let touchLookId=null,touchLookX=0,touchLookY=0;
ren.domElement.addEventListener('touchstart',e=>{
  if(!isMobile||e.touches.length!==1)return;
  const t=e.changedTouches[0];
  if(t.clientX<150&&t.clientY>innerHeight-180)return;
  touchLookId=t.identifier;touchLookX=t.clientX;touchLookY=t.clientY;
},{passive:true});
ren.domElement.addEventListener('touchmove',e=>{
  if(!isMobile||touchLookId===null)return;
  const t=[...e.touches].find(q=>q.identifier===touchLookId);if(!t)return;
  const dx=t.clientX-touchLookX,dy=t.clientY-touchLookY;
  P.yaw-=dx*0.009;P.pitch=Math.max(-1.2,Math.min(1.2,P.pitch-dy*0.007));
  touchLookX=t.clientX;touchLookY=t.clientY;
},{passive:true});
const finishTouchLook=e=>{for(const t of e.changedTouches)if(t.identifier===touchLookId)touchLookId=null;};
ren.domElement.addEventListener('touchend',finishTouchLook,{passive:true});ren.domElement.addEventListener('touchcancel',finishTouchLook,{passive:true});

function setWeapon(i){P.weapon=i;}
['btnGun','btnBow','btnThunder'].forEach((id,i)=>{
  const el=document.getElementById(id);
  el.onclick=()=>{setWeapon(i);shoot();};
  el.addEventListener('touchstart',e=>{e.preventDefault();setWeapon(i);shoot();},{passive:false});
});
document.getElementById('autoBtn').onclick=()=>{P.autoRun=!P.autoRun;document.getElementById('autoBtn').textContent=P.autoRun?'AUTO:ON':'AUTO RUN';};
document.getElementById('dashBtn').onclick=()=>doDash();
document.getElementById('dashBtn').addEventListener('touchstart',e=>{e.preventDefault();doDash();},{passive:false});
document.getElementById('jumpBtn').onclick=()=>doJump();
document.getElementById('jumpBtn').addEventListener('touchstart',e=>{e.preventDefault();doJump();},{passive:false});

function doDash(){if(P.dashT>0)return;P.dashT=.85;const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw);for(let n=0;n<10;n++){const x=P.x+fx*.5,z=P.z+fz*.5;if(!blocked(x,z,.8)){P.x=x;P.z=z}else break}showMsg('DASH');beep(300,.06,'sine',.06);}
function doJump(){if(!P.grounded)return;P.vy=7.5;P.grounded=false;showMsg('JUMP');}

// ---- Pickups ----
let supplyTimer=0;
function resupply(){
  for(const type of ['bullets','arrows']){
    for(let i=0;i<16;i++){
      const angle=Math.random()*Math.PI*2, radius=5+Math.random()*12;
      const x=P.x+Math.cos(angle)*radius,z=P.z+Math.sin(angle)*radius;
      if(!blocked(x,z,0.6)&&!pickups.some(g=>g.userData.alive&&g.userData.type===type&&Math.hypot(g.position.x-P.x,g.position.z-P.z)<15)){
        spawnPickup(type,x,z);break;
      }
    }
  }
}
const pickups=[];
function spawnPickup(type,x,z){
  const g=new THREE.Group();
  let col=0x33aa55;
  if(type==='potion') col=0x2266dd;
  if(type==='bullets') col=0xccaa22;
  if(type==='arrows') col=0xf5f1dc;
  if(type==='shield_gold') col=0xffd700;
  if(type==='shield_silver') col=0xc0c0c0;
  if(type==='shield_copper') col=0xb87333;
  const m=new THREE.Mesh(new THREE.BoxGeometry(0.55,0.28,0.4), new THREE.MeshLambertMaterial({color:col}));
  m.position.y=0.2; g.add(m);
  g.position.set(x,0,z); g.userData={type,alive:true}; scene.add(g); pickups.push(g);
}

// ---- NPCs ----
const npcs=[];
let NPC_COUNT=14, NPC_FAIL=5;
function casualtyAllowanceRate(lv){return 0.95-(0.65*Math.max(0,Math.min(1,(lv-1)/19)));}
function spawnNPC(x,z){
  const g=new THREE.Group();
  const legMat=new THREE.MeshLambertMaterial({color:0x3a4a35});
  const l1=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.09,0.45,6),legMat); l1.position.set(-0.1,0.22,0); g.add(l1);
  const l2=l1.clone(); l2.position.x=0.1; g.add(l2);
  const torso=new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.14,0.55,7), new THREE.MeshLambertMaterial({color:0x4a6a50}));
  torso.position.y=0.75; g.add(torso);
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.15,7,6), new THREE.MeshLambertMaterial({color:0xd0a070}));
  head.position.y=1.2; g.add(head);
  const arm=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,0.4,5), legMat);
  const a1=arm.clone(); a1.position.set(-0.22,0.8,0); a1.rotation.z=0.3; g.add(a1);
  const a2=arm.clone(); a2.position.set(0.22,0.8,0); a2.rotation.z=-0.3; g.add(a2);
  const barBg=new THREE.Mesh(new THREE.PlaneGeometry(0.6,0.08), new THREE.MeshBasicMaterial({color:0x330000,side:THREE.DoubleSide}));
  barBg.position.y=1.55;barBg.visible=false;g.add(barBg);
  const barFill=new THREE.Mesh(new THREE.PlaneGeometry(0.55,0.06), new THREE.MeshBasicMaterial({color:0x33cc55,side:THREE.DoubleSide}));
  barFill.position.set(0,1.55,0.01);barFill.visible=false; g.add(barFill);
  const shield=new THREE.Mesh(new THREE.TorusGeometry(0.28,0.05,6,12), new THREE.MeshLambertMaterial({color:0xffd700, transparent:true, opacity:0.85}));
  shield.position.y=0.9; shield.rotation.x=Math.PI/2; shield.visible=false; g.add(shield);
  g.position.set(x,0,z);
  g.userData={alive:true,hp:100,dir:Math.random()*6.28,barFill,barBg,underAttack:false,outT:0,defense:0,shield,lakeHideT:0};
  scene.add(g); npcs.push(g);
}

// ---- Monsters (power hierarchy) ----
// Regime-leader roster; power varies by leader and level.
const monsters=[];
function hpBar(g,y,w=1.15){
  const barBg=new THREE.Mesh(new THREE.PlaneGeometry(w,0.1), new THREE.MeshBasicMaterial({color:0x330000,side:THREE.DoubleSide}));
  barBg.position.y=y; g.add(barBg);
  const barFill=new THREE.Mesh(new THREE.PlaneGeometry(w*0.94,0.07), new THREE.MeshBasicMaterial({color:0xee3333,side:THREE.DoubleSide}));
  barFill.position.set(0,y,0.01); g.add(barFill);
  return {barFill,barBg};
}

// Head-only brick-toy authoritarian leaders (the game depicts leaders and regime forces, never identity groups).
const leaderDefs={
 stalin:{name:'Stalin',color:0xd1a57e,hat:0x3b3932,moustache:0x211b16,style:'slick',hp:210,def:.23,dmg:21,speed:3.6},
 mao:{name:'Mao',color:0xe0b88d,hat:0x24211c,moustache:0x44352e,style:'mao',hp:240,def:.34,dmg:24,speed:4.0},
 hitler:{name:'Hitler',color:0xe5bd99,hat:0x372d25,moustache:0x211a16,style:'side',hp:185,def:.29,dmg:18,speed:3.9},
 kim:{name:'Kim Jong Il',color:0xd5aa83,hat:0x282521,moustache:0x413329,style:'glasses',hp:165,def:.17,dmg:12,speed:3.7},
 enver:{name:'Ismail Enver Pasha',color:0xc99774,hat:0x6b352b,moustache:0x382c24,style:'fez',hp:145,def:.12,dmg:15,speed:3.8}
};
function labelSprite(text){const c=document.createElement('canvas');c.width=512;c.height=96;const x=c.getContext('2d');x.fillStyle='rgba(16,22,25,.83)';x.roundRect(3,3,506,90,14);x.fill();x.font='bold 42px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff0cf';x.fillText(text,256,48);const tex=new THREE.CanvasTexture(c);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false}));s.scale.set(4.2,.8,1);s.position.y=1.85;return s;}
function makeRegimeEnemy(x,z,key){const d=leaderDefs[key],g=new THREE.Group();g.add(portrait(key));const bars=hpBar(g,2.15,1.5);g.position.set(x,0,z);const maxHp=d.hp+Math.min(180,Math.max(0,level-1)*4);g.userData={type:key,atk:'attack',hp:maxHp,maxHp,def:d.def,alive:true,t:0,attackCD:2.3,aggro:false,canSwim:false,speed:d.speed,animT:0,dmg:d.dmg,...bars};scene.add(g);monsters.push(g);}
function makeHydra(x,z){makeRegimeEnemy(x,z,'stalin');}
function makeLion(x,z){makeRegimeEnemy(x,z,'mao');}
function makeGodzilla(x,z){makeRegimeEnemy(x,z,'hitler');}
function makeChimera(x,z){makeRegimeEnemy(x,z,'kim');}
function makeCyclops(x,z){makeRegimeEnemy(x,z,'enver');}


// ---- Myths (invincible, Dragon > Sphinx > Fire Giant) ----
const myths=[];
let killWindow=[], allyQuotas=[], quotaEarnedThisLevel=false;
function refreshAllyQuota(){allyQuotas=allyQuotas.filter(q=>q.expiresAt>=level);const b=document.getElementById('mythBtn');b.style.display=allyQuotas.length?'block':'none';b.textContent='CALL ALLY ×'+allyQuotas.length;}
function spawnMyth(kind){
 const allies={trotsky:{name:'Leon Trotsky',target:'stalin',color:0x9d492f,bonus:2.2,style:'head'},chiang:{name:'Chiang Kai-shek',target:'mao',color:0x526c52,bonus:2.2,style:'head'},'jewish-resistance':{name:'Jewish resistance',target:'hitler',color:0x456894,bonus:2.4,style:'jewishFlag'},'us-defenders':{name:'US defenders',target:'kim',color:0x455e92,bonus:2.2,style:'usFlag'},'armenian-resistance':{name:'Armenian resistance',target:'enver',color:0x934342,bonus:2.4,style:'armenianFlag'}};
 const a=allies[kind],g=new THREE.Group();g.add(a.style==='head'?portrait(kind):flag(a.style));g.userData={kind,target:a.target,bonus:a.bonus,life:35,t:0,atk:7};
 const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw);let ax=P.x+fx*3,az=P.z+fz*3;if(blocked(ax,az,1)){ax=P.x+Math.cos(P.yaw)*3;az=P.z-Math.sin(P.yaw)*3;}g.position.set(ax,0,az);g.rotation.y=P.yaw;g.scale.setScalar(1.35);g.userData.attackCD=.25;scene.add(g);myths.push(g);const allyStatus=document.getElementById('allyStatus');allyStatus.style.display='block';allyStatus.textContent='Ally searching';sfxMyth();showMsg('Ally summoned');
}


// Combat
const shots=[], beams=[];
function shoot(){
  if(!started||clashPaused||transitioning)return;
  if(P.cd>0) return;
  if(P.weapon===2){
    if(P.magic<=0){showMsg('NO PRAYER CHARGE');return;}
    P.magic--; P.cd=0.9; updateAmmo(); sfxThunder();
    const dir=new THREE.Vector3(0,0,-1).applyQuaternion(cam.quaternion);
    const origin=cam.position.clone();
    let best=null, bestD=15;
    monsters.forEach(mo=>{
      if(!mo.userData.alive) return;
      const to=new THREE.Vector3().subVectors(mo.position,origin);
      const proj=to.dot(dir);
      if(proj<1.5||proj>50) return;
      const closest=origin.clone().add(dir.clone().multiplyScalar(proj));
      const dist=closest.distanceTo(mo.position);
      if(dist<bestD){bestD=dist;best=mo;}
    });
    const target = best ? best.position.clone() : origin.clone().add(dir.multiplyScalar(28));
    target.y=0;
    const pts=[]; let cur=new THREE.Vector3(target.x,28,target.z);
    for(let i=0;i<7;i++){pts.push(cur.clone());cur.x+=(Math.random()-0.5)*2;cur.z+=(Math.random()-0.5)*2;cur.y-=4;}
    pts.push(target.clone());
    const bolt=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({color:0xaaddff}));
    scene.add(bolt);
    const flash=new THREE.PointLight(0xaaccff,8,25); flash.position.copy(target); flash.position.y=2; scene.add(flash);
    beams.push({bolt,flash,life:0.4});
    if(best && bestD<6){
      const dmg = 130 * (1 - (best.userData.def||0));
      best.userData.hp-=dmg; best.userData.aggro=true;
      showMsg('PRAYED STORM STRIKE!'); sfxHit();
      if(best.userData.hp<=0) killMonster(best);
    } else showMsg('STORM MISSED — AIM AT A LEADER');
    return;
  }
  let ok=false;
  if(P.weapon===0&&P.bullets>0){P.bullets--;ok=true;P.cd=0.16;}
  else if(P.weapon===1&&P.arrows>0){P.arrows--;ok=true;P.cd=0.3;}
  if(!ok){showMsg('NO NEWSPAPERS');return;}
  updateAmmo(); sfxShoot();
  const origin=cam.position.clone();
  const dir=new THREE.Vector3(0,0,-1).applyQuaternion(cam.quaternion);
  const col=P.weapon===1?0xffffff:0xffee55, spd=P.weapon===1?60:72, dmg=P.weapon===1?65:48, sz=P.weapon===1?0.1:0.14;
  const mesh=P.weapon===1?new THREE.Mesh(new THREE.BoxGeometry(0.42,0.28,0.04),new THREE.MeshBasicMaterial({color:col,side:THREE.DoubleSide})):new THREE.Mesh(new THREE.SphereGeometry(sz,6,4),new THREE.MeshBasicMaterial({color:col}));
  mesh.position.copy(origin); scene.add(mesh);
  shots.push({mesh,vel:dir.multiplyScalar(spd),life:2.2,dmg});
}
const avatarKillTimes=[];let streakCelebrationPlayed=false;
function killMonster(mo,credit='avatar'){
  if(!mo.userData.alive)return;mo.userData.alive=false;scene.remove(mo);P.kills++;
  if(credit==='avatar'){batteringPlayerKills++;
    const now=performance.now()/1000;avatarKillTimes.push(now);while(avatarKillTimes.length&&now-avatarKillTimes[0]>60)avatarKillTimes.shift();
    killWindow.push(now);killWindow=killWindow.filter(t=>now-t<60);
    if(killWindow.length>=7&&!quotaEarnedThisLevel){quotaEarnedThisLevel=true;allyQuotas.push({expiresAt:level+1});refreshAllyQuota();showMsg('ALLY QUOTA EARNED');}
    if(avatarKillTimes.length>10&&!streakCelebrationPlayed){streakCelebrationPlayed=true;playCelebrationBgm();showMsg('11 AVATAR KILLS IN 60 SECONDS!');}
  }
  if(P.kills%5===0){P.magic++;updateAmmo();}
  updateUI();showMsg('Dead');sfxHit();
}
document.getElementById('mythBtn').onclick=()=>{
  if(!allyQuotas.length)return;
  allyQuotas.shift();refreshAllyQuota();
  // Weighted: Dragon strongest chance slightly lower
  const kind=['trotsky','chiang','jewish-resistance','us-defenders','armenian-resistance'][Math.floor(Math.random()*5)];
  spawnMyth(kind);
};

let nearNPC=null;
function givePotion(){
  if(P.potions<=0||!nearNPC){showMsg(nearNPC?'NO POTION':'MOVE NEAR A CIVILIAN');return;}
  if(nearNPC.userData.hp>=100){showMsg('NPC FULL HP');return;}
  P.potions--; nearNPC.userData.hp=Math.min(100,nearNPC.userData.hp+50);
  updateAmmo(); showMsg('POTION GIVEN +50'); sfxPickup();
}
function giftShield(){if(!nearNPC||!shieldQueue.length)return;const tier=shieldQueue[0],level={copper:1,silver:2,gold:3}[tier];if((nearNPC.userData.defense||0)>=level){showMsg('Shield already equipped');return}shieldQueue.shift();nearNPC.userData.defense=Math.max(nearNPC.userData.defense||0,level);P.shields=shieldQueue.length;nearNPC.userData.shield.visible=true;nearNPC.userData.shield.material.color.set(tier==='gold'?0xffd700:tier==='silver'?0xc0c0c0:0xb87333);updateAmmo();showMsg('Shield given');}
document.getElementById('deliverBtn').onclick=givePotion;
document.getElementById('giftBtn').onclick=()=>giftShield(3);
function doBackstep(){const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),d=4;const nx=P.x-fx*d,nz=P.z-fz*d;if(!blocked(nx,P.z,.8))P.x=nx;if(!blocked(P.x,nz,.8))P.z=nz;showMsg('BACKSTEP');beep(220,.06,'sine',.06);}
function quickTurn(){P.yaw+=Math.PI;P.pitch=0;showMsg('180° QUICK TURN');beep(180,.08,'square',.06);}
document.getElementById('fallbackBtn').onclick=doBackstep;
document.getElementById('turnBtn').onclick=quickTurn;

function showMsg(t){const el=document.getElementById('msg');el.textContent=t;el.style.opacity='1';clearTimeout(showMsg.tm);showMsg.tm=setTimeout(()=>el.style.opacity='0',1100);}
function updateUI(){document.getElementById('hpFill').style.width=P.hp+'%';document.getElementById('kills').textContent=P.kills;}
function updateAmmo(){
  document.getElementById('bullets').textContent=P.bullets;
  document.getElementById('arrows').textContent=P.arrows;
  document.getElementById('magic').textContent=P.magic;
  document.getElementById('potions').textContent=P.potions;
  document.getElementById('shields').textContent=P.shields;
}
function updateNPCUI(alive,dead){
  document.getElementById('npcAlive').textContent=alive;
  document.getElementById('npcDead').textContent=dead;
  document.getElementById('npcTotal').textContent=NPC_COUNT;
  document.getElementById('npcFail').textContent=NPC_FAIL;
}

// Minimap - world fixed + approximate irregular zone
const mm=document.getElementById('mm'), mmCtx=mm.getContext('2d');
const mmBig=document.getElementById('mmBig'), bigCtx=mmBig.getContext('2d');
function drawMap(ctx,S){
  ctx.fillStyle='#1a3a1a'; ctx.fillRect(0,0,S,S);
  const half=MAP*0.52;
  const sc=S/(half*2);
  const cx=S/2, cy=S/2;
  // draw irregular safe zone as multi-point polygon
  ctx.strokeStyle='#ff3333'; ctx.lineWidth=2;
  ctx.beginPath();
  const steps=48;
  for(let i=0;i<=steps;i++){
    const ang=(i/steps)*Math.PI*2;
    const r = zoneRadiusAt(zoneCenter.x + Math.cos(ang)*10, zoneCenter.z + Math.sin(ang)*10);
    // better: sample radius function around center
    const sampleR = zoneBaseR * (1 + Math.sin(ang*2.3 + zoneTime*0.15)*0.18 + Math.sin(ang*3.7 - zoneTime*0.1)*0.12 + Math.sin(ang*1.1 + zoneTime*0.08)*0.1);
    const px = cx + (zoneCenter.x + Math.cos(ang)*sampleR) * sc;
    const py = cy + (zoneCenter.z + Math.sin(ang)*sampleR) * sc;
    if(i===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
  }
  ctx.closePath(); ctx.stroke();
  // lake
  ctx.fillStyle='rgba(40,130,200,0.4)';
  ctx.beginPath(); ctx.arc(cx+lakeC.x*sc, cy+lakeC.z*sc, lakeR*sc, 0, Math.PI*2); ctx.fill();
  monsters.forEach(m=>{if(!m.userData.alive)return;ctx.fillStyle='#111';ctx.beginPath();ctx.arc(cx+m.position.x*sc,cy+m.position.z*sc,S>250?5:3.5,0,Math.PI*2);ctx.fill();});
  npcs.forEach(n=>{if(!n.userData.alive)return;ctx.fillStyle=n.userData.underAttack?'#ff2030':'#fff';ctx.beginPath();ctx.arc(cx+n.position.x*sc,cy+n.position.z*sc,S>250?4.5:3,0,Math.PI*2);ctx.fill();});
  ctx.fillStyle='#0ff'; ctx.beginPath(); ctx.arc(cx+P.x*sc, cy+P.z*sc, S>250?6:4.5, 0, Math.PI*2); ctx.fill();
  const ang=-P.yaw;
  ctx.strokeStyle='#0ff'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(cx+P.x*sc, cy+P.z*sc);
  ctx.lineTo(cx+P.x*sc+Math.sin(ang)*12, cy+P.z*sc-Math.cos(ang)*12); ctx.stroke();
}
function drawMinimap(){drawMap(mmCtx,240);}
document.getElementById('minimap').onclick=()=>{document.getElementById('mapModal').style.display='flex';drawMap(bigCtx,360);};
document.getElementById('mapClose').onclick=()=>{document.getElementById('mapModal').style.display='none';};
document.getElementById('mapModal').onclick=e=>{if(e.target.id==='mapModal')document.getElementById('mapModal').style.display='none';};

// Level system - 3 min rounds
let level=1, started=false, matchTime=180, spawnTimer=3.5,transitioning=false;
let shieldQueue=['copper'];
function getCheckpoint(lv){return Math.floor((lv-1)/10)*10+1;}
function gameOver(reason){
  started=false;
  const cp=getCheckpoint(level);
  document.getElementById('startTitle').textContent=reason||'YOU DIED';
  document.getElementById('startDesc').innerHTML='Reached Lv.'+level+' · Restart checkpoint Lv.'+cp;
  const go=document.getElementById('go');
  go.textContent='RESTART Lv.'+cp;
  go.onclick=()=>{document.getElementById('start').style.display='none';started=true;startLevel(cp);};
  document.getElementById('quitBtn').style.display='inline-block';
  document.getElementById('start').style.display='flex';
}
function startLevel(lv){
  transitioning=false;level=lv;allyQuotas=allyQuotas.filter(q=>q.expiresAt>=level);document.getElementById('level').textContent=level;
  monsters.forEach(m=>scene.remove(m)); monsters.length=0;
  npcs.forEach(n=>scene.remove(n)); npcs.length=0;
  pickups.forEach(p=>scene.remove(p)); pickups.length=0;
  shots.forEach(s=>scene.remove(s.mesh)); shots.length=0;
  myths.forEach(m=>scene.remove(m)); myths.length=0;document.getElementById('allyStatus').style.display='none';
  killWindow=[];quotaEarnedThisLevel=false;streakCelebrationPlayed=false;while(avatarKillTimes.length&&performance.now()/1000-avatarKillTimes[0]>60)avatarKillTimes.shift();refreshAllyQuota();
  P.x=0; P.z=18; P.yaw=0; P.pitch=0; P.hp=100; P.bullets=22+level; P.arrows=6+Math.floor(level/2); P.magic=1+Math.floor(level/3);
  P.potions=0; P.shields=1;shieldQueue=['copper']; P.kills=0; P.outT=0; P.iframes=0; P.vy=0; P.grounded=true; P.lakeHideT=0;
  supplyTimer=0;updateUI(); updateAmmo(); matchTime=BATTERING_MODE==='hvm'?600:180; zoneBaseR=95; zoneTime=0; zoneCenter.set(0,0,0); spawnTimer=3;
  NPC_COUNT=15+Math.floor(Math.random()*4);
  NPC_FAIL=Math.max(1, Math.floor(NPC_COUNT*casualtyAllowanceRate(level)))+1;
  // scatter NPCs more on big map
  for(let i=0;i<NPC_COUNT;i++){
    const a=Math.random()*6.28, r=8+Math.random()*55;
    spawnNPC(Math.cos(a)*r, Math.sin(a)*r);
  }
  const mc=6+Math.min(5,Math.floor(level*0.55));
  for(let i=0;i<mc;i++){
    const a=Math.random()*6.28, r=50+Math.random()*45;
    spawnRandomMonster(Math.cos(a)*r, Math.sin(a)*r);
  }
  for(let i=0;i<8;i++) spawnPickup('bandage',(Math.random()-0.5)*90,(Math.random()-0.5)*90);
  for(let i=0;i<6;i++) spawnPickup('potion',(Math.random()-0.5)*80,(Math.random()-0.5)*80);
  for(let i=0;i<6;i++) spawnPickup('bullets',(Math.random()-0.5)*80,(Math.random()-0.5)*80);
  for(let i=0;i<5;i++) spawnPickup('arrows',(Math.random()-0.5)*70,(Math.random()-0.5)*70);
  for(let i=0;i<4;i++) spawnPickup(['shield_copper','shield_silver','shield_gold'][i%3],(Math.random()-0.5)*70,(Math.random()-0.5)*70);
  updateNPCUI(NPC_COUNT,0);
  showMsg(BATTERING_MODE==='hvm'?'CITY RESCUE · 10 MIN':'LEVEL '+level+' · 3 MIN');
}
function spawnRandomMonster(x,z){
  const r=Math.random();
  // weighted by power (more weak, fewer strong)
  if(r<0.2) makeHydra(x,z);
  else if(r<0.4) makeLion(x,z);
  else if(r<0.6) makeGodzilla(x,z);
  else if(r<0.8) makeChimera(x,z);
  else makeCyclops(x,z);
}
let selectedMode='human-vs-machine';
document.getElementById('modeSelect').onclick=()=>{
  selectedMode=selectedMode==='human-vs-machine'?'unselected':'human-vs-machine';
  const btn=document.getElementById('modeSelect');
  btn.textContent=selectedMode==='human-vs-machine'?'✓ HUMAN vs MACHINE':'SELECT HUMAN vs MACHINE';
  btn.style.borderColor=selectedMode==='human-vs-machine'?'#5c9':'#a66';
  document.getElementById('modeExplain').textContent=selectedMode==='human-vs-machine'?'One human-controlled survivor versus AI-controlled leader enemies.':'Select this mode to begin the campaign.';
  document.getElementById('go').disabled=selectedMode!=='human-vs-machine';
};
document.getElementById('go').onclick=()=>{if(selectedMode!=='human-vs-machine')return;try{actx.resume().then(startAmbientBgm);}catch(e){}startAmbientBgm();if(isMobile&&screen.orientation?.lock)screen.orientation.lock('landscape').catch(()=>{});document.getElementById('start').style.display='none';started=true;startLevel(1);};
document.getElementById('quitBtn').onclick=()=>{location.assign('/');return;document.getElementById('startTitle').textContent='Narcissistic Battering';document.getElementById('startDesc').textContent='Refresh to play again.';document.getElementById('go').style.display='none';document.getElementById('quitBtn').style.display='none';};

// ---- Main loop ----
const clock=new THREE.Clock();
function loop(){
  requestAnimationFrame(loop);
  const dt=Math.min(clock.getDelta(),0.05);
  if(!started){cam.position.set(Math.sin(clock.elapsedTime*0.08)*18,5,22);cam.lookAt(0,5,0);ren.render(scene,cam);return;}

  if(clashPaused||transitioning){ren.render(scene,cam);return;}
  matchTime=humanMatch?humanMatch.time():matchTime-dt;
  if(matchTime<=0){transitioning=true;if(BATTERING_MODE==='hvm'){gameOver('Match complete');return;}batteringRoundClear();if(level>=100){gameOver('100 rounds complete');return;}const expected=level;setTimeout(()=>{if(started&&level===expected)startLevel(level+1)},1400);return;}
  document.getElementById('timer').textContent=Math.floor(matchTime/60)+':'+String(Math.floor(matchTime%60)).padStart(2,'0');

  // Irregular zone shrink + slow center drift
  zoneTime += dt;
  const progress = 1 - Math.max(0, matchTime)/(BATTERING_MODE==='hvm'?600:180);
  zoneBaseR = 95 - progress * 62; // shrinks to ~33
  // slow drift of center
  zoneCenter.x = Math.sin(zoneTime * 0.07) * 18 * progress;
  zoneCenter.z = Math.cos(zoneTime * 0.05) * 15 * progress;
  // update visual ring (approx)
  const avgR = zoneBaseR;
  zoneMesh.geometry.dispose();
  zoneMesh.geometry = batteringZoneRing(-2,.5);
  zoneMesh.position.set(zoneCenter.x, 0.45, zoneCenter.z);
  dangerMesh.geometry.dispose();
  dangerMesh.geometry = batteringZoneRing(.5,3.5);
  dangerMesh.position.set(zoneCenter.x, 0.4, zoneCenter.z);

  // Combine keyboard and left-stick input so desktop viewport/device detection cannot disable keys.
  let mx=move.x+(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);
  let my=move.y+(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);
  if(P.autoRun && Math.hypot(mx,my)<0.1) my=-1;
  const inputLen=Math.hypot(mx,my);
  if(inputLen>1){mx/=inputLen;my/=inputLen;}
  let spd=P.inWater?4.4:8.0;
  if(P.dashT>0.65) spd*=1.9;
  P.dashT=Math.max(0,P.dashT-dt);
  const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw), rx=Math.cos(P.yaw), rz=-Math.sin(P.yaw);
  let nx=P.x+(fx*-my+rx*mx)*spd*dt;
  let nz=P.z+(fz*-my+rz*mx)*spd*dt;
  if(!blocked(nx,P.z,0.8)) P.x=nx;
  if(!blocked(P.x,nz,0.8)) P.z=nz;
  P.x=Math.max(-MAP/2+6,Math.min(MAP/2-6,P.x));
  P.z=Math.max(-MAP/2+6,Math.min(MAP/2-6,P.z));
  if(!P.grounded){P.vy-=18*dt;P.y+=P.vy*dt;if(P.y<=2){P.y=2;P.vy=0;P.grounded=true;}}
  else P.y=2;
  P.inWater=Math.hypot(P.x-lakeC.x,P.z-lakeC.z)<lakeR*0.9;
  if(P.inWater){ if(P.grounded) P.y=1.3; P.lakeHideT+=dt; }
  else P.lakeHideT=0;
  cam.position.set(P.x,P.y,P.z);
  cam.rotation.order='YXZ'; cam.rotation.y=P.yaw; cam.rotation.x=P.pitch;
  P.cd=Math.max(0,P.cd-dt); P.iframes=Math.max(0,P.iframes-dt);

  // zone damage (irregular)
  const warn=document.getElementById('zoneWarn');
  if(!inSafeZone(P.x,P.z)){
    warn.style.opacity='1';
    P.outT+=dt;
    if(P.outT>=10){P.hp=Math.max(0,P.hp-18);P.outT=0;updateUI();showMsg('-18% ZONE');sfxHurt();if(P.hp<=0)gameOver('ZONE DEATH');}
  } else {warn.style.opacity='0';P.outT=0;}

  supplyTimer-=dt;
  if(supplyTimer<=0){resupply();supplyTimer=matchTime<60?5:12;}
  // pickups
  pickups.forEach(p=>{
    if(!p.userData.alive) return;
    if(Math.hypot(p.position.x-P.x,p.position.z-P.z)<1.7){
      p.userData.alive=false; scene.remove(p);
      const t=p.userData.type;
      if(t==='bandage'){P.hp=Math.min(100,P.hp+30);showMsg('+30 HP');}
      if(t==='potion'){P.potions++;showMsg('POTION +1');}
      if(t==='bullets'){P.bullets+=8;showMsg('+8 NEWSPAPERS');}
      if(t==='arrows'){P.arrows+=3;showMsg('+3 NEWSPAPER BUNDLES');}
      if(t.startsWith('shield')){P.shields++;shieldQueue.push(t.replace('shield_',''));showMsg('SHIELD +1');}
      updateUI();updateAmmo();sfxPickup();
    }
  });

  // NPCs
  nearNPC=null; let alive=0, dead=0;
  npcs.forEach(n=>{
    if(!n.userData.alive){dead++; return;}
    alive++;
    const nInLake=Math.hypot(n.position.x-lakeC.x,n.position.z-lakeC.z)<lakeR*0.9;
    if(nInLake) n.userData.lakeHideT=(n.userData.lakeHideT||0)+dt;
    else n.userData.lakeHideT=0;

    let nearestMo=null, nd=16;
    monsters.forEach(mo=>{
      if(!mo.userData.alive) return;
      if(nInLake && n.userData.lakeHideT>2.5 && (mo.userData.type==='hydra'||mo.userData.type==='godzilla')) return;
      const d=n.position.distanceTo(mo.position);
      if(d<nd){nd=d; nearestMo=mo;}
    });

    // return to irregular safe zone
    if(!inSafeZone(n.position.x, n.position.z)){
      const toC=new THREE.Vector3(zoneCenter.x - n.position.x, 0, zoneCenter.z - n.position.z).normalize();
      let nx=n.position.x+toC.x*3.2*dt, nz=n.position.z+toC.z*3.2*dt;
      if(!blocked(nx,n.position.z,0.55)) n.position.x=nx;
      if(!blocked(n.position.x,nz,0.55)) n.position.z=nz;
      n.rotation.y=Math.atan2(toC.x,toC.z);
      n.userData.outT=(n.userData.outT||0)+dt;
      if(n.userData.outT>=20){
        n.userData.hp-=5; n.userData.outT=0;
        if(n.userData.hp<=0){n.userData.alive=false;scene.remove(n);showMsg('NPC ZONE DEATH');}
      }
    } else {
      n.userData.outT=0;
      if(nearestMo){
        n.userData.underAttack=true;
        const away=new THREE.Vector3(n.position.x-nearestMo.position.x,0,n.position.z-nearestMo.position.z).normalize();
        const inward=new THREE.Vector3(zoneCenter.x-n.position.x,0,zoneCenter.z-n.position.z).normalize();
        const steer=away.multiplyScalar(.78).add(inward.multiplyScalar(.22)).normalize();
        let nx=n.position.x+steer.x*4.0*dt, nz=n.position.z+steer.z*4.0*dt;
        if(!inSafeZone(nx,nz)){nx=n.position.x+inward.x*3.2*dt;nz=n.position.z+inward.z*3.2*dt;}
        if(!blocked(nx,n.position.z,0.55)) n.position.x=nx;
        if(!blocked(n.position.x,nz,0.55)) n.position.z=nz;
        n.rotation.y=Math.atan2(away.x,away.z);
      } else {
        n.userData.underAttack=false;
        n.userData.dir+=(Math.random()-0.5)*0.04;
        const inward=new THREE.Vector3(zoneCenter.x-n.position.x,0,zoneCenter.z-n.position.z).normalize();
        let nx=n.position.x+(Math.sin(n.userData.dir)*.45+inward.x*.55)*1.3*dt, nz=n.position.z+(Math.cos(n.userData.dir)*.45+inward.z*.55)*1.3*dt;
        if(!inSafeZone(nx,nz)){nx+=inward.x*2.5*dt;nz+=inward.z*2.5*dt;}
        if(!blocked(nx,n.position.z,0.55)) n.position.x=nx;
        if(!blocked(n.position.x,nz,0.55)) n.position.z=nz;
        n.rotation.y=n.userData.dir;
      }
    }
    const pct=n.userData.hp/100;
    const showHealth=n.userData.hp<99.9||n.userData.underAttack;n.userData.barFill.visible=showHealth;n.userData.barBg.visible=showHealth;
    n.userData.barFill.scale.x=Math.max(0.05,pct);
    n.userData.barFill.position.x=-(1-pct)*0.27;
    n.userData.barFill.material.color.set(pct>0.5?0x33cc55:pct>0.25?0xcccc33:0xcc3333);
    n.userData.barFill.lookAt(cam.position); n.userData.barBg.lookAt(cam.position);
    if(Math.hypot(n.position.x-P.x,n.position.z-P.z)<3.3) nearNPC=n;
  });
  dead = NPC_COUNT - alive;
  updateNPCUI(alive, dead);
  document.getElementById('deliverBtn').style.display=(nearNPC&&P.potions>0)?'block':'none';
  document.getElementById('giftBtn').style.display=(nearNPC&&P.shields>0)?'block':'none';
  if(dead >= NPC_FAIL) gameOver('TOO MANY NPC DEAD');

  // Continuous spawn
  spawnTimer-=dt;
  const am=monsters.filter(m=>m.userData.alive).length;
  if(spawnTimer<=0 && am < 7+Math.min(5,Math.floor(level*0.5))){
    spawnTimer=5+Math.random()*4;
    const a=Math.random()*6.28, r=zoneBaseR*0.6 + 25;
    spawnRandomMonster(zoneCenter.x + Math.cos(a)*r, zoneCenter.z + Math.sin(a)*r);
  }

  // Monster AI
  monsters.forEach(mo=>{
    if(!mo.userData.alive) return;
    const ud=mo.userData; ud.t+=dt; ud.isAttacking=false;
    if(ud.animT>0) ud.animT-=dt;

    if(ud.barFill){
      const pct=Math.max(0.05,ud.hp/ud.maxHp);
      ud.barFill.scale.x=pct; ud.barFill.position.x=-(1-pct)*0.5;
      ud.barFill.lookAt(cam.position); if(ud.barBg) ud.barBg.lookAt(cam.position);
    }
    // Head-only leaders have no body animation
    if(ud.segs){
      ud.segs.forEach((s,i)=>s.position.set(Math.sin(ud.t*1.4+i)*0.13, i*0.32, Math.cos(ud.t+i)*0.07));
      ud.heads.forEach((hg,i)=>{
        const ang=hg.userData.ang+Math.sin(ud.t*0.28+i)*0.1;
        const lunge = ud.animT>0 ? Math.sin((1-ud.animT)*Math.PI)*1.0 : 0;
        hg.position.set(Math.cos(ang)*1.0, 2.9+Math.sin(ud.t+hg.userData.phase)*0.12 + lunge*0.35, Math.sin(ang)*1.0 + lunge*0.7);
        hg.lookAt(P.x, P.y, P.z);
      });
    }
    if(ud.wings){ud.wings[0].rotation.z=Math.sin(ud.t*3.2)*0.28; ud.wings[1].rotation.z=-Math.sin(ud.t*3.2)*0.28;}
    if(ud.canFly) mo.position.y=1.2+Math.sin(ud.t*2.2)*0.2;
    if(ud.claws && ud.animT>0){ud.claws[0].rotation.x=-0.5-Math.sin(ud.animT*8)*0.85; ud.claws[1].rotation.x=-0.5-Math.sin(ud.animT*8)*0.85;}
    if(ud.hammer && ud.animT>0){ud.hammer.position.y=2.05+Math.sin(ud.animT*10)*0.55; ud.handle.rotation.z=-0.4-Math.sin(ud.animT*10)*0.65;}
    if(ud.laserPoint) ud.laserPoint.visible = ud.animT>0.1;
    if(ud.mouth) ud.mouth.visible = ud.animT>0.05;
    if(ud.tail && ud.animT>0) ud.tail.rotation.y = Math.sin(ud.animT*9)*0.65;

    let tx=P.x, tz=P.z, tip=true;
    const pDist=Math.hypot(mo.position.x-P.x, mo.position.z-P.z);
    const playerHidden = P.inWater && P.lakeHideT>2.5 && (ud.type==='hydra'||ud.type==='godzilla');
    if(playerHidden || (!ud.aggro && pDist>20)){
      let best=null, bd=30;
      npcs.forEach(n=>{
        if(!n.userData.alive) return;
        const nInLake=Math.hypot(n.position.x-lakeC.x,n.position.z-lakeC.z)<lakeR*0.9;
        if(nInLake && n.userData.lakeHideT>2.5 && (ud.type==='hydra'||ud.type==='godzilla')) return;
        const d=n.position.distanceTo(mo.position);
        if(d<bd){bd=d; best=n;}
      });
      if(best){tx=best.position.x; tz=best.position.z; tip=false;}
      else if(playerHidden){tx=mo.position.x+Math.sin(ud.t)*2; tz=mo.position.z+Math.cos(ud.t)*2; tip=false;}
    }
    const dx=tx-mo.position.x, dz=tz-mo.position.z, dist=Math.hypot(dx,dz);
    const minD=tip?3.1:1.6;
    const lm=1.05+Math.min(0.4,level*0.03);
    if(dist>minD){
      const sp=ud.speed*lm*(ud.aggro?1.15:1.10);
      let nx=mo.position.x+(dx/dist)*sp*dt, nz=mo.position.z+(dz/dist)*sp*dt;
      if(!blocked(nx,mo.position.z,0.9)) mo.position.x=nx;
      if(!blocked(mo.position.x,nz,0.9)) mo.position.z=nz;
      mo.rotation.y=Math.atan2(dx,dz);
    }
    monsters.forEach(o=>{
      if(o===mo||!o.userData.alive) return;
      const d=mo.position.distanceTo(o.position);
      if(d<2.5&&d>0.01){const push=new THREE.Vector3().subVectors(mo.position,o.position).normalize();mo.position.x+=push.x*1.7*dt;mo.position.z+=push.z*1.7*dt;}
    });

    ud.attackCD-=dt;
    if(ud.attackCD<=0 && dist<4.8){
      ud.attackCD=1.45+Math.random()*0.55;
      ud.isAttacking=true;sound(ud.type,Math.hypot(mo.position.x-P.x,mo.position.z-P.z));
      ud.animT=0.55;
      if(tip && !playerHidden){
        if(P.iframes<=0){
          let dmg = ud.dmg || 12;
          if(ud.atk==='laser') dmg = Math.floor(P.hp * 0.45); // still strong but not always 50%
          dmg = Math.floor(dmg * Math.min(1.25,0.35+Math.max(0,level-1)*0.045));
          P.hp=Math.max(0,P.hp-dmg); P.iframes=0.75; updateUI();
          showMsg('Attack'); sfxHurt();
          if(P.hp<=0) gameOver('YOU DIED');
        }
      } else if(!tip){
        npcs.forEach(n=>{
          if(!n.userData.alive||n.position.distanceTo(mo.position)>5.3) return;
          let dmg = (ud.dmg||14) * 1.1;
          if(ud.atk==='laser') dmg = Math.floor(n.userData.hp*0.45);
          const def=1-0.18*(n.userData.defense||0);
          n.userData.hp-=Math.floor(dmg*def);
          n.userData.underAttack=true;
          if(n.userData.hp<=0){n.userData.alive=false;scene.remove(n);showMsg('NPC DIED');}
        });
      }
    }
  });

  // Myth AI (invincible)
  myths.forEach((my,i)=>{
    my.userData.life-=dt; my.userData.t+=dt;
    if(my.userData.life<=0){scene.remove(my);myths.splice(i,1);if(!myths.length)document.getElementById('allyStatus').style.display='none';return;}
    if(my.userData.wings){
      my.userData.wings[0].rotation.z = Math.sin(my.userData.t*4)*0.3;
      my.userData.wings[1].rotation.z = -Math.sin(my.userData.t*4)*0.3;
    }
    // Retain the current target while alive. Once defeated, acquire the nearest remaining enemy.
    let best=monsters.find(mo=>mo.userData.alive&&mo.uuid===my.userData.targetEnemyId)||null;
    if(!best){let nearest=Infinity;for(const mo of monsters){if(!mo.userData.alive)continue;const d=my.position.distanceTo(mo.position);if(d<nearest){nearest=d;best=mo;}}my.userData.targetEnemyId=best?.uuid||null;}
    const statusEl=document.getElementById('allyStatus');
    if(best){
      const dx=best.position.x-my.position.x,dz=best.position.z-my.position.z,d=Math.hypot(dx,dz)||1;
      const matching=best.userData.type===my.userData.target;
      if(d>3.4){my.position.x+=(dx/d)*9*dt;my.position.z+=(dz/d)*9*dt;my.rotation.y=Math.atan2(dx,dz);statusEl.textContent='Ally pursuing';}
      else{
        my.userData.attackCD=(my.userData.attackCD||0)-dt;
        my.rotation.y=Math.atan2(dx,dz);statusEl.textContent='Ally attacking';
        if(my.userData.attackCD<=0){
          my.userData.attackCD=.72;sound('slap',Math.hypot(my.position.x-P.x,my.position.z-P.z));
          const damage=24*(matching?my.userData.bonus:1)*(1-(best.userData.def||0)*.25);
          best.userData.hp-=damage;best.userData.aggro=true;
          const from=my.position.clone();from.y=1.35;const to=best.position.clone();to.y=1.05;
          const strike=new THREE.Line(new THREE.BufferGeometry().setFromPoints([from,to]),new THREE.LineBasicMaterial({color:matching?0xffdf7a:0xa9d9ff,transparent:true,opacity:.95}));scene.add(strike);beams.push({bolt:strike,flash:null,life:.22});
          beep(matching?520:390,.07,'triangle',.045);
          if(best.userData.hp<=0){killMonster(best,'ally');my.userData.targetEnemyId=null;}
        }
      }
    }else{my.userData.targetEnemyId=null;statusEl.textContent='Ally searching';}
  });

  // threat
  {let near=false,atk=false;
    monsters.forEach(mo=>{if(!mo.userData.alive)return;const d=Math.hypot(mo.position.x-P.x,mo.position.z-P.z);if(d<18){near=true;if(mo.userData.isAttacking)atk=true;}});
    const icon=document.getElementById('threatIcon');
    if(near){icon.style.opacity='1';icon.textContent=atk?'⚠':'👣';}else icon.style.opacity='0';
  }

  // projectiles (respect monster defense)
  for(let i=shots.length-1;i>=0;i--){
    const s=shots[i]; s.life-=dt; s.mesh.position.addScaledVector(s.vel,dt); s.vel.y-=8*dt;
    for(const mo of monsters){
      if(!mo.userData.alive) continue;
      const hr=2.7;
      if(s.mesh.position.distanceTo(mo.position)<hr){
        const finalDmg = s.dmg * (1 - (mo.userData.def||0));
        mo.userData.hp-=finalDmg; mo.userData.aggro=true;
        showMsg('Hit'); sfxHit();
        if(mo.userData.hp<=0) killMonster(mo);
        scene.remove(s.mesh); shots.splice(i,1); break;
      }
    }
    if(s.life<=0){scene.remove(s.mesh);shots.splice(i,1);}
  }
  for(let i=beams.length-1;i>=0;i--){
    const l=beams[i]; l.life-=dt;
    if(l.flash) l.flash.intensity=Math.max(0,l.life*16);
    if(l.life<=0){scene.remove(l.bolt);scene.remove(l.flash);beams.splice(i,1);}
  }

  drawMinimap();
  ren.render(scene,cam);
}
loop();
window.addEventListener('resize',()=>{cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();ren.setSize(innerWidth,innerHeight);});

function batteringZoneRing(inner,outer){const geo=new THREE.RingGeometry(1,2,64),pos=geo.attributes.position;for(let i=0;i<pos.count;i++){const a=Math.atan2(pos.getY(i),pos.getX(i)),r=zoneRadiusAt(zoneCenter.x+Math.cos(a),zoneCenter.z-Math.sin(a))+(i<65?inner:outer);pos.setXYZ(i,Math.cos(a)*r,Math.sin(a)*r,0)}geo.computeBoundingSphere();return geo}

import {createAccountSession} from '/session.mjs';
const BATTERING_MODE=['hvm','hvh'].includes(new URLSearchParams(location.search).get('mode'))?'hvm':'solo',CLASH_SETTING='city';
let batteringPlayerKills=0,activeRun=null,visitId=null,nextRound=null,user=null,queue=Promise.resolve();
const status=document.createElement('span');status.id='clash-status';status.textContent='Guest play · no account achievements or rewards';const nav=document.createElement('nav');nav.id='clash-nav';nav.innerHTML='<a href="/">← Main page</a><a href="/rankings/">Solo ranking</a><a href="https://balagan.live/">Balagan ↗</a><a id="signin" href="/auth/start?next=/play/">Sign in</a>';document.body.append(nav,status);audioControls();startAmbientBgm=()=>startMusic();
const accountSession=createAccountSession({mayRestore:()=>!started,onUser(nextUser){user=nextUser;const link=document.getElementById('signin');link.textContent=user?user.username:'Sign in';link.href=user?'https://balagan.live/account':'/auth/start?next='+encodeURIComponent(location.pathname+location.search);}});
const identity=accountSession.start();
async function request(action,data){let last;for(let i=0;i<3;i++){try{const r=await fetch('/api/runs/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(15000)});const d=await r.json();if(!r.ok){const e=new Error(d.error||'Session unavailable');e.status=r.status;throw e}return d}catch(e){last=e;if(e.status&&e.status<500)throw e;if(i<2)await new Promise(r=>setTimeout(r,1500*(i+1)))}}throw last}
function closeRun(reason='quit'){const id=activeRun||visitId;activeRun=visitId=null;nextRound=null;if(id)queue=queue.then(()=>request('end',{id,reason})).catch(()=>{});}
function batteringRoundClear(){if(!activeRun)return;const data={id:activeRun,level,spawned:NPC_COUNT,survived:npcs.filter(n=>n.userData.alive).length,kills:batteringPlayerKills};nextRound=level+1;queue=queue.then(async()=>{try{const r=await request('clear',data);status.textContent=r.reward?`${r.cleared} consecutive clears · 5 tokens ${r.pending?'pending':'credited'}`:`${r.cleared} consecutive clears recorded`}catch(e){status.textContent=e.message;activeRun=null}})}
const originalLevel=startLevel;
startLevel=function(lv){startMusic();if(activeRun&&nextRound===lv){batteringPlayerKills=0;originalLevel(lv);return}closeRun();started=false;queue=queue.then(async()=>{await identity;if(user){try{if(BATTERING_MODE==='solo'){const r=await request('start',{setting:'city',level:lv});activeRun=r.id}else{const r=await request('visit',{setting:'city'});visitId=r.id}}catch(e){if(e.status===429){document.getElementById('start').style.display='flex';document.getElementById('startDesc').textContent=e.message;document.getElementById('go').disabled=true;status.textContent=e.message;return}status.textContent='Session not recorded: '+e.message}}batteringPlayerKills=0;nextRound=lv;originalLevel(lv);started=true;P.yaw=P.pitch=0;cam.rotation.set(0,0,0);status.textContent=user?(BATTERING_MODE==='solo'?'Solo · 5 tokens per 20 consecutive clears':'Free HVM · no ranking or milestone rewards'):'Guest play · no account achievements or rewards';});};
const originalGameOver=gameOver;gameOver=function(reason){if(BATTERING_MODE==='solo'&&level===100&&reason==='100 rounds complete'){queue=queue.then(()=>closeRun('completed'))}else closeRun(reason==='Match complete'?'completed':'death');clashPaused=false;return originalGameOver(reason)};
const originalShoot=shoot;shoot=function(){const old=P.cd;originalShoot();if(P.cd>old)sound(['gun','arrow','lightning'][P.weapon]);};
async function clashQuit(){clashSetPaused(true);const button=document.getElementById('clash-quit');button.disabled=true;button.textContent='Quitting…';await queue.catch(()=>{});const id=activeRun||visitId;if(id){try{await request('end',{id,reason:'quit'})}catch{button.disabled=false;button.textContent='Retry quit';return}}activeRun=visitId=null;started=false;location.assign('/');}
const oldKey=()=>{}; // Old hotkeys are intercepted by the shared capture-phase controller.
for(const [id,label] of [['btnGun','🔫<small>J</small>'],['btnBow','🗞️<small>K</small>'],['btnThunder','🙏<small>L</small>'],['dashBtn','DASH [R]'],['jumpBtn','JUMP [T]']]){const el=document.getElementById(id);if(el)el.innerHTML=label;}
const oldHints=document.getElementById('keyHints');if(oldHints){oldHints.id='desktopHint';oldHints.textContent='Click scene to aim · WASD move · J gun · K newspaper · L prayer · M ally · P potion · I shield · F fall back · Q turn · R dash · T jump · G auto-run · Esc pause';oldHints.style.display=isMobile?'none':'block';}
if(!isMobile)document.getElementById('jl').style.display='none';

import '/live.js'
let humanMatch
if(new URLSearchParams(location.search).get('mode')==='hvh'){
 document.getElementById('start').style.display='none'
 identity.finally(()=>{
  humanMatch=window.joinLive({
   world:CLASH_SETTING,bot:location.pathname+'?mode=hvm',
   start({seed}){
    started=true;transitioning=false;clashPaused=false;startMusic()
    // Identical opening spawn rolls, then each player's own decisions drive the arena.
    const original=Math.random
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
    try{originalLevel(1);startAmbientBgm()}finally{Math.random=original}
    started=true
   },
   snapshot:()=>({saved:npcs.filter(n=>n.userData.alive).length,kills:batteringPlayerKills,hp:P.hp}),
   stop(){started=false;document.exitPointerLock?.()}
  })
 })
 gameOver=function(){humanMatch?.finish()}
}

// One keyboard map for both original engines; capture prevents legacy key conflicts.
let clashPaused=false,clashFireTimer=null,clashHeldWeapon=null;
const clashPausePanel=document.createElement('section');clashPausePanel.id='clash-pause';clashPausePanel.hidden=true;clashPausePanel.innerHTML='<div><h2>Paused</h2><p>J · Gun &nbsp; K · Newspaper &nbsp; L · Prayer<br>M · Ally &nbsp; WASD · Move<br>P · Potion &nbsp; I · Shield &nbsp; F · Fall back &nbsp; Q · Quick turn<br>R · Dash &nbsp; T · Jump &nbsp; G · Auto-run on/off</p><button id="clash-resume">Resume · Esc</button><button id="clash-quit">Back to Battering main page</button></div>';document.body.append(clashPausePanel);
function clashStopFire(){clearInterval(clashFireTimer);clashFireTimer=null;clashHeldWeapon=null;}
function clashResetInput(){clashStopFire();keys.clear();move.x=move.y=0;}
function clashSetPaused(value){if(humanMatch){if(value&&confirm("Leave this live match? The clock keeps running."))location.assign("/");return}if(!started)return;clashPaused=value;if(typeof paused!=='undefined')paused=value;clashPausePanel.hidden=!value;clashResetInput();if(value)document.exitPointerLock?.();}
document.querySelector('#clash-quit').onclick=clashQuit;
document.querySelector('#clash-resume').onclick=()=>clashSetPaused(false);
let clashPauseButton=document.getElementById('pauseBtn');if(!clashPauseButton){clashPauseButton=document.createElement('button');clashPauseButton.id='pauseBtn';clashPauseButton.textContent='Pause · Esc';document.body.append(clashPauseButton)}clashPauseButton.onclick=()=>clashSetPaused(!clashPaused);
const clashHints='Click scene to aim · WASD move · J gun · K newspaper · L prayer · M summon · P potion · I shield · F fall back · Q turn · R dash · T jump · G auto-run · Esc pause';
const desktopHint=document.getElementById('desktopHint');if(desktopHint)desktopHint.textContent=clashHints;
function clashShootWeapon(weapon){if(!started||transitioning||clashPaused)return;setWeapon(weapon);shoot();}
function clashHoldWeapon(weapon){clashStopFire();clashHeldWeapon=weapon;clashShootWeapon(weapon);clashFireTimer=setInterval(()=>clashShootWeapon(weapon),35);}
const mapped=new Set(['KeyW','KeyA','KeyS','KeyD','KeyJ','KeyK','KeyL','KeyM','KeyP','KeyI','KeyF','KeyQ','KeyR','KeyT','KeyG','Escape','KeyB','KeyC','Digit1','Digit2','Digit3','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
window.addEventListener('keydown',e=>{if(e.target instanceof HTMLElement&&e.target.matches('input,textarea,select'))return;if(!mapped.has(e.code))return;e.preventDefault();e.stopImmediatePropagation();if(e.code==='Escape'){if(!e.repeat)clashSetPaused(!clashPaused);return}if(!started||transitioning||clashPaused)return;keys.add(e.code.slice(3).toLowerCase());if(['KeyW','KeyA','KeyS','KeyD'].includes(e.code)){move.x=(keys.has('d')?1:0)-(keys.has('a')?1:0);move.y=(keys.has('s')?1:0)-(keys.has('w')?1:0);return}if(e.repeat)return;const weapon={KeyJ:0,KeyK:1,KeyL:2}[e.code];if(weapon!==undefined){clashHoldWeapon(weapon);return}if(e.code==='KeyM'){document.getElementById('mythBtn')?.onclick?.()}if(e.code==='KeyP')deliverPotion();if(e.code==='KeyI')document.getElementById('giftBtn')?.onclick?.();if(e.code==='KeyF')doBackstep();if(e.code==='KeyQ')quickTurn();if(e.code==='KeyR')doDash();if(e.code==='KeyT')doJump();if(e.code==='KeyG')document.getElementById('autoBtn')?.onclick?.();},true);
window.addEventListener('keyup',e=>{if(!mapped.has(e.code))return;e.preventDefault();e.stopImmediatePropagation();keys.delete(e.code.slice(3).toLowerCase());move.x=(keys.has('d')?1:0)-(keys.has('a')?1:0);move.y=(keys.has('s')?1:0)-(keys.has('w')?1:0);const weapon={KeyJ:0,KeyK:1,KeyL:2}[e.code];if(weapon!==undefined&&weapon===clashHeldWeapon)clashStopFire();},true);
window.addEventListener('blur',clashResetInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)clashResetInput()});
ren.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0&&!clashPaused)clashHoldWeapon(P.weapon)});window.addEventListener('pointerup',e=>{if(e.pointerType==='mouse')clashStopFire()});
// Accessible pause navigation replaces the HUD-obscuring bottom overlay during play.
setInterval(()=>{document.body.classList.toggle('clash-playing',started&&!clashPaused);if(!started){clashPaused=false;clashPausePanel.hidden=true;clashStopFire()}},100);


// World dressing uses existing footprints. Do not consume match RNG.
function dressWorld(){
 const city=CLASH_SETTING==='city',desert=!city&&CLASH_SETTING!=='greece'
 const box=new THREE.BoxGeometry(),leaf=new THREE.IcosahedronGeometry(.5,1),round=new THREE.CylinderGeometry(.5,.5,1,16)
 const items=new Map(),tmp=new THREE.Object3D()
 function add(x,y,z,w,h,d,c,geo=box,angle=0){
  if(!items.has(geo))items.set(geo,[])
  tmp.position.set(x,y,z);tmp.rotation.set(0,0,angle);tmp.scale.set(w,h,d);tmp.updateMatrix()
  items.get(geo).push([tmp.matrix.clone(),new THREE.Color(c)])
 }
 const cream=0xf5dfb8,slate=0x304352,amber=0xf6b759,glass=0x477387
 scene.background=new THREE.Color(city?0xffe6c1:desert?0xffdaa4:0xaad7e7)
 scene.fog=new THREE.Fog(city?0xe7bfaa:desert?0xe9bc85:0xb8dae2,52,city?184:225)
 const sun=new THREE.DirectionalLight(0xffdfaa,.7);sun.position.set(-65,48,-38);scene.add(sun)
 if(city){
  scene.children.filter(g=>g.isGroup&&g.children[0]?.geometry?.parameters?.height>6).forEach((g,i)=>{
   const {x,z}=g.position,{width:w,height:h,depth:d}=g.children[0].geometry.parameters
   if(!w||!d)return
   const trim=[0xaf5340,0x21736c,0x345884,0x995237][i%4]
   add(x,.12,z,w+2,.24,d+2,0xb6afa3)
   add(x,h+1,z,w*.38,1.8,d*.4,slate)
   for(let j=0;j<4;j++)add(x-w*.15+j*.9,h+2,z,.65,.4,.65,0xa0afb2,round)
   for(const s of [-1,1]){
    const front=z+s*d/2
    for(let k=-2;k<=2;k++){
     add(x+k*w*.18,1.32,front, w*.17,2.4,.15,glass)
     for(let j=0;j<4;j++)add(x+k*w*.18+j*w*.04-w*.06,2.7,front+s*.52,w*.04,.22,1.3,j%2?cream:trim)
     for(let y=4;y<h-1;y+=3){
      add(x+s*w/2,y,z+k*d*.17,.12,1.78,d*.11,glass)
      add(x+s*w/2,y-.92,z+k*d*.17,.42,.12,d*.13,cream)
     }
    }
    for(let y=3;y<h;y+=3)add(x,y,z,w+.32,.16,d+.32,cream)
    add(x+w*.39,2.5,front+s*.8,.15,5,.15,slate,round)
    add(x+w*.39,5,front+s*.8,.56,.67,.56,amber,leaf)
   }
  })
  for(let p=-150;p<=150;p+=48)for(let k=-150;k<=150;k+=6){
   add(p,.052,k,.14,.02,3,cream);add(k,.052,p,3,.02,.14,cream)
   if(k%48===0)for(let t=-4;t<5;t++){add(p+t,.06,k+6,.53,.03,2,cream);add(k+6,.06,p+t,2,.03,.53,cream)}
  }
 }else{
  trees.forEach(({x,z,r},i)=>{
   const y=getH(x,z)
   if(r<1.3){
    add(x,y+2,z,.44,4,.44,0x785337,round)
    for(let j=0;j<7;j++){
     const a=j*2.4
     add(x+Math.sin(a),y+4+j*.17,z+Math.cos(a),desert?3.5:2.6,desert?.55:2,2,[0x417652,0x7d994d,0x265d4c][j%3],leaf,Math.sin(a)*.5)
    }
   }else if(r>2){
    add(x,y+4,z,4.7,.32,4.7,cream)
    for(const s of [-1,1])add(x+s*2,y+2,z+2,.4,4,.4,0xd18c52,round)
    add(x,y+4.4,z,3.8,.7,3.8,0xb56d42)
   }
  })
  for(let i=0;i<2000;i++){
   const x=125*Math.sin(i*125.1),z=125*Math.cos(i*13.7)
   add(x,getH(x,z)+.04,z,.2,.3,.16,desert?0xbb914e:0x619354,leaf,Math.sin(i))
  }
  for(let i=0;i<56;i++){
   const x=150*Math.sin(i*2.4),z=150*Math.cos(i*2.4)
   add(x,0,z,62,35+i%8*9,55,desert?0xb57254:0x657a80,leaf)
   if(i%4===0)for(let j=-2;j<=2;j++){
    add(x+j*3,6,z,1.6,12,1.6,cream,round)
    add(x+j*3,12,z,3.1,1.4,2.4,amber)
   }
  }
 }
 // Break up broad flat surfaces with an original repeatable stippled ground.
 const floor=scene.children.find(m=>m.geometry?.type==='PlaneGeometry'&&m.geometry.parameters.width>=180)
 if(floor){
  const c=document.createElement('canvas');c.width=c.height=256
  const b=c.getContext('2d')
  b.fillStyle='#eeeae2';b.fillRect(0,0,256,256)
  for(let i=0;i<3800;i++){
   b.fillStyle=i%2?'#ffffff66':'#34241125'
   b.fillRect((Math.sin(i*53)+1)*128,(Math.sin(i*7.57)+1)*128,1+i%4,2)
  }
  if(city){b.strokeStyle='#594d4033';b.lineWidth=2;for(let i=0;i<256;i+=64)b.strokeRect(i,0,64,256)}
  const tex=new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping
  tex.repeat.set(42,42);floor.material.map=tex;floor.material.needsUpdate=true
  if(desert)floor.material.color.setHex(0xe4b574)
 }
 if(city){
  for(const [i,t] of trees.entries()){
   if(!t.w)continue
   const {x,z,w,d}=t
   for(const side of [-1,1]){
    const f=z+side*(d*.5+.35)
    for(let j=0;j<3;j++){
     const a=x+w*(j-1)*.28
     add(a,3.8,f,2.4,.15,1.05,slate)
     for(let q=-3;q<=3;q++)add(a+q*.34,4.27,f+side*.46,.055,.9,.055,slate)
     add(a,4.75,f+side*.46,2.4,.08,.08,slate)
    }
    const tx=x+side*(w*.5+.54)
    add(tx,2,z,.33,4,.34,0x684338,round)
    for(let j=0;j<6;j++)add(tx+Math.cos(j)*.85,3.6+j*.29,z+Math.sin(j)*.82,2.7,2.4,2.55,[0x417469,0x79a655,0x56834b][j%3],leaf)
   }
  }
  // Pavement lamps, benches and planters border the centre square.
  for(const s of [-1,1])for(let i=-2;i<=2;i++){
   if(!i)continue
   const x=i*6,z=s*15
   trees.push({x,z,w:2.9,d:1.2})
   add(x,.29,z,2.9,.55,1.2,0xa28268)
   for(let j=-2;j<=2;j++)add(x+j*.55,.76,z,.94,.85,1.1,j%2?0x618f43:0x36684b,leaf)
   add(x-2,1.85,z,.1,3.6,.1,slate,round)
   add(x-2,3.75,z,.44,.55,.44,0xffdb94)
   add(x-2,4.1,z,.66,.15,.66,slate)
  }
 }else{
  for(const [i,t] of trees.entries()){
   const {x,z,r}=t,y=getH(x,z)
   if(r<1.1)continue
   if(desert&&r<1.3){
    for(let j=0;j<9;j++){
     const a=j*.698
     for(let k=1;k<5;k++)add(x+Math.cos(a)*k*.48,y+5.25-.09*(k-2)**2,z+Math.sin(a)*k*.48,1,.32,.88,j%2?0x507039:0x799a43,leaf)
    }
   }else if(r>1.3){
    const w=desert?2.45:1.55,h=desert?3.5:2.7
    add(x,y+h,z,w*2,.24,w*2,cream)
    for(const s of [-1,1]){
     for(const a of [-1,1]){
      add(x+w*a*.83,y+h/2,z+w*s*.84,.25,h,.25,cream,round)
      add(x+w*a*.83,y+h,z+w*s*.84,.42,.3,.42,amber)
     }
     for(let j=-3;j<=3;j++)add(x+j*w*.25,y+h-.38,z+w*s,w*.25,.16,.84,j%2?cream:desert?0xaf4432:0x34799b)
    }
   }
  }
  for(let i=0;i<180;i++){
   const x=Math.sin(38*i)*90,z=Math.cos(5.2*i)*90
   for(let j=0;j<6;j++){
    const a=x+.23*j,b=z+Math.sin(j)*.5
    add(a,getH(a,b)+.16,b,.08,.36,.065,desert?0xd4a048:0x427b44,leaf,j*.18-.42)
    if(i%3===0)add(a,getH(a,b)+.34,b,.15,.11,.15,i%2?cream:0xe79560,leaf)
   }
  }
 }
 for(const [geo,list] of items){
  const mesh=new THREE.InstancedMesh(geo,new THREE.MeshLambertMaterial(),list.length)
  list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
  scene.add(mesh)
 }
 const kit=new THREE.Group();cam.add(kit)
 const tools=[0,1,2].map(()=>{const g=new THREE.Group();kit.add(g);return g})
 function part(g,x,y,z,w,h,d,c,geo=box){
  const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:c,roughness:.48}))
  m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m
 }
 const [gun,alt,spell]=tools
 part(kit,.035,-.065,.13,.105,.115,.31,0x314251,round).rotation.x=1.28
 part(kit,0,0,0,.117,.13,.16,0xba805c,leaf)
 if(desert){
  part(gun,0,.02,-.35,.037,1.65,.037,0x91623a,round).rotation.x=1.55
  part(gun,0,.036,-1.23,.14,.31,.14,cream,new THREE.ConeGeometry(.5,1,8)).rotation.x=-1.57
  part(alt,0,.09,0,.045,.58,.045,0x805034,round)
  part(alt,-.04,.31,0,.22,.17,.055,0xadc4cf,leaf)
 }else{
  part(gun,0,.087,-.085,.095,.081,.36,slate)
  for(const z of [-.29,-.23,-.17])part(gun,0,.09,z,.065,.09,.065,0x142434,round).rotation.x=1.57
  part(gun,0,0,0,.069,.19,.085,0x2a2221).rotation.x=.24
  part(gun,0,.14,-.2,.018,.029,.018,amber)
  for(let k=0;k<6;k++)part(gun,0,.086,.01*k,.1,.066,.005,0x718493)
  if(city){
   for(let k=0;k<5;k++)part(alt,0,.103,-.015*k,.24,.25,.012,cream).rotation.z=k*.04
   for(let k=0;k<9;k++)part(alt,0,.2-k*.013,.008,.18,k?.004:.021,.003,slate)
  }else{
   const arc=new THREE.Mesh(new THREE.TorusGeometry(.44,.017,10,40,2.35),new THREE.MeshStandardMaterial({color:0x8c542d}))
   arc.rotation.order='YXZ';arc.rotation.y=Math.PI/2;arc.rotation.z=-1.175;arc.position.z=.44;alt.add(arc)
   part(alt,0,.07,-.15,.011,.85,.011,amber,round).rotation.x=1.57
  }
 }
 part(spell,0,.135,0,.09,.09,.09,desert?0x292039:0x7eeaff,leaf)
 for(let k=0;k<2;k++)part(spell,0,.135,0,1,1,1,amber,new THREE.TorusGeometry(.08+k*.025,.004,6,32))
 for(let j=0;j<4;j++){
  part(kit,-.04,.04-.021*j,-.032,.049,.026,.076,0xc49068,leaf)
  if(!desert)part(gun,0,.128,-.09+j*.03,.082,.01,.016,0x91a3ae)
 }
 const flash=new THREE.Mesh(new THREE.OctahedronGeometry(.048),new THREE.MeshBasicMaterial({color:0xffe786}))
 flash.position.set(0,.089,-.37);gun.add(flash)
 let fired=0,previous=0
 const original=ren.render.bind(ren)
 ren.render=(world,eye)=>{
  if(P.cd>previous&&P.weapon===0)fired=performance.now()
  previous=P.cd
  flash.visible=!desert&&performance.now()-fired<72
  kit.rotation.x=Math.max(0,1-(performance.now()-fired)/180)*.14
  kit.visible=started
  kit.position.set(Math.min(.22,.19*cam.aspect),-.24,-.47+Math.min(.08,P.cd*.25))
  tools.forEach((g,i)=>g.visible=i===P.weapon)
  spell.rotation.y=performance.now()*.003
  for(const n of npcs){
   if(!n.visible||!n.userData.alive)continue
   if(!n.userData.costume){
    const i=npcs.indexOf(n),robe=[0x418497,0xbd5f41,0x765286,0x9b773f,0x215e57][i%5]
    n.children[2].material.color.setHex(robe)
    part(n,0,1.36,0,.355,.2,.355,i%2?0x473025:0x2d2320,leaf)
    part(n,0,1.02,0,.41,.095,.41,cream,round)
    for(const side of [-1,1]){
     part(n,side*.11,.08,.04,.18,.13,.28,0x302a2b,leaf)
     part(n,side*.22,.98,0,.15,.23,.22,robe,leaf)
    }
    const pack=part(n,0,.78,-.16,.33,.41,.19,0x6a462f,leaf)
    n.userData.bag=pack
    n.userData.costume=n.children.filter(m=>m.geometry===undefined?false:m.geometry.type==='CylinderGeometry'&&Math.abs(m.position.x)>.05)
   }
   n.userData.bag.material.color.setHex(n.userData.hp<60?0xce3030:0x6a462f)
   for(const limb of n.userData.costume)limb.rotation.x=Math.sin(performance.now()*.01+n.id)*.48*Math.sign(limb.position.x)*(limb.position.y>.5?-1:1)
  }
  original(world,eye)
 }
}
dressWorld()


function deviceRecord(key,value){
 try{
  const k='runs:'+key
  const list=JSON.parse(localStorage.getItem(k)||'[]').slice(-9)
  list.push(value)
  localStorage.setItem(k,JSON.stringify(list))
  const best=Math.max(Number(localStorage.getItem(k+':best'))||0,value)
  localStorage.setItem(k+':best',String(best))
  return 'Device best '+best+' · Recent '+list.slice(-4).join(' / ')
 }catch{return ''}
}
function setupQuality(renderer,parent){
 const select=document.createElement('select')
 select.setAttribute('aria-label','Graphics quality')
 select.style.cssText='padding:5px 10px;border-radius:8px;color:#15454b;background:#fffcf2;font:600 13px system-ui;margin:6px;max-width:90%'
 for(const name of ['Auto','Low','Medium','High'])select.add(new Option('Graphics · '+name,name))
 try{select.value=localStorage.visualQuality||'Auto'}catch{}
 function apply(){
  const limit={Low:.85,Medium:1.25,High:2}[select.value]|| (matchMedia('(pointer:coarse)').matches?1.15:1.65)
  renderer.setPixelRatio(Math.min(devicePixelRatio,limit))
 }
 select.onchange=()=>{try{localStorage.visualQuality=select.value}catch{}apply()}
 apply()
 parent?.append(select)
}

setupQuality(ren,document.getElementById('start'))
function reportRun(){
 const panel=document.getElementById('start')
 const line=document.createElement('div')
 line.style.cssText='font:14px system-ui;color:#fff;padding:6px'
 line.textContent='Level · '+deviceRecord(CLASH_SETTING+'-levels',level)
 panel.querySelector('[data-run-summary]')?.remove()
 line.dataset.runSummary='1'
 if(!user){
  const link=document.createElement('a')
  link.href='/auth/start?next='+encodeURIComponent(location.pathname+location.search)
  link.style.cssText='display:block;color:#a6f4db;padding:6px'
  link.textContent='Guest result · Sign in before your next solo run to rank and earn'
  line.append(link)
 }
 panel.append(line)
}
if(!humanMatch){const finishCity=gameOver;gameOver=function(reason){finishCity(reason);if(BATTERING_MODE==='solo')reportRun()}}
