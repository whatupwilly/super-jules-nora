// Friendship duels use the same dragon indices and "dragon-power" keys as the tea book.
// A round resolves immediately. Each event carries the two HP values to show after it.
(function () {
  'use strict';
  const heroMax=36;
  const hit = damage => ({effect:'strike',damage});
  const burst = damage => ({effect:'burst',damage});
  const shield = (damage, block=Infinity) => ({effect:'shield',damage,block});
  const heal = (restore, damage=0) => ({effect:'heal',restore,damage});
  const drain = (damage, restore) => ({effect:'drain',damage,restore});
  const stun = damage => ({effect:'stun',damage});
  const pierce = damage => ({effect:'strike',damage,pierce:true});
  const rally = (damage,bonus) => ({effect:'burst',damage,bonus});

  // Attacks offered by each tea, then a separate move for a teammate of this species.
  // The ordering here follows data.js, independent of the order of encounters.
  const skills = [
    [[shield(7),burst(13),shield(9,4)],'Berry Volley',burst(14)],
    [[stun(7)],'Song of Friends',heal(6,8)],
    [[drain(9,6)],'Dream Spiral',stun(9)],
    [[pierce(10),shield(8),stun(6)],'Honeycomb',shield(9)],
    [[burst(16)],'Ruby Shower',pierce(15)],
    [[shield(7),heal(11,4),burst(15)],'Moonbeam',drain(12,6)],
    [[stun(6),heal(7,7),hit(13)],'Garden Dash',hit(15)],
    [[shield(7),hit(12),shield(9,7)],'Puff Parade',shield(12,6)],
    [[stun(8),shield(11,6),pierce(12)],'Snowball Swirl',burst(16)],
    [[heal(14,2)],'Petal Parade',heal(10,7)],
    [[pierce(12),heal(11,6),rally(10,7)],'Woolly Roll',rally(11,8)],
    [[hit(13),pierce(11),heal(9,6)],'Cup Cascade',pierce(13)],
    [[stun(9),heal(14,4),burst(16)],'Clock Chime',shield(11)],
    [[heal(11,4),hit(14),drain(9,5)],'Fruit Feast',heal(10,8)],
    [[hit(13),shield(6),stun(7)],'Mint Bubbles',stun(8)],
    [[shield(10,8)],'Cozy Glow',shield(10,10)],
    [[stun(6),heal(10,3),shield(9,5)],'Drowsy Drift',shield(8)],
    [[pierce(13),shield(8),rally(10,7)],'Mirror Dance',pierce(16)],
    [[shield(10,6),burst(15),stun(7)],'Playful Pounce',rally(11,7)],
    [[pierce(12),burst(15),heal(10,6)],'Treasure Trail',drain(11,6)],
    [[heal(14,5),shield(10),rally(13,8)],'Rose Festival',burst(19)]
  ];

  // Every opponent announces its exact move. Bursts are always separated by
  // a lighter turn, so Guard is ready for the next big hit if timed well.
  const foes = [];
  function foe(id, hp, ...pattern) {
    foes[id] = {hp, pattern:pattern.map(([name,skill])=>({name,color:teas[id].color,...skill}))};
  }
  // Bloom Meadow
  foe(0,31,['Berry Hop',hit(4)],['Tiny Twirl',hit(5)],['Berry Bounce',burst(12)],['Wing Tickles',hit(4)]);
  foe(1,33,['Birdsong',hit(4)],['Forest Chorus',burst(13)],['Humming Tune',heal(3)],['High Note',hit(5)]);
  foe(16,35,['Dream Sip',drain(4,2)],['Pillow Toss',hit(4)],['Bubble Pop',burst(14)],['Quick Nap',heal(4)]);
  // Honeywood
  foe(3,39,['Bee Parade',hit(6)],['Hive Dive',burst(14)],['Petal Wall',shield(4,2)],['Lemon Zest',hit(6)]);
  foe(6,40,['Grass Dash',burst(13)],['Vine Swing',hit(7)],['Spade Spin',hit(6)],['Root Rush',burst(14)],['Leaf Flick',hit(5)]);
  foe(7,41,['Puff Toss',hit(7)],['Seed Swirl',drain(5,2)],['Gust of Wind',burst(15)],['Soft Landing',shield(4,3)]);
  // Misty Falls
  foe(14,44,['Mint Bubble',shield(3,2)],['Foam Rush',burst(14)],['Sprig Snap',hit(6)],['Cool Sip',drain(5,2)]);
  foe(11,45,['Spoon Toss',hit(6)],['Cup Tower',burst(15)],['Saucer Spin',hit(8)],['Tray Shield',shield(4,4)]);
  foe(9,46,['Petal Flurry',hit(7)],['Fresh Bloom',heal(6)],['Flower Storm',burst(15)],['Dew Drops',hit(7)]);
  // Sunberry Coast
  foe(13,49,['Fruit Toss',hit(8)],['Mango Wave',burst(16)],['Juice Splash',drain(7,3)],['Snack Break',heal(4)]);
  foe(15,50,['Cozy Tent',shield(4,4)],['Ginger Snap',hit(8)],['Warm Wave',burst(16)],['Spice Swirl',drain(6,3)]);
  foe(18,51,['Rolling Ball',burst(15)],['Play Tag',hit(6)],['High Jump',burst(16)],['Paw Tap',hit(7)]);
  // Snowbell Ridge
  foe(8,53,['Icicle Tap',hit(7)],['Blizzard',burst(17)],['Snow Fort',shield(5,3)],['Skate Spin',hit(7)]);
  foe(10,55,['Wool Coat',shield(4,4)],['Fluffball',burst(18)],['Boot Bounce',hit(7)],['Winter Nap',heal(5)]);
  foe(19,56,['Trail Dash',hit(7)],['Buried Gems',burst(17)],['Berry Hunt',drain(6,3)],['Hill Rush',burst(18)],['Sniffle',hit(6)]);
  // Moonlit Grove
  foe(2,59,['Starry Yawn',hit(7)],['Dream Mist',drain(6,4)],['Midnight',burst(19)],['Moon Rest',heal(5)]);
  foe(5,60,['Cloud Hop',hit(8)],['Star Shower',burst(17)],['Calm Skies',heal(6)],['Cloud Cover',shield(4,3)],['Comet Tail',burst(18)]);
  foe(17,62,['Leaf Dart',hit(8)],['Secret Sign',burst(19)],['Mirror Step',shield(5,3)],['Leaf Twirl',hit(7)],['Echo Trick',burst(17)]);
  // Rosekeep
  foe(4,63,['Gem Armor',shield(5,4)],['Ruby Rain',burst(19)],['Topaz Toss',hit(7)],['Prism Flash',burst(18)]);
  foe(12,65,['Tick Tock',hit(7)],['Time Warp',burst(20)],['Rewind',heal(6)],['Sun Dial',hit(7)],['Twelve Bells',burst(20)]);
  foe(20,69,['Rosebud Toss',hit(8)],['Petal Storm',burst(19)],['Memory Sip',drain(6,3)],['Thorn Wall',shield(4,3)],['Rose Parade',burst(21)]);

  function detail(skill) {
    const {damage,restore,block,effect,pierce,bonus}=skill;
    if(effect==='stun')return 'Hit '+damage+' • Stop foe';
    if(block)return (block===Infinity?'Block all':'Block '+block)+' • Hit '+damage;
    if(pierce)return 'Hit '+damage+' through shields';
    if(bonus)return 'Hit '+damage+' • '+(damage+bonus)+' at '+heroMax/2+' HP or less';
    if(restore)return (damage?'Hit '+damage+' • ':'')+'Heal '+restore;
    return 'Hit '+damage;
  }
  const describe = skill => ({name:skill.name,detail:detail(skill),effect:skill.effect,color:skill.color,boosted:!!skill.boosted});
  const learned = new Map(), helpers=[];
  skills.forEach(([moves,assistName,assist],i)=>{
    const {color,powers}=teas[i];
    moves.forEach((move,j)=>learned.set(i+'-'+j,{...move,name:powers[j],color}));
    helpers.push({...assist,name:assistName,color});
  });

  function create(foeId,ally=-1,powers=[]) {
    const {hp:foeMax,pattern}=foes[foeId];
    let heroHP=heroMax, foeHP=foeMax, round=0, result=null;
    const cards=new Map([
      ['attack',{name:'Star Tap',color:'#ffbe40',...hit(7)}],
      ['guard',{name:'Guard',color:'#53ccbb',...shield(3)}]
    ]);
    if(helpers[ally])cards.set('ally',helpers[ally]);
    for(const id of powers)if(learned.has(id))cards.set(id,learned.get(id));
    const ready={guard:0,ally:0,magic:0};
    // Resting all tea moves together keeps a large book from allowing endless stuns.
    // The ally and guard use separate timers and can be used while tea recharges.
    const pool=id=>id==='guard'||id==='ally'?id:'magic';
    const wait=id=>id==='attack'?0:Math.max(0,ready[pool(id)]-round);
    // Check health before the player acts so the preview stays true for this turn.
    function next(){
      const move=pattern[round%pattern.length];
      if(!move.damage||foeHP*2>foeMax)return move;
      return {...move,damage:move.damage+2,boosted:true};
    }
    function moves(){
      return Array.from(cards,([id,skill])=>{
        const n=wait(id);
        const disabled=result?'Duel over':n?'Wait '+n+(n===1?' turn':' turns'):false;
        return {id,...describe(skill),disabled};
      });
    }
    function turn(id){
      const skill=cards.get(id);
      if(result||!skill||wait(id))return [];
      const enemy=next(), events=[];
      function event(side,move,text){
        events.push({side,effect:move.effect,color:move.color,text,heroHP,foeHP});
      }
      if(id!=='attack')ready[pool(id)]=round+(id==='ally'?3:2);
      round++;
      const bonus=heroHP<=heroMax/2 ? skill.bonus||0 : 0;
      const skip=skill.effect==='stun';
      const blocked=skill.pierce||skip?0:enemy.block||0;
      const damage=Math.min(foeHP,Math.max(0,skill.damage+bonus-blocked));
      const restored=Math.min(heroMax-heroHP,skill.restore||0);
      foeHP-=damage;
      heroHP+=restored;
      const text=[skill.name];
      if(damage)text.push('Hit '+damage);
      if(restored)text.push('Healed '+restored);
      if(skip&&foeHP)text.push('Foe skips a turn!');
      if(!damage&&!restored)text.push('Blocked!');
      event(id==='ally'?'ally':'hero',skill,text.join(' · '));
      if(foeHP===0)result='win';
      else if(!skip){
        const taken=Math.min(heroHP,Math.max(0,enemy.damage-(skill.block||0)));
        const healed=Math.min(foeMax-foeHP,enemy.restore||0);
        heroHP-=taken;
        foeHP+=healed;
        const response=[enemy.name];
        if(taken)response.push('Hit '+taken);
        else if(enemy.damage)response.push('You blocked it!');
        if(healed)response.push('Healed '+healed);
        event('foe',enemy,response.join(' · '));
        if(heroHP===0)result='loss';
      }
      return events;
    }
    return {
      heroMax,foeMax,get heroHP(){return heroHP},get foeHP(){return foeHP},get result(){return result},
      intent:()=>describe(next()),moves,turn
    };
  }

  window.Duel={
    create,
    power:id=>learned.has(id)?describe(learned.get(id)):null,
    assist:i=>helpers[i]?describe(helpers[i]):null
  };
})();
