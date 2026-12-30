// My Little Squishies. Models use the same coordinates for sculpting, face paint and pokes.
window.Toy = (() => {
  const T = window.THREE, PI = Math.PI, TAU = 2*PI, W = 2.4
  const {sin, cos, pow, abs, max, min, sqrt} = Math
  const clamp = (n,a,b) => min(b,max(a,n))
  const canvas = size => {const c = document.createElement('canvas'); c.width = c.height = size; return c}
  const basic = {shape:'dumpling', color:'#ffb4cd', eyes:'sparkle', mouth:'smile', feel:'soft'}
  function key(p) {
    return JSON.stringify([p.shape,p.color,p.eyes,p.mouth,p.path,p.faceInk,p.accessory,p.ears,p.print])
  }
  const validInk = data => /^data:image\/png;base64,[A-Za-z0-9+\/=]+$/.test(data)
  const ears = p => p.shape==='dumpling'?p.ears:p.shape

  // Project the same diagonal bands across the bun, ears and paws. In 3D
  // the colors travel with the vertices through every spin and squeeze.
  function bands(p) {
    if(p.print==='prism')return ['#ff75b8','#ff9395','#ffdc78','#96f5c2','#70deff','#ba94ff','#ff87d5']
    if(p.print==='galaxy')return ['#3dcfff','#5355e7',p.color,'#f491e9','#975dff','#4468ee','#48eaff']
  }
  function dye(geo,colors) {
    const pos=geo.getAttribute('position'), palette=colors.map(c=>new T.Color(c))
    const tint=new T.Color(), rgb=new Float32Array(pos.count*3)
    for(let i=0;i<pos.count;i++){
      const t=clamp(.5+.5*(pos.getX(i)-pos.getY(i)),0,1)*(palette.length-1)
      const j=min(Math.floor(t),palette.length-2)
      tint.copy(palette[j]).lerp(palette[j+1],t-j).toArray(rgb,i*3)
    }
    geo.setAttribute('color',new T.BufferAttribute(rgb,3))
  }

  // A soft relief made from an arbitrary silhouette. Diffuse a pressure field
  // through the outline to round the edges without filling in any concavities.
  function pillow(p) {
    const N = 99, c = canvas(N), g = c.getContext('2d')
    g.translate(N/2,N/2)
    g.scale(N*.45,N*.45)
    g.beginPath()
    if(p.shape === 'star') {
      for(let j=0; j<10; ++j) {
        const a = j*PI/5-PI/2, r = j%2 ? .53 : .855
        g.lineTo(cos(a)*r,sin(a)*r)
      }
      g.closePath();g.lineJoin = 'round'; g.lineWidth=.35; g.stroke()
    } else if (p.shape === 'heart') {
      g.moveTo(0,-.47)
      g.bezierCurveTo(-.55,-1.24,-1.47,-.29,-.69,.39)
      g.bezierCurveTo(-.06,.98,.06,.98,.69,.39)
      g.bezierCurveTo(1.47,-.29,.55,-1.24,0,-.47)
    } else if (p.shape === 'cloud') {
      for(const [x,y,r] of [[0,-.15,.62],[.51,.12,.54],[-.51,.12,.54],[0,.26,.5]]) {
        g.moveTo(x+r,y); g.arc(x,y,r,0,TAU)
      }
    } else if(p.path?.length > 2) {
      for(const [x,y] of p.path) g.lineTo(x*2-1,y*2-1)
    } else g.arc(0,0,.91,0,TAU)
    g.fill()
    const pix = g.getImageData(0,0,N,N).data
    const size = N*N, h = new Float32Array(size), index = new Int32Array(size).fill(-1)
    const live = []
    for(let i=N; i<size-N; ++i) if(pix[i*4+3]>100) live.push(i)
    if(live.length < 16) return new T.SphereGeometry(.88,64,48)
    let high=0
    for(let k=0;k<260;k++) {
      for(const i of live) {
        h[i]=(1+h[i-1]+h[i+1]+h[i-N]+h[i+N])*.25
        high = max(high,h[i])
      }
    }
    const pts=[], tri=[], connected=[]
    for(const i of live) {
      index[i]=pts.length/3
      const x=(i%N-N/2+0.5)*W/N*.95,y=(N/2-Math.floor(i/N)-.5)*W/N*.95
      const z=.65*sqrt(h[i]/high)
      pts.push(x,y,z,x,y,-z)
      connected.push([],[])
    }
    function face(a,b,c) {
      tri.push(a,b,c)
      connected[a].push(b); connected[b].push(c); connected[c].push(a)
    }
    // Build the top and bottom and join every boundary edge.
    const edges = new Set(), radix = pts.length/3
    function edge(a,b) { if(!edges.delete(b*radix+a)) edges.add(a*radix+b) }
    function pair(a,b,c) {
      face(a,b,c); face(c+1,b+1,a+1)
      edge(a,b);edge(b,c);edge(c,a)
    }
    for(const i of live) {
      let a=index[i],b=index[i+1],c=index[i+N],d=index[i+N+1]
      if(b>=0 && c>=0) {pair(a,c,b); if(d>=0)pair(b,c,d)}
      else if(d>=0 && b>=0) pair(a,d,b)
      else if(d>=0 && c>=0) pair(a,c,d)
      if(index[i-1]<0 && c>=0 && index[i+N-1]>=0) pair(a,index[i+N-1],c)
    }
    for(const e of edges) {
      let a=Math.floor(e/radix),b=e%radix
      face(b,a,a+1);face(b,a+1,b+1)
    }
    for(let k=0;k<13;k++) {
      const orig = pts.slice()
      connected.forEach((near,i)=>{
        if(!near.length)return
        for(let j=0;j<3;j++){
          let sum=0
          for(const id of near)sum+=orig[id*3+j]
          pts[3*i+j]=.4*orig[3*i+j]+.6*sum/near.length
        }
      })
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
    geo.setIndex(tri);geo.computeVertexNormals()
    return geo
  }

  function loft(fn,n=64,m=48) {
    const pts=[],tri=[],crease=[]
    const idx=(i,j)=>j===0?0:j===m?n*(m-1)+1:(j-1)*n+i%n+1
    for(let j=0;j<=m;j++) {
      const v=(j/m-.5)*PI
      for(let i=0;i<(j===0||j===m?1:n);i++) {
        const [x,y,z,shade=0] = fn(i/n*TAU,sin(v),max(0,cos(v)))
        pts.push(x,y,z);crease.push(shade)
      }
    }
    for(let j=0;j<m;j++)for(let i=0;i<n;i++) {
      const a=idx(i,j),b=idx(i+1,j),c=idx(i,j+1),d=idx(i+1,j+1)
      if(j>0)tri.push(a,b,c)
      if(j+1<m)tri.push(b,d,c)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
    geo.setAttribute('crease',new T.Float32BufferAttribute(crease,1))
    geo.setIndex(tri);geo.computeVertexNormals()
    return geo
  }

  function model(p, add) {
    const color=p.color
    function ball(hex,x,y,z,w,h,d,a=0) {
      add(new T.SphereGeometry(1,36,24).scale(w,h,d).rotateZ(a).translate(x,y,z),hex)
    }
    function leaf(x,y,z,a,r,color) {
      const geo=loft((u,t,c)=>[.119*sin(u)*c,.25*t,.085*cos(u)*c],32,20)
      add(geo.scale(r,r,r).rotateZ(a).translate(x,y,z),color)
    }
    const kind=p.shape
    if(['custom','heart','star','cloud'].includes(kind))add(pillow(p))
    else if(kind==='donut')add(new T.TorusGeometry(.61,.43,48,80))
    else if(kind==='flower') {
      for(let i=0;i<8;i++) {
        const a=i*PI/4
        ball(color,.655*sin(a),.655*cos(a),0,.315,.39,.31,-a)
      }
      add(new T.SphereGeometry(.593,56,40).scale(1,1,.77).translate(0,0,.265),'#ffda73',true)
    } else if(kind==='strawberry') {
      add(loft((u,t,c)=>{
        const r=.854*c*(1+.355*t)
        return [r*sin(u),.86*t-.038,r*cos(u)*.87]
      }))
      for(let i=-2;i<=2;i++)leaf(-.188*i,.865-.055*i*i,.363,i*1.15,1.25,'#9bd773')
    } else if(kind==='ball') add(new T.SphereGeometry(.884,64,48))
    else {
      const bun=kind==='dumpling', bunny=kind==='bunny', animal=ears(p)
      if(bun) {
        add(loft((u,t,c)=>{
          const top=max(0,t), phase=(u-top*top*.79)*10+.55
          const pleat=pow(.5+.5*cos(phase),1.7)
          const fold=pleat*(1-top**97)
          const r=1.014*pow(c,.78)*(1-.175*t-.04*top*top-.176*fold*top**4)
          const y=.792*t-.028+top**16*.134-.109*top**100-.133*fold*top**5
          return [r*sin(u),y,r*cos(u)*.896, min(1,pleat*(top**5)*1.18+top**28*.38)]
        },160,64))
      } else {
        add(loft((u,t,c)=>{
          const r=pow(c,.82)*(.976-.068*t)*(bunny?.92:1)
          return [r*sin(u),t*(bunny?.672:.74)-(bunny?.198:.092),r*cos(u)*.89]
        }))
      }
      for (let s of [-1,1]) {
        if(animal==='bear') {
          ball(color,.641*s,.56,-.01,.352,.35,.26)
          ball('#ffbfbb',.641*s,.56,.107,.244,.246,.188)
        }
        if(animal==='bunny') {
          const x=(bun?.48:.376)*s
          ball(color,x,.53,-.07,.246,.573,.219,-.18*s)
          ball('#ffafa9',x,.55,.045,.151,.421,.142,-.18*s)
        }
        if(animal==='cat') {
          const ear=(size,y,z)=>loft((u,t,c)=>{
            const w=.31*pow(c,.72)*(1-.5*t)*size
            return [.603*s+.079*s*t+w*sin(u),y+.41*size*t,z+w*.66*cos(u)]
          })
          add(ear(1,bun?.56:.47,0),color)
          add(ear(.63,bun?.566:.476,.10),'#ffacae')
        }
        const x=bunny?.819:.928
        ball(color,x*s,-.393,.394,.154,.207,.139,.44*s)
        ball(color,.521*s,-.726,.462,.209,.141,.252,-.14*s)
      }
    }
    const top=({custom:.79,cat:.575,cloud:.73,donut:.91,flower:.91,star:.91,heart:.60,bunny:.455,bear:.619})[kind] || .82
    if(p.accessory==='bow') {
      const x=.476,y=top-.10,z=.566
      for(let s of [-1,1]) {
        ball('#ff5488',x+s*.173,y-.05*s,z,.178,.149,.105,-.30)
        ball('#eb416a',x+s*.095,y-.148,z-.08,.078,.166,.056,s*.43-.22)
      }
      ball('#ffbd4f',x,y,z+.084,.105,.105,.09)
    } else if(p.accessory==='sprout') {
      for(let s of [-1,1])leaf(s*.142,top+.069,.247,-s*1.01,.95,s<0?'#82d569':'#bee956')
    } else if(p.accessory==='crown') {
      const y=min(top,.765),z=top>.84?.376:.253
      add(loft((u,t,c)=>{
        const r=.33+.047*t, tip=pow(.5+.5*cos(5*u),2.1)
        return [r*sin(u),y+.085+t*.125+.135*tip*(.5+t*.5),z+r*.57*cos(u)]
      }), '#ffbf35')
      for(let i=0;i<5;i++)ball('#ffe790',.377*sin(i*TAU/5),y+.34,z+.214*cos(i*TAU/5),.054,.054,.054)
    }
  }

  // A hand-drawn shape can be narrow or hollow in the middle. Look for a
  // patch large enough for a face, preferring an area near the center.
  const placements = new WeakMap()
  function fitFace(p) {
    if(!p.path?.length)return [0,0,.75]
    if(placements.has(p.path))return placements.get(p.path)
    const c=canvas(64),g=c.getContext('2d')
    g.translate(32,32);g.scale(32,32);path(g,p);g.fill()
    const pixels=g.getImageData(0,0,64,64).data
    const inside=(x,y)=>x>=0&&y>=0&&x<64&&y<64&&pixels[4*(64*y+x)+3]>150
    let score=-Infinity, best=[0,0,.75]
    for(let j=2;j<64;j+=2)for(let i=2;i<64;i+=2) {
      if(!inside(i,j))continue
      let w=1
      outer:for(;w<17;w++){
        const h=Math.ceil(.41*w)
        for(let x=-w;x<=w;x++){
          if(!inside(i+x,j-h)||!inside(i+x,j+h))break outer
        }
        for(let y=1-h;y<h;y++){
          if(!inside(i-w,j+y)||!inside(i+w,j+y))break outer
        }
      }
      const weight=w-Math.hypot(i-32,j-32)*.16
      if(weight>score){
        score=weight
        best=[(i-32)/32,(j-32)/32,w/22]
      }
    }
    placements.set(p.path,best)
    return best
  }

  // Keep the center clear for the face. Fixed positions make the pattern
  // stay in place when the eyes blink or a portrait is drawn at a new size.
  function paintPrint(g,kind) {
    const spots=[[-.77,-.15],[-.55,-.37],[-.36,-.25],[-.19,-.46],[0,-.27],[.17,-.52],
      [.34,-.34],[.52,-.25],[.74,-.18],[.88,.055],[-.9,.07],[-.63,.41],
      [-.43,.49],[-.24,.365],[-.17,.64],[.015,.475],[.18,.615],[.33,.385],[.6,.478]]
    if(kind==='sprinkles'){
      const sugar=['#ff4f90','#ffe353','#9865ff','#fffbee','#28dfc6','#ff9344']
      spots.forEach(([x,y],i)=>{
        g.save();g.translate(x,y);g.rotate(i*2.35+.39)
        g.lineWidth=.053;g.beginPath();g.moveTo(-.034,0);g.lineTo(.034,0)
        g.strokeStyle=sugar[i%sugar.length];g.stroke()
        g.strokeStyle='#ffffff99';g.lineWidth=.011
        g.beginPath();g.moveTo(-.024,-.01);g.lineTo(.005,-.01);g.stroke();g.restore()
      })
      return
    }
    if(kind==='galaxy'){
      for(const [x,y] of [[.285,-.377],[-.22,.523]]){
        g.save();g.translate(x,y);g.rotate(-.27);g.scale(1,.38)
        const halo=g.createRadialGradient(0,0,0,0,0,.56)
        halo.addColorStop(0,'#fffde5de');halo.addColorStop(.33,'#7affff8f');halo.addColorStop(1,'#589cff00')
        g.fillStyle=halo;g.fillRect(-.56,-.56,1.12,1.12)
        for(let i=1;i<136;i++){
          const r=i*.0042,a=r*13+(i%2?PI:0)
          g.beginPath();g.arc(cos(a)*r,sin(a)*r,.012+.009*cos(i*1.9),0,TAU)
          g.fillStyle=i%3?'#fffeebbf':'#adffff';g.fill()
        }
        g.restore()
      }
    }
    const glint=new Path2D('M0 -1Q.12 -.11 .8 0Q.12 .1 0 1Q-.12 .1 -.8 0Q-.12 -.11 0 -1')
    const star=new Path2D('M0 -1L.31 -.39L.95 -.31L.47 .17L.59 .81L0 .51L-.59 .81L-.47 .17L-.95 -.31L-.31 -.39Z')
    spots.forEach(([x,y],i)=>{
      const gold=i%5===1&&kind!=='prism'
      const size=gold?.076:i%4===0?.071:i%3===0?.047:.024
      g.save();g.translate(x,y);g.scale(size,size);g.rotate(.36*sin(i*2))
      g.fillStyle=gold?'#ffe963':'#fffff5'
      g.strokeStyle=gold?'#ffab43':'#fff7cb99';g.lineWidth=gold?.31:.18
      g.stroke(gold?star:glint);g.fill(gold?star:glint)
      g.restore()
    })
  }

  // Paint supplies a decal and is also used by the software renderer.
  function paint(g,p,ink,blink=false) {
    function oval(x,y,w,h,c,a=0) {
      g.beginPath();g.ellipse(x,y,w,h,a,0,TAU);g.fillStyle=c;g.fill()
    }
    function line(d,w,c) {
      g.lineWidth=w;g.strokeStyle=c;g.stroke(new Path2D(d))
    }
    const dark='#482333', shape=p.shape
    const [offset,center,scale]=shape==='custom'?fitFace(p):[
      0,
      ({donut:.52,ball:.015,heart:.004,bunny:.185,bear:.135,flower:0,star:.014,cloud:.115,strawberry:.022})[shape]??.046,
      ({flower:.662,star:.727,donut:.627,heart:.805,strawberry:.863})[shape]||1
    ]
    g.save()
    g.lineCap='round';g.lineJoin='round'
    if(p.print)paintPrint(g,p.print)
    if(shape==='strawberry') {
      for(let i=0;i<6;i++)for(let j=-3;j<=3;j++){
        const x=(j+i%2*.5)*.277,y=i*.206-.55
        if(abs(x)<.578&&abs(y)<.287||abs(x)>.714-.28*y)continue
        oval(x,y,.036,.058,'#ffedaa',-x*.49)
      }
    }
    if(shape==='donut') {
      for(let i=0;i<41;i++){
        const a=i*2.4,r=.58+.285*abs(sin(i*1.72)),x=r*sin(a),y=r*cos(a)
        if(y>.29&&abs(x)<.50)continue
        g.save();g.translate(x,y);g.rotate(i*1.81)
        line('M-.036 0H.036',.054,['#ffe991','#fc6289','#fff4dc','#59ddd6','#bd83f5'][i%5])
        g.restore()
      }
    }
    g.translate(offset,center);g.scale(scale,scale)
    for(let s of [-1,1]) {
      g.save()
      g.scale(s,1)
      const bg=g.createRadialGradient(.536,.138,0,.536,.138,.217)
      bg.addColorStop(0,'#ff5586bc');bg.addColorStop(.55,'#ff669484');bg.addColorStop(1,'#ff87a900')
      g.save();g.translate(0,.048);g.scale(1,.654);oval(.536,.138,.22,.21,bg);g.restore()
      if(!p.faceInk) {
        line('M.5 .113l-.019 .044M.558 .113l-.019 .044M.616 .113l-.019 .044',.014,'#ffe3d990')
        if(ears(p)==='cat')line('M.637 .04L.778 .024M.66 .107l.131 .027',.021,dark)
      }
      g.restore()
    }
    if(p.faceInk){
      g.restore()
      if(ink)g.drawImage(ink,-.72,-.72,1.44,1.44)
      g.save();g.translate(offset,center);g.scale(scale,scale)
    } else {
      for(let s of [-1,1]) {
        const x=.361*s
        g.save();g.translate(x,0)
        if(blink||p.eyes==='sleepy') {
          line('M-.105 0Q0 .117 .105 0',.044,dark)
        } else if(p.eyes==='happy'||(s===1&&p.eyes==='wink')) {
          line('M-.104 .034Q0 -.123 .104 .034',.048,dark)
        } else if(p.eyes==='love') {
          g.fillStyle='#dc2864'
          g.fill(new Path2D('M0 -.068C.086 -.20 .235 -.035 0 .121C-.235 -.035 -.086 -.2 0 -.068'))
          oval(-.061,-.055,.029,.022,'#ffdfeb')
        } else {
          if(p.eyes==='dot')g.scale(.67,.67)
          const grad=g.createLinearGradient(0,-.126,0,.131)
          grad.addColorStop(0,'#573145');grad.addColorStop(.46,'#291626');grad.addColorStop(.88,'#703746');grad.addColorStop(1,'#945045')
          oval(0,0,.112,.131,'#ffefd4a1')
          oval(0,-.006,.112,.131,dark)
          oval(0,-.008,.099,.118,grad)
          oval(-.037,-.063,.045,.041,'#fff')
          oval(.042,.046,.020,.019,'#fff9f4')
          oval(-.018,.08,.031,.013,'#ffac9977')
          if(p.eyes==='sparkle'){
            g.fillStyle='#fffbe2'
            g.fill(new Path2D('M.059 -.091Q.062 -.059 .089 -.054Q.062 -.051 .059 -.017Q.054 -.051 .028 -.054Q.054 -.059 .059 -.091'))
            oval(-.058,.032,.010,.010,'#fff5cc')
          }
        }
        g.restore()
      }
      g.save();g.translate(0,.063)
      if(p.mouth==='smile')line('M-.096 .003C-.078 .115 .078 .115 .096 .003',.039,dark)
      if(p.mouth==='tiny')line('M-.051 .013Q0 .09 .051 .013',.029,dark)
      if(p.mouth==='cat')line('M-.129 .025Q-.061 .105 0 0Q.061 .105 .129 .025',.033,dark)
      if(p.mouth==='o')oval(0,.036,.061,.07,dark)
      if(p.mouth==='tongue'){
        oval(.034,.072,.062,.084,dark);oval(.034,.069,.045,.068,'#ff7391')
        line('M-.112 0Q0 .065 .112 0',.037,dark)
      }
      if(p.mouth==='open'){
        const path = new Path2D('M-.122 0C-.113 -.034 .113 -.034 .122 0C.12 .201 -.12 .201 -.122 0')
        g.fillStyle=dark;g.fill(path);g.clip(path)
        oval(.017,.162,.104,.083,'#ff809a')
      }
      g.restore()
    }
    if(p.accessory==='glasses') {
      for(let s of [-1,1]) {
        g.beginPath();g.arc(.361*s,0,.218,0,TAU)
        g.lineWidth=.033;g.strokeStyle='#643578';g.stroke()
        oval(.31*s,-.138,.043,.018,'#ffffffbd',.1)
      }
      line('M-.137 0Q0 -.101 .137 0',.023,'#643578')
    }
    g.restore()
  }

  // Deform each part in toy space. Reconstruct both tangents after the
  // deformation, so a finger creates a dimple with its own light and shadow.
  const vertex = `
    attribute float crease;
    #ifdef USE_COLOR
      varying vec3 base;
    #endif
    uniform vec3 poke;
    uniform vec2 pull;
    uniform vec3 pinch;
    uniform float squash;
    varying vec3 point, norm;
    varying float dent,fold;
    vec3 bend(vec3 p){
      float k=exp(-7.*dot(p.xy-poke.xy,p.xy-poke.xy))*smoothstep(-.1,.35,p.z);
      float d=exp(-3.2*dot(p.xy-poke.xy,p.xy-poke.xy));
      p.xy -= (p.xy-poke.xy)*poke.z*k*.31;
      p.z -= poke.z*k*.51;
      p.xy += pull*(.14+.86*d);
      // Stretch along the two-finger axis and compress across it.
      p.xy += pinch.z*(1.27*pinch.xy*dot(pinch.xy,p.xy)-.27*p.xy);
      p.z *= 1.-pinch.z*.31;
      p.xz *= vec2(1.+squash*.33,1.+squash*.48);
      p.y -= (.84+p.y)*squash;
      return p;
    }
    void main(){
      #ifdef USE_COLOR
        base=color;
      #endif
      point=position;
      fold=crease;
      vec3 b=bend(point);
      dent=point.z-b.z;
      vec3 t=normalize(cross(normal,abs(normal.z)>.9?vec3(0,1,0):vec3(0,0,1)));
      vec3 A=bend(point+t*.003)-b;
      vec3 B=bend(point+cross(normal,t)*.003)-b;
      norm=normalMatrix*normalize(cross(A,B));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(b,1.);
    }
  `
  const fragment = `
    #ifdef USE_COLOR
      varying vec3 base;
    #else
      uniform vec3 base;
    #endif
    uniform sampler2D face;
    uniform float hasFace,arm;
    varying vec3 point, norm;
    varying float dent,fold;
    float shade(vec3 delta,vec3 extent) {
      vec3 p=delta/extent;
      return exp(-dot(p,p));
    }
    void main(){
      vec3 n=normalize(norm);
      vec3 k=normalize(vec3(-.59,.80,.72));
      float light=dot(n,k);
      float up=smoothstep(-1.,.98,n.y);
      float rim=pow(1.-max(0.,n.z),2.);
      // Softbox, warm tabletop reflection, lavender bounce from the right.
      vec3 c=base*mix(vec3(.717,.232,.52),vec3(1.),.33+.67*smoothstep(-.46,.84,light));
      c=mix(c,vec3(1.,.98,.89),.32*pow(max(0.,light),1.68));
      c+=pow(max(0.,-n.y),3.)*vec3(.234,.174,.086);
      c+=.18*vec3(.62,.77,1.)*pow(max(0.,dot(n,normalize(vec3(.9,.19,.01)))),3.);
      c=mix(c,vec3(1.,.90,.90),.61*rim*(.53+.47*up));
      c+=vec3(.13,.14,.11)*pow(max(0.,dot(n,normalize(vec3(-.43,.75,.45)))),16.);
      c*=1.-.074*(1.-smoothstep(.02,.36,point.z))*(1.-up);
      c*=1.-.4*max(0.,dent);
      // Toy lacquer, with soft white studio reflections.
      vec3 shine=normalize(vec3(-.49,.64,.74));
      float hd=max(0.,dot(n,shine));
      float spec=pow(hd,27.)*.165+pow(hd,156.)*.67;
      spec+=.48*pow(max(0.,dot(n,normalize(vec3(-.26,.75,.78)))),269.);
      spec+=.12*pow(max(0.,dot(n,normalize(vec3(.86,.22,.58)))),74.);
      c=mix(c,vec3(1.,1.,.98),spec);
      float ao=fold*.61;
      if(arm>0.){
        vec3 q=vec3(abs(point.x),point.yz);
        ao+=shade(q-vec3(arm,-.41,.352),vec3(.188,.241,.199));
        ao+=shade(q-vec3(.515,-.76,.424),vec3(.25,.18,.297));
      }
      c*=1.-ao*vec3(.19,.485,.296);
      if(hasFace>.5&&point.z>0.){
        vec4 ink=texture2D(face,point.xy/2.4+.5);
        c=mix(c,ink.rgb,ink.a*smoothstep(0.,.10,point.z));
      }
      gl_FragColor=vec4(c,1.);
    }
  `

  // A small renderer pool keeps repeated screen changes from accumulating
  // WebGL contexts. A separate surface is shared by all collection portraits.
  const idle = []
  function renderer() {
    if(idle.length)return idle.pop()
    if(!T)return null
    try {
      const c = canvas(1)
      const opts={alpha:true,antialias:true,powerPreference:'low-power'}
      const gl=c.getContext('webgl2',opts)||c.getContext('webgl',opts)
      if(gl)return new T.WebGLRenderer({canvas:c,context:gl,...opts})
    } catch(_) { /* WebGL is optional. */ }
    return null
  }
  function meshView(r) {
    const scene=new T.Scene(), cam=new T.OrthographicCamera(-1.2,1.2,1.2,-1.2,.01,12)
    cam.position.z=5
    const decal=canvas(768), g=decal.getContext('2d')
    const face=new T.CanvasTexture(decal),pull=new T.Vector2(),poke=new T.Vector3()
    const uniforms={pull:{value:pull},poke:{value:poke},pinch:{value:new T.Vector3()},squash:{value:0},face:{value:face}}
    let hash,geoHash,closed,needsPaint,current,loaded,dead=false,ink
    function clear(){
      for(const m of scene.children){m.geometry.dispose();m.material.dispose()}
      scene.clear()
    }
    function apply(p) {
      const k=key(p)
      if(k===hash)return
      hash=k;current=p;needsPaint=true
      if(p.faceInk!==loaded){
        loaded=p.faceInk;ink=null
        if(validInk(loaded)) {
          const img=new Image()
          img.onload=()=>{if(!dead&&img.src===loaded){ink=img;needsPaint=true}}
          img.src=loaded
        }
      }
      const geom=JSON.stringify([p.shape,p.color,p.path,p.accessory,p.ears,p.print])
      if(geom===geoHash)return
      geoHash=geom
      clear()
      const colors=bands(p)
      model(p,(geo,hex,hasFace=!hex)=>{
        const striped=!!colors&&(!hex||hex===p.color)
        if(striped)dye(geo,colors)
        if(!geo.getAttribute('crease'))geo.setAttribute('crease',new T.BufferAttribute(new Float32Array(geo.getAttribute('position').count),1))
        const arm=hasFace&&['dumpling','bear','cat','bunny'].includes(p.shape)?(p.shape==='bunny'?.819:.928):0
        const mat=new T.ShaderMaterial({
          vertexShader:vertex, fragmentShader:fragment, vertexColors:striped,
          uniforms:{...uniforms,base:{value:new T.Color(hex||p.color)},hasFace:{value:hasFace?1:0},arm:{value:arm}}
        })
        scene.add(new T.Mesh(geo,mat))
      })
    }
    function draw(a) {
      if(needsPaint || closed!==a.blink){
        g.clearRect(0,0,decal.width,decal.height)
        g.save();g.translate(384,384);g.scale(768/W,768/W)
        paint(g,current,ink,a.blink);g.restore()
        closed=a.blink;needsPaint=false;face.needsUpdate=true
      }
      uniforms.squash.value = a.s
      uniforms.pinch.value.set(cos(a.angle),sin(a.angle),a.spread)
      pull.set(a.dx,a.dy);poke.set(a.x,a.y,a.p)
      scene.rotation.set(a.tilt,a.spin,a.lean)
      scene.position.y=(a.hop+.84*a.scale-.84)/a.frame
      scene.scale.setScalar(a.scale/a.frame)
      r.render(scene,cam)
    }
    function dispose(){dead=true;clear();face.dispose();r.renderLists.dispose()}
    return {apply,draw,dispose}
  }

  function path(g,p) {
    const circle=(x,y,r)=>{g.moveTo(x+r,y);g.arc(x,y,r,0,TAU)}
    g.beginPath()
    switch(p.shape){
      case 'heart':
        g.moveTo(0,-.47);g.bezierCurveTo(-.55,-1.24,-1.47,-.29,-.69,.39)
        g.bezierCurveTo(-.06,.98,.06,.98,.69,.39);g.bezierCurveTo(1.47,-.29,.55,-1.24,0,-.47);break
      case 'star':
        for(let j=0;j<10;j++){const a=j*PI/5-PI/2,r=j%2?.628:1.05;g.lineTo(cos(a)*r,sin(a)*r)}
        g.closePath();break
      case 'cloud':
        circle(0,-.15,.62);circle(.51,.12,.54);circle(-.51,.12,.54);circle(0,.26,.5);break
      case 'flower':
        for(let i=0;i<8;i++)circle(.65*sin(i*PI/4),.65*cos(i*PI/4),.398)
        circle(0,0,.64);break
      case 'donut':
        circle(0,0,1.002);g.moveTo(.184,0);g.arc(0,0,.184,0,TAU,true);break
      case 'custom':
        if(p.path?.length>2) {for(const [x,y]of p.path)g.lineTo(x*2-1,y*2-1);g.closePath()}
        else circle(0,0,.88)
        break
      case 'ball':circle(0,0,.88);break
      case 'strawberry':
        g.moveTo(0,.9);g.bezierCurveTo(-.79,.9,-1.58,-.86,0,-.86)
        g.bezierCurveTo(1.58,-.86,.79,.9,0,.9);break
      case 'bear':case 'cat':case 'bunny':
        g.ellipse(0,p.shape==='bunny'?.174:.076,p.shape==='bunny'?.9:.97,p.shape==='bunny'?.68:.75,0,0,TAU)
        break
      default:
        g.moveTo(0,.814)
        g.bezierCurveTo(-1.61,.857,-1.19,-.551,-.218,-.793)
        g.quadraticCurveTo(-.143,-.871,-.07,-.825)
        g.quadraticCurveTo(-.013,-.88,.054,-.826)
        g.quadraticCurveTo(.111,-.869,.216,-.793)
        g.bezierCurveTo(1.19,-.551,1.61,.857,0,.814)
    }
  }

  function software(c) {
    const g=c.getContext('2d')
    let pet,ink,uri
    function gloss(){
      const bg=g.createRadialGradient(-.36,-.47,.036,-.018,-.157,1.137)
      bg.addColorStop(0,'#fff9eac5');bg.addColorStop(.5,'#fff7ec22')
      bg.addColorStop(.875,'#a728605e');bg.addColorStop(1,'#ffbaa69c')
      g.fillStyle=bg;g.fill()
    }
    function bead(x,y,w,h,a,color){
      // Gradient bands use the full toy's coordinates, gloss uses the bead's.
      const transform=typeof color==='string'?null:g.getTransform()
      g.save()
      g.translate(x,y);g.rotate(a);g.scale(w,h)
      g.beginPath();g.arc(0,0,1,0,TAU)
      if(transform){g.save();g.setTransform(transform)}
      g.fillStyle=color;g.fill()
      if(transform)g.restore()
      gloss()
      g.restore()
    }
    function ribbon(d,x0,y0,x1,y1,from,to){
      const fill=g.createLinearGradient(x0,y0,x1,y1)
      fill.addColorStop(0,from);fill.addColorStop(1,to)
      g.fillStyle=fill;g.fill(new Path2D(d))
    }
    function apply(p) {
      pet=p
      if(uri!==p.faceInk){
        uri=p.faceInk;ink=null
        if(validInk(uri)){const img=new Image();img.onload=()=>{if(uri===img.src)ink=img};img.src=uri}
      }
    }
    function draw(a){
      const p=pet
      g.clearRect(0,0,c.width,c.width);g.save()
      g.translate(c.width*.5,c.width*.5)
      g.scale(c.width/W/a.frame,c.width/W/a.frame)
      g.translate(a.dx*.39,-a.hop-a.dy*.5+a.s*.84)
      g.rotate(-a.angle)
      g.scale(1+a.spread,1-a.spread*.27)
      g.rotate(a.angle)
      g.scale((1+a.s*.33+a.p*.077)*a.scale*cos(a.spin),a.scale*(1-a.s-a.p*.094))
      g.rotate(-a.lean)
      const bunny=p.shape==='bunny',animal=ears(p),colors=bands(p)
      const coat=colors?g.createLinearGradient(-.5,-.5,.5,.5):p.color
      colors?.forEach((c,i)=>coat.addColorStop(i/(colors.length-1),c))
      for(let s of [-1,1]){
        if(animal==='cat'){
          g.save()
          if(p.shape==='dumpling'){
            g.beginPath();g.moveTo(.27*s,-.415);g.quadraticCurveTo(.689*s,-1.53,.93*s,-.434)
            g.quadraticCurveTo(.955*s,-.285,.824*s,-.194);g.fillStyle=coat;g.fill()
            g.scale(s,1)
            g.save();g.translate(.63,-.579);g.scale(.33,.399);gloss();g.restore()
            ribbon('M.41 -.442Q.686 -1.191 .813 -.377Z',.5,-.89,.69,-.37,'#ffccc1','#ed9597')
          } else {
            g.scale(s,1)
            ribbon('M.236 -.447Q.76 -1.298 .851 -.292L.806 -.114Z',.33,-.83,.58,-.18,p.color,'#ed9597')
          }
          g.restore()
        } else if(animal==='bunny') {
          const x=(bunny?.41:.51)*s
          bead(x,-.59,.228,.497,s*.20,coat)
          bead(x,-.59,.134,.384,s*.20,'#ffa8a8')
        } else if(animal==='bear') {
          bead(.631*s,-.52,.348,.348,0,coat)
          bead(.631*s,-.52,.24,.24,0,'#ffbea3')
        }
      }
      path(g,p)
      g.fillStyle=coat;g.fill();gloss()
      g.save();g.clip()
      if(p.shape==='dumpling'){
        for(let j=-2;j<=2;j++){
          g.save()
          g.translate(j*.088,-.835);g.transform(1,0,(j-1)*.46,1,0,0)
          ribbon('M0 0Q.049 .18 -.036 .294Q-.062 .086 0 0',0,0,0,.306,'#b536638a','#ff668800')
          ribbon('M.014 0Q.127 .17 -.012 .31Q.07 .12 .014 0',0,0,0,.326,'#fff5dff0','#fff7e300')
          g.restore()
        }
      }
      if(p.shape==='flower')bead(0,0,.573,.573,0,'#ffda73')
      paint(g,p,ink,a.blink)
      if(a.p>.01) {
        const ring=g.createRadialGradient(a.x,-a.y,.03,a.x,-a.y,.3)
        ring.addColorStop(0,'rgba(115,39,53,'+.42*a.p+')');ring.addColorStop(1,'#98294f00')
        g.fillStyle=ring;g.fillRect(-1.2,-1.2,W,W)
      }
      g.restore()
      if(['dumpling','bear','cat','bunny'].includes(p.shape)){
        for(let s of [-1,1]){
          bead((bunny?.819:.928)*s,.393,.154,.207,-.44*s,coat)
          bead(.521*s,.726,.209,.141,.14*s,coat)
        }
      }
      if(p.shape==='strawberry'){
        for(let j=-2;j<=2;j++)bead(.147*j,-.865+.051*j*j,.119,.239,j*.98,'#9bd773')
      }
      if(p.accessory&&p.accessory!=='glasses'){
        g.scale(.01,.01);g.font='43px sans-serif';g.textAlign='center';g.textBaseline='middle'
        g.fillText(({bow:'🎀',sprout:'🌱',crown:'👑'})[p.accessory],0,-77)
      }
      g.restore()
    }
    return {apply,draw,dispose(){}}
  }

  const neutral={x:0,y:0,p:0,s:0,dx:0,dy:0,angle:0,spread:0,lean:0,tilt:0,spin:0,hop:0,scale:1,frame:1,blink:false}
  const photos=new Map()
  let studio
  function thumb(pet) {
    const p={...basic,...pet},id=key(p)
    if(photos.has(id))return photos.get(id)
    if(!studio) {
      const r=renderer()
      if(r)r.setSize(272,272,false)
      studio={c:r?r.domElement:canvas(272),r}
    }
    const {r,c}=studio
    const view=r?meshView(r):software(c)
    view.apply(p.faceInk?{...p,faceInk:'blank'}:p);view.draw(neutral)
    let src=c.toDataURL()
    view.dispose()
    // An ink image may still be decoding on the first synchronous request.
    if(validInk(p.faceInk)) {
      const svg='<svg xmlns="http://www.w3.org/2000/svg" width="272" height="272" viewBox="0 0 100 100">'+
        '<image id="body" href="'+src+'" width="100" height="100"/>'+
        '<mask id="clip" style="mask-type:alpha"><use href="#body"/></mask>'+
        '<image mask="url(#clip)" href="'+p.faceInk+'" x="20" y="20" width="60" height="60"/></svg>'
      src='data:image/svg+xml;base64,'+btoa(svg)
    }
    if(photos.size>=64)photos.delete(photos.keys().next().value)
    photos.set(id,src)
    return src
  }

  const feels={
    soft:[11,.89,.34,.58],
    jiggly:[19,.118,.265,.81],
    stretchy:[14,.29,.226,1.48],
    doughy:[6.1,.99,.421,.807]
  }

  function mount(host,pet,onPlay){
    const r=renderer(), c=r?r.domElement:canvas(4)
    const view=r?meshView(r):software(c)
    let p, dead=false, raf=0, last=performance.now(), pointer, press=0,first,second
    let spin=0, blink=last+2400, hover=0, action, endAction=0, speed=0
    const a={...neutral},v={...neutral,scale:0},goal={...neutral}
    const moving=['s','p','dx','dy','lean','scale','tilt','spread']
    function update(pet) {
      p={...basic,...pet};view.apply(p)
    }
    function size(){
      const side=clamp(Math.round((c.clientWidth||host.clientWidth||336)*min(2,devicePixelRatio)),2,1056)
      if(c.width===side)return
      if(r)r.setSize(side,side,false)
      else c.width=c.height=side
    }
    function location(e) {
      const b=c.getBoundingClientRect()
      return {x:a.frame*W*((e.clientX-b.left)/b.width-.5), y:a.frame*W*(.5-(e.clientY-b.top)/b.height)}
    }
    function release(){
      Object.assign(goal,neutral)
      action=null;endAction=0
    }
    function react(kind) {
      const now=performance.now(),feel=feels[p.feel]||feels.soft
      release()
      action=kind
      if(kind==='poof'){a.scale=.41;v.scale=6.3;speed=1.81}
      if(kind==='spin')spin=now
      if(kind==='jump')speed=1.99
      if(kind==='stretch'){
        a.x=.1;a.y=.24;goal.dy=min(.45,.34*feel[3]);goal.dx=-.098
        goal.s=-.045;goal.lean=.082
      }
      if(kind==='squeeze')goal.s=feel[2]
      if(kind==='poke'){
        a.x=0;a.y=0;goal.p=.86;goal.s=.065
      }
      endAction=now+(kind==='squeeze'?346:259)
    }
    function down(e){
      if(e.button>0||second)return
      if(pointer!==undefined) {
        if(e.pointerType!=='touch'||pointer===e.pointerId)return
        c.setPointerCapture(e.pointerId)
        const pt=location(e)
        second={id:e.pointerId,pt,start:Math.hypot(pt.x-first.x,pt.y-first.y)}
        action='squeeze';goal.p=goal.dx=goal.dy=0
        goal.s=.045
        e.preventDefault()
        return
      }
      pointer=e.pointerId
      c.setPointerCapture(e.pointerId)
      const pt=location(e)
      first=pt
      release();a.x=pt.x;a.y=pt.y;press=performance.now()
      goal.p=.789;goal.s=.063;action='poke'
      e.preventDefault()
    }
    function move(e){
      const pt=location(e)
      hover=clamp(pt.x,-1,1)
      if(pointer===e.pointerId)first=pt
      if(second){
        if(second.id===e.pointerId)second.pt=pt
        const x=second.pt.x-first.x,y=second.pt.y-first.y
        const change=Math.hypot(x,y)-second.start
        if(abs(change)>.04)action=change>0?'stretch':'squeeze'
        const strength=(feels[p.feel]||feels.soft)[3]
        a.angle=Math.atan2(y,x)
        goal.spread=clamp(change*(.32+.29*strength),-.55,.54)
        return
      }
      if(pointer!==e.pointerId)return
      const dx=pt.x-a.x,dy=pt.y-a.y
      if(dx*dx+dy*dy<.007 && action!=='stretch')return
      const feel=feels[p.feel]||feels.soft
      if(dy<-.11&&abs(dx)<abs(dy)){
        action='squeeze'
        goal.s=min(.515,.095-dy*feel[2]*1.71)
        goal.p=.31;goal.dx=goal.dy=0
      }else{
        action='stretch';goal.s=.053;goal.p=.053
        goal.dx=clamp(dx*feel[3],-.58,.58)
        goal.dy=clamp(dy*feel[3],-.58,.58)
        goal.lean=goal.dx*-.215
      }
    }
    function up(e) {
      if(pointer!==e.pointerId&&second?.id!==e.pointerId)return
      pointer=second=undefined
      const now=performance.now(),kind=action
      endAction=max(now,press+128)
      if(e.type==='pointerup'&&kind)onPlay?.(kind)
    }
    function leave(){hover=0}
    function tick(now) {
      if(dead)return
      raf=requestAnimationFrame(tick)
      if(!c.clientWidth||document.hidden||host.closest('[inert]'))return
      const dt=clamp((now-last)*.001,0,.05)
      last=now
      const feel=feels[p.feel]||feels.soft
      if(pointer!==undefined&&action==='poke'&&now-press>235){
        action='squeeze';goal.p=.31;goal.s=feel[2]
      }
      if(endAction&&now>=endAction)release()
      const drive=pointer!==undefined||endAction>0
      const w=drive?24:feel[0],damping=drive?.77:feel[1]
      const n=1+Math.floor(dt/.01),step=dt/n
      if(!drive) {
        goal.s=p.alive?.014*sin(now*.00289):0
        goal.lean=p.alive?.022*sin(now*.0019):0
        goal.tilt=p.alive?.032*sin(now*.0016):0
      }
      for(let i=0;i<n;i++) {
        for(const key of moving) {
          const f=key==='scale'?17:w
          v[key]+=((goal[key]-a[key])*f*f-2*f*v[key]*damping)*step
          a[key]+=v[key]*step
        }
        speed-=8.9*step
        a.hop+=step*speed
        if(a.hop<0){
          if(speed<-.5)v.s-=.85*speed
          a.hop=0;speed=0
        }
      }
      if(spin){
        const t=min(1,(now-spin)/673)
        a.spin=TAU*t*t*(3-2*t)
        if(t===1){a.spin=0;spin=0}
      } else a.spin+=(hover*.16+(p.alive?.043*sin(now*.001):0)-a.spin)*min(1,6*dt)
      if(now>blink+112)blink=now+2500+Math.random()*3850
      a.blink=!!p.alive&&(now>blink||a.s>.19)
      // Give the toy more canvas to stretch into, without changing its
      // apparent size or moving the finger's point of contact.
      const extra=max(0,.39*a.s,-1.72*a.s+a.hop*.83,abs(a.dx)*.83,abs(a.dy)*.83,a.spread,-.29*a.spread)+max(0,1.8*(a.scale-1))
      const frame=extra>.035?1+Math.ceil(extra*10)/10:1
      if(frame!==a.frame){
        a.frame=frame
        c.style.transform=frame>1?'scale('+frame+')':''
      }
      view.draw(a)
    }
    function destroy() {
      if(dead)return
      dead=true;cancelAnimationFrame(raf);observer?.disconnect();window.removeEventListener('resize',size)
      c.onpointerdown=c.onpointermove=c.onpointerup=c.onpointercancel=c.onpointerleave=c.onlostpointercapture=null
      c.remove();view.dispose()
      if(r){
        if(idle.length<3)idle.push(r)
        else {r.dispose();r.forceContextLoss()}
      }
    }
    c.style.cssText='display:block;width:100%;height:100%;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none'
    c.onpointerdown=down;c.onpointermove=move;c.onpointerup=c.onpointercancel=c.onlostpointercapture=up;c.onpointerleave=leave
    host.appendChild(c)
    const observer=window.ResizeObserver?new ResizeObserver(size):null
    if(observer)observer.observe(host)
    else window.addEventListener('resize',size)
    size();update(pet);tick(last)
    return {update,react,destroy}
  }
  return {mount,thumb}
})()
