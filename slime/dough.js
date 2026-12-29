/* A patch of elastic material. Rest coordinates (u,v) move with the slime,
   so a sprinkle and the dent beneath it stay together when pulled. */
(() => {
  'use strict';
  const N = 149, TOTAL = N * N, DX = 2.3 / (N-1);
  const { sin, cos, exp, sqrt, min, max, abs, hypot } = Math;
  const field = () => new Float32Array(TOTAL);
  const clamp = (x, lo, hi) => min(hi, max(lo, x));

  class Dough {
    constructor() {
      this.hands = new Map();
      for (const k of ['u','v','edge','height','marble','x','y','z','dx','dy','dz','vx','vy','vz','fx','fy','fz','dent','weight']) {
        this[k] = field();
      }
      for (let i = 0; i < TOTAL; i++) {
        const u = this.u[i] = this.x[i] = (i%N - (N-1)/2) * DX;
        const v = this.v[i] = this.y[i] = (Math.floor(i/N) - (N-1)/2) * DX;
        const a = Math.atan2(v,u);
        const r = hypot(u,v) / (1 + .046*cos(3*a+.9) + .045*cos(5*a-.6) + .022*sin(8*a+.1) + .009*cos(11*a));
        this.edge[i] = 1-r;
        // Ridges left by folding a long strand into a spiral.
        const x = u+.05*sin(v*4)+.025*cos(u*7-v*2), y = v+.045*sin(5*u+2*v);
        const radius = hypot(x,y);
        const phase = 18*radius - 2*Math.atan2(y,x) + .4*sin(8*y-4*x);
        const strength = min(1, radius*9) * clamp((1-r)*4, 0, 1);
        const fold = (.026*sin(phase) - .008*cos(phase*2+.9)) * strength;
        this.marble[i] = .5 + .33*sin(phase-.9)*strength + .17*cos(u*6+v*3);
        this.height[i] = .34*sqrt(max(0,1-r**4)) + fold + strength *
          (.009*sin(15*u-4*v)*cos(14*v+6*u) + .018*cos(7*v+3*u) + .003*sin(u*31+v*27)*cos(v*24-u*17));
      }
      this.reset();
    }

    reset() {
      this.hands.clear();
      for (const k of ['dx','dy','dz','vx','vy','vz','dent']) this[k].fill(0);
      this.x.set(this.u);
      this.y.set(this.v);
      this.z.set(this.height);
    }

    // The closest visible part of the sheet, including its moving edge.
    nearest(x,y) {
      let index = -1, best = Infinity;
      for (let i = 0; i < TOTAL; i+=2) {
        if(this.edge[i] < 0) continue;
        const d = (this.x[i]-x)**2 + (this.y[i]-y)**2;
        if(d < best) {best = d; index = i;}
      }
      return {i:index, distance:sqrt(best)};
    }

    grab(id, x, y) {
      const {i,distance} = this.nearest(x,y);
      if(distance > .125) return false;
      const hand = {x,y, u:this.u[i],v:this.v[i],age:0};
      this.hands.set(id, hand);
      this.press(hand.u,hand.v,1);
      return true;
    }

    press(u,v,amount) {
      // A poke leaves a deep dimple, a displaced ring and a travelling wave.
      for (let i=0; i<TOTAL; i++) {
        const d = ((this.u[i]-u)**2 + (this.v[i]-v)**2) * 64;
        if (d > 16) continue;
        const impulse = (.23*d-1) * exp(-.62*d);
        this.dent[i] = clamp(this.dent[i] + impulse*.19*amount, -.265,.08);
        this.vz[i] += impulse*1.7*amount;
      }
    }

    step(dt) {
      const {x,y,z,u,v,dx,dy,dz,vx,vy,vz,fx,fy,fz,dent,height,weight} = this;
      fx.fill(0); fy.fill(0); fz.fill(0);
      weight.fill(0);
      for(const h of this.hands.values()) {
        h.age += dt;
        let mx = h.x-h.u, my = h.y-h.v;
        const dist = hypot(mx,my);
        const extension = min(1,1.25/max(.001,dist));
        mx *= extension; my *= extension;
        const spread = 1/(.133 + min(1.1,dist)*.19);
        const push = .18 + .025*sin(h.age*10);
        for (let i=0; i<TOTAL; i++) {
          const a = u[i]-h.u, b = v[i]-h.v;
          const d = a*a+b*b;
          // Carry the material just ahead of the fingertip along with it.
          const along = max(0, a*mx+b*my);
          const w = exp(-d*spread/(1+along*7));
          weight[i] += w;
          const p = d*48, hole = exp(-p);
          fx[i] += w*mx + a*hole*.37;
          fy[i] += w*my + b*hole*.37;
          fz[i] += (p*.75-1)*hole*push - min(.11,dist*.12)*w;
        }
      }
      // Semi-implicit springs, with neighbouring heights coupled like a membrane.
      const stretch = this.hands.size ? 380 : 95;
      const damping = exp(-(this.hands.size ? 32 : 9)*dt);
      const dampingZ = exp(-14*dt), heal = exp(-dt*1.6);
      for(let i=N; i<TOTAL-N; i++) {
        const lap = dz[i-N]+dz[i+N]+dz[i-1]+dz[i+1]-4*dz[i];
        vz[i] = (vz[i] + (lap*1140 + (dent[i]+fz[i]-dz[i])*266)*dt) * dampingZ;
        dent[i] *= heal;
      }
      for(let i=0; i<TOTAL; i++) {
        // Two fingers pulling together should carry the same patch just once.
        const grips = max(1,weight[i]);
        vx[i] = (vx[i] + (fx[i]/grips-dx[i])*stretch*dt) * damping;
        vy[i] = (vy[i] + (fy[i]/grips-dy[i])*stretch*dt) * damping;
        dx[i] += vx[i]*dt;
        dy[i] += vy[i]*dt;
        dz[i] += vz[i]*dt;
        x[i] = u[i] + dx[i];
        y[i] = v[i] + dy[i];
        z[i] = max(.002, height[i] + dz[i]*min(1,max(0,this.edge[i])*9));
      }
    }
  }
  Dough.N = N;
  Dough.DX = DX;
  window.Dough = Dough;
})();
