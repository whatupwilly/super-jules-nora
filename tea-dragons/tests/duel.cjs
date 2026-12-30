// node tea-dragons/tests/duel.cjs
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
global.window=global;
for(const name of ['data.js','duel.js']){
  vm.runInThisContext(fs.readFileSync(path.join(__dirname,'..',name),'utf8'),{filename:name});
}
const route=[0,1,16,3,6,7,14,11,9,13,15,18,8,10,19,2,5,17,4,12,20];
const ids=teas.flatMap((tea,i)=>tea.powers.map((_,j)=>i+'-'+j));
const visual=['strike','shield','heal','stun','drain','burst'];
const read=(d,id)=>d.moves().find(m=>m.id===id);

function checkMove(m){
  assert.ok(m.name);
  assert.ok(m.detail);
  assert.ok(visual.includes(m.effect));
  assert.match(m.color,/^#[0-9a-f]{6}$/i);
}
function step(d,id){
  const m=read(d,id);
  assert.ok(m,'Missing '+id);
  assert.equal(m.disabled,false);
  const intent=d.intent();
  checkMove(intent);
  const events=d.turn(id);
  assert.ok(events.length===1||events.length===2);
  assert.equal(events[0].side,id==='ally'?'ally':'hero');
  assert.equal(events[0].effect,m.effect);
  if(events.length===2){
    assert.equal(events[1].side,'foe');
    assert.equal(events[1].effect,intent.effect);
    assert.ok(events[0].foeHP>0);
  }else{
    assert.ok(d.result==='win'||m.effect==='stun');
  }
  for(const ev of events){
    assert.ok(ev.text);
    assert.ok(Number.isInteger(ev.heroHP)&&ev.heroHP>=0&&ev.heroHP<=d.heroMax);
    assert.ok(Number.isInteger(ev.foeHP)&&ev.foeHP>=0&&ev.foeHP<=d.foeMax);
  }
  assert.equal(events.at(-1).heroHP,d.heroHP);
  assert.equal(events.at(-1).foeHP,d.foeHP);
  assert.equal(d.result,d.foeHP===0?'win':d.heroHP===0?'loss':null);
  return events;
}

// Every card must match the name in the tea book and work in the field.
assert.equal(ids.length,53);
assert.equal(new Set(route).size,21);
for(const id of ids){
  const [i,j]=id.split('-');
  const m=Duel.power(id);
  checkMove(m);
  assert.equal(m.name,teas[i].powers[j]);
  const d=Duel.create(20,-1,[id]);
  const before=d.foeHP;
  step(d,id);
  assert.ok(d.foeHP<before);
}
for(const i of route){
  const m=Duel.assist(i);
  checkMove(m);
  const d=Duel.create((i+1)%teas.length,i,[]);
  assert.equal(read(d,'ally').name,m.name);
  step(d,'ally');
}
assert.equal(Duel.assist(-1),null);
assert.equal(Duel.power('99-0'),null);

{
  // Ignore unknown, locked or repeated cards. A rejected move cannot advance time.
  const d=Duel.create(20,0,['1-0','0-1','1-0','-1-2']);
  assert.deepEqual(d.moves().map(m=>m.id),['attack','guard','ally','1-0','0-1']);
  assert.deepEqual(d.turn('20-0'),[]);
  assert.deepEqual(d.turn(''),[]);
  assert.equal(d.heroHP,d.heroMax);
  assert.equal(d.foeHP,d.foeMax);
  step(d,'ally');
  assert.equal(read(d,'ally').disabled,'Wait 2 turns');
  assert.deepEqual(d.turn('ally'),[]);
  const before=d.heroHP;
  assert.equal(d.intent().effect,'burst');
  step(d,'guard');
  assert.equal(d.heroHP,before);
  assert.equal(read(d,'ally').disabled,'Wait 1 turn');
  assert.deepEqual(d.turn('guard'),[]);
  assert.equal(step(d,'1-0').length,1);
  assert.equal(d.heroHP,before);
  assert.equal(read(d,'0-1').disabled,'Wait 1 turn');
  assert.deepEqual(d.turn('0-1'),[]);
  assert.equal(read(d,'ally').disabled,false);
  assert.equal(read(d,'guard').disabled,false);
  step(d,'attack');
  assert.equal(read(d,'1-0').disabled,false);
}
{
  const d=Duel.create(4,-1,['11-1','9-0']);
  const armored=Duel.create(4);
  assert.equal(d.intent().effect,'shield');
  step(d,'11-1');
  step(armored,'attack');
  assert.equal(armored.foeMax-armored.foeHP,3);
  assert.equal(d.foeMax-d.foeHP,11);
  step(d,'guard');
  const [healing,reply]=step(d,'9-0');
  assert.equal(healing.heroHP,d.heroMax);
  assert.ok(reply.heroHP<healing.heroHP);
}
{
  const d=Duel.create(20,-1,['18-1','20-2']);
  step(d,'attack');
  step(d,'attack');
  assert.ok(d.heroHP<d.heroMax/2);
  const prior=d.foeHP;
  assert.equal(step(d,'20-2')[0].foeHP,prior-21);
}
{
  // Hitting half health must never change damage already shown to the player.
  const d=Duel.create(6,-1,['0-1','0-0']);
  step(d,'0-1');
  assert.equal(d.intent().boosted,false);
  assert.equal(d.intent().detail,'Hit 7');
  const before=d.heroHP;
  step(d,'attack');
  assert.equal(d.foeHP*2,d.foeMax);
  assert.equal(d.heroHP,before-7);
  assert.equal(d.intent().boosted,true);
  assert.equal(d.intent().detail,'Hit 8');
  step(d,'attack');
  assert.equal(d.heroHP,before-15);
  assert.equal(d.intent().detail,'Hit 16');
  step(d,'0-0');
  assert.equal(d.heroHP,before-15,'Tiny Wings should block a powered-up hit');
}

function play(foe,ally,powers,attackOnly=false){
  const d=Duel.create(foe,ally,powers);
  const log=[];
  while(!d.result){
    const available=d.moves().filter(m=>!m.disabled).map(m=>m.id);
    // When solo and low on health, use Yarrow to stop a reply.
    const stun=ally===-1&&d.heroHP<=d.heroMax/2&&'1-0';
    const move=attackOnly||d.foeHP<=7?'attack':d.intent().effect==='burst'?'guard':
      ['ally',stun,'0-1','attack'].find(id=>available.includes(id));
    log.push(step(d,move));
    assert.ok(log.length<=15,'Duel did not finish for '+teas[foe].name);
  }
  assert.deepEqual(d.turn('attack'),[]);
  return {result:d.result,rounds:log.length,log};
}

const known=[];
let shortest=Infinity,longest=0;
for(const foe of route){
  // Start with no collection, then enlist Raspberry and use Bouncing Berries.
  // Check that neither a shop unlock nor a teammate is required to finish.
  for(const ally of known.length?[0,-1]:[-1]){
    const outcome=play(foe,ally,known);
    assert.equal(outcome.result,'win','No winning path for '+teas[foe].name);
    assert.deepEqual(outcome,play(foe,ally,known));
    if(ally===0||!known.length){
      shortest=Math.min(shortest,outcome.rounds);
      longest=Math.max(longest,outcome.rounds);
    }
  }
  known.push(...teas[foe].powers.map((_,i)=>foe+'-'+i));
}
for(const i of route.slice(0,3))assert.equal(play(i,-1,[],true).result,'win');
for(const i of route.slice(3))assert.equal(play(i,-1,[],true).result,'loss');
assert.equal(play(20,-1,['0-1']).result,'loss');
assert.equal(play(20,-1,['0-1','1-0']).result,'win');
assert.ok(play(1,0,[]).rounds<play(1,-1,[]).rounds);
// Any favorite ally remains useful, even in Rosekeep.
for(const foe of route)for(const ally of route){
  if(ally!==foe)assert.equal(play(foe,ally,['0-1']).result,'win');
}
console.log('Passed all 21 foes with and without a helper, all 53 powers and 21 assists.');
console.log('Campaign range with Raspberry as first recruit: '+shortest+' to '+longest+' turns.');
