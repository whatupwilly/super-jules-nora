import {test} from 'node:test'
import assert from 'node:assert/strict'
import {session} from '../server/session.js'

function fixture(){
  let saved,reads=0
  const socket=()=>{
    const sent=[],closed=[],published=[]
    const s=session({
      send:m=>sent.push(JSON.parse(m)),close:code=>closed.push(code),
      authenticate:key=>key==='one'?'jules':key==='two'?'nora':null,
      read:()=>{reads++;return saved},
      write:(version,next)=>{
        if((saved?.version||0)!==version)return false
        saved=next;return true
      },
      subscribe:()=>()=>{},publish:m=>published.push(m)
    })
    return {sent,closed,published,close:s.end,send:m=>s.message(JSON.stringify(m))}
  }
  return {socket,get world(){return saved},get reads(){return reads}}
}
test('An uninvited session gets neither state nor presence',async()=>{
  const server=fixture(),guest=server.socket()
  await guest.send({token:'guess',id:'nora',ping:true,sync:true})
  assert.equal(server.reads,0)
  assert.deepEqual(guest.sent,[])
  assert.deepEqual(guest.published,[])
  assert.deepEqual(guest.closed,[4001])
  guest.close()
})
test('Authentication binds identity and an action cannot take the other player’s belongings',async()=>{
  const server=fixture(),client=server.socket()
  await client.send({token:'one',id:'nora'})
  assert.equal(client.sent[0].welcome,'jules')
  await client.send({op:'a'.repeat(32),id:'nora',action:{type:'sell',item:3}})
  assert.equal(client.sent.at(-1).ok,false)
  assert.equal(server.world,undefined)
  await client.send({move:{x:360,y:320,at:'home',text:'free text'},who:'nora'})
  assert.deepEqual(client.published,[{who:'jules',move:{x:360,y:320,at:'home'}}])
  client.close()
})
test('The losing transaction retries independent edits and reconnecting never duplicates an acknowledged sale',async()=>{
  const server=fixture(),a=server.socket(),b=server.socket()
  await Promise.all([a.send({token:'one'}),b.send({token:'two'})])
  const first={op:'b'.repeat(32),action:{type:'sell',item:1}}
  await Promise.all([a.send(first),b.send({op:'c'.repeat(32),action:{type:'plant',index:3,kind:'rose'}})])
  assert.equal(server.world.version,2)
  assert.equal(server.world.coins,3)
  assert.equal(server.world.plots[3].kind,'rose')
  a.close()
  const again=server.socket()
  await again.send({token:'one'})
  await again.send(first)
  assert.equal(again.sent.at(-1).ok,true)
  assert.equal(server.world.version,2)
  again.close();b.close()
})
