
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
