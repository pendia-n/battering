import {contest,sample,settle} from './contest.mjs'
import {allocate,room} from './rooms.mjs'
// Ephemeral, unranked live games. A separate Durable Object instance owns
// each group. Only the server can settle first place, outside solo rankings.
const bounded=(n,max=10000)=>Math.max(0,Math.min(max,Math.floor(Number(n)||0)))
const send=(p,msg)=>{try{p.socket.send(JSON.stringify(msg))}catch{}}
export class LiveLobby {
 constructor(env){this.env=env;this.waiting=[];this.serial=0}
 join(request){
  const forge=new URL(request.url).searchParams.get('world')==='forge'
  if(request.headers.has('X-Allocate'))return allocate(this,forge?6:7)
  this.until=Number(request.headers.get('X-Until'))||Date.now()+2000
  const pair=new WebSocketPair(),socket=pair[1]
  socket.accept()
  const id=++this.serial
  const p={id,socket,uid:request.headers.get('X-Seat'),name:decodeURIComponent(request.headers.get('X-Live-Name')||'')||'Guest '+id,joined:Date.now()}
  this.slime=new URL(request.url).searchParams.get('world')==='forge'
  this.waiting.push(p)
  socket.addEventListener('message',e=>{
   const r=p.room
   if(!r||p.done||typeof e.data!=='string'||e.data.length>6500)return
   const now=Date.now()
   if(now<r.start||now>r.end+500)return
   let data
   try{data=JSON.parse(e.data)}catch{return}
   if(!data||typeof data!=="object"||data.round!==r.round||(!data.done&&now-p.last<125))return
   const dt=(now-(p.last||r.start))/1000
   if(!Number.isInteger(data.kills)||data.kills<p.kills||data.kills-p.kills>25+dt*12||
      !Number.isFinite(data.hp)||data.hp<0||data.hp>(this.slime?185+35*(r.round-1):100)||
      (!this.slime&&(!Number.isInteger(data.saved)||data.saved<0||data.saved>50||(p.ready&&data.saved>p.saved))))p.invalid=true
   sample(p,now,[data.kills,data.hp,data.saved].join('/'))
   p.last=now;p.ready=true
   p.saved=bounded(data.saved,50);p.hp=bounded(data.hp,500);p.kills=bounded(data.kills)
   if(this.slime&&Array.isArray(data.scene)){
    p.scene=data.scene.slice(0,96).filter(row=>Array.isArray(row)&&row.length===5&&row.every(n=>Number.isFinite(n)&&Math.abs(n)<1000))
    p.sword=!!data.sword
   }
   if(this.slime&&data.bot){
    const cpu=r.players[r.players.indexOf(p)^1]
    if(cpu?.cpu){cpu.reported=true;cpu.ready=true;cpu.hp=bounded(data.bot.hp,500);cpu.kills=bounded(data.bot.kills);cpu.last=now
      if(!cpu.hp&&!cpu.done){cpu.done=cpu.failed=true;cpu.time=now-r.start}}
   }
   if(data.done){p.done=true;p.failed=now<r.end-1000;p.time=now-r.start;this.tick(r)}
  })
  const leave=()=>{if(p.left||p.settled)return;p.left=true;this.waiting=this.waiting.filter(x=>x!==p)
   if(p.room){p.failed=true;p.done=true;this.tick(p.room)}else this.line()}
  socket.addEventListener('close',leave);socket.addEventListener('error',leave)
  this.line()
  return new Response(null,{status:101,webSocket:pair[0]})
 }
 line(){
  clearTimeout(this.timer)
  const q=this.waiting,cap=this.slime?6:7
  while(q.length>=cap)this.begin(q.splice(0,cap),1)
  for(const p of q)send(p,{kind:'waiting',count:q.length,cap})
  if(q.length)this.timer=setTimeout(()=>{
   if(!q.length)return
   const humans=q.length
   while(q.length<cap){
    const id=++this.serial
    q.push({id,cpu:true,name:'Bot '+(q.length-humans+1),pace:.84+Math.random()*.30,phase:Math.random()*Math.PI*2,socket:{send(){},close(){}}})
   }
   this.begin(q.splice(0),1)
  },Math.max(0,this.until-Date.now()))
 }
 begin(players,round){
  if(round===1)this.contest=contest('battering',players)
  const start=Date.now()+(round===1?400:3200),end=start+(this.slime?120000:600000)
  const r={players,round,start,end,seed:crypto.getRandomValues(new Uint32Array(1))[0]}
  players.forEach((p,i)=>{
   Object.assign(p,{room:r,ready:false,failed:false,done:false,last:0,kills:0,hp:0,saved:0,time:0,scene:[],sword:false})
   send(p,{kind:'prepare',round,eligible:!!this.contest?.eligible,delay:start-Date.now(),duration:end-start,id:p.id,seed:r.seed,
    machine:this.slime&&!!players[i^1].cpu,rival:this.slime?players[i^1].name:null,names:players.map(a=>a.name)})
  })
  r.timer=setInterval(()=>this.tick(r),350)
 }
 async tick(r){
  if(r.closed||Date.now()<r.start)return
  const now=Date.now(),players=r.players
  for(const p of players)if(!p.cpu&&!p.done&&now-Math.max(r.start,p.last)>15000){p.left=p.failed=p.done=true;try{p.socket.close(1000)}catch{}}
  const human=players.find(p=>!p.cpu&&p.ready)
  if(human)r.initial=Math.max(r.initial||0,...players.filter(p=>!p.cpu).map(p=>p.saved))
  for(const p of players)if(p.cpu&&!p.done&&!p.reported){
    const secs=(now-r.start)/1000
    p.ready=true;p.last=now;p.time=secs*1000
    // Bounded bursts and rests. The derivative stays positive, so kills never regress.
    const phase=p.phase??0
    const elapsed=secs+2.5*(Math.sin(secs/8+phase)-Math.sin(phase))
    p.kills=Math.floor(elapsed*p.pace/(this.slime?3.5:6))
    p.saved=Math.max(0,(r.initial||0)-Math.floor(secs/(19*p.pace)))
    p.hp=Math.max(0,Math.ceil((this.slime?185:100)*(1-secs/((this.slime?140:750)*p.pace))))
    if(!p.hp){p.failed=true;p.done=true}
  }
  const final=!players.some(p=>!p.cpu&&!p.done&& !p.left)&&players.some(p=>p.cpu)||now>=r.end+500||players.every(p=>p.done)||players.filter(p=>!p.left).length<2
  const ordered=[...players].sort((a,b)=>Number(!!a.left)-Number(!!b.left)||Number(a.failed)-Number(b.failed)||
    (this.slime?((a.failed?b.time-a.time:0)||b.kills-a.kills||b.hp-a.hp):(b.saved-a.saved||b.kills-a.kills||b.hp-a.hp))||a.id-b.id)
  const rows=ordered.map(({id,name,saved,kills,hp,failed,left})=>({id,name,saved,kills,hp,failed,left}))
  if(!final){
   players.forEach((p,i)=>{if(!p.left){const peer=players[i^1]
    send(p,{kind:'table',round:r.round,remaining:Math.max(0,r.end-now),rows,
      peer:this.slime&&{hp:peer.hp,kills:peer.kills,scene:peer.scene,sword:peer.sword}})}})
   return
  }
  clearInterval(r.timer);r.closed=true
  const next=ordered.filter(p=>!p.left&&p.ready)
  const count=this.slime?Math.min(players.length-2,next.length-next.length%2):0
  const reward=!count&&this.contest?.eligible
   ?await settle(this.env,this.contest,ordered[0])
   :count?'':'Practice match · Two distinct signed-in players required'
  for(const p of ordered){
   p.room=null
   if(!p.left&&!next.slice(0,count).includes(p)){
    p.settled=true
    send(p,{kind:'result',reward,round:r.round,rows,eliminated:count>0})
    try{p.socket.close(1000)}catch{}
   }
  }
  if(count>=2&&next.slice(0,count).some(p=>!p.cpu))this.begin(next.slice(0,count),r.round+1)
 }
}
export async function connectLive(request,env,binding,worlds,gameUser){
 const url=new URL(request.url),world=url.searchParams.get('world')
 if(!worlds.includes(world)||request.headers.get('Origin')!==url.origin||request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return new Response('Live matches require a same-site socket',{status:403})
 const account=await gameUser(request,env)
 const headers=new Headers({Upgrade:'websocket'})
 if(account?.id)headers.set('X-Seat',account.id)
 if(account?.username)headers.set('X-Live-Name',encodeURIComponent(account.username))
 return room(binding,world,request,headers)
}
