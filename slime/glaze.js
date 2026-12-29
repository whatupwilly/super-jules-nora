/* Studio lighting on the moving mesh. The view looks down at the play mat. */
(() => {
  'use strict';
  const N = Dough.N, count = N*N;
  const vertex = `
    attribute vec3 position;
    attribute vec3 surface;
    attribute vec4 material;
    varying vec3 normal;
    varying vec4 uv;
    varying float height;
    uniform vec2 scale;
    void main(){
      gl_Position = vec4(position.x*scale.x, -position.y*scale.y, -position.z, 1.);
      uv = material;
      normal = surface;
      height = position.z;
    }`;
  const fragment = `
    precision highp float;
    varying vec3 normal;
    varying vec4 uv;
    varying float height;
    uniform vec3 dark;
    uniform vec3 color;
    uniform vec3 light;
    uniform float rainbow;
    uniform float gloss;

    float hash(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx)*.1031);
      p3 += dot(p3, p3.yzx+33.33);
      return fract((p3.x+p3.y)*p3.z);
    }
    float softbox(vec2 v,vec2 size,float softness) {
      vec2 d = abs(v)-size;
      return 1.-smoothstep(0.,softness,length(max(d,0.)));
    }

    void main() {
      if(uv.z < 0.) discard;
      vec2 p = uv.xy;
      float m = uv.w;
      vec3 n = normalize(normal);
      float edge = 1.-smoothstep(0.,.026,uv.z);
      float sky = dot(n,vec3(-.41,-.72,.56));
      float fresnel = pow(max(0.,1.-n.z),2.);
      float tint = .48 + .27*sky - p.y*.11 - p.x*.04 + .33*(m-.5) + (height-.27)*.72;
      vec3 under = dark, body = color, glow = light;
      if(rainbow>.5) {
        float t = (p.x*.46 + p.y*.31 + m*.25 - .18)*6.28;
        body = .675 + .325*cos(t - vec3(0.,2.09,4.19));
        under = body*vec3(.72,.43,.85);
        glow = mix(body,vec3(1.),.60);
      }
      float pool = 1.-smoothstep(.015,.245,height);
      vec3 gel = mix(under,body,smoothstep(-.16,.56,tint));
      gel = mix(gel,glow,smoothstep(.45,1.27,tint));
      gel = mix(gel,under,.59*pool+.25*edge);
      // Light travelling through the lip at the base of the slime.
      gel += (.14+.18*max(0.,n.y))*exp(-pow(abs(uv.z-.044)*27.,2.))*glow;
      gel += glow*.17*smoothstep(.17,.98,n.y)*(.45+.55*m);
      gel += vec3(.15,.15,.22)*fresnel;

      // A big soft window and a couple of crisp reflected strip lights.
      vec2 s = n.xy;
      vec2 q = mat2(.90,-.435,.435,.90) * s;
      float shine = .21*softbox(q-vec2(-.34,-.25),vec2(.19,.08),.23);
      shine += .62*softbox(q-vec2(-.40,-.27),vec2(.096,.022),.035);
      shine += .46*softbox(q-vec2(-.235,-.27),vec2(.020,.021),.03);
      shine += .26*softbox(s-vec2(.45,-.19),vec2(.025,.14),.07);
      shine += .6*pow(max(0.,dot(n,normalize(vec3(-.37,-.62,.65)))),85.);
      shine += .42*pow(max(0.,dot(n,normalize(vec3(.28,.66,.62)))),76.);
      shine += .65*pow(max(0.,dot(n,normalize(vec3(-.32,-.2,.94)))),180.);
      gel = mix(gel,vec3(1.,.998,1.),clamp(shine*gloss,0.,.97));

      // Air trapped at different depths, and fine suspended mica.
      vec2 cell = p*35.;
      vec2 key = floor(cell);
      vec2 b = fract(cell) - .5 + (vec2(hash(key),hash(key+13.1))-.5)*.54;
      float j = hash(key+2.32);
      float dist = length(b) / (.045+j*j*.168);
      if (j>.48 && dist<1.32) {
        gel *= 1.-.13*(1.-smoothstep(.55,1.25,dist));
        gel += (.065+.1*j)*(1.-smoothstep(.35,1.,dist)) + .32*exp(-dot(b+.055,b+.055)*345.);
      }
      float dust = hash(floor(p*220.));
      gel += (dust-.5)*.019 + step(.991,dust)*.21;
      gl_FragColor = vec4(gel, smoothstep(0.,.004,uv.z));
    }`;
  const rgb = hex => [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);

  function hardware(canvas) {
    const gl = canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false,depth:true});
    if(!gl) return null;
    function shader(type,source) {
      const s = gl.createShader(type);
      gl.shaderSource(s,source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      return s;
    }
    const prog = gl.createProgram();
    gl.attachShader(prog,shader(gl.VERTEX_SHADER,vertex));
    gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    gl.enable(gl.DEPTH_TEST);
    const mesh = new Float32Array(count*10);
    const verts = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,verts);
    gl.bufferData(gl.ARRAY_BUFFER,mesh.byteLength,gl.DYNAMIC_DRAW);
    for(const [name,size,start] of [['position',3,0],['surface',3,3],['material',4,6]]) {
      const index = gl.getAttribLocation(prog,name);
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index,size,gl.FLOAT,false,40,start*4);
    }
    const idx = [];
    for(let y=1; y<N-2; y++) for(let x=0;x<N-1;x++) {
      const i=y*N+x;
      idx.push(i,i+N,i+1,i+1,i+N,i+N+1);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW);
    const uniform = name => gl.getUniformLocation(prog,name);
    const locations = ['dark','color','light'].map(uniform);
    const scale = uniform('scale'), rainbow = uniform('rainbow'), gloss = uniform('gloss');
    return (d,style,sx,sy) => {
      const {x,y,z,u,v,edge,marble} = d;
      for(let i=N; i<count-N; i++) {
        const j = i*10;
        const ax = x[i+1]-x[i-1], ay = y[i+1]-y[i-1], az = z[i+1]-z[i-1];
        const bx = x[i+N]-x[i-N], by = y[i+N]-y[i-N], bz = z[i+N]-z[i-N];
        mesh[j] = x[i]; mesh[j+1]=y[i]; mesh[j+2]=z[i];
        mesh[j+3] = ay*bz-az*by;
        mesh[j+4] = az*bx-ax*bz;
        mesh[j+5] = ax*by-ay*bx;
        mesh[j+6] = u[i]; mesh[j+7] = v[i];
        mesh[j+8] = edge[i]; mesh[j+9] = marble[i];
      }
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(scale,sx*2/canvas.width,sy*2/canvas.height);
      gl.uniform1f(rainbow,style.rainbow ? 1 : 0);
      gl.uniform1f(gloss,style.gloss);
      locations.forEach((location,i)=>gl.uniform3fv(location,rgb(style.colors[i])));
      gl.bufferSubData(gl.ARRAY_BUFFER,0,mesh);
      gl.drawElements(gl.TRIANGLES,idx.length,gl.UNSIGNED_SHORT,0);
    };
  }

  // No WebGL required. Shade the same moving surface at grid resolution.
  function software(canvas) {
    const ctx = canvas.getContext('2d');
    return (d,style,sx,sy) => {
      const {x,y,z,edge,marble} = d;
      const [low,base,high] = style.colors.map(rgb);
      ctx.setTransform(sx,0,0,sy,canvas.width/2,canvas.height/2);
      ctx.clearRect(-canvas.width/sx,-canvas.height/sy,2*canvas.width/sx,2*canvas.height/sy);
      for (let i=N;i<count-N;i++) {
        if (edge[i]<0) continue;
        const a=(z[i+1]-z[i-1])/(2*Dough.DX), b=(z[i+N]-z[i-N])/(2*Dough.DX);
        const f=(.45*a+.78*b+.46)/Math.hypot(a,b,1);
        const lum=Math.min(1,Math.max(0,.36+.28*f+.3*marble[i]+.6*(z[i]-.23)));
        const shine=style.gloss*.8*Math.exp(-24*((a-.32)**2+(b-.47)**2));
        const c=base.map((v,k)=>{
          const col=style.rainbow ? .675+.325*Math.cos(6.28*(x[i]*.46+y[i]*.31+marble[i]*.25-.18)-2.09*k) : v;
          const t=lum<.5?low[k]+(col-low[k])*2*lum:col+(high[k]-col)*(2*lum-1);
          return Math.round(255*(t+(1-t)*shine));
        });
        ctx.fillStyle='rgb('+c.join(',')+')';
        ctx.beginPath();
        ctx.moveTo(x[i],y[i]);ctx.lineTo(x[i+1],y[i+1]);
        ctx.lineTo(x[i+N+1],y[i+N+1]);ctx.lineTo(x[i+N],y[i+N]);
        ctx.closePath();ctx.fill();ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.003;ctx.stroke();
      }
    };
  }

  window.Glaze = function(canvas) {
    const fallback = () => {
      const fresh = canvas.cloneNode(false);
      canvas.replaceWith(fresh);
      return software(fresh);
    };
    try {
      const paint=hardware(canvas);
      if (paint) return paint;
    } catch (error) {
      console.warn('Using 2D slime lighting',error);
      return fallback();
    }
    return software(canvas);
  };
})();
