// A small, temporary playground in the park for each of Jules's 53 tea powers.
(function (T) {
  'use strict';
  const {sin, cos, PI, hypot, abs, min, max, random} = Math;
  const TAU = 2 * PI, clamp = n => Math.min(1, Math.max(0,n));
  const mix = (a,b,t) => a + (b-a)*t, vec = (...v) => new T.Vector3(...v);
  const color = n => new T.Color(n).convertSRGBToLinear();
  const pink = 0xff679a, red = 0xe83d5c, mint = 0x78eed5, leaf = 0x4ca564, green = 0xa1d955;
  const gold = 0xffc443, cream = 0xfff1c0, ivory = 0xfffaf1, plum = 0x502a55, violet = 0x9d7ced;
  const sky = 0x83d8ff, blue = 0x5187e8, brown = 0xa46245, dark = 0x642f39;
  const rainbow = [pink,gold,green,mint,sky,violet];
  const path = [[1.6,4],[-1.4,3.8],[-4.5,5],[-3.8,8.2],[0,10],[3,9],[5,6]];
  const distance = (a,b) => hypot(a.x-b.x,a.z-b.z);

  window.createMagic = function (ctx) {
    let active;
    function stop() {
      if (!active) return;
      const old = active;
      active = null;
      old.dispose();
    }
    function cast(dragon, power = 0) {
      stop();
      active = play(ctx, dragon, power);
    }
    return {cast, stop, action: () => active?.act(), update: dt => active?.tick(dt)};
  };

  function play(ctx, d, p) {
    const {scene, sun, hemi, player, mods} = ctx, pos = player.position;
    const root = new T.Group();
    scene.add(root);
    const callbacks = [], cleanup = [], owned = new Set(), paints = new Map();
    let time = 0, button, paid = false, alive = true;
    const api = {
      act() { if (button) button(); },
      tick(dt) { time += dt; for (const step of callbacks) step(dt); },
      dispose() {
        alive = false;
        scene.remove(root);
        for (const restore of cleanup) restore();
        for (const resource of owned) resource.dispose();
      }
    };
    const animate = fn => callbacks.push(fn);
    const own = item => (owned.add(item), item);
    const near = (obj,r=1.35) => distance(pos,obj.position) < r;
    const flash = (obj,c=gold) => {
      const v = obj.getWorldPosition(vec());
      ctx.burst(v.x,v.y+.6,v.z,c);
    };
    const hint = (text,label,action) => { button=action; ctx.hint(text,label || ''); };
    function reward(text) {
      if (!paid) { paid=true; ctx.reward(text); flash(player); }
    }
    function ask(title,options,fn) {
      ctx.choose(title, options, i => { if (alive && i>=0 && i<options.length) fn(i); });
    }

    // Common meshes share their geometry and paint for the life of a cup.
    const ball = own(new T.SphereGeometry(1,12,8));
    const cube = own(new T.BoxGeometry(2,2,2));
    const gem = own(new T.OctahedronGeometry(1));
    const rod = own(new T.CylinderGeometry(1,1,2,9));
    const hoop = own(new T.TorusGeometry(1,.055,6,36));
    function material(c,a=1,glow=false) {
      const key = [c,a,glow].join('/');
      if (!paints.has(key)) {
        const Class = glow ? T.MeshBasicMaterial : T.MeshLambertMaterial;
        const dye=color(c).multiplyScalar(glow ? 1 : .58);
        paints.set(key,own(new Class({color:dye,transparent:a<1,opacity:a,depthWrite:a===1})));
      }
      return paints.get(key);
    }
    function place(parent,obj,x=0,y=0,z=0) {
      parent.add(obj); obj.position.set(x,y,z); return obj;
    }
    function group(x=0,y=0,z=0,parent=root) { return place(parent,new T.Group(),x,y,z); }
    function shadow(g,x,z,w,l=w) {
      const shade=player.getObjectByName('shade')?.clone();
      if(!shade)return;
      place(g,shade,x,.024,z);
      shade.scale.set(w,l,1);
    }
    function shape(parent,geom,c,x,y,z,w,h=w,l=w,a=1,glow=false) {
      const obj = place(parent,new T.Mesh(geom,material(c,a,glow)),x,y,z);
      obj.scale.set(w,h,l);
      return obj;
    }
    const oval = (g,c,...args) => shape(g,ball,c,...args);
    const box = (g,c,...args) => shape(g,cube,c,...args);
    const coin = (g,c,...args) => shape(g,rod,c,...args);
    const jewel = (g,c,...args) => shape(g,gem,c,...args);
    const ring = (g,c,x,y,z,size) => {
      const r = shape(g,hoop,c,x,y,z,size,size,size,1,true);
      r.rotation.x = PI/2; return r;
    };
    function line(g,c,start,end,w=.035,glow=false) {
      const a=vec(...start), b=vec(...end), mid=a.clone().lerp(b,.5);
      const m=shape(g,rod,c,mid.x,mid.y,mid.z,w,a.distanceTo(b)/2,w,1,glow);
      m.quaternion.setFromUnitVectors(vec(0,1,0),b.sub(a).normalize());
      return m;
    }
    // Flatten repeated decorative shapes into one vertex-colored mesh.
    function bake(g) {
      const xyz=[], rgb=[], norm=[], indices=[], v=vec();
      g.updateWorldMatrix(true,true);
      const inv=g.matrixWorld.clone().invert();
      g.traverse(o => {
        if (!o.isMesh) return;
        const attr=o.geometry.attributes, index=o.geometry.index;
        const m=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld);
        const n=new T.Matrix3().getNormalMatrix(m), c=o.material.color;
        const base=xyz.length/3;
        for(let j=0;j<attr.position.count;++j) {
          v.fromBufferAttribute(attr.position,j).applyMatrix4(m);
          xyz.push(v.x,v.y,v.z);
          v.fromBufferAttribute(attr.normal,j).applyNormalMatrix(n);
          norm.push(v.x,v.y,v.z); rgb.push(c.r,c.g,c.b);
          if(!index) indices.push(base+j);
        }
        if(index) for(const j of index.array)indices.push(base+j);
      });
      const geometry=own(new T.BufferGeometry());
      for(const [name,data] of [['position',xyz],['normal',norm],['color',rgb]])
        geometry.setAttribute(name,new T.Float32BufferAttribute(data,3));
      geometry.setIndex(indices);
      g.clear();
      g.add(new T.Mesh(geometry,own(new T.MeshLambertMaterial({vertexColors:true}))));
      return g;
    }
    function star(g,x,y,z,c=gold,size=.4) {
      const s = group(x,y,z,g);
      for(let i=0;i<5;++i) {
        const a=TAU*i/5;
        const part=jewel(s,c,.47*sin(a),.47*cos(a),0,.36,.56,.28,1,true);
        part.rotation.z=-a;
      }
      oval(s,cream,0,0,0,.36);
      s.scale.setScalar(size);
      s.rotation.x=-.5;
      return s;
    }
    function flower(g,x,y,z,c,size=.45) {
      const f=group(x,y,z,g); f.scale.setScalar(size);
      for(let i=0;i<5;++i) {
        const a=i*TAU/5;
        oval(f,c,.52*cos(a),.52*sin(a),0,.54,.34,.2).rotation.z=a;
      }
      oval(f,gold,0,0,.16,.35);
      f.rotation.x=-.8;
      return f;
    }
    function petals(obj,c=pink,n=24,r=1.6,rise=false) {
      const g=group(), dots=[];
      for(let i=0;i<n;++i) dots.push(oval(g,[c,ivory,c,gold][i%4],0,0,0,.092,.038,.16));
      animate(() => {
        g.position.copy(obj.position);
        dots.forEach((m,i) => {
          const t=(time*.4+i/n)%1, a=2.5*i+time;
          const rad=r*(.35+.55*t);
          m.position.set(rad*sin(a),.15+(rise ? t : 1-t)*3.4,rad*cos(a));
          m.rotation.set(a,a*2,time*3+i);
        });
      });
      return g;
    }
    function bubble(g,x=0,y=0,z=0,size=.36) {
      const b=group(x,y,z,g); b.scale.setScalar(size);
      oval(b,sky,0,0,0,1,1,1,.27,true);
      oval(b,ivory,-.42,.74,.46,.24,.08,.12,.88,true).rotation.z=.42;
      const edge=ring(b,mint,0,0,0,1); edge.rotation.x=-.65;
      return b;
    }
    function buddy(id,x,z) {
      const m=place(root,Critters.dragon(id),x,0,z);
      const f={model:m, walking:false, joy:false, asleep:false};
      animate(() => { if (!f.asleep) Critters.animate(m,time,f.walking,f.joy); });
      return f;
    }
    function towards(f,target,speed,dt,margin=.1) {
      const m=f.model, v=m.position;
      const dist=distance(v,target);
      f.walking = dist>margin;
      if (!f.walking) return;
      const step = min(dist-margin,dt*speed)/dist;
      m.rotation.y=Math.atan2(target.x-v.x,target.z-v.z);
      v.x+=(target.x-v.x)*step; v.z+=(target.z-v.z)*step;
    }
    function animal(x,z,kind) {
      const g=group(x,0,z), c=[ivory,0xffac61,green][kind];
      oval(g,c,0,.39,0,.42,.43,.38);
      oval(g,c,0,.86,0,.54,.46,.48);
      for(const sign of [-1,1]) {
        if(kind===0) {
          oval(g,ivory,.23*sign,1.47,0,.16,.49,.15).rotation.z=-.17*sign;
          oval(g,pink,.23*sign,1.49,.08,.085,.38,.1).rotation.z=-.17*sign;
        } else if(kind===1) {
          jewel(g,c,.37*sign,1.24,0,.22,.34,.18).rotation.z=-.31*sign;
        } else oval(g,c,.28*sign,1.2,.05,.23);
        oval(g,c,.22*sign,.12,.21,.18,.12,.2);
        oval(g,plum,.2*sign,.98,.416,.066,.087,.059);
        oval(g,pink,.33*sign,.89,.362,.075,.043,.034);
      }
      oval(g,dark,0,.84,.482,.06,.043,.04);
      bake(g);shadow(root,x,z,1.5,1.08);
      animate(() => { g.position.y=.08*max(0,sin(4*time+x)); });
      return g;
    }
    function follow(obj,offset=0,turn=true) {
      animate(() => {
        obj.position.copy(pos); obj.position.y+=offset;
        if(turn) obj.rotation.y=player.rotation.y;
      });
    }
    function lighting(h,s,power=.65) {
      const h0=hemi.color.clone(), s0=sun.color.clone(), i0=sun.intensity, j0=hemi.intensity;
      cleanup.push(() => { hemi.color.copy(h0); sun.color.copy(s0); sun.intensity=i0; hemi.intensity=j0; });
      const change=(a,b,k) => {
        hemi.color.copy(color(a)); sun.color.copy(color(b)); sun.intensity=i0*k; hemi.intensity=j0*k;
      };
      change(h,s,power);
      return change;
    }
    function route(coords,goal,done,make,hit,check=()=>true) {
      let current=0;
      const marks=coords.map(([x,z],i) => {
        const g=group(x,0,z);
        if(make) make(g,i);
        else star(g,0,.8,0);
        return g;
      });
      const target=ring(root,ivory,0,.08,0,.86);
      const arrow=marker();
      const status=() => hint(goal+' · '+current+'/'+marks.length);
      status();
      animate(() => {
        if(current>=marks.length) return;
        const next=marks[current];
        arrow.point(next.position);
        target.position.set(next.position.x,.083+.02*cos(time*6),next.position.z);
        target.scale.setScalar(.95+.1*sin(time*5));
        if(!near(next,1.08) || !check(next)) return;
        flash(next); hit?.(next,current); next.visible=false;
        if(++current===marks.length) {
          target.visible=arrow.model.visible=false; hint(done); reward(done);
        } else status();
      });
    }
    // Keep the next goal visible on a narrow screen even if it is off-camera.
    function marker() {
      const g=group();
      for(const s of [-1,1]){
        line(g,dark,[0,0,.3],[s*.35,0,-.11],.106,true);
        line(g,gold,[0,.046,.3],[s*.35,.046,-.11],.09,true);
      }
      function point(v) {
        const a=Math.atan2(v.x-pos.x,v.z-pos.z);
        g.rotation.y=a;
        const r=.94+.13*sin(7*time);
        g.visible=distance(pos,v)>1.6;
        g.position.set(pos.x+r*sin(a),.21,pos.z+r*cos(a));
      }
      return {model:g,point};
    }
    function wingFlight(mode) {
      const g=group();
      follow(g,0,false); mods.speed=1.35;
      mods.phase=true;
      const pad=group();
      shadow(pad,0,0,2.1);
      let boost=0;
      if(mode===0) {
        const wings=[];
        for(const sign of [-1,1]) {
          const w=group(sign*.18,ctx.isDragon?.86:1.46,-.05,g); wings.push(w);
          for(let i=0;i<4;i++) {
            const f=oval(w,i%2?cream:ivory,sign*(.97-.11*i),.43-.23*i,0,.84-.08*i,.19,.15);
            f.rotation.z=sign*(.47-.23*i);
          }
        }
        animate(() => { wings.forEach((w,i) => w.rotation.z=(i?1:-1)*.42*sin(time*10)); });
      } else if(mode===1) {
        for(let i=0;i<10;++i) oval(g,i%2?0xc697ff:0xe5c7ff,1.06*cos(i*2.4),-.12,.64*sin(i*2.4),.56,.37,.63);
        oval(g,violet,0,-.3,0,1.19,.24,.82);
      } else {
        const h=ctx.isDragon?1.2:2.1;
        line(g,brown,[0,h-.5,0],[0,h+.67,0],.037);
        for(let i=0;i<14;i++) {
          const a=TAU*i/14, x=1.22*cos(a),z=1.22*sin(a);
          line(g,ivory,[0,h+.67,0],[x,h+1,z],.024);
          oval(g,ivory,x,h+1,z,.27,.16,.23);
        }
        g.rotation.z=.15;
      }
      const flags=path.slice(0,4).map(([x,z]) => {
        const gate=group(x,1.63,z);
        ring(gate,gold,0,0,0,.97).rotation.x=-.53;
        star(gate,0,0,0,cream,.34);
        return gate;
      });
      let count=0;
      const label=() => hint(count===4?'Keep flying over the city!':'Fly through golden hoops · '+count+'/4',
        mode===0?'Flap':'Soar',() => { boost=1.5; flash(g); });
      label();
      animate(dt => {
        boost=max(0,boost-dt);
        const target=ctx.town.blocked?.(pos.x,pos.z)?5.9:1.35;
        mods.float=mix(mods.float,target+.25*sin(3*time)+3.5*sin(PI*boost/1.5),clamp(dt*8));
        pad.position.set(pos.x,0,pos.z);
        flags.forEach(m => {
          if (m.visible && near(m,1.1)) {
            m.visible=false; flash(m); count++; label();
            if(count===4) reward('A perfect flight!');
          }
        });
      });
    }
    function trick(model,id,t) {
      const a=clamp(t/1.08);
      model.rotation.z=id===0?TAU*a:0; model.rotation.y=id===1?TAU*a:0;
      model.position.y=(id===2?2:1)*sin(a*PI);
    }
    function copyPlayer(lively=true) {
      const m=ctx.isDragon?Critters.dragon(ctx.dragonIndex):Critters.keeper(player.children[0]?.userData.id || 0);
      root.add(m);
      animate(() => Critters.animate(m,time,lively,lively));
      return m;
    }
    function copies() {
      const duo=[copyPlayer(),copyPlayer()];
      duo.forEach(m=>petals(m,pink,7,.88,true));
      let start=0,id=0;
      hint('Two sparkling twins follow your lead.','Do a trick',() => {
        id=(id+1)%3; start=time; duo.forEach(m=>flash(m,pink));
        reward('A triple act!');
      });
      animate(() => {
        duo.forEach((m,i) => {
          m.position.copy(pos); m.position.x+=(i?1:-1)*1.88; m.position.z+=.23*sin(time*3+i);
          trick(m,(id+i)%3,time-start); m.rotation.y+=player.rotation.y; m.position.y+=pos.y;
        });
      });
    }
    function talk(letters=false) {
      const phrases=letters?['Every petal knows the song of the rain.','A bee remembers every friend it has ever met.','A cup of tea remembers the hands that made it.']:
        ['Bunny says, “I hid a carrot here. Now where did I hide here?”','Kitten says, “Can I nap on the warm teapot?”','Frog says, “Rain sounds like applause on my pond!”'];
      const friends=[[-3,6],[3,6],[0,9]].map(([x,z],i) => {
        const obj=letters?group(x,.46,z):animal(x,z,i);
        if(letters) {
          oval(obj,green,0,0,0,.51,.12,.82).rotation.x=-.5;
          for(let j=0;j<4;++j) box(obj,cream,0,.27-.12*j,-.28+.22*j,.29-.03*j,.025,.032).rotation.x=-.5;
        }
        return {obj,mark:star(obj,0,letters?1.2:2.38,0,cream,.29)};
      });
      let n=0;
      const label=() => hint((letters?'Read the leaves':'Talk to the animals')+' · '+n+'/3',letters?'Read':'Listen',() => {
        const i=friends.findIndex(f=>near(f.obj,1.9));
        if(i<0) return ctx.say(letters?'Move beside a floating leaf.':'Stand next to a little animal.');
        const {obj,mark}=friends[i];
        if(mark.visible) {
          mark.visible=false; flash(obj); n++; label();
          if(n===3) reward(letters?'Leaf reader!':'You speak all three languages!');
        }
        ask(letters?'The leaf says…':'You understand!', [phrases[i]], ()=>{});
      });
      label();
    }
    function dreams(memory=false) {
      const portal=group(0,1.43,4);
      const edge=ring(portal,memory?pink:violet,0,0,0,1.47); edge.rotation.x=-.41;
      oval(portal,memory?0xff3262:0x402062,0,0,0,1.45,1.48,.3,.83,true).rotation.x=-.41;
      for(let i=0;i<9;i++) star(portal,.92*cos(i*2.39),.9*sin(i*2.39),.36-.4*sin(i*2.39),cream,.08+.04*(i%3));
      let entered=false;
      hint(memory?'Step through the rose to visit a memory.':'Walk through the purple dream door.');
      animate(() => {
        edge.rotation.z=time;
        if(entered || !near(portal,1.03)) return;
        entered=true; portal.visible=false; flash(portal,violet);
        lighting(memory?0xffbfba:0x7c74d7,memory?0xffc784:0x8dc7ff,.52);
        petals(player,memory?pink:violet,25,2.5,true);
        for(let i=0;i<10;i++) {
          const x=5.7*sin(i*.628),z=6+4*cos(i*.628);
          if(memory) flower(root,x,.45,z,pink,.82);
          else oval(root,0xb69be7,x,.5,z,1.84,.72,1.48);
        }
        if(memory) {
          const friend=buddy(ctx.dragonIndex,0,6); friend.joy=true;
          const story=['I remember my very first leaf.','I thought the new shop was a giant teapot!','Then you poured our very first cup.'];
          route([[-2,6],[1,8],[3,6]],'Find the dragon’s three memories','A memory to keep!',g=>flower(g,0,.65,0,red,.56),(_,i) => {
            if(i<2) ctx.say(story[i]);
            else {
              ctx.memory('Shared a dragon’s first memory of our shop.');
              ask('The first cup',[story[i]],()=>{});
            }
          });
        } else {
          mods.jump=1.6;
          const moon=group(0,3,5);
          oval(moon,gold,0,0,0,1.18,1.18,1.18,1,true);
          for(const s of [-1,1]) oval(moon,plum,s*.4,.65,.84,.08,.11,.07);
          route(path.slice(1,6),'Gather stars in the moon’s dream','Sweet dreams!');
        }
      });
    }
    function chest(x,z) {
      const g=group(x,.02,z);
      box(g,brown,0,.37,0,.63,.37,.44);
      const lid=group(0,.72,-.44,g);
      box(lid,dark,0,.14,.44,.65,.15,.47);
      for(const s of [-1,1]) {
        box(g,gold,s*.45,.38,0,.074,.37,.46); box(lid,gold,s*.45,.14,.44,.08,.16,.48);
      }
      box(g,gold,0,.58,.48,.13,.17,.052);
      const prize=star(g,0,.41,0);
      return {g, open() {
        lid.rotation.x=-1.82; prize.position.y=1.34;
        animate(() => prize.rotation.y=time*3);
        flash(g);
      }};
    }
    function bee(g,x,y,z) {
      const b=group(x,y,z,g);
      oval(b,gold,0,0,0,.19,.17,.28);
      oval(b,dark,0,0,-.017,.2,.18,.084);
      for(const s of [-1,1]) {
        oval(b,ivory,s*.14,.16,0,.17,.076,.12).rotation.z=s*.43;
        oval(b,plum,s*.072,.048,.232,.032);
      }
      return bake(b);
    }
    // Different senses lead to different destinations. The glow is the next waypoint.
    function trail(kind) {
      const points=[
        [[2,4.1],[5,5],[3,7.6],[3.5,10],[6,10]],
        [[-2,4],[-5,3.7],[-6,1],[-7,-1],[-7,-2.8]],
        [[-2,8.6],[1,10],[4,8],[3.2,5],[5.5,3.6]],
        [[3,5],[4.5,7.5],[2.5,10],[-2,10],[-5,8.5]]
      ][kind];
      const col=[gold,mint,cream,pink][kind], end=points.at(-1);
      const animalEnd=kind===2 && animal(...end,1);
      const treasure=kind===0 && chest(...end), lost=kind===3 && buddy(15,...end);
      if(lost) lost.model.visible=false;
      if(animalEnd) animalEnd.visible=false;
      const bees=group();
      if(kind===0) for(let i=0;i<4;i++) bee(bees,.46*cos(i*1.57),.24*sin(i*1.57),.5*sin(i*1.57));
      else star(bees,0,0,0,col,.3);
      const tracks=group();
      let last=[0,6];
      points.forEach(next => {
        const count=Math.ceil(hypot(next[0]-last[0],next[1]-last[1])/.52);
        for(let i=1;i<=count;++i) {
          const t=i/count, s=i%2 ? 1:-1;
          const x=mix(last[0],next[0],t), z=mix(last[1],next[1],t);
          if(kind===2) {
            const foot=group(x,.06,z,tracks);
            foot.rotation.y=Math.atan2(next[0]-last[0],next[1]-last[1]);
            oval(foot,col,s*.15,0,0,.108,.035,.112);
            for(let j=-1;j<=1;j++) oval(foot,col,s*.15+j*.087,.02,.15,.04,.022,.045);
          } else {
            jewel(tracks,col,x,.12+(kind===3?.44+.34*sin(t*6):0),z,.11,.11,.12);
          }
        }
        last=next;
      });
      bake(tracks);
      const target=ring(root,col,0,.05,0,.83), arrow=marker();
      let k=0;
      const goal=['Follow the bees to treasure.','Follow the lights to your home.','Whose tracks are these? Follow them!','Follow the pink scent to a lost friend.'][kind];
      hint(goal);
      animate(() => {
        if(k===points.length) return;
        const [x,z]=points[k]; target.position.set(x,.074,z);
        arrow.point(target.position);
        bees.position.set(x+.34*cos(time*2),1.37+.22*sin(time*4),z+.34*sin(time*2));
        bees.rotation.y=1.7*time;
        if(!near(target,1.3)) return;
        flash(target,col); ++k;
        if(k<points.length) return;
        target.visible=bees.visible=arrow.model.visible=false;
        if(treasure) treasure.open();
        if(lost) {
          lost.model.visible=true; lost.joy=true;
          animate(dt=>towards(lost,pos,4.5,dt,1.26));
        }
        if(animalEnd) animalEnd.visible=true;
        const done=['A chest of golden honey!','Home sweet home!','Kitten left these tiny pawprints!','You found Ginger!'][kind];
        hint(done); reward(done);
      });
    }
    function shield() {
      const guard=bubble(root,0,0,0,2.09);
      follow(guard,1.35,false);
      const friend=buddy(0,1,6);
      const bits=[-1,1].map((s,i)=>jewel(root,[red,pink][i],s*5,.83,6,.21,.41,.21));
      let count=0;
      hint('Keep Raspberry safe. Deflect four thorns!');
      animate(dt => {
        towards(friend,pos,6,dt,.78);
        bits.forEach((obj,i) => {
          const v=obj.position;
          obj.rotation.z+=dt*5;
          v.lerp(vec(pos.x,1.15,pos.z),1-Math.exp(-dt*1.16));
          if(distance(v,pos)>1.98) return;
          flash(obj,mint);
          v.set(pos.x+(i?-1:1)*(i?5:8),.76,pos.z+sin(time)*3);
          if(++count<=4) hint('Thorns bounced away · '+count+'/4');
          if(count===4) reward('Shield master!');
        });
      });
    }
    function maze() {
      const walls=[],g=group();
      // Two nested U's with openings on opposite sides.
      function hedge(x,z) {
        const n=walls.length;
        walls.push({x,z});
        oval(g,leaf,x,.39,z,.66,.6,.64);
        flower(g,x,.98,z,n%3===0?gold:pink,.39);
      }
      for(let i=-4;i<=4;i++){
        if(i!==-3 && i!==-2) hedge(i,3.2);
        hedge(i,10.8);
      }
      for(let i=0;i<7;i++) { hedge(-4,4.15+i*.95); hedge(4,4.15+i*.95); }
      for(let i=-2;i<=2;i++) { hedge(i,5.1); hedge(i,8.9); }
      for(let i=-1;i<=1;i++) hedge(-2,7+i*.95);
      bake(g);
      const goal=group(-2.5,0,2.62); star(goal,0,.65,0,gold,.59);
      const exits=[[2.97,7],[2.97,4.15],[-2.52,4.15],[-2.52,2.62]];
      const ringMark=ring(root,cream,2.97,.065,7,.53);
      hint('Find the star! Go right, then up and left.');
      let last=pos.clone();
      animate(() => {
        if(walls.some(w=>distance(w,pos)<.73)) {ctx.move(last.x,last.z); return;}
        last.copy(pos);
        if(exits.length && near(ringMark,.78)) {
          exits.shift();
          if(exits.length)ringMark.position.set(exits[0][0],.086,exits[0][1]);
          else ringMark.visible=false;
        }
        if(!paid && near(goal,.98)) {
          goal.visible=ringMark.visible=false; reward('You solved the flower maze!'); hint('The way is clear!');
          g.scale.y=.25;
          walls.length=0;
        }
      });
    }
    function jewels() {
      const rocks=path.slice(0,5).map(([x,z],i) => {
        shadow(root,x,z,1.77,1.42);
        const rock=oval(root,0x898294,x,.32,z,.63,.36,.48);
        const stone=jewel(root,rainbow[i],x,.7,z,.53,.8,.53);
        stone.visible=false;
        return {rock,stone};
      });
      let count=0;
      hint('Walk up to the five gray pebbles.');
      animate(() => rocks.forEach(({rock,stone},i) => {
        if(rock.visible && near(rock)) {
          rock.visible=false; stone.visible=true; flash(stone,rainbow[i]);
          hint('Sparkling jewels · '+(++count)+'/5');
          if(count===5) reward('Every pebble sparkles!');
        }
        stone.rotation.y=time; stone.position.y=.93+.11*sin(4*time+i);
      }));
    }
    function drawStars() {
      lighting(0x8274c8,0x7695ff,.5);
      const stars=group(); let last=null,count=0;
      for(let i=0;i<30;i++) jewel(stars,cream,12*random()-6,3+random()*2,2+random()*9,.035,.085,.035,1,true);
      hint('Walk and place four stars to draw a constellation.','Add star',put);
      function put() {
        const v=[pos.x,2.86,pos.z];
        if(last && hypot(last[0]-v[0],last[2]-v[2])<.75) return ctx.say('Take a few steps before the next star.');
        if(count===24) { stars.clear();count=0;last=null; }
        if(last) line(stars,sky,last,v,.035,true);
        star(stars,...v,cream,.38); flash(player,cream); last=v;
        if(++count===4) { reward('Your own constellation!'); hint('Keep drawing in the night sky.','Add star',put); }
      }
    }
    function vines() {
      const vine=group(0,0,6);
      for(let i=0;i<21;i++) {
        const a=i*.59, b=(i+1)*.59;
        line(vine,leaf,[.6*cos(a),i*.2,.6*sin(a)],[.6*cos(b),.2+i*.2,.6*sin(b)],.11);
        if(i%2===0) oval(vine,green,.86*cos(a),i*.2,.86*sin(a),.63,.072,.26).rotation.y=-a;
      }
      flower(vine,0,4.16,0,pink,1.08); bake(vine); vine.scale.y=.04;
      let level=0;
      const climb=() => {
        if(!near(vine,1.85)) return ctx.say('Go back to the climbing vine.');
        vine.position.set(pos.x,0,pos.z);
        if(level===4)level=0;else level++;
        flash(vine,green);
        if(level===4)reward('The view from the top!');
        hint('Climb to the big flower · '+level+'/4',level===4?'Climb down':'Climb',climb);
      };
      hint('Climb the sprouting vine.','Climb',climb);
      animate(dt => {
        if(!near(vine,1.2))level=0;
        vine.scale.y=mix(vine.scale.y,.04+.24*level,1-Math.exp(-dt*6));
        mods.float=max(0,4.2*vine.scale.y-.12);
      });
    }
    function tools() {
      const can=group(), rake=group();
      coin(can,blue,0,0,0,.41,.41,.41); line(can,sky,[.21,0,0],[.93,.45,0],.1);
      shape(can,hoop,sky,-.35,.09,0,.32,.33,.32);
      line(rake,brown,[0,0,0],[0,1.42,0],.067);
      box(rake,red,0,0,0,.48,.07,.09);
      for(let i=-2;i<=2;i++) box(rake,red,i*.2,-.11,.11,.046,.16,.048);
      const plants=[-2,0,2].map(x => {
        const g=group(x,.025,4.14);
        oval(g,brown,0,0,0,.7,.16,.63);
        const sprout=group(0,0,0,g);
        coin(sprout,leaf,0,.62,0,.062,.64,.062); flower(sprout,0,1.22,0,pink);
        sprout.scale.y=.02;
        return sprout;
      });
      let n=0, stamp=-3;
      hint('Send the tools to water all three sprouts.','Water',() => {
        if(n===3 || time-stamp<.6) return;
        stamp=time; flash(plants[n++],sky);
        if(n===3) {ctx.grow();reward('Your garden is watered!'); hint('The helpers watered your garden.');}
      });
      animate(dt => {
        const x=-2+min(2,max(0,time-stamp<.61?n-1:n))*2;
        can.position.set(x-.94,1.49+.17*sin(time*3),4.1);
        can.rotation.z=time-stamp<.5?-1.08:-.2;
        rake.position.set(x+.79,.36+.17*sin(time*5),4.1);
        rake.rotation.z=-.3+.21*sin(time*4);
        plants.forEach((m,i)=>{if(i<n)m.scale.y=min(1,m.scale.y+dt*2.6);});
      });
    }
    function tiny() {
      mods.scale=.22; mods.speed=.74;
      const patch=group();
      const locator=ring(root,ivory,0,.12,0,.42);
      follow(locator,.12,false);
      path.forEach(([x,z],i)=>{
        coin(patch,leaf,x,.94,z,.082,.94,.082);
        flower(patch,x,1.87,z,rainbow[i%6],.89);
      });
      bake(patch);
      route(path.slice(0,5),'Find dew under the giant flowers','Five drops of dew!',g=>bubble(g,0,.29,0,.24));
    }
    function landing(high) {
      if(high) {
        mods.jump=1.84;
        const boots=group(); follow(boots);
        for(const s of [-1,1]) {
          oval(boots,pink,.27*s,.19,.15,.31,.23,.46);
          for(let i=0;i<7;i++) oval(boots,ivory,s*.27+.22*cos(i),.39,.21*sin(i),.14);
        }
        route(path.slice(0,4),'Jump up to touch each high star!','Sky-high hops!',g=>star(g,0,3.7,0,cream,.54),null,()=>pos.y>2);
      } else {
        let bounce=false,air=false,count=0;
        hint('Jump and bounce back up three times!');
        animate(() => {
          if(!mods.grounded) {air=true;return;}
          if(!air) return;
          air=false;
          if(bounce) {bounce=false; return;}
          bounce=true; flash(player,ivory);ctx.jump(.74);
          if(count<3) hint('Soft landings · '+(++count)+'/3');
          if(count===3)reward('Bouncy as a dandelion puff!');
        });
      }
    }
    function snow() {
      lighting(0xe1ebff,0xc5eaff,1.07);
      const flakes=place(root,new T.InstancedMesh(ball,material(ivory,1,true),210));
      flakes.frustumCulled=false; cleanup.push(()=>flakes.dispose?.());
      const m=new T.Matrix4(),field=group();
      for(let i=0;i<24;i++) oval(field,ivory,random()*14-7,.042,2+random()*10,.49+.42*random(),.08,.67);
      bake(field);
      let amount=1;
      const toggle=()=>{
        amount=amount===1?2:1;
        hint('Change the snow over the city.',amount===1?'Snowstorm':'Gentle snow',toggle);
        reward('A wintry wonderland!');
      };
      hint('A little snowfall, or a blizzard?','Snowstorm',toggle);
      animate(() => {
        flakes.position.set(pos.x,0,pos.z);
        for(let i=0;i<210;i++) {
          const r=.026+.026*(sin(i)+1);
          m.makeScale(r,r,r);
          m.setPosition((i*9.97%19)-9+sin(i+time)*amount,7-((i*1.43+time*1.4*amount)%7),i*3.73%14-7);
          flakes.setMatrixAt(i,m);
        }
        flakes.instanceMatrix.needsUpdate=true;
      });
    }
    function snowFriend() {
      const g=group(2,0,6);
      oval(g,ivory,0,.5,0,.66,.57,.66);
      const middle=group(0,1,0,g),head=group(0,1.8,0,g),face=group(0,1.8,0,g);
      oval(middle,ivory,0,.16,0,.51);
      for(const s of [-1,1]) {
        line(middle,brown,[.29*s,.15,0],[.97*s,.56,0],.063);
        oval(face,plum,.14*s,.09,.36,.05);
      }
      oval(head,ivory,0,0,0,.42);
      coin(face,red,0,-.36,0,.41,.09,.41);
      jewel(face,0xff7925,0,-.014,.43,.095,.095,.23);
      coin(face,plum,0,.38,0,.39,.06,.39); coin(face,plum,0,.57,0,.26,.19,.26);
      const parts=[middle,head,face]; parts.forEach(o=>o.visible=false);
      let n=0;
      function step() {
        parts[n++].visible=true; flash(g,sky);
        if(n===3) {hint('Your snow friend follows you!');reward('A snow friend!');}
        else hint('Build your snow friend.',n===1?'Add head':'Add face',step);
      }
      hint('Build your snow friend.','Add snow',step);
      const f={model:g};shadow(g,0,0,1.88,1.56);
      animate(dt=>{if(n===3){towards(f,pos,4,dt,1.25);g.position.y=.16*abs(sin(time*5));}});
    }
    function ice() {
      mods.speed=1.55;
      const tiles=Array.from({length:34},(_,i)=>oval(root,i%2?sky:0xb7f6ff,0,-3,0,.81,.048,.84));
      let i=0,last=vec(20,0,30);
      animate(()=>{
        if(distance(last,pos)<.43)return;
        tiles[i++%tiles.length].position.set(pos.x,.06,pos.z);
        last.copy(pos);
        if(i===22)reward('A sparkling ice trail!');
      });
      hint('Skate along and leave an icy trail.');
    }
    function care(type) {
      const f=buddy(type===0?15:type===1?8:14,3.2,5.1), m=f.model;
      m.rotation.y=-.54;
      const wave=petals(m,type===0?violet:pink,28,1.75);
      wave.visible=false;
      const tent=group(-2.35,0,5);
      if(type===2) {
        for(const s of [-1,1]) {
          box(tent,s<0?pink:red,s*.82,1.22,0,.083,1.63,1.24).rotation.z=s*.58;
          line(tent,brown,[s*1.8,.05,1.21],[-s*.18,2.79,1.21],.072);
        }
        oval(tent,cream,0,.15,0,1.67,.16,1.27);
        oval(tent,gold,.91,1.31,1.22,.16,.25,.16,1,true);
        bake(tent); tent.visible=false;
      }
      const heart=group(0,2.2,0,m);
      for(const s of [-1,1]) oval(heart,red,s*.095,.13,0,.14,.232,.10).rotation.z=-s*.68;
      let helped=false;
      hint(['A scared dragon! Help it feel safe.','Find the hurt dragon. Stand beside it.','Make a snug tent for the shy dragon.'][type],['Soothe','Heal','Build tent'][type],()=>{
        if(type===1 && !near(m,2))return ctx.say('Go closer to your friend.');
        if(type===2) tent.visible=true;
        else wave.visible=true;
        helped=f.joy=true; m.rotation.z=0; flash(m);
        hint(['Your friend feels safe!','A petal shower for your friend!','A shy friend is moving in!'][type]);
        reward(['Calm at last!','All better!','Warm and safe!'][type]);
      });
      animate(dt=>{
        heart.position.y=2.4+.17*sin(4*time);
        if(!helped) m.rotation.z=type===1?-.91:.067*sin(time*28);
        else if(type===2) { towards(f,tent.position,2,dt);if(!f.walking)m.rotation.y=0; }
        else towards(f,pos,4,dt,1.3);
      });
    }
    function rest(type) {
      const at=group();
      let height=.35;
      if(type===0) {
        oval(at,cream,0,.2,0,2.32,.29,1.82);
        for(let i=0;i<28;i++) {
          const a=i/28*TAU;
          oval(at,i%2?0xd89443:brown,2.15*cos(a),.43,1.75*sin(a),.51,.4,.3).rotation.y=-a+PI/2;
        }
        bake(at);
        for(const s of [-1,1]) {
          const f=buddy(s===1?10:17,1.24*s,.32); f.model.rotation.y=-s*.6;
          at.add(f.model);
          f.model.position.y=.34;
        }
      } else if(type===1) {
        oval(at,violet,0,.17,.06,.87,.24,.94); height=.25;
      } else {
        for(const s of [-1,1]){
          coin(at,brown,s*2.9,1.6,0,.18,1.6,.18);
          oval(at,leaf,s*2.9,3.03,0,1.1,1.2,.94);
          oval(at,green,s*2.66,3.55,0,1.1,.95,.93);
          for(const dx of [-1,1])line(at,brown,[s*2.88,2,0],[s*2,1.07,dx*.48],.061);
        }
        for(let i=-8;i<=8;i++)box(at,i%2?red:cream,i*.248,.54+.008*i*i,0,.145,.053,.61).rotation.z=i*.062;
        bake(at);height=.59;
      }
      // Lay a copy on the bed so the ordinary walking rig remains unmodified.
      const sleeper=copyPlayer(false);
      sleeper.getObjectByName('shade').visible=false;
      sleeper.rotation.z=-1.38;
      sleeper.rotation.y=-.2;
      const sleep=group();
      at.add(sleeper,sleep);
      for(let i=0;i<3;++i) {
        const g=group(.52+i*.38,2.14+.34*i,.03,sleep);
        for(const s of [-1,1]) box(g,ivory,0,.118*s,0,.146,.028,.027);
        box(g,ivory,0,0,0,.028,.168,.028).rotation.z=-.78;
      }
      let start=-6,asleep=false;
      function wake() {
        asleep=mods.hidden=sleeper.visible=sleep.visible=false; mods.float=0; mods.speed=type===1?1.65:1;
        hint(type===1?'Full of energy! Run around the park.':'Enjoy the park, or rest again.','Rest again',nap);
        reward('Wide awake!');
      }
      function nap() {
        at.position.set(pos.x,0,pos.z);
        start=time; asleep=mods.hidden=sleeper.visible=sleep.visible=true;
        sleeper.position.set(ctx.isDragon?-.76:-1.04,height+.34,0);
        mods.float=height; mods.speed=0;
        hint('Taking a little rest… Move to wake up.','Wake up',wake);
      }
      nap();
      animate(()=>{
        if(asleep && (ctx.steering || time-start>3.2)) wake();
        sleep.position.y=-.28+.18*sin(time*3);
        if(asleep) {
          sleeper.position.y=height+.34+.027*sin(4*time);
          for(const side of [-1,1])sleeper.getObjectByName('eye'+side).scale.y=.04;
        }
      });
    }
    function rolling(fluff) {
      const g=group();
      if(fluff) {
        mods.hidden=true;
        oval(g,ivory,0,0,0,1);
        for(let i=0;i<30;i++) {
          const y=1-i/15, r=Math.sqrt(1-y*y);
          oval(g,i%3?cream:ivory,.93*r*cos(i*2.4),.93*y,.93*r*sin(i*2.4),.28);
        }
        for(const s of [-1,1]) oval(g,plum,s*.29,.19,1.14,.09,.14,.088);
        bake(g);
      } else {
        oval(g,mint,0,0,0,1.49,1.49,1.49,.23,true);
        for(let i=0;i<3;i++){
          const band=ring(g,[gold,pink,sky][i],0,0,0,1.46);
          band.rotation.set(PI/2*(i===1),PI/2*(i===2),0);
        }
      }
      mods.speed=fluff?1.75:1.5;
      const last=pos.clone();
      animate(() => {
        g.position.copy(pos); g.position.y+=fluff?1.09:1.27;
        g.rotation.z-=(pos.x-last.x);g.rotation.x+=pos.z-last.z;
        last.copy(pos);
      });
      route(path,fluff?'Roll through the lights':'Bowl over the striped pins','Park champion!',fluff?null:g=>{
        oval(g,ivory,0,.47,0,.26,.49,.26);oval(g,ivory,0,1,0,.19,.22,.19);coin(g,red,0,.82,0,.182,.065,.182);
      });
    }
    function boxes(tidy) {
      const crates=path.slice(0,4).map(([x,z],i)=>{
        const g=group(x,.47,z), c=rainbow[i];
        box(g,c,0,0,0,.47); box(g,cream,0,0,0,.064,.49,.484); box(g,cream,0,0,0,.486,.488,.056);
        return {g,x,z,moved:false};
      });
      if(tidy) {
        let snapping=false;
        hint('Bump into presents. Snap them back into place!','Snap',()=>{
          if(!crates.some(f=>f.moved))return ctx.say('Nudge a present first.');
          snapping=true;reward('Right back in place!');
        });
        animate(dt=>{
          let any=false;
          for(const f of crates){
            if(!snapping && !f.moved && near(f.g,1.13)) { f.moved=true;flash(f.g); }
            const target=f.moved && !snapping?1:0;
            f.g.rotation.z=mix(f.g.rotation.z,target*PI*.5,clamp(dt*8));
            f.g.position.x=mix(f.g.position.x,f.x+target,clamp(dt*8));
            if(snapping && f.g.rotation.z<.03)f.moved=false;
            if(f.moved)any=true;
          }
          if(!any)snapping=false;
        });
      } else {
        let lift=null;
        const grab=()=>{
          if(lift) {
            lift.g.position.y=.47; flash(lift.g);lift=null;
            reward('Moved by magic!');
            hint('Pick another present.','Lift',grab);
          } else {
            lift=crates.slice().sort((a,b)=>distance(a.g.position,pos)-distance(b.g.position,pos))[0];
            flash(lift.g,violet);hint('Walk to carry the floating gift.','Set down',grab);
          }
        };
        hint('Lift the closest gift with your mind.','Lift',grab);
        animate(dt=>{
          if(!lift)return;
          lift.g.position.lerp(vec(pos.x+1.3*sin(player.rotation.y),1.73+.18*sin(4*time),pos.z+1.3*cos(player.rotation.y)),clamp(dt*8));
        });
      }
    }
    function xray() {
      mods.phase=true;
      const home=ctx.town.home;
      home.traverse(o=>{
        if(!o.isMesh) return;
        const old=o.material;
        function ghost(material) {
          const m=own(material.clone()); m.transparent=true; m.opacity=.18; m.depthWrite=false;
          return m;
        }
        o.material=Array.isArray(old)?old.map(ghost):ghost(old);
        // The town also fades buildings each tick to keep the character visible.
        const ghosts=[].concat(o.material);
        animate(()=>ghosts.forEach(m=>{m.opacity=.18;m.transparent=true;m.depthWrite=false;}));
        cleanup.push(()=>o.material=old);
      });
      const prize=chest(-7,-5.46);
      const center=group(-7,0,-5.46); box(center,violet,0,.045,0,1.45,.04,1.28);
      for(const s of [-1,1])star(center,s*1.11,1,0);
      for(let i=0;i<14;i++)jewel(root,cream,-.5*i,.26,6-.79*i,.108,.21,.108,1,true);
      hint('Walk through your home’s walls to find a secret room.');
      animate(()=>{if(!paid && near(prize.g,1.56)) {prize.open();reward('A secret room!');hint('The secret room is yours.');}});
    }
    function clock(kind) {
      const g=group(-2.16,1.48,4.1);
      coin(g,cream,0,0,0,1.02,.12,1.02).rotation.x=1;
      ring(g,gold,0,0,0,1.03).rotation.x=1-PI/2;
      const hands=group(0,.12,.18,g); hands.rotation.x=1-PI/2;
      line(hands,plum,[0,0,0],[0,.88,0],.054); line(hands,plum,[0,0,0],[.5,0,0],.072);
      animate(dt=>{if(!mods.freeze)hands.rotateZ(-dt);});
      if(kind===0) {
        const bees=[0,1,2,3].map(()=>bee(root,0,1,0));
        let n=0;
        const toggle=()=>{
          mods.freeze=!mods.freeze;
          hint(mods.freeze?'Time stopped! Walk to a bee.':'Pause time to catch a flying bee.',mods.freeze?'Thaw':'Freeze',toggle);
        };
        toggle();
        animate(()=>bees.forEach((m,i)=>{
          if(!m.visible)return;
          if(!mods.freeze||m.position.x===0) {
            const a=ctx.clock*.91+i*PI*.5;
            m.position.set(4*cos(a),1.25+.22*sin(3*a),6+2.7*sin(a));
            m.rotation.y=-a;
          } else if(near(m,1.25)) {
            flash(m);m.visible=false;if(++n===1)reward('You caught a moment in time!');
          }
        }));
      } else if(kind===1) {
        let sequence=[],cursor=0;
        hint('Walk around and turn back time.','Rewind',()=>{
          if(cursor>0)return;
          sequence=ctx.history.slice(-38).filter(v=>!ctx.town.blocked?.(v.x,v.z));
          if(sequence.length<2)return ctx.say('Take a few more steps.');
          cursor=sequence.length;
          mods.speed=0;
        });
        animate(dt=>{
          if(cursor<=0)return;
          if(ctx.steering) {cursor=0;mods.speed=1;return;}
          cursor=max(0,cursor-dt*24);
          const v=sequence[Math.floor(cursor)] || sequence.at(-1);
          hands.rotateZ(dt*13); ctx.move(v.x,v.z);
          if(!cursor){mods.speed=1;reward('Time turned back!');}
        });
      } else {
        const change=lighting(0xffcc97,0xff8f77,.82);
        const set=i=>{
          hands.rotation.z=i?1.56:-1.56;
          if(i)change(0xb58dee,0xff804c,.59);
          else change(0xffdba9,0xffb37a,.98);
          flash(g); reward(i?'Sunset over the city!':'A fresh sunrise!');
        };
        const askTime=()=>ask('Set the magic clock',['Sunrise','Sunset'],set);
        hint('Choose a time for the whole city.','Set clock',askTime);askTime();
      }
    }
    function food(g,i) {
      if(i===0) {
        oval(g,red,0,0,0,.31,.32,.31);oval(g,leaf,.13,.3,0,.18,.06,.079).rotation.z=.31;
      } else if(i===1) {
        coin(g,0xd9904a,0,0,0,.32,.085,.32);
        for(let j=0;j<5;j++)oval(g,dark,.18*cos(1.26*j),.084,.18*sin(1.26*j),.043);
      } else {
        coin(g,cream,0,0,0,.23,.16,.23);
        oval(g,pink,0,.16,0,.26,.16,.26); oval(g,red,0,.31,0,.08);
      }
    }
    function picnic(split) {
      const friends=[buddy(7,-3.4,5),buddy(16,3.4,5),buddy(3,0,10)];
      const table=group(0,0,6);
      if(!split) {
        for(let i=-4;i<=4;i++) for(let j=-3;j<=3;j++) box(table,(i+j)%2===0?cream:pink,i*.58,.052,j*.58,.29,.018,.29);
        bake(table);
      }
      const bites=friends.map((_,i)=>{
        const item=group(split?2.13:(i-1)*1.29,split?1.6:.4,4.52);
        food(item,split?1:i); if(split)item.scale.setScalar(2.3);
        return item;
      });
      let stamp=null;
      hint(split?'One cookie for three hungry dragons!':'Invite friends to a sunny picnic.',split?'Split cookie':'Invite',()=>{
        stamp=time;
        flash(bites[0],pink); hint('Everyone gets a treat!');
      });
      animate(dt=>{
        if(stamp===null)return;
        const t=clamp((time-stamp)*.68);
        friends.forEach((f,i)=>{
          const v=f.model.position;
          towards(f,pos,2,dt,1.9); f.joy=t===1;
          const m=bites[i];
          const startX=split?2.13:(i-1)*1.29;
          m.position.set(mix(startX,v.x,t),mix(split?1.6:.4,1.2,t)+sin(PI*t),mix(4.52,v.z+.65,t));
          m.scale.setScalar(mix(split?2.3:1,1,t));
          if(t===1 && time-stamp>2.5)m.visible=false;
        });
        if(t===1)reward('A feast for friends!');
      });
    }
    function fruit() {
      const tree=group(-2.38,0,4.6);
      shadow(tree,0,0,4.6,2.44);
      line(tree,brown,[0,0,0],[0,2,0],.19);
      const fruits=[];
      for(let i=0;i<5;i++) {
        const x=i-2,y=3-abs(x)*.46,z=abs(x)*.66;
        line(tree,brown,[0,1,0],[x,y,z],.105);
        oval(tree,i%2?leaf:green,x,y+.29,z,.89,.65,.78);
        const f=group(x,y-.16,z+.75,tree);
        oval(f,[0xacc03b,red,0xe66bd4,0xff9035,0xfbea40][i],0,0,0,.28,.33,.28);
        if(i===2)for(let j=0;j<4;j++)oval(f,0x9852aa,.17*cos(j*1.56),-.22,.14*sin(j*1.56),.18);
        oval(f,leaf,.14,.29,0,.21,.057,.111);
        fruits.push(f);
      }
      animate(()=>tree.scale.setScalar(clamp(time*1.6+.02)));
      hint('Grow a tree with five kinds of fruit.','Pick fruit',()=>{
        const f=fruits.shift();
        if(!f)return;
        flash(f,green); f.visible=false;
        ctx.say('Found '+['a pear!','an apple!','grapes!','an orange!','a lemon!'][4-fruits.length]);
        if(!fruits.length){reward('A whole fruit basket!');hint('All five fruits picked!');}
      });
    }
    function callFriend() {
      let friend;
      const summon=()=>{
        const ids=[0,1,2].map(i=>(ctx.dragonIndex+1+7*i)%21);
        ask('Call a dragon friend',ids.map(id=>teas[id].name),i=>{
          if(friend)root.remove(friend.model);
          friend=buddy(ids[i],pos.x+2,pos.z-.33);
          friend.joy=true;flash(friend.model,mint);
          hint(teas[ids[i]].name+' will follow you.','Call again',summon);
          reward('A friend came to play!');
        });
      };
      hint('Call a friend to explore together.','Call',summon); summon();
      animate(dt => { if(friend)towards(friend,pos,4.7,dt,1.7); });
    }
    function mail(petal) {
      const pal=buddy(petal?20:14,3.8,5.8);
      const mail=group();
      const envelope=box(mail,ivory,0,0,0,.38,.24,.031);
      envelope.rotation.x=-.3;
      jewel(mail,pink,0,.02,.046,.11,.12,.038);
      if(!petal) bubble(mail,0,0,0,.61);
      const orbit=petal?petals(mail,pink,15,1.1):null;
      let start=-10, origin, reply;
      const send=()=>{
        const notes=petal?memories():['Tea at my place?','You’re a great friend!','Let’s play hide-and-seek!'];
        ask(petal?'Share a memory':'Choose a message',notes,i=>{
          start=time;origin=pos.clone();
          reply=petal?'“I love that story! Let’s make more memories.”':['“Yes! I’ll bring the cookies.”','“You make me smile too!”','“Ready or not, here I come!”'][i];
          hint('Follow your message through the air.');
        });
      };
      hint(petal?'Tell a story with petals.':'Send a bubble to Peppermint.','Send',send);
      mail.visible=false;
      if(orbit)orbit.visible=false;
      animate(()=>{
        if(!origin)return;
        const t=clamp((time-start)/2);
        mail.visible=true; if(orbit)orbit.visible=true;
        mail.position.copy(origin).lerp(pal.model.position,t); mail.position.y=1.34+sin(PI*t)*1.57;
        if(t===1) {
          flash(mail,pink); pal.joy=true; mail.visible=false; origin=null;
          if(orbit)orbit.visible=false;
          hint(reply,'Send again',send); reward('Delivered!');
        }
      });
    }
    function sleepBubbles() {
      const friends=[buddy(2,-3,6),buddy(10,3,5),buddy(16,.4,9)];
      const b=bubble(root,0,0,0,.59); b.visible=false;
      let target=null,n=0;
      hint('Send each little dragon to sleep.','Blow bubble',()=>{
        if(target||n>=3)return;
        target=friends.filter(f=>!f.asleep).sort((a,b)=>distance(pos,a.model.position)-distance(pos,b.model.position))[0];
        b.visible=true;b.position.copy(pos);b.position.y+=1.25;
      });
      animate(dt=>{
        if(!target)return;
        const v=target.model.position;
        b.position.lerp(vec(v.x,1,v.z),min(1,dt*2.7));
        if(distance(b.position,v)>.27)return;
        flash(b,sky);b.visible=false;
        target.asleep=true;
        const napTime=time, m=target.model;
        m.rotation.z=-1.25;m.position.x-=.44;m.position.y=.36;
        const dream=bubble(root,0,0,0,.18);dream.position.copy(v);
        animate(()=>{dream.position.y=1.67+.16*cos(time*3);dream.scale.setScalar(.17+.09*sin((time-napTime)*3));});
        target=null;
        if(++n===3){hint('Shh… all three dragons are asleep.');reward('Sweet dreams!');}
      });
    }
    function learn() {
      const f=buddy(17,2.65,6);
      let demo=Math.floor(3*random()),start=0,matched=false;
      const m=copyPlayer(); m.visible=false;
      const buttons=['Cartwheel','Twirl','High jump'];
      function attempt() {
        ask('Which trick did Jasmine do?',buttons,i=>{
          if(i!==demo){start=time; ctx.say('Watch one more time.');return;}
          reward('You learned a trick!');
          matched=true;start=time;
          hint('You learned the '+buttons[i].toLowerCase()+'!','Do trick',()=>start=time);
        });
      }
      hint('Watch Jasmine and copy the trick.','Copy trick',attempt);
      animate(()=>{
        const t=(time-start)%2.7;
        trick(f.model,demo,t);
        mods.hidden=m.visible=matched && time-start<1.13;
        if(m.visible){m.position.copy(pos); trick(m,demo,t);m.position.y+=pos.y;}
      });
    }
    function race(type) {
      if(type===0)mods.speed=1.88;
      const obstacles=type===1;
      route(path,obstacles?'Jump over each lit hurdle!':'Sprint through the green flags!','You finished the course!',(g,i)=>{
        const a=path[i-1]||[0,6], b=path[i];g.rotation.y=Math.atan2(b[0]-a[0],b[1]-a[1]);
        for(const s of [-1,1]) {
          coin(g,brown,s*.99,.76,0,.058,.76,.058);
          box(g,obstacles?pink:green,s*.76,1.33,0,.24,.18,.065);
        }
        if(obstacles)box(g,gold,0,.39,0,.98,.09,.071);
      },null,()=>!obstacles || pos.y>.41);
    }
    function tag() {
      const pals=[buddy(18,-3,6),buddy(14,3,5),buddy(4,0,8.7)];
      let count=0;
      hint('Tag three dragons by running up to them.');
      animate(dt=>pals.forEach((f,i)=>{
        if(f.joy)return;
        const a=.65*time+i*2.1;
        towards(f,vec(4.3*cos(a),0,6.5+3.12*sin(a)),2.35,dt);
        if(near(f.model,1.63)) {
          f.joy=true;f.walking=false;flash(f.model,pink);
          hint('Dragons tagged · '+(++count)+'/3');
          if(count===3)reward('Tag champion!');
        }
      }));
    }
    function hunt(foodGame) {
      const id=Math.floor(random()*3);
      const choices=[[-3,4.1],[3.82,6.14],[.15,9.4]];
      const [x,z]=foodGame?choices[id]:[6,10];
      const signal=group();
      const goal=vec(x,0,z);
      let reveal=false;
      if(foodGame) {
        const guest=place(root,Critters.keeper(2),-1.72,0,6);
        animate(()=>Critters.animate(guest,time,false,paid));
        choices.forEach(([x,z],i)=>{
          const stand=group(x,0,z);
          coin(stand,brown,0,.31,0,.27,.31,.27);
          coin(stand,cream,0,.63,0,.56,.069,.56);
          food(group(0,.98,0,stand),i);
        });
      } else {
        oval(root,brown,x,.064,z,.64,.16,.46);
      }
      for(let i=0;i<9;i++)jewel(signal,gold,0,0,0,.08,.168,.08,1,true);
      function sniff(){
        if(distance(pos,goal)>1.44) {
          reveal=true;ctx.say(foodGame?'Follow the scent to my favorite snack.':'The scent leads to some soft earth.'); return;
        }
        if(!foodGame) chest(x,z).open();
        signal.visible=false;
        const title=foodGame?['My favorite apple!','My favorite cookie!','My favorite cupcake!'][id]:'You dug up the treasure!';
        hint(title);reward(title);
      }
      hint(foodGame?'Find the visitor’s favorite snack.':'Sniff out a buried treasure.','Sniff',sniff);
      let close=false;
      animate(()=>{
        if(paid)return;
        signal.visible=reveal;
        const isNear=distance(pos,goal)<=1.44;
        if(isNear!==close) {
          close=isNear;
          hint(close?'That’s the spot!':'Follow your nose.',close?(foodGame?'Serve':'Dig'):'Sniff',sniff);
        }
        signal.children.forEach((o,i)=>{
          const t=((time*.52+i/9)%1);
          o.position.copy(pos).lerp(goal,t);
          o.position.y=.63+.35*sin(t*10);o.rotation.z=time*2;
        });
      });
    }
    function memories() {
      const notes=ctx.memories?.slice(0,3) || [];
      return notes.length ? notes : ['The day I met my dragon.','The first leaf in our garden.','Opening the tea shop together.'];
    }
    function rose() {
      const g=group(2,0,6);
      line(g,leaf,[0,0,0],[0,1.42,0],.06);
      for (const s of [-1,1])oval(g,green,s*.35,.61,0,.47,.11,.24).rotation.z=s*.5;
      for(let i=0;i<4;i++) {
        const f=flower(g,0,1.39+.124*i,.12*i,i%2?pink:red,.78-i*.141);
        f.rotation.z=.4*i;
      }
      bake(g);
      hint('Choose a moment to keep inside a rose.','Keep memory',()=>{
        const options=memories();
        ask('Keep a memory',options,i=>{
          const note=options[i].replace(/^Rose • /,'');
          ctx.memory('Rose • '+note); flash(g,pink); petals(g);
          reward('A memory saved at home!');
          hint('Your rose remembers…','Remember',()=>ask('A memory rose',[note],()=>{}));
        });
      });
    }

    // Same zero-based order as data.js and the portrait atlas.
    const spells = [
      [()=>wingFlight(0),()=>route(path,'Step on glowing berries!','Berry bounce!',g=>{
        oval(g,red,0,.31,0,.61,.34,.61);
        for(let i=0;i<7;i++)oval(g,pink,.39*cos(i*.9),.41,.39*sin(i*.9),.2);
        oval(g,green,0,.64,0,.28,.073,.153);bake(g);
      },()=>ctx.jump(1.39)),copies],
      [()=>talk()],
      [()=>dreams()],
      [()=>trail(0),shield,maze],
      [jewels],
      [()=>wingFlight(1),()=>care(0),drawStars],
      [vines,tools,()=>race(0)],
      [tiny,()=>wingFlight(2),()=>landing(false)],
      [snow,snowFriend,ice],
      [()=>care(1)],
      [()=>landing(true),()=>rest(0),()=>rolling(true)],
      [()=>boxes(false),xray,()=>boxes(true)],
      [()=>clock(0),()=>clock(1),()=>clock(2)],
      [()=>picnic(false),fruit,()=>picnic(true)],
      [callFriend,()=>trail(1),()=>mail(false)],
      [()=>care(2)],
      [sleepBubbles,()=>rest(1),()=>rest(2)],
      [()=>talk(true),()=>trail(2),learn],
      [()=>race(1),()=>rolling(false),tag],
      [()=>trail(3),()=>hunt(false),()=>hunt(true)],
      [()=>dreams(true),rose,()=>mail(true)]
    ];
    spells[d][p]();
    return api;
  }
})(window.THREE);
