import {test} from 'node:test'
import assert from 'node:assert/strict'
import {LiveLobby} from '../live.mjs'

function entry(id){
 const packets=[]
 return {id,name:'Guest '+id,packets,socket:{send:m=>packets.push(JSON.parse(m)),close(){}}}
}
test('seven rescue players, saved then kills, withdrawals last',()=>{
 const l=new LiveLobby(),p=Array.from({length:7},(_,i)=>entry(i))
 l.waiting=[...p]; l.line()
 assert.equal(l.waiting.length,0)
 const r=p[0].room
 r.start=0
 p.forEach((v,i)=>Object.assign(v,{ready:true,done:true,kills:i,saved:20}))
 p[1].saved=30;p[2].left=true
 l.tick(r)
 assert.deepEqual(p[0].packets.at(-1).rows.map(x=>x.id),[1,6,5,4,3,0,2])
})
test('paired forge rounds advance six to four to two, with no machine seat',()=>{
 const l=new LiveLobby(),p=Array.from({length:6},(_,i)=>entry(i))
 l.slime=true
 l.begin(p,1)
 for(const n of [6,4,2]){
  const r=p[5].room
  assert.equal(r.players.length,n)
  assert.equal(r.end-r.start,120000)
  assert.equal(p[5].packets.at(-1).rival,'Guest 4')
  r.start=0
  r.players.forEach(v=>Object.assign(v,{ready:true,done:true,kills:v.id}))
  l.tick(r)
  assert.equal(r.closed,true)
 }
 assert.equal(p[5].packets.at(-1).rows[0].id,5)
})

