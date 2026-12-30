// node tea-dragons/tests/arena.cjs
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
global.window=global;
for(const file of ['data.js','duel.js','world.js','arena-engine.js']){
  vm.runInThisContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),{filename:file});
}
const route=[0,1,16,3,6,7,14,11,9,13,15,18,8,10,19,2,5,17,4,12,20];
const keys=teas.flatMap((t,i)=>t.powers.map((_,j)=>i+'-'+j));
const create=(foe=0,options={})=>ArenaEngine.create({dragon:5,foe,power:'5-2',...options});
const find=(b,kind)=>b.effects.find(f=>f.kind===kind);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const near=(actual,expected,tolerance=.001)=>
  assert.ok(Math.abs(actual-expected)<tolerance,actual+' differs from '+expected);

// Every description, including the numbers, should agree with a real cast.
function checkCast(b,slot,book){
  const spell=b[slot];
  assert.equal(spell.name,book.name);
  assert.equal(spell.effect,book.effect);
  assert.equal(spell.color,book.color);
  assert.ok(spell.detail.includes(String(spell.damage)));
  b.hero.hp=50;
  b.update(.05,{[slot]:true});
  assert.ok(b.events.includes(slot));
  if(slot==='assist')assert.ok(find(b,'cast'));
  if(spell.effect==='drain')assert.equal(b.hero.hp,50);
  if(spell.effect==='heal')assert.equal(b.hero.hp,50+spell.restore);
  b.update(.8,{[slot]:true});
  assert.ok(!b.events.includes(slot),'Casts respect cooldowns');
  assert.equal(b.hero.hp,50+spell.restore);
  assert.equal(b.enemy.hp,b.enemy.maxHp-spell.damage*(spell.effect==='burst'?3:1));
  assert.equal(b.enemy.stun>0,spell.effect==='stun');
  assert.equal(b.hero.shield>0,spell.effect==='shield');
  assert.ok(b.cooldowns[slot]>0&&b.cooldowns[slot]<spell.cooldown);
}
assert.equal(keys.length,53);
for(const key of keys)checkCast(create(0,{power:key}),'magic',Duel.power(key));
for(const ally of route)checkCast(create(0,{ally}),'assist',Duel.assist(ally));
assert.equal(ArenaEngine.assist(-1),null);
assert.equal(ArenaEngine.power('99-1'),null);
{
  const b=create(0,{power:'99-1'});
  b.update(.1,{magic:true,assist:true});
  assert.deepEqual(b.events,[]);
  assert.equal(b.shots.length,0);
}

// Movement is player-directed. A diagonal has the same speed as a straight run.
{
  const b=create(),still=create(),origin={...b.hero};
  b.update(.5,{x:1,z:1,jump:true});
  near(distance(b.hero,origin),3.3);
  near(b.hero.y,2.8);
  assert.ok(b.hero.x>origin.x&&b.hero.z>origin.z);
  b.update(.05,{jump:true,fire:true});
  assert.ok(b.hero.y<2.8,'No double jump');
  assert.ok(b.shots[0].y>3&&b.shots[0].vy<0,'Aim down from a leap');
  still.update(.05,{fire:true});
  assert.equal(b.shots[0].damage,still.shots[0].damage*2);
  assert.equal(still.hero.x,origin.x);
  assert.equal(still.hero.z,origin.z);
  b.update(.6);
  near(b.hero.y,0);
  assert.equal(b.charged,false);
  assert.equal(b.cooldowns.jump,0);
  const rim=create();
  rim.update(1.9,{x:origin.x,z:origin.z});
  assert.ok(Math.hypot(rim.hero.x,rim.hero.z)<rim.radius);
  assert.equal(rim.charged,false,'Pushing into a wall cannot maintain a charge');
  rim.update(.26,{dash:true});
  assert.ok(rim.charged,'A dash with no stick input sidesteps');
}

