// Real-time 3D sparring. x/z are the arena floor and y measures height at the feet.
// Gameplay runs independently of Three.js so every attack can be replayed in tests.
window.ArenaEngine=(()=>{
  'use strict';
  const radius=10, edge=radius-.9, body=.55;
  const mint='#37e5be', coral='#ff5171', gold='#ffc447';
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
  const tick=(seconds,dt)=>seconds>dt+1e-9?seconds-dt:0;
  function inside(p){
    const scale=edge/Math.max(edge,Math.hypot(p.x,p.z));
    p.x*=scale;p.z*=scale;
    return p;
  }
  function face(p,target){
    const d=distance(target,p);
    if(d>.001){p.faceX=(target.x-p.x)/d;p.faceZ=(target.z-p.z)/d;}
  }

  // Use the tea book's names, colors and effect types. Seconds and damage values
  // belong to this arena, where a helper can cast alongside the player.
  function describe(skill,helper=false){
    if(!skill)return null;
    const {name,color,effect}=skill;
    const [damage,restore,extra]={
      strike:[22,0,'Fast bolt'],
      burst:[8,0,'Triple shot'],
      heal:[8,18,'Heal'],
      drain:[16,10,'Drain'],
      shield:[12,0,'Shield for 2s'],
      stun:[12,0,'Stop foe for 1s']
    }[effect];
    const scale=n=>helper?Math.round(n*1.25):n;
    const hit=effect==='burst'?'3 × '+scale(damage):scale(damage);
    const detail=extra+(restore?' '+scale(restore):'')+' · Hit '+hit;
    return {name,color,effect,detail,damage:scale(damage),restore:scale(restore),cooldown:helper?9:6};
  }
  const power=key=>describe(Duel.power(key));
  const assist=id=>describe(Duel.assist(id),true);

  // Each style favors one attack. Even the first friends show all four tells.
  const styles=[
    ['blast','fan','wave','charge','blast','wave'],
    ['fan','blast','charge','wave','fan','blast'],
    ['charge','wave','blast','fan','charge','blast'],
    ['wave','charge','fan','blast','wave','fan']
  ];
  const styleOf=[0,1,0,2,0,0,2,1,1,0,3,1,3,3,1,3,0,2,2,2,3];
  const hints={
    blast:'Run out of the pink circles!',
    charge:'Dodge the charge!',
    fan:'Jump or dodge the shots!',
    wave:'Watch for the gold wave!'
  };
  function fighter(id,x,z,maxHp){
    return {id,x,y:0,z,maxHp,hp:maxHp,faceX:0,faceZ:1,
      moving:false,hit:0,dashing:0,shield:0,stun:0};
  }
  function create({dragon,foe,ally=-1,power:key,level=1,region=0}){
    const rank=clamp(Math.floor(level),1,22)-1, pressure=rank/21;
    const hero=fighter(dragon,-3.9,3.6,100);
    const enemy=fighter(foe,3.9,-3.6,228+11*rank);
    face(hero,enemy);face(enemy,hero);
    const magic=power(key), helper=assist(ally);
    const duration={fire:.38,jump:1.1,dash:2.4,magic:magic?.cooldown||0,assist:helper?.cooldown||0};
    const cooldowns={fire:0,jump:0,dash:0,magic:0,assist:0};
    const b={dragon,foe,ally,region,level:rank+1,radius,hero,enemy,
      magic,assist:helper,duration,cooldowns,shots:[],effects:[],events:[],
      result:null,hint:'',time:0,charged:false,update};

    const pattern=styles[styleOf[foe]];
    const damage=20+Math.floor(rank/3);
    let next=0, rest=.85, wind=null, rush=null;
    let vertical=0, dashX=0, dashZ=0, immune=0, praise=0, charge=0;
    function effect(kind,p,r,life,color,side='enemy',move){
      const fx={kind,side,x:p.x,y:p.y||0,z:p.z,r,age:0,life,color,move};
      b.effects.push(fx);
      return fx;
    }
    function heal(amount){
      hero.hp=Math.min(hero.maxHp,hero.hp+amount);
      effect('heal',hero,1.25,.8,mint,'hero','heal');
    }
    function hitEnemy(shot){
      enemy.hp=Math.max(0,enemy.hp-shot.damage);
      enemy.hit=.16;
      b.events.push('hit');
      effect('spark',shot,.85,.32,shot.color,'hero',shot.move);
      if(shot.move==='drain')heal(shot.restore);
      if(shot.move==='stun'){
        // Drop only the pending attack. Fired shots and existing waves keep going.
        if(wind)for(const fx of wind.marks){
          const i=b.effects.indexOf(fx);
          if(i>=0)b.effects.splice(i,1);
        }
        wind=rush=null;
        enemy.stun=1;enemy.dashing=0;enemy.moving=false;
        rest=.35;
      }
      if(!enemy.hp)b.result='win';
    }
    function hitHero(attack,height){
      // A fan, one wave front or a set of overlapping circles can only hit once.
      if(attack.spent)return;
      attack.spent=true;
      if(immune)return;
      if(hero.dashing||hero.y>height){
        cooldowns.magic=Math.max(0,cooldowns.magic-2);
        cooldowns.dash=Math.max(0,cooldowns.dash-.8);
        praise=.65;
        b.events.push('dodge');
        effect('spark',hero,1,.4,gold,'hero');
      }else if(hero.shield){
        effect('spark',hero,1,.4,mint,'hero','shield');
      }else{
        hero.hp=Math.max(0,hero.hp-damage);
        hero.hit=.32;immune=.75;
        b.events.push('hurt');
        effect('spark',hero,1.15,.35,coral);
        if(!hero.hp)b.result='loss';
      }
    }

    function bolt(source,spell,angle=0){
      const shot={
        x:source.x,y:source.y+1,z:source.z,
        r:spell?.effect==='strike' ? .49 : spell||b.charged ? .34 : .24,
        side:'hero',color:spell?.color||mint,damage:spell?.damage||(b.charged?4:2),
        move:spell?.effect,restore:spell?.restore,speed:spell?.effect==='strike'?30:20,
        angle,age:0
      };
      aim(shot);
      b.shots.push(shot);
    }
    function aim(s){
      const dx=enemy.x-s.x,dz=enemy.z-s.z,dy=enemy.y+1-s.y;
      const speed=s.speed/Math.max(.001,Math.hypot(dx,dy,dz));
      const angle=s.angle*Math.max(0,1-s.age/.24);
      s.vx=(dx*Math.cos(angle)-dz*Math.sin(angle))*speed;
      s.vz=(dz*Math.cos(angle)+dx*Math.sin(angle))*speed;
      s.vy=dy*speed;
    }
    function cast(slot,spell){
      if(!spell||cooldowns[slot])return;
      b.events.push(slot);
      cooldowns[slot]=duration[slot];
      let source=hero;
      if(slot==='assist'){
        source=inside({x:hero.x+(hero.x>0?-1.9:1.9),z:hero.z-.7,y:.4});
        effect('cast',source,1,1.35,spell.color,'hero',spell.effect);
      }
      if(spell.effect==='shield')hero.shield=2;
      if(spell.effect==='heal')heal(spell.restore);
      bolt(source,spell);
      if(spell.effect==='burst'){
        bolt(source,spell,-.66);bolt(source,spell,.66);
      }
    }
    function walk(p,other,vx,vz,dt){
      const pos=inside({x:p.x+vx*dt,z:p.z+vz*dt});
      // Grounded dragons slide around each other. After a jump or dash lands
      // inside the other dragon, allow walking out without pushing either one.
      const gap=Math.min(1.75,distance(p,other)), d=distance(pos,other);
      if(!rush&&!hero.dashing&&hero.y<1.65&&d<gap){
        if(d<.001)return;
        pos.x=other.x+(pos.x-other.x)*gap/d;
        pos.z=other.z+(pos.z-other.z)*gap/d;
        inside(pos);
      }
      p.moving=distance(p,pos)>dt;
      p.x=pos.x;p.z=pos.z;
    }
    function control(dt,input,press){
      let x=input.x||0,z=input.z||0;
      const n=Math.hypot(x,z);
      if(n>1){x/=n;z/=n;}
      if(press&&input.jump&&!cooldowns.jump){
        vertical=11.2;cooldowns.jump=duration.jump;
        b.events.push('jump');
      }
      if(press&&input.dash&&!cooldowns.dash){
        // With the stick centered, sidestep toward the more open side.
        const side=hero.faceZ*hero.x-hero.faceX*hero.z>0?-1:1;
        dashX=n>.05?x/Math.min(n,1):side*hero.faceZ;
        dashZ=n>.05?z/Math.min(n,1):-side*hero.faceX;
        hero.dashing=.24;cooldowns.dash=duration.dash;
        b.events.push('dash');
        effect('dash',hero,.9,.35,mint,'hero');
      }
      if(vertical||hero.y){
        hero.y=Math.max(0,hero.y+vertical*dt-11.2*dt*dt);
        vertical=hero.y>0?vertical-22.4*dt:0;
      }
      walk(hero,enemy,hero.dashing?dashX*16:x*6.6,hero.dashing?dashZ*16:z*6.6,dt);
      // Charge comes from displacement, never from pushing against the wall.
      charge=hero.moving ? .55 : tick(charge,dt);
      b.charged=charge>0;
      face(hero,enemy);
      if(press&&input.magic)cast('magic',magic);
      if(press&&input.assist)cast('assist',helper);
      if(input.fire&&!cooldowns.fire){
        bolt(hero);
        cooldowns.fire=duration.fire;
        b.events.push('fire');
      }
    }

    // Exact intersection of a ray from the dragon with the circular rim.
    function endpoint(dx,dz){
      const dot=enemy.x*dx+enemy.z*dz;
      const d=Math.sqrt(Math.max(0,dot*dot+edge*edge-enemy.x**2-enemy.z**2))-dot;
      return {tx:enemy.x+dx*d,tz:enemy.z+dz*d};
    }
    function prepare(){
      const kind=pattern[next++%pattern.length];
      const time=(kind==='blast'?1.27:1.06)-.4*pressure;
      const marks=[];
      wind={kind,time,marks};
      b.events.push('warn');
      function mark(type,p,r,color=coral){
        const fx=effect(type,{x:p.x,z:p.z},r,time,color);
        marks.push(fx);
        return fx;
      }
      if(kind==='blast'){
        const r=2.05+.35*pressure;
        mark('warning',hero,r);
        // Later volleys cover the flanks too. The path toward the foe stays open.
        for(let i=1;i<=Math.floor(rank/7);i++){
          const offset=(i%2?1:-1)*(next%2?1:-1)*4;
          const p=i===3?{x:hero.x+enemy.faceX*4,z:hero.z+enemy.faceZ*4}:
            {x:hero.x+enemy.faceZ*offset,z:hero.z-enemy.faceX*offset};
          if(Math.hypot(p.x,p.z)<radius+.6)mark('warning',p,r);
        }
      }else if(kind==='fan'){
        const half=1+Math.floor(rank/9);
        const angle=Math.atan2(enemy.faceZ,enemy.faceX);
        for(let i=-half;i<=half;i++){
          const dx=Math.cos(angle+i*.31),dz=Math.sin(angle+i*.31);
          Object.assign(mark('aim',enemy,.17),endpoint(dx,dz),{dx,dz});
        }
      }else if(kind==='charge'){
        Object.assign(mark('lane',enemy,1.08),endpoint(enemy.faceX,enemy.faceZ));
      }else mark('pulse',enemy,2.2,gold);
    }
    function release(){
      const attack=wind;
      wind=null;rest=.87-.31*pressure;
      for(const m of attack.marks){
        if(m.kind==='warning'){
          effect('blast',m,m.r,.43,coral);
          if(distance(hero,m)<=m.r+body)hitHero(attack,Infinity);
        }else if(m.kind==='aim'){
          const speed=8.5+5*pressure;
          b.shots.push({side:'enemy',x:m.x,y:1,z:m.z,r:.36,age:0,color:coral,
            vx:m.dx*speed,vy:0,vz:m.dz*speed,attack});
        }else if(m.kind==='lane'){
          const speed=19+10*pressure;
          rush={x:m.tx,z:m.tz,r:m.r,speed};
          enemy.dashing=distance(enemy,rush)/speed;
        }else{
          const speed=7.6+4*pressure;
          const wave=effect('wave',enemy,0,(radius+Math.hypot(m.x,m.z)+1)/speed,gold);
          wave.speed=speed;
        }
      }
    }
    function opponent(dt){
      enemy.moving=false;
      if(enemy.stun)return;
      if(rush){
        enemy.moving=true;
        const step=Math.min(distance(enemy,rush),rush.speed*dt);
        enemy.x+=enemy.faceX*step;enemy.z+=enemy.faceZ*step;
        if(distance(hero,enemy)<rush.r+body)hitHero(rush,1.65);
        if(!enemy.dashing)rush=null;
        return;
      }
      if(wind){
        wind.time=tick(wind.time,dt);
        if(!wind.time)release();
        return;
      }
      face(enemy,hero);
      rest=tick(rest,dt);
      if(!rest){prepare();return;}
      // Circle, closing long gaps and giving ground at close range. Reverse
      // every two attacks instead of tracing the same orbit around the player.
      const approach=clamp((distance(hero,enemy)-6-foe%3)*.45,-1,1);
      const side=(foe+Math.floor(next/2))%2?1:-1;
      const speed=3.15+1.8*pressure;
      walk(enemy,hero,
        speed*(enemy.faceX*approach+side*enemy.faceZ-enemy.x*.09),
        speed*(enemy.faceZ*approach-side*enemy.faceX-enemy.z*.09),dt);
    }
    function fly(dt){
      for(let i=b.shots.length-1;i>=0&&!b.result;i--){
        const s=b.shots[i];
        // An ordinary shot loses tracking during a charge. A tea spell follows.
        if(s.side==='hero'&&(s.move||!rush))aim(s);
        s.x+=dt*s.vx;s.y+=dt*s.vy;s.z+=dt*s.vz;s.age+=dt;
        let spent=false;
        if(s.side==='hero'){
          if(Math.hypot(s.x-enemy.x,s.y-enemy.y-1,s.z-enemy.z)<.84+s.r){
            hitEnemy(s);spent=true;
          }
        }else if(distance(s,hero)<body+s.r){
          hitHero(s.attack,s.y+s.r);spent=true;
        }
        if(spent||Math.hypot(s.x,s.z)>radius+s.r||s.age>3)b.shots.splice(i,1);
      }
    }
    function step(dt,input,press){
      b.time+=dt;
      immune=tick(immune,dt);praise=tick(praise,dt);
      for(const key in cooldowns)cooldowns[key]=tick(cooldowns[key],dt);
      for(const p of [hero,enemy]){
        p.hit=tick(p.hit,dt);p.shield=tick(p.shield,dt);
        p.stun=tick(p.stun,dt);p.dashing=tick(p.dashing,dt);
      }
      control(dt,input,press);
      let jumpNow=wind?.kind==='wave'&&wind.time+distance(hero,enemy)/(7.6+4*pressure)<.56;
      for(let i=b.effects.length-1;i>=0;i--){
        const fx=b.effects[i];
        fx.age+=dt;
        if(fx.age>=fx.life){b.effects.splice(i,1);continue;}
        if(fx.kind==='wave'&&!b.result){
          fx.r=fx.age*fx.speed;
          const gap=distance(fx,hero)-fx.r;
          if(Math.abs(gap)<=body+.35)hitHero(fx,.6);
          if(!fx.spent&&gap>0&&gap<.56*fx.speed)jumpNow=true;
        }
      }
      if(!b.result)opponent(dt);
      if(!b.result)fly(dt);
      b.hint=jumpNow?'Jump the wave!':wind?hints[wind.kind]:praise?'Perfect dodge!':'';
      if(b.result){b.events.push(b.result);b.hint='';}
    }
    function update(dt,input={}){
      b.events.length=0;
      if(!Number.isFinite(dt)||dt<=0||b.result)return;
      // Limit each movement step so a projectile can't tunnel through a dragon
      // on a slow frame. A button press is consumed only on the first substep.
      const count=Math.ceil(dt*120);
      for(let i=0;i<count&&!b.result;i++)step(dt/count,input,i===0);
    }
    return b;
  }
  return {create,power,assist};
})();
