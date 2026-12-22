// Wings of the Elements · a procedural, skinned dragon. Three r128, no external assets.
(function (T) {
  'use strict';
  const PI=Math.PI, tau=2*PI, {sin, cos, pow, abs, max, min}=Math;
  const V=(x,y,z)=>new T.Vector3(x,y,z), mix=(a,b,t)=>a+(b-a)*t;
  const clamp=x=>max(0,min(1,x)), smooth=x=>(x=clamp(x),x*x*(3-2*x));
  const blend=(a,b,t)=>a.clone().lerp(b,t), shade=(a,b)=>a.clone().multiplyScalar(b);
  const themes={
    winter:['#559bd2','#b9ffff','#8cffff','#d5f8ff'],
    nature:['#38715a','#bcdf66','#ffd966','#f9d482'],
    fire:['#bb3420','#ff9948','#ffec48','#372136'],
    wind:['#7664bc','#fbcfff','#66ffff','#fff2d3']
  };
  // Share the two tileable paint maps across the flock.
  let count=0, hide, silk;
  function texture(web){
    const canvas=document.createElement('canvas'), n=512;
    canvas.width=canvas.height=n;
    const c=canvas.getContext('2d');
    let seed=281, rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    c.fillStyle=web?'#e9e9e9':'#787878'; c.fillRect(0,0,n,n);
    if(!web){
      const w=30,h=16;
      for(let row=33;row>=-2;row--) for(let i=-1;i<17;i++){
        const x=i*w+(row%2)*w*.5,y=row*h;
        const g=c.createLinearGradient(x-w*.3,y,x+w*.3,y+1.42*h);
        ['#797979','#adadad','#e5e5e5','#fafafa','#bbbbbb'].forEach((v,i)=>g.addColorStop(i/4,v));
        c.fillStyle=g; c.strokeStyle='#727272'; c.lineWidth=1.35;
        c.beginPath();c.moveTo(x-w/2,y);
        c.quadraticCurveTo(x-w*.48,y+h,x,y+h*1.53);
        c.quadraticCurveTo(x+w*.48,y+h,x+w/2,y);
        c.closePath();c.fill();c.stroke();
        c.fillStyle='#ffffff56'; c.beginPath(); c.moveTo(x,y+1.43*h);
        c.lineTo(x-2,y+h*.72); c.lineTo(x+4,y+h*.55); c.fill();
      }
    }else{
      for(let i=0;i<115;i++){
        let x=rng()*n,y=rng()*n*.63;
        c.strokeStyle=i%6?'#55444415':'#ffffff9a'; c.lineWidth=rng()*2;
        c.beginPath(); c.moveTo(x,0); c.quadraticCurveTo(x+30,n*.6,x,n); c.stroke();
        if(i%3===0) {
          c.beginPath();c.moveTo(x+13,y);c.bezierCurveTo(x+20,y+70,x+80,y+95,x+56,y+180);c.stroke();
        }
      }
    }
    if(web){
      // Fine tributaries travel back from each digit across the stretched membrane.
      const vein=(x,y,a,len,w,depth)=>{
        const u=x+len*cos(a),v=y+len*sin(a);
        c.strokeStyle='rgba(68,44,48,'+(.11+depth*.027)+')'; c.lineWidth=w;
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+u)*.5+12,(y+v)*.5,u,v);c.stroke();
        if(depth>0)for(const d of [-1,1])vein(u,v,a+d*(.17+rng()*.47),len*(.54+rng()*.31),w*.62,depth-1);
      }
      for(let i=0;i<6;i++){
        vein(0,i*85-28,.73,102,3,4);
        vein(n,i*85-57,PI-.83,96,3,4);
      }
    }
    const pixels=c.getImageData(0,0,n,n);
    // Tileable value noise across the paint, strongest in the translucent wing panels.
    const noise=new Float32Array(n*n);
    for(let cells=8;cells<=128;cells*=2){
      const field=Float32Array.from({length:cells*cells},()=>rng()-.5);
      const at=(x,y)=>field[(x%cells)+(y%cells)*cells];
      for(let k=0;k<n*n;k++){
        const x=(k%n)*cells/n,y=Math.floor(k/n)*cells/n,X=x|0,Y=y|0;
        const v=mix(mix(at(X,Y),at(X+1,Y),x-X),mix(at(X,Y+1),at(X+1,Y+1),x-X),y-Y);
        noise[k]+=v*(web?56:25)*pow(8/cells,.37);
      }
    }
    for(let i=0;i<pixels.data.length;i+=4) {
      let v=pixels.data[i]+noise[i/4]+(rng()-.5)*23;
      if(!web && i/4%n>488)v=255;
      pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v;
    }
    c.putImageData(pixels,0,0);
    const map=new T.CanvasTexture(canvas); map.wrapT=T.RepeatWrapping; map.anisotropy=4;
    return map;
  }

  function make(opts={},lite=false){
    const o=Object.assign({horn:0,hornSize:1,wing:0,wingSize:1,tail:0,pattern:0,markings:0,eyeShape:0,accessory:0},opts);
    if(!count++&&!hide){hide=texture(false);silk=texture(true)}
    const rgb=c=>{let v=new T.Color(c);return Dragon.sRGB?v.convertSRGBToLinear():v};
    const [base,light,iris,horn]=(themes[o.type]||themes.winter).map((v,i)=>rgb(o[['color','accent','eye','hornColor'][i]]||v));
    const white=rgb(0xffffff), ink=rgb(0x110d1d), gold=rgb(0xffbf45), tooth=rgb(0xffecc6);
    const dark=blend(shade(base,.41),ink,.33), high=blend(base,light,.4);
    const root=new T.Group(), bones=[];
    const bone=(parent,x=0,y=0,z=0)=>{
      const obj=new T.Bone();obj.position.set(x,y,z);
      if(parent)(parent.obj||parent).add(obj);
      return {obj,id:bones.push(obj)-1};
    };
    const spine=bone(null),head=bone(spine,0,1.46,-2.47),jaw=bone(head,0,-.11,-.3);
    const tail=[];let p=spine;
    for(let i=0;i<8;i++) tail.push(p=bone(p,0,0,i?.58:1.05));
    const legs=[];
    const bucket=()=>({points:[],tints:[],uv:[],idx:[],bones:[],weights:[]});
    const solid=bucket(),bright=bucket();
    let target=solid, joint=spine;
    const vertex=(a,c,u=.977,v=.25)=>{
      target.points.push(a.x,a.y,a.z);target.tints.push(c.r,c.g,c.b);target.uv.push(u,v);
      let j=joint.id,k=j,f=0;
      if(joint===spine){
        const t=min(8,max(0,(a.z-.76)/.58));
        j=t<1?0:tail[Math.floor(t)-1].id; k=t>=8?j:tail[Math.floor(t)].id;f=t%1;
        if(a.z<-1.96){k=head.id;f=smooth((-a.z-1.96)/.7)}
      }
      target.bones.push(j,k,0,0);target.weights.push(1-f,f,0,0);
    };
    // A rotation-minimising moving frame lets swept cross sections follow the backbone.
    const pathFor=arr=>new T.CatmullRomCurve3(arr.map(r=>V(...r)),false,'catmullrom',.5);
    function sweep(arr,tint,n=10,steps=2,scales=0,ref=V(1,0,0),shape=null) {
      n=lite?max(4,Math.ceil(n*.64)):n;
      const path=pathFor(arr),radii=pathFor(arr.map(r=>[r[3],r[4]??r[3],0]));
      const start=target.points.length/3,m=(arr.length-1)*(lite?1:steps);
      let right=ref.clone(),length=0,prev;
      for(let i=0;i<=m;i++){
        const t=i/m,a=path.getPoint(t),r=radii.getPoint(t),axis=path.getTangent(t);
        if(prev)length+=a.distanceTo(prev); prev=a;
        right.addScaledVector(axis,-right.dot(axis));
        if(right.lengthSq()<1e-6) right.crossVectors(axis,abs(axis.y)<.9?V(0,1,0):V(0,0,1));
        right.normalize();
        const up=V().crossVectors(axis,right);
        for(let j=0;j<=n;j++){
          let angle=tau*j/n,x=sin(angle),y=cos(angle);
          const b=a.clone().addScaledVector(up,y*max(.001,r.y)).addScaledVector(right,x*max(.001,r.x));
          if(shape)shape(b,t,x,y);
          const c=typeof tint==='function'?tint(t,x,y,b):tint;
          vertex(b,c,scales?j/n*.9375:.977,length*scales);
          if(i&&j){
            const h=start+i*(n+1)+j;
            target.idx.push(h-n-2,h-1,h,h-n-2,h,h-n-1);
          }
        }
      }
    }
    const ell=(center,r,c,rot,n=12,h=8)=>{
      if(lite){n=max(5,n>>1);h=max(4,h>>1)}
      let origin=V(...center),e=new T.Euler(...(rot||[0,0,0])),start=target.points.length/3;
      for(let i=0;i<=h;i++)for(let j=0;j<=n;j++){
        const a=PI*i/h,b=tau*j/n;
        const vec=V(r[0]*sin(a)*sin(b),r[1]*cos(a),r[2]*sin(a)*cos(b)).applyEuler(e).add(origin);
        vertex(vec,typeof c==='function'?c(a,b):c);
        if(i&&j){let k=start+i*(n+1)+j;target.idx.push(k-n-2,k-1,k,k-n-2,k,k-n-1)}
      }
    };
    const spike=(arr,c=horn,n=8)=>sweep(arr,(t,x,y)=>shade(blend(dark,c,pow(t,.53)),.9+.16*y+.12*cos(t*53)*(1-t)),n,3);
    const gem=(at,r,c,rot)=>{target=bright;ell(at,r,c,rot,6,4);target=solid};
    const hideTint=(t,x,y,a)=>{
      const z=a.z;
      const v=o.pattern===1?smooth((sin(8*z+4*y)-.35)*2):
        o.pattern===2?smooth((cos(9*z+y*3)+sin(y*12)-1.03)*2):0;
      const stripe=smooth((.86-abs(y)) * 4)*v;
      let c=blend(base,high,stripe*.93);
      c=blend(c,dark,smooth((y-.44)*1.6)*.55);
      return blend(c,light,smooth((-y-.51+cos(z*7)*.052)*6));
    };
    const profile=[
      [0,1.57,-2.87,.22,.22],[0,1.46,-2.58,.44,.45],[0,1.23,-2.18,.42,.46],
      [0,.85,-1.91,.42,.49],[0,.43,-1.65,.55,.58],[0,.12,-1.23,.73,.79],
      [0,.03,-.72,.83,.9],[0,.03,-.14,.75,.78],[0,.03,.47,.61,.63],
      [0,.04,1.05,.66,.64],[0,.07,1.52,.51,.49],[0,.09,2,.36,.35],
      [0,.03,2.48,.275,.265],[0,-.06,3,.216,.22],[0,-.13,3.52,.17,.17],
      [0,-.1,4.1,.121,.13],[0,.04,4.61,.082,.083],[0,.2,5.04,0,0]
    ];
    sweep(profile,hideTint,32,3,.39);
    // Segmented ventral shields from throat to abdomen.
    const line=pathFor(profile),radii=pathFor(profile.map(q=>[q[3],q[4],0]));
    for(let i=0;i<18;i++){
      let f=(1.7+i*.49)/17,center=line.getPoint(f),t=line.getTangent(f),r=radii.getPoint(f);
      const a=center.addScaledVector(V(0,-t.z,t.y),r.y*.852);
      ell(a.toArray(),[r.x*.675,r.y*.201,.246],shade(light,i%2?.91:.82),[-Math.atan2(t.y,t.z),0,0],12,5);
    }
    for(let i=0;i<27;i++){
      let f=(1.18+i*.57)/17,a=line.getPoint(f),t=line.getTangent(f),r=radii.getPoint(f);
      const h=(1.05-.69*f)*[1.08,.59,.82,.69][i%4]*(1-smooth((f-.55)*2)*.39);
      const point=(back,height,radius)=>[0,a.y+t.y*back+t.z*height+r.y*t.z*.91,a.z+t.z*back-t.y*(height+r.y*.91),radius,radius*1.45];
      spike([point(0,-.09,h*.17),point(h*.12,h*.27,h*.138),point(h*.34,h*.52,h*.081),point(h*.81,h*.8,0)],blend(horn,light,.22),8);
      if(!lite&&i<21)for(const s of [-1,1]){
        const b=a.clone().add(V(s*r.x*.72,t.z*r.y*.66,-t.y*r.y*.66));
        sweep([[b.x*.86,b.y-.08,b.z-.12,.09],[b.x,b.y,b.z,.085],[b.x+s*.19*h,b.y+.15*h,b.z+.46*h,0]],high,6,1);
      }
    }
    if(o.tail===0){
      sweep([[0,0,4.37,.05,.02],[0,.069,4.61,.24,.105],[0,.14,4.82,.19,.08],[0,.34,5.35,0,0]],(t,x)=>blend(dark,light,abs(x)),12);
    }else if(o.tail===1){
      for(const s of [-1,1]) for(let i=0;i<3;i++)spike([[0,-.08+i*.065,4.05+i*.28,.1],[s*.18,i*.07,4.22+i*.28,.07],[s*.33,.17+i*.04,4.5+i*.28,0]]);
      spike([[0,.09,4.73,.1],[0,.2,5,.083],[0,.47,5.34,0]]);
    }else for(let i=-4;i<=4;i++){
      const x=i*.108;
      sweep([[0,-.06,4.03,.05],[x*.59,.13,4.54,.12],[x,.3,4.96-abs(x)*.8,.1],[x*1.13,.52,5.47-abs(x),0]],(t)=>blend(base,light,t),7,3);
    }
    joint=head;
    sweep([
      [0,1.43,-4.02,.005,.005],[0,1.45,-3.977,.184,.119],[0,1.46,-3.86,.298,.172],
      [0,1.48,-3.62,.294,.165],[0,1.52,-3.37,.345,.214],[0,1.56,-3.18,.458,.314],
      [0,1.56,-2.91,.563,.44],[0,1.55,-2.66,.493,.434],[0,1.54,-2.43,.335,.3],[0,1.55,-2.3,0]
    ],(t,x,y)=>blend(base,high,max(0,y)*.54),28,3,.5,V(1,0,0),(a,t,x,y)=>{
      if(t<.58&&y<-.44)a.y=max(a.y,1.316+(a.z+3.6)*.036);
      if(t>.3&&t<.7)a.y+=.058*pow(max(0,y),8)*sin((t-.3)*PI/.4);
    });
    ell([0,1.31,-3.523],[.23,.026,.451],ink);
    joint=jaw;
    sweep([[0,1.326,-3.97,0],[0,1.285,-3.86,.21,.064],[0,1.256,-3.55,.273,.096],
           [0,1.232,-3.22,.36,.13],[0,1.249,-2.91,.406,.175],[0,1.3,-2.65,0]],
          (t,x,y)=>y>.35?dark:blend(light,base,abs(x)*.65),18,3);
    ell([0,1.33,-3.42],[.245,.042,.43],rgb(0x591923));
    joint=head;
    for(let s of [-1,1]){
      const face=[0,s*.655,-s*(o.eyeShape===1?.28:o.eyeShape===2?.025:.16)];
      const size=o.age==='hatchling'?1.05:o.age==='young'?.91:.777;
      const eyeHeight=[.097,.073,.123][o.eyeShape]*size;
      const eyeAt=d=>[s*(.393+.79*d),1.594,-3.23-.61*d];
      ell(eyeAt(-.027),[.084,eyeHeight+.029,.203*size],dark,face,16);
      target=bright;
      ell(eyeAt(.011),[.065,eyeHeight,.167*size],(a,b)=>{
        const rim=pow(max(0,sin(a)*sin(b)*s),.67);
        return blend(ink,blend(iris,white,.21*max(0,-cos(a))),rim*(1-.44*max(0,cos(a))));
      },face,20,12);
      ell(eyeAt(.071),[.016,eyeHeight*.87,size*(o.eyeShape===2?.055:.031)],ink,face);
      ell([s*.451,1.594+.042*size,-3.298],[.014,.016,.018],white);
      target=solid;
      sweep([[s*.235,1.631,-3.47,.015],[s*.368,1.69,-3.292,.065],[s*.456,1.783,-3.065,.108],[s*.496,1.852,-2.815,.066],[s*.59,1.933,-2.63,0]],high);
      sweep([[s*.275,1.497,-3.392,.025],[s*.424,1.444,-3.18,.084],[s*.52,1.48,-2.98,.127],[s*.562,1.579,-2.748,.075],[s*.718,1.714,-2.457,0]],base,10,3,.49);
      // Double-rimmed nares and serrated upper lip.
      const rot=[.2,s*.75,s*.55];
      ell([s*.204,1.538,-3.89],[.057,.076,.132],blend(base,high,.36),rot);
      ell([s*.232,1.568,-3.922],[.032,.038,.074],ink,rot);
      sweep([[s*.092,1.321,-3.954,.006],[s*.234,1.336,-3.85,.019],[s*.26,1.339,-3.595,.025],[s*.306,1.355,-3.332,.022],[s*.401,1.381,-3.13,.005]],dark,6);
      for(let i=0;i<(lite?2:6);i++){
        const x=s*(.246+i*.016),z=-3.842+i*.115;
        sweep([[x,1.378,z,.035],[x,1.319,z,.025],[x*.945,1.284-(i===1?.045:0),z+.031,0]],(t)=>blend(dark,tooth,smooth((t-.11)*2)),6,1);
      }
      // Horn profiles share a root on the temporal plate.
      const paths=[
        [[0,0,0,.185],[.11,.19,.199,.153],[.243,.362,.526,.11],[.305,.535,.91,.061],[.258,.738,1.236,0]],
        [[0,0,0,.189],[.174,.258,.135,.177],[.398,.341,.414,.149],[.579,.19,.528,.123],[.641,-.069,.388,.087],[.648,-.148,.069,.053],[.674,.021,-.11,0]],
        [[0,0,0,.151],[.087,.27,.153,.106],[.205,.482,.304,.089],[.32,.668,.69,.056],[.398,.966,.879,0]]
      ];
      const transform=r=>[s*(.341+r[0]*o.hornSize),1.803+r[1]*o.hornSize,-2.807+r[2]*o.hornSize,r[3]];
      const arc=paths[o.horn].map(transform);
      sweep(arc,(t,x,y)=>shade(blend(dark,horn,pow(t,.39)),.94+.16*y+.155*cos(t*66)*(1-t)),14,lite?1:10);
      if(!lite)for(let i=0;i<4;i++){
        const a=pathFor(arc).getPoint(.04*i+.04);
        const r=arc[0][3]*(1-.036*i);
        ell(a.toArray(),[r,r*.57,r],blend(dark,horn,.18+.14*i),[.67,0,-s*.47],12,6);
      }
      if(o.horn===2) {
        spike([[.18,.444,.29,.086],[.13,.71,.342,.063],[.106,.865,.528,0]].map(transform));
        spike([[.115,.28,.189,.075],[.349,.423,.16,.048],[.489,.514,.19,0]].map(transform));
      }
      for(let i=0;i<3;i++)
        spike([[s*.427,1.66-i*.18,-2.87,.127],[s*.579,1.66-i*.162,-2.578,.108],
               [s*(.82-i*.051),1.84-i*.269,-2.06-i*.062,0]],i===0?horn:high);
      if(o.markings===1){
        target=bright;
        sweep([[s*.313,1.487,-3.405,.004],[s*.496,1.446,-3.23,.033],[s*.543,1.48,-3.13,.024],
          [s*.567,1.417,-3.113,.026],[s*.649,1.499,-2.859,0]],light,6,1);
        target=solid;
      }
      if(o.markings===2)for(let j=0;j<5;j++)
        gem([s*(.495+.063*j-.0061*j*j),1.46+(j%2)*.038,-3.217+j*.094],[.032,.051-j*.005,.036],light);
      if(o.accessory===3){
        for(let j=0;j<3;j++)ell([s*.592,1.406-j*.078,-2.552],[.049,.06,.049],gold);
        gem([s*.592,1.121,-2.552],[.082,.139,.072],iris);
      }
    }
    if(o.crown){
      let circlet=[];
      for(let i=0;i<=24;i++)circlet.push([.455*sin(i*tau/24),1.868+.048*cos(i*tau/24),-2.911+.425*cos(i*tau/24),.052]);
      sweep(circlet,gold,8,1,0,V(0,1,0));
      for(let j=-2;j<=2;j++){
        const x=.455*sin(.51*j),z=-2.911-.425*cos(.51*j);
        sweep([[x,1.81,z,.093],[x*1.04,1.944,z,.066],[x*1.148,2.233-abs(j)*.091,z+.02,0]],gold,6);
      }
      gem([0,1.931,-3.39],[.086,.115,.042],iris);
    }
    if(o.accessory===2)gem([0,1.856,-3.22],[.112,.152,.095],iris,[.59,0,0]);
    else if(!o.crown)spike([[0,1.64,-3.66,.086],[0,1.749,-3.631,.063],[0,1.864,-3.566,0]]);
    joint=spine;
    if(o.accessory===1||o.accessory===3){
      const collar=[];
      for(let i=0;i<=24;i++){let a=tau*i/24;collar.push([.479*sin(a),.94+.351*cos(a),-1.97+.365*cos(a),o.accessory===1?.091:.035])}
      sweep(collar,gold,9,1,0,V(0,1,-1));
      gem([0,.581,-2.343],[.132,.163,.104],iris);
    }
    for(let s of [-1,1])for(let hind of [false,true]){
      const z=hind?1.043:-.969, x=s*(hind?.555:.627),y=hind?.001:.093;
      const hip=bone(spine,x,y,z);
      const kneeZ=z+(hind?-.337:.293);
      const knee=bone(hip,s*.169,-.826-y,kneeZ-z);
      legs.push({hip,knee,s,hind});
      joint=hip;
      sweep([[x*.87,y+.51,z,0],[x,y+.237,z,.307,.37],[x+s*.07,y-.184,z,.349,hind?.515:.405],
        [x+s*.135,-.578,kneeZ,.295,hind?.36:.279],[x+s*.169,-.834,kneeZ,.198,.206],
        [x+s*.17,-1.014,kneeZ,0]],(t)=>blend(high,base,t),16,3,.57);
      if(o.accessory===1&&!hind){
        ell([s*.832,.046,z],[.27,.382,.445],gold);
        ell([s*.893,.046,z],[.242,.317,.364],dark);
        gem([s*1.128,.048,z],[.057,.106,.108],iris);
      }
      joint=knee;
      const u=x+s*.168,v=z+(hind?.186:.026);
      sweep([[u,-.632,kneeZ,0],[u,-.83,kneeZ,.216],[u,-1.188,v,.179],[u,-1.446,v+.048,.119],[u,-1.63,v,.16],[u,-1.744,v-.045,0]],base,12,3,.64);
      spike([[u,-1.176,v+.105,.089],[u,-1.119,v+.24,.061],[u,-.959,v+.373,0]]);
      ell([u,-1.662,v-.089],[.225,.133,.282],dark);
      for(let d=-1;d<=1;d++){
        const toe=u+d*.148,w=v-.317+abs(d)*.063;
        ell([toe,-1.702,w+.049],[.092,.093,.189],base,[0,-.204*d,0]);
        sweep([[toe,-1.696,w-.033,.072],[toe+d*.031,-1.691,w-.16,.056],[toe+d*.05,-1.779,w-.247,0]],horn,7);
      }
    }
    function geometry(b){
      const geo=new T.BufferGeometry();
      for(const [key,src,n] of [['position',b.points,3],['uv',b.uv,2],['color',b.tints,3]])
        geo.setAttribute(key,new T.Float32BufferAttribute(src,n));
      if(b.bones.length){
        geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(b.bones,4));
        geo.setAttribute('skinWeight',new T.Float32BufferAttribute(b.weights,4));
      }
      geo.setIndex(b.idx);geo.computeVertexNormals();return geo;
    }
    const skeleton=new T.Skeleton(bones);
    for(let b of [solid,bright]){
      const mat=b===solid?
        new T.MeshStandardMaterial({vertexColors:true,color:0x939393,map:hide,skinning:true,roughness:.62,metalness:.06}):
        new T.MeshBasicMaterial({vertexColors:true,skinning:true});
      const mesh=new T.SkinnedMesh(geometry(b),mat);
      if(b===solid)mesh.add(spine.obj);
      mesh.frustumCulled=false;root.add(mesh);
      root.updateMatrixWorld(true);mesh.bind(skeleton);
    }
    // The wing fan is parameterized about the carpus. Each digit drives both adjacent panels.
    const scythe=o.wing===1, frill=o.wing===2, wing=bucket(), folded=bucket();
    function buildWing(data,rest){
      target=data; joint=head;
      const wrist=rest?V(1.58,2.47,-.18):V(3.114,1.48,-1.606);
      const elbow=rest?V(1.08,1.26,.38):V(1.691,1.038,-.48);
      const shoulder=V(.467,.373,-.847), waist=V(.341,.14,1.653);
      const ends=rest?[V(3.047,1.176,3.839),V(2.462,.591,3.767),V(1.999,.27,3.644),
        V(1.562,.122,3.297),V(1.039,.077,2.843),waist,shoulder,elbow]:
        [V(scythe?7.43:6.96,.4,scythe?1.34:.034),V(6.103,.412,scythe?2.482:1.876),V(4.827,.382,3.037),
        V(3.333,.312,3.364),V(1.814,.246,2.988),waist,shoulder,elbow];
      const m=lite?6:19,n=lite?4:12;
      function ray(k,t){
        const a=wrist.clone().lerp(ends[k],t),bow=sin(PI*t);
        if(k<5){
          a.x+=bow*(rest?.128:.215)*(1-.283*k);
          a.y+=bow*(rest?.456:.446)*(1-.127*k);
          a.z-=(k===0?(scythe?.98:.473):.08)*bow;
        }
        return a;
      }
      for(let k=0;k<7;k++){
        const start=data.points.length/3;
        for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
          const t=i/m,u=j/n,arc=sin(PI*u);
          const scallop=k>=5?0:pow(t,3.8)*(scythe?.225:.145)*(frill?arc+.32*abs(sin(PI*3*u)):arc);
          const a=ray(k,t).lerp(ray(k+1,t),u).lerp(wrist,scallop);
          a.y+=.174*arc*sin(PI*t);
          const stripe=o.pattern===1?.38*pow(cos(t*14+u*1.8),8):
            o.pattern===2?.53*pow(abs(cos(u*7)*sin(t*17)),6):0;
          let c=blend(base,light,clamp(.23+.75*sin(PI*t*.95)+.18*arc-stripe));
          if(o.markings===1){
            const z=abs(t-.766-.079*abs(u*2-1));
            c=blend(c,dark,smooth((.109-z)*15)*.68);
            c=blend(c,blend(iris,light,.55),smooth((.057-z)*22));
          }
          if(o.markings===2&&t>.39&&t<.92&&sin(u*10+13*t)*cos(t*24+3*k)>.78)c=shade(blend(iris,white,.34),1.38);
          c=shade(c,(.49+.55*pow(max(arc,0),.46))*(.95+.115*sin(u*36+t*3)+.048*cos(t*22+k)));
          vertex(a,c,u,t);
          if(i&&j){
            let q=start+i*(n+1)+j;data.idx.push(q-n-2,q-n-1,q,q-n-2,q,q-1);
          }
        }
      }
      const at=(a,r)=>[a.x,a.y,a.z,r];
      for(let k=0;k<=5;k++){
        const radius=k===0?.128:.069;
        const digit=[];
        for(let i=0;i<=6;i++)digit.push(at(ray(k,i/6),mix(radius,.021,i/6)));
        sweep(digit,(t,x,y)=>blend(base,high,y*.6+.4),9,2,0,V(0,1,0));
        if(k<5)spike([at(ray(k,.948),.042),at(ends[k],.037),at(ends[k].clone().lerp(ray(k,.95),-.87).add(V(0,-.063,.031)),0)]);
      }
      sweep([at(shoulder,.242),at(shoulder.clone().lerp(elbow,.49),.234),at(elbow,.164),
        at(elbow.clone().lerp(wrist,.51),.124),at(wrist,.153)],(t,x,y)=>blend(base,high,.5+.42*x),14,3,0,V(0,1,0));
      ell(wrist.toArray(),[.192,.167,.192],dark);
      for(let k=0;k<4;k++){
        const a=ray(k,.097),b=ray(k,.214);
        sweep([at(wrist,.119),at(a,.099),at(b,.006)],(t)=>blend(high,base,t),7,2,0,V(0,1,0));
      }
      const offset=(x,y,z,r)=>at(wrist.clone().add(V(x,y,z)),r);
      spike([offset(0,0,0,.132),offset(.093,.214,-.151,.098),offset(.214,.381,-.221,.046),offset(.337,.487,-.218,0)]);
      if(frill)for(let i=0;i<6;i++){
        const a=ray(0,.04+.115*i);
        spike([at(a,.094),at(a.clone().add(V(.088,.128,-.122)),.052),at(a.clone().add(V(.286,.229,-.213)),0)],light);
      }
      data.bones.length=data.weights.length=0;
    }
    buildWing(wing,false);buildWing(folded,true);
    const meshWing=geometry(wing),pos=meshWing.attributes.position;
    const fabric=new T.MeshStandardMaterial({vertexColors:true,color:0x888888,map:silk,side:T.DoubleSide,roughness:.68});
    for(let s of [-1,1]){
      const mesh=new T.Mesh(meshWing,fabric);
      mesh.frustumCulled=false;mesh.scale.x=s;root.add(mesh);
    }
    const open=new Float32Array(wing.points),closed=new Float32Array(folded.points);
    // CPU animation needs only the two endpoint arrays once the GPU buffers exist.
    for(const b of [solid,bright,wing,folded]) b.points=b.tints=b.uv=b.bones=b.weights=b.idx=null;
    pos.setUsage(T.DynamicDrawUsage);
    let prev=-1,phase=0,dead=false;
    root.userData.animate=function(t,fly=0,speed=0,attack=0){
      if(dead)return;
      const dt=prev<0?0:min(.12,max(0,t-prev));prev=t;
      phase+=dt*(4.22+speed*1.47);
      const breath=sin(t*2.25),flap=fly*(.68-.466*smooth(speed)),w=o.wingSize;
      const output=pos.array;
      for(let i=0;i<open.length;i+=3){
        let x=(mix(closed[i],open[i],fly)-.457)*w;
        let y=(mix(closed[i+1],open[i+1],fly)-.341)*w;
        let z=mix(closed[i+2],open[i+2],fly);
        const theta=flap*sin(phase-.186*x-.154*z)+.035*breath+.028*sin(t*1.47+x);
        const a=cos(theta),b=sin(theta);
        output[i]=.457+a*x-b*y;output[i+1]=.341+a*y+b*x;
        output[i+2]=z+(w-1)*(z+.84)*smooth(x*.657);
      }
      pos.needsUpdate=true;meshWing.computeVertexNormals();
      spine.obj.position.y=.026*breath+fly*.056*sin(phase-.85);
      spine.obj.rotation.x=fly*.058;
      const age=o.age==='hatchling'?1.23:o.age==='young'?1.1:1;
      head.obj.scale.setScalar(age);
      head.obj.rotation.set(.038*breath-.104*fly-.16*attack,.117*sin(t*.757)*(1-fly*.73),.042*sin(t*1.374));
      jaw.obj.rotation.x=-.007-.016*(breath+1)-attack*.58;
      for(let i=0;i<tail.length;i++){
        const b=tail[i].obj;
        b.rotation.y=(.11-.045*fly)*sin(t*(1.66+.51*speed)-i*.559)+.144*(1-fly);
        b.rotation.x=.043*cos(t*1.757-i*.721)+fly*.014;
      }
      for(let {hip,knee,hind,s} of legs){
        hip.obj.rotation.x=-fly*(hind?1.017:.749);
        hip.obj.rotation.z=fly*s*.18;
        knee.obj.rotation.x=fly*(hind?-.558:-1.274);
      }
    };
    root.userData.dispose=()=>{
      if(dead)return; dead=true;
      root.traverse(m=>{if(m.isMesh&&m.scale.x>0){m.geometry.dispose();m.material.dispose()}});
      if(skeleton.dispose)skeleton.dispose();
      // The studio replaces a design in the same task. Keep its paint until that swap ends.
      if(!--count)queueMicrotask(()=>{
        if(!count&&hide){hide.dispose();silk.dispose();hide=silk=null}
      });
    };
    root.userData.animate(0,0,0,0);
    return root;
  }
  window.Dragon={make,sRGB:true};
})(window.THREE);