// The first blast locks on, then gives enough time to run out. It reaches
// airborne dragons, while a well-timed dash passes through the explosion.
{
  const run=create(),jump=create(),dash=create(),shield=create(0,{power:'0-0'});
  run.update(1);
  const mark=find(run,'warning'), x=mark.x;
  assert.equal(x,run.hero.x);
  run.update(.7,{x:1});
  assert.equal(mark.x,x);
  run.update(.55);
  assert.ok(find(run,'blast'));
  assert.equal(run.hero.hp,run.hero.maxHp);
  jump.update(1.65);
  jump.update(.6,{jump:true});
  assert.ok(jump.hero.y>2&&jump.hero.hp<jump.hero.maxHp);
  dash.update(2.05,{magic:true});
  const before=dash.cooldowns.magic;
  dash.update(.12,{dash:true});
  assert.ok(dash.events.includes('dodge'));
  assert.equal(dash.hero.hp,dash.hero.maxHp);
  assert.ok(dash.cooldowns.magic<before-2);
  assert.ok(dash.cooldowns.dash<dash.duration.dash-.8);
  shield.update(1);
  shield.update(1.25,{magic:true});
  assert.equal(shield.hero.hp,shield.hero.maxHp);
  const stun=create(0,{power:'1-0'});
  stun.update(1);
  assert.ok(find(stun,'warning'));
  stun.update(.7,{magic:true});
  assert.ok(stun.enemy.stun>0&&!find(stun,'warning'));
  stun.update(1);
  assert.equal(stun.hero.hp,stun.hero.maxHp);
}
// Leap over a volley, a body charge and a wave. In each case the same position
// on the ground takes damage. Compare one long frame with many small ones.
for(const [foe,kind,jumpAt] of [[1,'aim',2.3],[6,'lane',1.85],[13,'pulse',2.4]]){
  const air=create(foe),ground=create(foe);
  air.update(1);
  assert.ok(find(air,kind)&&air.hint);
  air.update(jumpAt-1);
  if(kind==='pulse')assert.equal(air.hint,'Jump the wave!');
  air.update(.75,{jump:true});
  assert.ok(air.events.includes('dodge'),kind);
  assert.equal(air.hero.hp,air.hero.maxHp);
  for(let i=0;i<180;i++)ground.update(1/60);
  assert.ok(ground.hero.hp<ground.hero.maxHp,kind);
}

// Try the whole route with eight keyboard directions, changing direction only
// five times a second. Circle, jump when prompted and dash out of late blasts.
function play(foe,level,move){
  const b=create(foe,{level,ally:level>1?0:-1});
  const h=b.hero;
  while(!b.result&&b.time<45){
    const input={fire:true,magic:true,assist:true};
    if(move){
      const pull=7-Math.hypot(h.x,h.z);
      const angle=Math.atan2(-h.x+h.z*pull,h.z+h.x*pull);
      const direction=Math.round(angle*4/Math.PI)*Math.PI/4;
      const arrows=new Set();
      if(Math.cos(direction)>.5)arrows.add('ArrowRight');
      if(Math.cos(direction)<-.5)arrows.add('ArrowLeft');
      if(Math.sin(direction)>.5)arrows.add('ArrowDown');
      if(Math.sin(direction)<-.5)arrows.add('ArrowUp');
      Object.assign(input,readWalk(arrows,{x:0,z:0}));
      input.jump=b.hint==='Jump the wave!';
      input.dash=b.effects.some(f=>f.kind==='warning'&&f.life-f.age<.33&&distance(h,f)<4);
    }
    b.update(.2,input);
    for(const p of [b.hero,b.enemy]){
      assert.ok(Math.hypot(p.x,p.z)<=b.radius);
      assert.ok(p.y>=0&&p.y<3);
      assert.ok(Number.isInteger(p.hp)&&p.hp>=0&&p.hp<=p.maxHp);
    }
  }
  assert.equal(b.result,move?'win':'loss',teas[foe].name+' level '+level);
  assert.ok(b.events.includes(b.result));
  const {time}=b;
  b.update(1,{x:1,jump:true,fire:true});
  assert.equal(b.time,time);
  assert.deepEqual(b.events,[]);
  return time;
}
let previousHP=0,previousWarning=Infinity;
const times=[];
for(const [i,foe] of [...route,20].entries()){
  const level=i+1;
  const b=create(0,{level});
  b.update(1);
  const warning=find(b,'warning');
  assert.ok(b.enemy.maxHp>previousHP&&warning.life<previousWarning);
  previousHP=b.enemy.maxHp;previousWarning=warning.life;
  play(foe,level,false);
  times.push(play(foe,level,true));
}
console.log('Passed arena movement, four attack patterns, 53 spells, 21 helpers and levels 1–22.');
console.log('Winning battles took '+Math.min(...times).toFixed(1)+' to '+Math.max(...times).toFixed(1)+' seconds.');
