// Ephemeral, unranked live games. A separate Durable Object instance owns
// each setting. No client score can reach a wallet or solo leaderboard.
const bounded=(n,max=10000)=>Math.max(0,Math.min(max,Math.floor(Number(n)||0)))
const send=(p,msg)=>{try{p.socket.send(JSON.stringify(msg))}catch{}}
export class LiveLobby {
 constructor(){this.waiting=[];this.serial=0}
 join(request){
  const pair=new WebSocketPair(),socket=pair[1]
  socket.accept()
  const id=++this.serial
  const p={id,socket,name:decodeURIComponent(request.headers.get('X-Live-Name')||'')||'Guest '+id,joined:Date.now()}
  this.slime=new URL(request.url).searchParams.get('world')==='forge'
  this.waiting.push(p)
  socket.addEventListener('message',e=>{
   const r=p.room
   if(!r||p.done||typeof e.data!=='string'||e.data.length>6500)return
   const now=Date.now()
   if(now<r.start||now>r.end+500)return
   let data
   try{data=JSON.parse(e.data)}catch{return}
   if(data.round!==r.round||(!data.done&&now-p.last<125))return
   p.last=now;p.ready=true
   p.saved=bounded(data.saved,50);p.hp=bounded(data.hp,500);p.kills=bounded(data.kills)
   if(this.slime&&Array.isArray(data.scene)){
    p.scene=data.scene.slice(0,96).filter(row=>Array.isArray(row)&&row.length===5&&row.every(n=>Number.isFinite(n)&&Math.abs(n)<1000))
    p.sword=!!data.sword
   }
   if(data.done){p.done=true;p.failed=now<r.end-1000;p.time=now-r.start;this.tick(r)}
  })
  const leave=()=>{if(p.left)return;p.left=true;this.waiting=this.waiting.filter(x=>x!==p)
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
  if(q.length>1)this.timer=setTimeout(()=>{
   const count=this.slime?q.length-q.length%2:q.length
   if(count>=2)this.begin(q.splice(0,count),1)
   this.line()
  },Math.max(0,3200-(Date.now()-q[1].joined)))
  else if(q.length)this.timer=setTimeout(()=>{const p=q.shift();send(p,{kind:'error',message:'No other players joined this queue. Try again.'});p.socket.close(1000)},Math.max(100,120000+q[0].joined-Date.now()))
 }
 begin(players,round){
  const start=Date.now()+3200,end=start+(this.slime?120000:600000)
  const r={players,round,start,end,seed:crypto.getRandomValues(new Uint32Array(1))[0]}
  players.forEach((p,i)=>{
   Object.assign(p,{room:r,ready:false,failed:false,done:false,last:0,kills:0,hp:0,saved:0,time:0,scene:[],sword:false})
   send(p,{kind:'prepare',round,delay:start-Date.now(),duration:end-start,id:p.id,seed:r.seed,
    rival:this.slime?players[i^1].name:null,names:players.map(a=>a.name)})
  })
  r.timer=setInterval(()=>this.tick(r),350)
 }
 tick(r){
  if(r.closed||Date.now()<r.start)return
  const now=Date.now(),players=r.players
  for(const p of players)if(!p.done&&now-Math.max(r.start,p.last)>15000){p.left=p.failed=p.done=true;try{p.socket.close(1000)}catch{}}
  const final=now>=r.end+500||players.every(p=>p.done)||players.filter(p=>!p.left).length<2
  const ordered=[...players].sort((a,b)=>Number(!!a.left)-Number(!!b.left)||Number(a.failed)-Number(b.failed)||
    (this.slime?((a.failed?b.time-a.time:0)||b.kills-a.kills||b.hp-a.hp):(b.saved-a.saved||b.kills-a.kills))||a.id-b.id)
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
  for(const p of ordered){
   p.room=null
   if(!p.left&&!next.slice(0,count).includes(p)){
    send(p,{kind:'result',round:r.round,rows,eliminated:count>0})
    try{p.socket.close(1000)}catch{}
   }
  }
  if(count>=2)this.begin(next.slice(0,count),r.round+1)
 }
}
export async function connectLive(request,env,binding,worlds,gameUser){
 const url=new URL(request.url),world=url.searchParams.get('world')
 if(!worlds.includes(world)||request.headers.get('Origin')!==url.origin||request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return new Response('Live matches require a same-site socket',{status:403})
 const account=await gameUser(request,env)
 const headers=new Headers({Upgrade:'websocket'})
 if(account?.username)headers.set('X-Live-Name',encodeURIComponent(account.username))
 return binding.get(binding.idFromName('live:'+world)).fetch(new Request(request.url,{headers}))
}
