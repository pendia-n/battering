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
