/* The poured shell is one continuous surface. Voronoi pieces share edges
   so only the cracks made by a fingertip are visible. */
(() => {
  'use strict';
  const { PI, sin, cos, hypot, random } = Math;
  const sq = (a, b) => (a.u-b.u)**2 + (a.v-b.v)**2;

  // Keep the part of the outline closer to a than to b.
  function cut(poly, a, b) {
    const result = [];
    let prev = poly[poly.length-1], d = sq(prev,b) - sq(prev,a);
    for (const p of poly) {
      const e = sq(p,b) - sq(p,a);
      if ((d<0) !== (e<0)) {
        const t = d/(d-e);
        result.push({u:prev.u+(p.u-prev.u)*t, v:prev.v+(p.v-prev.v)*t});
      }
      if (e>=0) result.push(p);
      prev=p; d=e;
    }
    return result;
  }

  // Is the fingertip on this shard or overlapping an edge of it?
  function touches(poly,u,v,r) {
    let a = poly[poly.length-1], inside = false;
    for (const b of poly) {
      const du=b.u-a.u, dv=b.v-a.v;
      if ((a.v>v) !== (b.v>v) && u<a.u+du*(v-a.v)/dv) inside=!inside;
      const t=Math.max(0, Math.min(1, ((u-a.u)*du+(v-a.v)*dv)/(du*du+dv*dv || 1)));
      if ((u-a.u-t*du)**2 + (v-a.v-t*dv)**2 <= r*r) return true;
      a=b;
    }
    return inside;
  }

  function trace(path,points,close=true) {
    path.moveTo(points[0].x,points[0].y);
    for(let j=1; j<points.length; j++) path.lineTo(points[j].x,points[j].y);
    if(close) path.closePath();
  }

  // Hairline fractures fade to a point before the next chunk gives way.
  function fissure(path,line) {
    const end=line.length-1;
    for (const sign of [1,-1]) {
      for(let j=0; j<=end; j++) {
        const i=sign>0 ? j : end-j;
        const a=line[Math.max(0,i-1)], b=line[Math.min(end,i+1)];
        const dx=b.x-a.x, dy=b.y-a.y;
        const width=Math.min(line[0].exposed?1:i/end, line[end].exposed?1:1-i/end);
        const r=.006*sign*width/(hypot(dx,dy)||1);
        const x=line[i].x-r*dy, y=line[i].y+r*dx;
        if(sign>0 && j===0) path.moveTo(x,y);
        else path.lineTo(x,y);
      }
    }
    path.closePath();
  }

  function sample(field,{i,a,b}) {
    const j=i+Dough.N;
    return (1-b)*((1-a)*field[i]+a*field[i+1])+b*((1-a)*field[j]+a*field[j+1]);
  }

  // Cache bilinear weights on the elastic sheet, including along long edges.
  function grid(u,v) {
    const {N, DX} = Dough, x=u/DX+(N-1)/2, y=v/DX+(N-1)/2;
    return {i:Math.floor(y)*N+Math.floor(x), a:x%1, b:y%1};
  }

  class Wax {
    constructor(dough) {
      this.dough = dough;
      this.clear();
    }

    clear() {
      this.remaining = this.total = 0;
      this.cells = [];
      this.seams = [];
      this.points = [];
      this.chips = [];
      this.glints = [];
    }

    pin(u,v) {
      const p = {u,v, x:u,y:v, id:this.points.length, ...grid(u,v)};
      this.points.push(p);
      return p;
    }

    follow() {
      const {x,y}=this.dough;
      for (const p of this.points) {
        p.x = sample(x,p);
        p.y = sample(y,p);
      }
    }

    pour(hex='#ffa0ca') {
      this.clear();
      if(hex.length===4) hex='#'+hex.slice(1).split('').map(c=>c+c).join('');
      const rgb = [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
      const tint = (mix,opacity) => 'rgba('+rgb.map(c=>Math.round(255-(255-c)*mix)).join(',')+','+opacity+')';
      this.tint = tint;
      const phase=random()*PI*2;
      const rim = Array.from({length:240},(_,i)=>{
        const a=i*PI/120, u=cos(a), v=sin(a);
        // Sample the underlying outline to leave a border of exposed slime.
        const edge=1/(1-sample(this.dough.edge,grid(u,v)));
        const r=edge*(.848+.041*sin(6*a+phase)+.032*cos(9*a)+.024*sin(13*a-phase));
        return {u:r*u,v:r*v};
      });
      // Little streaks of reflected window light on the rounded rim.
      for (const [start,span,width] of [[123,9,.015],[142,12,.03],[157,1,.024],[171,7,.013],[211,4,.013],[23,11,.012],[39,2,.018]]) {
        const line=rim.slice(start,start+span+1).map(({u,v})=>this.pin(u*.927,v*.927));
        this.glints.push({line,width});
      }
      const seeds = [];
      for (let i=0; i<78; i++) {
        const a=i*2.39996+phase, r=.845*Math.sqrt((i+.5)/78);
        seeds.push({u:r*cos(a)+.075*(random()-.5), v:r*sin(a)+.075*(random()-.5)});
      }
      const vertices = new Map(), edges = new Map();
      const corner = ({u,v}) => {
        const key=Math.round(u*1e6)+','+Math.round(v*1e6);
        if (!vertices.has(key)) vertices.set(key,this.pin(u,v));
        return vertices.get(key);
      };
      for (const seed of seeds) {
        let poly = rim;
        for(const other of seeds) {
          if(seed!==other) poly=cut(poly,seed,other);
          if (!poly.length) break;
        }
        if (poly.length<3) continue;
        const corners=poly.map(corner), points=[];
        const cell={points,broken:false};
        let a = corners[corners.length-1];
        for (const b of corners) {
          if(a===b) continue;
          const key=a.id<b.id ? a.id+':'+b.id : b.id+':'+a.id;
          let seam=edges.get(key);
          if(!seam) {
            const line=[a], du=b.u-a.u, dv=b.v-a.v, n=Math.ceil(hypot(du,dv)/.05);
            for(let i=1; i<n; i++) {
              const bend=(random()-.5)*.125;
              line.push(this.pin(a.u+du*i/n+dv*bend, a.v+dv*i/n-du*bend));
            }
            line.push(b);
            seam={line,first:cell};
            edges.set(key,seam);
            points.push(...line.slice(1));
          } else {
            seam.second=cell;
            points.push(...seam.line.slice(0,-1).reverse());
          }
          a=b;
        }
        if(points.length>=3) this.cells.push(cell);
      }
      this.seams = [...edges.values()];
      this.remaining=this.total=this.cells.length;
      this.follow();
    }

    crack(u,v,r=.12) {
      if(!this.remaining) return 0;
      let hits=0;
      for(const c of this.cells) {
        if(c.broken || !touches(c.points,u,v,r)) continue;
        c.broken=true;
        hits++;
        let x=0,y=0;
        for(const p of c.points) {
          p.exposed=true;
          x+=p.x; y+=p.y;
        }
        x/=c.points.length; y/=c.points.length;
        const a=random()*PI*2;
        const path = new Path2D();
        trace(path,c.points);
        this.chips.push({path,x,y,t:0, speed:2.7+random()*1.5, spin:random()*5-2.5,
          vx:.17*cos(a), vy:.18*sin(a)-.12});
      }
      this.remaining-=hits;
      return hits;
    }

    draw(ctx,dt=1/60) {
      if(!this.remaining && !this.chips.length) return;
      ctx.save();
      ctx.lineJoin=ctx.lineCap='round';
      if(this.remaining) {
        this.follow();
        const coat = new Path2D(), edge=new Path2D(), cracks=new Path2D();
        for(const c of this.cells) if(!c.broken) trace(coat,c.points);
        for(const {first,second,line} of this.seams) {
          if ((second ? second.broken : true) !== first.broken) trace(edge,line,false);
          else if (!first.broken && (line[0].exposed || line[line.length-1].exposed)) fissure(cracks,line);
        }
        const face=ctx.createRadialGradient(-.31,-.49,.045,-.12,-.15,1.1);
        face.addColorStop(0,this.tint(.05,.87));
        face.addColorStop(.45,this.tint(.36,.69));
        face.addColorStop(.88,this.tint(.59,.64));
        face.addColorStop(1,this.tint(.28,.87));

        const stroke=(path,color,width,dy=0)=>{
          ctx.save();
          ctx.translate(0,dy);
          ctx.strokeStyle=color;
          ctx.lineWidth=width;
          ctx.stroke(path);
          ctx.restore();
        };
        stroke(edge,'rgba(80,14,75,.21)',.035,.019);
        stroke(edge,this.tint(.9,.96),.022,.01);
        ctx.fillStyle=face;
        ctx.fill(coat);
        stroke(edge,'rgba(255,255,255,.77)',.009,-.003);
        ctx.save();
        ctx.clip(coat);
        for(const {line,width} of this.glints) {
          const shine=new Path2D();
          trace(shine,line,false);
          stroke(shine,'rgba(255,255,255,.78)',width);
        }
        ctx.restore();
        stroke(cracks,'rgba(255,255,255,.88)',.008,.006);
        ctx.fillStyle='rgba(97,28,82,.73)';
        ctx.fill(cracks);
      }

      for(let i=this.chips.length-1; i>=0; i--) {
        const c=this.chips[i];
        c.t+=dt*c.speed;
        const t=c.t;
        if(t>=1) {this.chips.splice(i,1);continue;}
        ctx.save();
        ctx.translate(c.x+c.vx*t,c.y+c.vy*t+.34*t*(t-1));
        ctx.rotate(t*c.spin);
        ctx.scale(1-t*t,(1-t*t)*cos(t*4));
        ctx.translate(-c.x,-c.y);
        ctx.fillStyle=t<.4 ? this.tint(.27,.97) : this.tint(.64,.94);
        ctx.strokeStyle='rgba(255,255,255,.86)';
        ctx.lineWidth=.012;
        ctx.fill(c.path);
        ctx.stroke(c.path);
        ctx.restore();
      }
      ctx.restore();
    }
  }
  window.Wax=Wax;
})();
