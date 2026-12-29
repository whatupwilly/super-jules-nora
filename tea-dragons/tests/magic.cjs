// Run with node tea-dragons/tests/magic.cjs. Use the game's real models and
// Three.js scene graph, but step the clock and character positions by hand.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
global.window = global;
global.THREE = require('../../moon-song/vendor/three.min.js');
for (const filename of ['characters.js','data.js','magic.js']) {
  vm.runInThisContext(fs.readFileSync(path.join(__dirname,'..',filename),'utf8'),{filename});
}

const T = THREE, scene = new T.Scene(), player = new T.Group(), home = new T.Group();
const sun = new T.DirectionalLight(0xfff2d6,1.35);
const hemi = new T.HemisphereLight(0xfff6eb,0xffd0d8,1.2);
const homeMesh = new T.Mesh(new T.BoxGeometry(),new T.MeshLambertMaterial());
const originalMaterial=homeMesh.material;
home.add(homeMesh);
scene.add(player,home,sun,hemi);
const palette = () => [sun.color.getHex(),sun.intensity,hemi.color.getHex(),hemi.intensity];
const initialColors = palette();

let reward, garden, prompt, selection, query, velocity, height;
const ctx = {
  scene, sun, hemi, player, town:{home,blocked:()=>false},
  history:[], clock:0, mods:{}, dragonIndex:0, isDragon:false, steering:false,
  memories:['The day a tiny dragon came to tea.'],
  hint(text,button) { prompt={text,button}; },
  say(text) { assert.ok(text); },
  reward(text) { assert.ok(text); reward++; },
  grow() { garden++; },
  memory(text) { this.memories.unshift(text); },
  choose(title,opts,cb) {
    assert.ok(title && opts.length && opts.length<=3);
    query=title;
    cb(selection++ % opts.length);
  },
  burst(x,y,z,c) { assert.ok([x,y,z,c].every(Number.isFinite)); },
  jump(multiplier=1) { velocity=7*multiplier*this.mods.jump; this.mods.grounded=false; },
  move(x,z) { player.position.set(x,0,z); velocity=height=0; this.mods.grounded=true; }
};
const magic = createMagic(ctx);
function advance(frames=1) {
  for(let j=0;j<frames;++j) {
    const dt=.05;
    if(!ctx.mods.freeze) ctx.clock+=dt;
    const pos=player.position;
    height=Math.max(0,height+(velocity-=19*dt)*dt);
    if(!height)velocity=0;
    ctx.mods.grounded=!height;
    pos.y=height+ctx.mods.float;
    ctx.history.push({x:pos.x,z:pos.z});
    if(ctx.history.length>120)ctx.history.shift();
    magic.update(dt);
    scene.updateMatrixWorld(true);
    scene.traverse(o => assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
  }
}
function walk(x,z) { ctx.move(x,z); advance(2); }
function act(n=1,frames=3) { for(let i=0;i<n;i++){magic.action();advance(frames);} }
function steer() { ctx.steering=true; advance(); ctx.steering=false; }
const gates=[[1.6,4],[-1.4,3.8],[-4.5,5],[-3.8,8.2],[0,10],[3,9],[5,6]];
function play(name) {
  switch (name) {
    case 'Dream Door': walk(0,4); break;
    case 'Visit a Memory':
      walk(0,4);walk(-2,6);walk(1,8);walk(3,6);return;
    case 'Flower Maze':
      walk(0,7);walk(3,7);walk(3,4.15);walk(-2.5,4.15);walk(-2.5,2.63);return;
    case 'Bee Guides':
      walk(2,4.1);walk(5,5);walk(3,7.6);walk(3.5,10);walk(6,10);return;
    case 'Path Home':
      walk(-2,4);walk(-5,3.7);walk(-6,1);walk(-7,-1);walk(-7,-2.8);return;
    case 'Footprints':
      walk(-2,8.6);walk(1,10);walk(4,8);walk(3.2,5);walk(5.5,3.6);return;
    case 'Scent Trail':
      walk(3,5);walk(4.5,7.5);walk(2.5,10);walk(-2,10);walk(-5,8.5);return;
    case 'Dig for Treasure': act();walk(6,10);act();return;
    case 'Favorite Food':
      act();walk(-3,4.1);act();walk(3.82,6.14);act();walk(.15,9.4);act();return;
    case 'See Through Walls':
      assert.equal(ctx.mods.phase,true);
      assert.notEqual(homeMesh.material,originalMaterial);
      walk(-7,-5.45);return;
    case 'Make Copies':case 'Calm':case 'Warm Hideaway':case 'Snowfall':
      act();return;
    case 'Cozy Nest':case 'Hammock':case 'Power Nap': {
      const awakeSpeed=name==='Power Nap'?1.65:1;
      assert.equal(ctx.mods.speed,0);
      steer();
      assert.equal(ctx.mods.speed,awakeSpeed);
      assert.equal(ctx.mods.hidden,false);
      walk(3,8);act();
      assert.equal(ctx.mods.speed,0);
      assert.equal(player.position.x,3);
      assert.equal(player.position.z,8);
      advance(70);
      assert.equal(ctx.mods.speed,awakeSpeed);
      return;
    }
    case 'Animal Talk':case 'Leaf Letters':
      walk(-3,6);act();walk(3,6);act();walk(0,9);act();return;
    case 'Bubble Shield': advance(110);return;
    case 'Soft Landing':
      for(let i=0;i<3;i++) {ctx.jump();advance(32);}return;
    case 'Wool Boots':case 'Obstacle Course':
      for(const [x,z] of gates){walk(x,z);ctx.jump();advance(8);}return;
    case 'Healing Petals': walk(3.2,5.1);act();return;
    case 'Tidy Snap':walk(1.6,4);act();return;
    case 'Move Things':act();walk(3,5);act();return;
    case 'Rewind': {
      for(let i=0;i<20;i++)walk(.1*i,6);
      act(1,4);
      assert.equal(ctx.mods.speed,0);
      const stoppedAt=player.position.clone();
      steer();advance(5);
      assert.equal(ctx.mods.speed,1);
      assert.deepEqual(player.position,stoppedAt);
      assert.equal(reward,0);
      walk(2,6);advance(40);walk(-1,4);act(1,45);
      assert.equal(player.position.x,2);return;
    }
    case 'Freeze Time': {
      assert.equal(ctx.mods.freeze,true);
      const t=ctx.clock;
      advance(8);assert.equal(ctx.clock,t);
      walk(4*Math.cos(.91*t),6+2.7*Math.sin(.91*t));return;
    }
    case 'Giant Vines':
      walk(1.4,6.7);act(4,6);
      assert.equal(player.position.x,1.4);
      assert.equal(player.position.z,6.7);
      assert.ok(ctx.mods.float>3);
      return;
    case 'Helping Tools':act(3,16);assert.equal(garden,1);return;
    case 'Ice Path':for(let i=0;i<27;i++)walk(-6+i*.49,4);return;
    case 'Learn a Trick':act(3);return;
    case 'Fruit Tree':act(5);return;
    case 'Snow Friend':act(3);return;
    case 'Star Drawing':for(const [x,z] of gates){walk(x,z);act();}return;
    case 'Magic Clock':case 'Call a Friend':assert.ok(query);return;
    case 'Picnic':case 'Share a Snack':case 'Petal Story':case 'Bubble Mail':act(1,52);return;
    case 'Sleepy Bubbles':act(3,32);return;
    case 'Memory Rose':act();assert.match(ctx.memories[0],/^Rose/);return;
    case 'Dragon Tag':
      for(let j=0;j<3;j++) {
        const dragon=scene.children.at(-1).children[j];
        walk(dragon.position.x,dragon.position.z);
      }
      return;
  }
  for(const [x,z] of gates)walk(x,z);
}

let casts=0;
for(const dragonRole of [false,true]) for(const [d,tea] of teas.entries()) {
  for(const [p,name] of tea.powers.entries()){
    reward=garden=selection=0;
    query=prompt=null;
    ctx.isDragon=dragonRole;
    ctx.dragonIndex=d;
    ctx.history.length=0;
    ctx.mods={speed:1,jump:1,scale:1,float:0,phase:false,freeze:false,grounded:true,hidden:false};
    ctx.move(0,6);
    player.clear();
    player.add(dragonRole?Critters.dragon(d):Critters.keeper(3));
    const before=scene.children.slice();
    magic.cast(d,p);
    advance();
    assert.ok(prompt?.text,name);
    play(name);
    advance(4);
    assert.equal(reward,1,name+' should pay once');
    magic.stop();
    magic.action();magic.update(.1);
    assert.deepEqual(scene.children,before);
    assert.equal(homeMesh.material,originalMaterial);
    assert.deepEqual(palette(),initialColors);
    casts++;
  }
}
assert.equal(casts,106);
console.log('All 53 tea powers passed as both the keeper and the dragon.');
