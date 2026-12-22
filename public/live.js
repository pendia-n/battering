// Same quick-play flow for the two rescue settings, the city and the forge.
window.joinLive = function joinLive({world,start,snapshot,stop,mirror,bot}){
 const slime=world==='forge',panel=document.createElement('div')
 panel.style.cssText='position:fixed;inset:0;display:grid;place-items:center;z-index:2147483646;background:#071e2af2;color:#fff;font:16px/1.45 system-ui;text-align:center;padding:16px;overflow:auto'
 document.body.append(panel)
 const card=document.createElement('div');panel.append(card)
 const hud=document.createElement('div')
 hud.style.cssText='position:fixed;z-index:9000;bottom:2px;left:50%;transform:translateX(-50%);background:#091824e0;color:#ccfff1;font:600 clamp(10px,1.3vw,14px)/1.4 system-ui;padding:4px 10px;border-radius:10px;pointer-events:none;white-space:nowrap;max-width:90vw;overflow:hidden'
 if(slime)hud.style.cssText+=';bottom:auto;left:12px;top:14%;transform:none'
 else hud.style.bottom='max(46px,8vh)'
 hud.hidden=true;document.body.append(hud)
 function show(title,note,links=true){
  panel.style.display='grid';hud.hidden=true
  const head=document.createElement('strong');head.style.cssText='display:block;color:#ffda8b;font-size:clamp(20px,4vw,36px)'
  head.textContent=title
  const body=document.createElement('p');body.textContent=note;body.style.cssText='white-space:pre-line;margin:12px auto;color:white;max-width:500px'
  card.replaceChildren(head,body)
  if(links){
   for(const [text,href] of [...(ended?[['Match again',slime?'/'+(only?'?humans=1&again=1':'?again=1'):location.href]]:[]),['Main menu','/'],...(bot?[['Play vs machine',bot]]:[])]){
    const link=document.createElement('a');link.textContent=text;link.href=href
    link.style.cssText='display:inline-block;background:#126357;color:white;border:1px solid #5ccdaf;padding:8px 14px;margin:6px;border-radius:9px'
    card.append(link)
   }
  }
 }
 show('Finding players…','Free live match · No tokens or solo ranking')
 const only=new URLSearchParams(location.search).get('humans')==='1'||document.getElementById('humans')?.checked
 const ws=new WebSocket('wss://'+location.host+'/api/live?world='+encodeURIComponent(world)+(only?'&humans=1':''))
 let id,round,begin,clock,playing=false,ended=false,until=0
 const cancel=()=>{clearInterval(begin);clearInterval(clock);playing=false;stop()}
 const score=row=>row.name+'  '+(row.left?'Left':(row.failed?'Out · ':'')+(slime?row.kills+' slimes · '+row.hp+' HP':row.saved+' safe · '+row.kills+' kills'))
 function submit(done=false){
  if(!playing||ws.readyState!==1)return
  ws.send(JSON.stringify({...snapshot(),done,round}))
  if(done){cancel();show('Run complete','Waiting for live results…')}
 }
 function fail(message){if(ended)return;ended=true;cancel();show('Match unavailable',message);ws.close()}
 ws.onclose=()=>fail('Connection lost. Return to the menu to queue again.')
 ws.onmessage=e=>{
  const data=JSON.parse(e.data)
  if(data.kind==='error')return fail(data.message)
  if(data.kind==='waiting')show('Finding players · '+data.count+'/'+data.cap,only?'Humans only · up to 30 seconds':'Quick Match · 2 seconds · CPU fallback\nFree live match · No tokens or solo ranking')
  if(data.kind==='prepare'){
   cancel();round=data.round;id=data.id
   const at=performance.now()+data.delay
   until=at+data.duration
   begin=setInterval(()=>{
    const left=Math.ceil((at-performance.now())/1000)
    if(left>0){show((round>1?'Advanced · ':'')+'Round '+round+' · '+left,data.names.join('  ·  ')+(data.rival?'\nOpposite you · '+data.rival:''),false);return}
    clearInterval(begin);panel.style.display='none';playing=true
    start(data);clock=setInterval(()=>submit(),250);submit()
   },80)
  }
  if(data.kind==='table'&&round===data.round){
   until=performance.now()+data.remaining
   const place=data.rows.findIndex(row=>row.id===id)+1
   if(!place)return
   if(!slime){
    const rank=document.getElementById('rank'),saved=document.getElementById('saved')
    if(rank)rank.textContent=String(place)
    if(saved)saved.textContent=String(data.rows[place-1].saved)
   }
   const label='#'+place+'/'+data.rows.length+' · '+score(data.rows[place-1])+'  |  '+(place===1?'Next ':'Leading ')+score(data.rows[place===1?1:0])
   if(playing){hud.hidden=false;hud.textContent=slime?'Place '+place+' / '+data.rows.length:label;mirror?.(data.peer)}
   else if(!begin||panel.querySelector('a'))show('Waiting for results · '+Math.ceil(data.remaining/1000)+'s',data.rows.map(score).join('\n'))
  }
  if(data.kind==='result'){
   ended=true;cancel()
   try{
    const mine=data.rows.find(item=>item.id===id)
    const key='best:'+world
    localStorage.setItem(key,String(Math.max(Number(localStorage.getItem(key))||0,slime?mine.kills:mine.saved)))
   }catch{}
   show(data.eliminated?'Eliminated · Round '+round:'Live results',data.rows.map((r,i)=>(i+1)+'. '+score(r)+(r.id===id?' (you)':'')).join('\n'))
  }
 }
 return {finish:()=>submit(true),time:()=>Math.max(0,(until-performance.now())/1000)}
}
