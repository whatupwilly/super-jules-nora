// Tea Dragon Soul City • the tea garden's residents. All rigs look along +Z.
// Each joint is a single vertex-painted mesh. Instances share the geometry.
(function (T) {
  'use strict';
  const {sin, cos, abs, PI, max, min} = Math;
  const both = [-1,1], tau = PI*2;
  const V = (x,y,z) => new T.Vector3(x,y,z);
  const material = new T.MeshPhongMaterial({vertexColors:true, specular:0x030303, shininess:12});
  const paint = new Map(), templates = new Map(), rigs = new WeakMap();
  const ink=0x2d1629, ivory=0xfff7dc, gleam=0xffffff, honey=0xffb230, jewel=0x51caba;
  const stem=0x37835a, leaf=0x82bb44, twig=0x713836;
  function color(c) {
    if (!paint.has(c)) paint.set(c,new T.Color(c).convertSRGBToLinear().multiplyScalar(.565));
    return paint.get(c);
  }
  class Part {
    constructor() { this.p=[]; this.n=[]; this.c=[]; this.i=[]; }
    add(g,col,at,scale,rot) {
      if(scale) g.scale(...scale);
      if(rot) g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)));
      if(at) g.translate(...at);
      const a=g.attributes.position.array,n=g.attributes.normal.array, off=this.p.length/3;
      for(let k=0;k<a.length;k+=3) {
        const c=color(typeof col==='function' ? col(a[k],a[k+1],a[k+2],k/3) : col);
        const shade=.90+.10*n[k+1];
        this.p.push(a[k],a[k+1],a[k+2]);
        this.n.push(n[k],n[k+1],n[k+2]);
        this.c.push(c.r*shade,c.g*shade,c.b*(.7+.3*shade));
      }
      for(const i of g.index.array) this.i.push(i+off);
    }
    // Round or gently pointed lumps. A positive pinch tapers the top.
    oval(c,p,r,rot=null,n=10,pinch=0) {
      const g=new T.SphereGeometry(1,n,Math.max(6,Math.ceil(n*.68)));
      if(pinch) {
        const a=g.attributes.position.array;
        for(let i=0;i<a.length;i+=3) {
          const f=1-pinch*a[i+1];
          a[i]*=f; a[i+2]*=f;
        }
        g.computeVertexNormals();
      }
      this.add(g,c,p,r,rot);
    }
    // Curve with a variable radius, used for tails, necks and antlers.
    arc(c,points,radii,len=9,sides=6) {
      const path=new T.CatmullRomCurve3(points.map(p=>V(...p)));
      const g=new T.TubeGeometry(path,len,1,sides,false);
      const a=g.attributes.position.array;
      for(let j=0;j<=len;j++) {
        const f=j/len, m=path.getPointAt(f);
        let radius=radii;
        if(Array.isArray(radii)) {
          const u=f*(radii.length-1), l=min(radii.length-2,Math.floor(u));
          radius=radii[l]+(radii[l+1]-radii[l])*(u-l);
        }
        for(let i=0;i<=sides;i++) {
          const k=(j*(sides+1)+i)*3;
          a[k]=m.x+(a[k]-m.x)*radius;
          a[k+1]=m.y+(a[k+1]-m.y)*radius;
          a[k+2]=m.z+(a[k+2]-m.z)*radius;
        }
      }
      this.add(g,c);
    }
    ring(c,p,r,w,rot) {this.add(new T.TorusGeometry(r,w,6,20),c,p,null,rot);}
    // Lathed garment sections, ordered from the hem to the neckline.
    coat(rows) {
      const p=[],i=[],n=24;
      rows.forEach(([y,rx,rz],k)=>{
        for(let j=0;j<n;j++){
          const a=j*tau/n,b=k*n+j,d=k*n+(j+1)%n;
          p.push(rx*sin(a),y,rz*cos(a));
          if(k) i.push(b-n,d-n,b,b,d-n,d);
        }
      });
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      g.setIndex(i); g.computeVertexNormals();
      this.add(g,(_x,_y,_z,k)=>rows[Math.floor(k/n)][3]);
    }
    mesh() {
      const g=new T.BufferGeometry();
      for(const [id,arr] of [['position',this.p],['normal',this.n],['color',this.c]]) {
        g.setAttribute(id,new T.Float32BufferAttribute(arr,3));
      }
      g.setIndex(this.i);
      return new T.Mesh(g,material);
    }
  }
  const shadow = (()=>{
    const data = new Uint8Array(32*32*4);
    for(let k=0;k<1024;k++){
      const dist=((k%32-15.5)/15.5)**2+((Math.floor(k/32)-15.5)/15.5)**2;
      data.set([27,9,17,Math.floor(92*Math.max(0,1-dist)**1.4)],4*k);
    }
    const map=new T.DataTexture(data,32,32,T.RGBAFormat);
    map.magFilter=T.LinearFilter; map.needsUpdate=true;
    return new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
      map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1
    }));
  })();
  function base(kind,id) {
    const root=new T.Group(), pad=shadow.clone();
    root.userData={kind,id};
    pad.name='shade'; pad.position.y=.016; pad.rotation.x=-PI/2;
    pad.scale.set(1.52,kind==='dragon'?2.02:1.26,1);
    root.add(pad);
    return root;
  }
  function joint(parent,name,at,build) {
    let j;
    if(build) {
      const part=new Part();
      build(part); j=part.mesh();
    } else j=new T.Group();
    j.name=name; j.position.set(...at); parent.add(j);
    return j;
  }
  function petal(p,c,x,y,z,size,a,tip=.6) {
    p.oval(c,[x,y,z],[size*.49,size,size*.25],[.06,0,a],7,tip);
  }
  function bloom(p,c,x,y,z,r,center=honey,count=6) {
    for(let i=0;i<count;i++){
      const a=tau*i/count;
      petal(p,c,x-sin(a)*r*.55,y+cos(a)*r*.55,z,r*.56,a,-.24);
    }
    p.oval(center,[x,y,z+.23*r],[r*.4,r*.4,r*.31],null,8);
  }
  function plume(p,x,y,z,s,c,h=.31) {
    p.arc(stem,[[x,y,z],[x+s*.056,y+h*.5,z-.02],[x+s*.095,y+h,z-.05]],.009,5,4);
    for(let i=0;i<4;i++){
      const u=i/4;
      petal(p,i%2?stem:leaf,x+s*u*.1+(.047*(i%2?1:-1)),y+u*h+.04,z-u*.05,.073,i%2?-1.05:1.05);
    }
    if(c) bloom(p,c,x+s*.095,y+h,z-.05,.059);
    else petal(p,leaf,x+s*.095,y+h,z-.05,.07,-s*.35);
  }
  function daisy(p,s,h){
    p.arc(stem,[[s*.074,.296,.007],[s*.101,h-.09,.031],[s*.157,h,.063]],.011,6,5);
    petal(p,leaf,s*.14,h-.095,.061,.062,-s*.94);
    bloom(p,ivory,s*.157,h,.068,.084,honey,8);
  }
  function antler(p,s,x,y,z,h=.34,c=twig,buds=false,rear=.12){
    const point=(a,b,d)=>[s*(x+h*a),y+h*b,z-rear*d];
    p.arc(c,[point(0,0,0),point(.13,.34,.38),point(.55,.69,.6),point(.68,1,1)],[.05,.03,.018,.002]);
    p.arc(c,[point(.22,.43,.43),point(.22,.62,.59),point(.09,.79,.75)],[.024,.016,.001],6);
    p.arc(c,[point(.52,.67,.62),point(.79,.69,.73),point(.98,.83,.78)],[.019,.012,.001],6);
    if(buds){
      for(const [a,b,d] of [[.09,.79,.75],[.98,.83,.78],[.68,1,1],[.42,.63,.56]]) {
        petal(p,leaf,...point(a,b,d),.056,-.7*s);
      }
    }
  }
  function eyes(parent,x,y,z,size,turn,mode) {
    for(const s of both) {
      const j=joint(parent,'eye'+s,[x*s,y,z],p=>{
        if(mode==='happy'||mode==='stern') {
          const down=mode==='happy'?.46:.09;
          p.arc(ink,[[-size,0,0],[0,size*down,.012],[size,0,0]],[.009,.019,.009],8);
        } else {
          const h=size*(mode==='sleepy'?.81:1.24);
          p.oval(ink,[0,0,0],[size,h,size*.505],null,14);
          p.oval(0x96503f,[0,-.51*h,size*.352],[size*.66,h*.32,size*.13]);
          p.oval(gleam,[-.23*size,.4*h,.455*size],[size*.307,size*.302,size*.126]);
          p.oval(ivory,[size*.371,-.216*h,size*.441],[size*.107,size*.107,size*.09]);
        }
      });
      j.rotation.y=s*turn;
      if(mode==='stern') j.rotation.z=s*.24;
    }
  }

  // Coat, bib, accent, horn, wing, ear, tail and neck length in the garden book's order.
  const traits=[
    [0xf58c98,0xffe7ae,0xce536c,0xeea330,0xfff5c4,'drop','brush',.06], // Raspberry
    [0x75983f,0xf6df65,0x344f32,0x739443,0,'leaf','long',.58], // Yarrow
    [0x3b468b,0x8695ce,0x25295c,0x783b33,0,'point','brush',.32], // Licorice
    [0xffdf64,0xfff2ad,0x96c658,0xf36b52,0,'side','bush',.05], // Verbena
    [0xc8613d,0xf4a264,0x9e3624,0x87432f,0,'drop','brush',.43], // Cinnamon
    [0x8b85de,0xd0c7ff,0x474794,0x503445,0x565eb4,'plume','fur',.17], // Lavender
    [0xfac937,0xffefd0,0xc47536,0xb96929,0xffda58,'point','brush',.29], // Lemongrass
    [0xeaa72f,0xffeda3,0x965026,0x623327,0,'tuft','puff',.00], // Dandelion
    [0xbc582e,0xffe49f,0x492431,0,0,'fox','bush',.00], // Marshmallow
    [0x62c5b0,0xffefad,0x228776,0,0xfff1ac,'side','brush',.08], // Echinacea
    [0xe39931,0xffdb7f,0x994420,0x82452a,0xf7b629,'drop','puff',.00], // Mountain Chamomile
    [0xb17325,0xffb948,0x502035,0x753b23,0,'dark','brush',.21], // Fennel
    [0x8294a4,0xc4d2d4,0x455367,0x914436,0x98afc4,'leaf','brush',.27], // Earl Grey
    [0xffb89e,0xffe7be,0xe78172,0x923348,0xffc2a0,'side','bush',.00], // Hibiscus
    [0x68d7ca,0xc6f6de,0x247f75,0xffa3a2,0,'leaf','leaf',.19], // Peppermint
    [0xe96328,0xffb566,0xad341e,0xffac49,0xd94723,'fox','rings',.00], // Ginger
    [0xf4ad58,0xffdeb1,0xc16b31,0x783734,0xffcc75,'drop','brush',.06], // Chamomile
    [0x43bda1,0xa5e8bd,0xc8d344,0x844532,0,'leaf','fur',.40], // Jasmine
    [0xdc4325,0xff8a42,0xb12a1f,0xffbd4b,0,'point','bush',.00], // Rooibos
    [0x943c55,0xe08077,0x5a233e,0xf5a367,0xb24b61,'point','bush',.09], // Ginseng
    [0xf9b86e,0xffdfad,0xe47862,0x437237,0xffddb9,'drop','bush',.19] // Rose Hip
  ];
  function crown(p,id,s,horn) {
    const x=s*.205;
    if(id===1 || id===9) {
      // The yarrow's umbels and echinacea's coneflowers are its horns.
    } else if([5,7,17,20].includes(id)) {
      antler(p,s,.18,.29,0,id===17?.36:.31,horn,id>=17,id===17?.27:.09);
    } else if([10,11].includes(id)) {
      p.oval(horn,[x,.394,0],[.054,.155,.056],[0,0,-.38*s]);
      p.oval(horn,[x+s*.053,.43,0],[.036,.076,.05],[0,0,-.85*s]);
    } else if(id===4) {
      p.arc(horn,[[x,.18,-.13],[s*.34,.24,-.44],[s*.47,.31,-.74],[s*.62,.38,-.85]],[.079,.06,.05,.022]);
      p.arc(0xaf552e,[[s*.36,.25,-.48],[s*.52,.37,-.59],[s*.59,.44,-.69]],[.046,.035,.016],6);
      p.oval(0x60221a,[s*.624,.377,-.85],[.021,.023,.023]);
    } else if(horn) {
      const big=[0,18,19].includes(id);
      const tall=big?.279:.166,back=[2,12].includes(id)?.4:.095;
      p.arc(horn,[[x*.84,.277,.077],[x,.319+.35*tall,0],[x*1.17,.307+.79*tall,-back*.58],[x*1.12,.316+tall,-back]],
        [big?.096:.068,big?.085:.065,big?.057:.049,.002],9,10);
    }
    switch(id) {
      case 0:
        for(let j=0;j<3;j++) petal(p,j===1?stem:leaf,s*(.31+.075*j),.31-.049*j,.035,.177,-s*(.48+.63*j));
        for(let row=0;row<3;row++) for(let j=0;j<4-row;j++) {
          p.oval(row%2?0xd61550:0xed2150,
            [s*(.314+(j-1.5+row*.5)*.045),.34-row*.043,.166+sin(j)*.022],[.042,.043,.043],null,7);
        }
        bloom(p,ivory,s*.373,.218,.251,.069);
        break;
      case 1:
        for(let i=0;i<3;i++){
          const y=.375+.062*i,x=s*(.386-.11*i);
          plume(p,x*.68,.229,-.10,s,0,.2);
          bloom(p,i%2?0xffca26:0xffec79,x,y,-.022,.097,0xe99a14);
        }
        break;
      case 2: plume(p,s*.30,.225,0,s,0xd4bbff,.356); break;
      case 3:
        plume(p,s*.316,.125,-.086,s,0xc397f7,.388);
        for(let i=0;i<3;i++) bloom(p,0xbc8afa,s*(.35+.025*i),.36+i*.065,-.066,.041,ivory);
        if(s===1){
          p.oval(honey,[.58,.277,.10],[.08,.05,.051]);
          p.oval(ink,[.58,.277,.10],[.029,.053,.053]);
          p.oval(ink,[.525,.277,.10],[.038,.043,.044]);
          for(const d of both) p.oval(ivory,[.588+d*.04,.338,.10],[.028,.062,.012],[0,0,-d*.51]);
        }
        break;
      case 4:
        for(let i=0;i<3;i++)petal(p,i%2?stem:leaf,s*(.324+.06*i),.219-.04*i,-.252,.195,-s*(1+i*.61));
        break;
      case 5:
        for(let i=0;i<4;i++)petal(p,0x6555b3,s*(.251-.052*i),.257+i*.029,-.21,.112,-s*.641);
        break;
      case 6:
        for(let i=-1;i<=1;i++)
          p.oval(i?leaf:0x389b57,[x+s*.056*i,.447,-.08],[.046,.238-i*i*.043,.023],[0,0,-s*.39*i],8,.84);
        break;
      case 7: bloom(p,0xffd516,s*.347,.27,.168,.079,0xf48716,10); break;
      case 8: if(s===1)p.oval(0x512431,[0,.268,.241],[.113,.155,.046],[.78,0,0],14,.53); break;
      case 9:
        petal(p,stem,s*.275,.307,.057,.144,-s*1.18);
        bloom(p,0xffbf36,s*.211,.389,.085,.157,0x913332,10);
        p.oval(0x9e432c,[s*.211,.438,.123],[.064,.099,.054],[0,0,-s*.19],10,.35);
        break;
      case 10:
      case 16: daisy(p,s,id===10?.474:.538); break;
      case 11:
        plume(p,s*.026,.279,.02,s,0,.268);
        plume(p,s*.246,.216,-.021,s,0,.208);
        break;
      case 12:
        petal(p,stem,s*.399,.029,-.15,.132,-s*.61);
        p.oval(0xff9023,[s*.43,-.053,-.09],[.078,.081,.078]);
        break;
      case 13:
      case 19:
      case 20:
        for(let i=0;i<4;i++) petal(p,i%2?stem:0x639833,s*(.34+.038*i),.227-.097*i,.019,.173,-s*(.47+.74*i));
        if(id===19) {
          for(let i=0;i<3;i++)p.oval(0xf33230,[s*(.302+i*.039),.305+i%2*.04,.092],[.034,.034,.034]);
        } else if(s===-1||id===20){
          bloom(p,id===13?0xf63749:0xff6b7c,s*.337,.192,.224,id===13?.179:.111,0xab1436,5);
          if(id===13)p.arc(honey,[[s*.331,.201,.25],[s*.361,.244,.352],[s*.409,.304,.361]],.012,6);
        }
        break;
      case 14:
        plume(p,s*.025,.33,.054,s,0,.25); plume(p,s*.26,.255,.012,s,0,.18); break;
      case 15: for(let i=0;i<4;i++)petal(p,i%2?stem:leaf,s*(.376-.045*i),-.164-.049*i,-.103,.149,-s*(1.9+.21*i)); break;
      case 17:
        for(let i=0;i<3;i++)petal(p,0xcfd639,s*.059,.376,-.072*i,.131,-s*.41);
        break;
      case 18: plume(p,s*.29,.197,.006,s,0xffd456,.145); break;
    }
  }
  function tail(p,id,shape,coat,accent,bib) {
    if(shape==='bush' || shape==='rings') {
      const big=id===8 || id===15;
      if(big) {
        const knots=[[0,0,0],[-.06,.036,-.31],[-.23,.178,-.519],[-.47,.368,-.59],[-.56,.552,-.55]];
        const rings=36, sides=16;
        // Color successive rings of the tube so the stripes follow its curve.
        const paintTail=(_x,_y,_z,idx)=>{
          const k=Math.floor(idx/(sides+1));
          if(id===8) return k>23?0xffd4a7:coat;
          return (k>6 && k<11)||(k>15 && k<20)?bib:coat;
        };
        p.arc(paintTail,knots,[.115,.143,.193,.219,.145,.001],rings,sides);
        for(let i=0;i<3;i++)p.oval(id===8?0xffd4a7:coat,[-.416-i*.054,.448,-.565],[.117,.149,.116],[0,0,.2+i*.36],9,.7);
      } else p.oval(id===3?accent:coat,[-.12,.055,-.158],[.176,.16,.321],[.41,.527,0],12,.34);
    } else if(shape==='fur'||shape==='long') {
      const pts=[[0,0,0],[0,-.028,-.31],[-.201,-.054,-.61],[-.53,.064,-.667],[-.76,.302,-.628],[-.76,.513,-.519]];
      p.arc(coat,pts,[.169,.145,.133,.098,.061,.002],21,12);
      if(shape==='fur'){
        const curve=new T.CatmullRomCurve3(pts.map(pt=>V(...pt)));
        for(let i=1;i<=13;i++) {
          const {x,y,z}=curve.getPointAt(i/13);
          p.oval(id===17?accent:0x6c65bd,[x+.074*i/13,y+.077,z],[.067,.159,.106],[.47,0,i*.104-.1],8,.47);
        }
      }
    } else {
      p.arc(coat,[[0,0,0],[-.102,-.035,-.32],[-.44,.081,-.46],[-.761,.309,-.456],[-.777,.592,-.389]],
        [.089,.052,.028,.019,.015],18,9);
      if(shape==='puff')p.oval(bib,[-.777,.592,-.389],[.18,.183,.184],null,12);
      else if(shape==='leaf')petal(p,0x9ee9e7,-.765,.659,-.371,.19,-.49);
      else {
        for(let i=0;i<3;i++)
          p.oval(id===0||id===9?bib:coat,[-.778+.049*i,.682+i*.028,-.39],[.059,.127,.058],[0,0,-.13-i*.254],9,.54);
      }
    }
  }
  function ear(p,s,shape,coat,bib,accent,id) {
    if(shape==='drop'||shape==='dark'||shape==='plume') {
      const h=shape==='drop'&&id!==16&&id!==10?.236:.294;
      const a=s*(id===10?.49:.65);
      p.oval(shape==='dark'?accent:id===20?0xee8976:coat,[s*.105,-h*.52,-.01],[.132,h,.093],[.132,0,a],14,.303);
      p.oval(shape==='dark'?0x733545:id===16?bib:0xffaa9a,[s*.114,-h*.57,.037],[.09,h*.81,.059],[.155,0,a],12,.38);
      if(id===4||id===16) p.ring(honey,[s*.24,-h*1.34,.067],.066,.012);
      if(id===5){
        for(let i=0;i<4;i++){
          const x=s*(.097+.046*i), y=-.284-.036*i;
          p.oval(coat,[x,y,-.016],[.069,.229,.065],[0,0,s*(.261+.1*i)],9,-.54);
          petal(p,0xf29ba6,x,y-.052,.046,.069,.46);
        }
      }
    } else {
      const sizes={point:[.116,.211,.923],leaf:[.117,.286,1.254],tuft:[.095,.15,.84],side:[.119,.191,1.705],fox:[.17,.286,.763]};
      const [w,h,a]=sizes[shape], x=s*h*sin(a)*.621,y=h*cos(a)*.621;
      p.oval(id===8?accent:coat,[x,y,0],[w,h,.086],[-.11,0,-s*a],13,.418);
      p.oval(id===8||id===13?bib:[1,14,17,9].includes(id)?0xb0ecc0:0xf69277,
        [x,y,.039],[w*.722,h*.819,.059],[-.09,0,-s*a],11,.447);
      if(id===9||id===12)p.ring(honey,[s*.19,y-.098,.053],.045,.012);
    }
  }
  function wing(p,s,col,id) {
    const size=id===12?1.3:id===10?.73:1;
    p.oval(col,[.052*s,.106,-.012],[.065,.142,.122],[-.43,0,-s*.56]);
    for(let i=0;i<3;i++) {
      const h=.242-.035*i, x=.129+.018*i, z=-.128-.053*i, y=.175-.061*i;
      p.oval(col,[s*x*size,y*size,z*size],[.062,h*size,.093*size],
        [-.775-i*.227,0,-s*.566],10,-.22);
    }
  }
  function face(p,id,coat,bib,accent,horn,length) {
    p.oval(coat,[0,0,0],[.43,.368,.386],null,24,.045);
    const nose=[0,1,2,4,6,9,10,12,15,16,17,18,19,20].includes(id);
    const tint=id===17||id===1||id===12||id===2?coat:id===6?0xffd477:bib;
    const muzzle=.354+length;
    if(nose) {
      p.oval(tint,[0,-.091,muzzle],[.184,.133,.108+length],null,16);
      if(length>.019)p.oval(coat,[0,-.046,.332],[.18,.163,.11+length],[.017,0,0],18);
    }
    for(const s of both) {
      const closed=id===13,stern=id===10;
      const cheek=[2,5,12,14,17,19].includes(id)?bib:0xff8176;
      p.oval(cheek,[s*.284,-.091,.279],[.073,.034,.012],[.203,s*.674,.056*s],11);
      if(id===7||id===0||id===4){
        for(let k=0;k<3;k++) p.oval(id===7?accent:ivory,[s*(.256+.024*k),-.089+(k%2)*.022,.311-.018*k],[.009,.009,.009],null,6);
      }
      p.oval(stern||id===7?accent:bib,[s*.195,closed?.127:.149,.296],[.049,stern?.018:.029,.018],[-.42,s*.54,stern?s*.422:0],11);
      if(nose) p.oval(0x773e38,[s*.053,-.066,muzzle+.105+length*.919],[.012,.019,.007],[0,s*.23,.5*s],8);
      const z=nose?muzzle+.092+length*.914:.371;
      const y=nose?-.15:-.104;
      p.arc(ink,[[0,y,z],[s*.032,y+(stern?.021:-.021),z-.004],[s*.071,y+(stern?0:.005),z-.009]],[.009,.009,.004],8);
      crown(p,id,s,horn);
    }
    if(!nose)p.oval(ink,[0,-.081,.38],[.029,.027,.018],null,10,.56);
    if(id===4||id===19) p.ring(honey,[0,-.138,muzzle+.112+length],.056,.012);
    if(id===12) p.oval(0x4d606e,[0,-.228,muzzle-.007],[.087,.154,.072],[0,0,.085],12,-.684);
    if(id===7){
      for(let i=0;i<17;i++){
        const a=tau*i/17;
        p.oval(i%2===0?bib:0xffdf78,[.422*sin(a),.38*cos(a),.014],[.16,.173,.176],[0,0,-a]);
      }
    }
    if(id===16||id===10) daisy(p,0,id===10?.521:.608);
  }

  function makeDragon(id) {
    const [coat,bib,accent,horn,wingColor,earType,tailType,neck]=traits[id];
    const root=base('dragon',id);
    const slender=neck>.2, sturdy=[10,13,18,19].includes(id);
    const wide=sturdy?.376:slender?.285:.334;
    const height=sturdy?.381:slender?.264:.317;
    const floor=sturdy?.432:slender?.454:.425;
    const tall=.431+neck;
    const hips=joint(root,'body',[0,floor,0],p=>{
      p.oval(coat,[0,0,-.047],[wide,height,.51],null,20);
      p.oval(bib,[0,-.08,.11],[wide*.86,height*.777,.41],null,16);
      const neckLine=[[0,-.033,.17],[0,tall*.28,.304],[0,tall*.654,.371],[0,tall,.458]];
      p.arc(coat,neckLine,[wide*.917,wide*.924,wide*.768,.177],12,16);
      p.arc(bib,neckLine.map(([x,y,z],k)=>[x,y,z+wide*(k===0?.49:.366)]), [wide*.552,wide*.586,wide*.434,.125],10,12);
      if([0,3,5,8,9,10,13,18,20].includes(id)){
        for(let i=0;i<12;i++) {
          const a=i*tau/12, x=sin(a)*wide*.773,z=cos(a)*.278+.325;
          const fluff=id===10||id===13||id===8;
          const col=id===18?coat:id===5?0xa098e0:bib;
          p.oval(col,[x,.113,z],[.131,.158,.135],[-.44*cos(a),0,.46*sin(a)],10,fluff?0:-.64);
          if(id===8||id===20) {
            p.oval(i%2===0?stem:0x265840,[x+.128*sin(a),.125,z+.128*cos(a)],[.067,.12,.032],[0,a,PI+.3,'YXZ'],9,.42);
          }
          if((id===9||id===20)&&i%3===0)bloom(p,id===9?honey:0xeb4851,x+.147*sin(a),.112,z+.151*cos(a),id===9?.11:.071,id===9?0x7f3336:ivory);
          if(id===18&&i%2===0)plume(p,x+.091*sin(a),.158,z+.104*cos(a),x>0?1:-1,0xffdd88,.156);
        }
      }
      if([1,3,5,10,17,18].includes(id)) {
        const col=id===1?0x235744:id===10?bib:id===18?coat:accent;
        for(let i=0;i<6;i++){
          const u=i/5;
          for(const side of id===10?[-1,0,1]:[0]){
            p.oval(col,[side*.198,height*(side?.62:.883)+.084*sin(u*PI),.244-u*.703],
              [id===10?.222:.146,id===10?.173:.167,.136],[-.553,0,.086],11,id===10?0:.53);
          }
          if(neck>.2)p.oval(col,[0,.18+(tall-.18)*u,.056+u*.141],[.097,.111,.18],[.56,0,0],10,.22);
        }
      }
      if(id===4) {
        for(let k=0;k<3;k++){
          p.ring(honey,[0,.295+.083*k,.337+k*.018],.262-k*.009,.013,[PI/2-.078,0,0]);
        }
        for(let k=0;k<12;k++) p.oval(k%2?honey:jewel,[.261*sin(k*tau/12),.259,.337+.261*cos(k*tau/12)],[.022,.033,.026]);
      }
      if([2,4,7,14,15,19].includes(id)) {
        for(const s of both) {
          for(let k=0;k<6;k++) {
            const u=k/5,z=-.303+.517*u,y=.114+.072*(k%2);
            const x=wide*Math.sqrt(max(.021,1-(y/height)**2-((z+.047)/.51)**2));
            const c=id===4||id===14||id===7?accent:bib;
            if(id===15&&k%2){
              p.ring(c,[x*s,y,z],.049,.013,[0,s*1.22,0]);
            }else p.oval(c,[s*x*.983,y,z],[.014,id===7?.107:.045,id===7?.025:.044],[-.39,0,-s*.594],9);
          }
        }
      }
    });
    joint(hips,'tail',[0,.041,-.434],p=>tail(p,id,tailType,coat,accent,bib));
    const head=joint(hips,'head',[0,tall,.446],p=>{
      face(p,id,coat,bib,accent,horn,slender?.098:neck>.1?.036:0);
    });
    if(slender)head.scale.setScalar(.895);
    eyes(head,.201,.011,.344,.062,.448,id===10?'stern':id===13?'happy':(id===2||id===16)?'sleepy':'');
    for(const s of both) {
      joint(head,'ear'+s,[.329*s,.138,-.015],p=>ear(p,s,earType,coat,bib,accent,id));
      if(wingColor)joint(hips,'wing'+s,[s*wide*.74,.159,.002],p=>wing(p,s,wingColor,id));
      for(const front of both){
        const fat=sturdy?.134:slender?.091:.112;
        const paw=id===8||id===17||id===6?accent:id===4||id===0?honey:coat;
        joint(hips,'leg'+s+':'+front,[wide*.566*s,-.064,front*.261],p=>{
          const r=front<0?fat*1.19:fat;
          const h=floor-.064;
          p.oval(coat,[0,front<0?-.052:-.092,0],[r*1.047,front<0?.202:.172,r*(front<0?1.32:1.04)],null,12);
          p.oval(id===8?paw:coat,[0,-h*.607,0],[r*.877,h*.44,r*.825],null,10);
          p.oval(paw,[0,-h+.075,.027],[r*.965,.078,r*1.173],null,12);
          if(id===6||id===17||id===4||id===0)
            for(let k=-1;k<=1;k++)p.oval(paw,[k*.041,-h+.049,.123],[.025,.034,.056],[0,k*.158,0],7,.25);
        });
      }
    }
    return root;
  }

  // Skin, hair, tunic, suspenders and blouse.
  const villagers=[
    [0xaa5c46,0x25334c,0xcb3e35,0x194849,0xffce69],
    [0xfaa074,0xf46678,0x21605a,0x823c38,0xffedce],
    [0x90523a,0x4b2137,0x338f82,0x652934,0xffe9ad],
    [0xc7b2de,0xede8ff,0x715eb4,0x32406b,0xc2eeec],
    [0xffbb84,0xbe4c28,0x496cad,0x8c4834,0xffcc62],
    [0x8dd4bc,0x1f6959,0xec8f39,0x613242,0xffeed7]
  ];
  function makeKeeper(id) {
    const [skin,hair,cloth,trim,sleeve]=villagers[id];
    const root=base('keeper',id);
    const pants=id%2===1, antlers=id===1||id===5;
    const hips=joint(root,'body',[0,.677,0],p=>{
      p.oval(skin,[0,.733,0],[.151,.241,.153]);
      p.coat([[-.107,.247,.16,cloth],[.24,.278,.215,cloth],[.294,.26,.22,cloth],
        [.306,.26,.22,sleeve],[.576,.28,.217,sleeve],[.656,.251,.176,sleeve],[.72,.117,.141,sleeve]]);
      if(!pants)p.coat([[-.21,0,0,cloth],[-.21,.419,.323,cloth],[-.182,.42,.325,cloth],
        [-.163,.417,.322,honey],[-.145,.411,.322,honey],[-.128,.41,.321,cloth],[.23,.285,.225,cloth]]);
      p.coat([[.21,.3,.23,trim],[.231,.292,.25,trim],[.279,.279,.232,trim],[.304,.272,.227,trim]]);
      for(const s of both){
        p.arc(trim,[[s*.169,.241,-.19],[s*.19,.532,-.168],[s*.186,.677,.003],[s*.19,.493,.176],[s*.136,.245,.206]],.029,14);
        p.oval(ivory,[s*.092,.615,.158],[.084,.115,.034],[0,s*.13,s*.61],9,-.52);
        p.oval(honey,[s*.13,.263,.212],[.021,.021,.019]);
      }
      p.oval(honey,[0,.569,.221],[.045,.05,.037]);
      p.oval(jewel,[0,.574,.25],[.029,.034,.021]);
      // Bronzed leather herb pouch with a clasp and a folded flap.
      p.arc(0x67313c,[[.255,.66,0],[.176,.567,.18],[0,.372,.243],[-.27,.181,.19]],.02);
      p.oval(0x7d362a,[-.264,.124,.188],[.165,.154,.107],[0,-.327,-.18]);
      p.oval(0xba5932,[-.24,.163,.255],[.159,.086,.057],[0,-.327,-.18]);
      p.oval(honey,[-.241,.117,.299],[.027,.028,.02]);
    });
    const head=joint(hips,'head',[0,1.106,0],p=>{
      p.oval(skin,[0,0,0],[.446,.427,.424],null,26);
      p.oval(hair,[0,.109,-.083],[.494,.457,.466],null,22);
      const mane=id===0||id===1||id===3;
      for(let i=0;i<9;i++) {
        const a=(i/8-.5)*PI;
        const fringe=id===0?.131:id===1?.195:.143;
        p.oval(hair,[.426*sin(a),.274-.126*(1-cos(a)),.384*cos(a)-.061],
          [.149,fringe+(i%2)*.052,.145],[.036,a,.37*sin(a+.34)],11,mane&&id!==0?-.47:0);
      }
      for(const s of both) {
        if(mane)p.oval(hair,[.412*s,.041,.113],[.079,.227,.121],[.07,0,.29*s],14,-.45);
        if(id===2||id===4){
          p.oval(hair,[s*.32,.382,-.126],[.246,.25,.234],null,18);
          p.ring(cloth,[s*.33,.271,-.087],.195,.019,[1.31,0,.43*s]);
        }
        if(id===0){
          for(let i=0;i<7;i++)p.oval(hair,[.255*s,.269+.154*cos(i),-.29+.093*sin(i)],
            [.182,.195,.226],[0,.7*i,0],11);
          p.arc(0xa42a30,[[s*.399,.274,.167],[s*.332,.391,.239],[s*.163,.463,.251],[0,.51,.204]],.047);
        }
        if(antlers){
          antler(p,s,.21,.351,.019,.384,twig,id===5);
          petal(p,leaf,s*.365,.471,.071,.117,-s*.87);
        }
        if(id===3)p.oval(0xc58873,[s*.255,.47,.087],[.083,.168,.077],[0,0,-s*.497],12,.583);
        // Rosy cheeks, freckles and a nose.
        p.oval(id===0||id===2?0xc84d43:0xfa896c,[.279*s,-.104,.304],[.074,.034,.013],[.261,s*.64,0]);
        for(let k=0;k<3;k++) p.oval(0xffd194,[s*(.23+k*.022),-.094+.015*(k%2),.343-.014*k],[.008,.008,.008],null,6);
        p.arc(hair,[[s*.144,.077,.394],[s*.199,.092,.374],[s*.243,.091,.336]],[.011,.015,.008],6);
      }
      if(id===0||id===2||id===5) bloom(p,id===5?0xff7746:ivory,-.346,.278,.318,.115);
      p.oval(skin,[0,-.089,.414],[.035,.029,.029]);
      p.arc(ink,[[-.084,-.134,.393],[0,-.168,.396],[.084,-.134,.393]],[.008,.012,.008],10);
      if(id===1||id===3){
        p.oval(hair,[0,-.336,-.439],[.273,.677,.209],[.381,0,0],16,-.471);
        p.oval(trim,[0,.172,-.591],[.193,.114,.114],[0,0,.13]);
        p.oval(hair,[0,.028,-.616],[.211,.346,.185],[.23,0,.173],13);
      }
    });
    eyes(head,.183,-.026,.379,.056,.425,'');
    for(const s of both){
      joint(head,'ear'+s,[s*.38,.026,0],p=>{
        p.oval(skin,[s*.119,.04,0],[.093,.216,.076],[0,0,-s*1.028],12,.551);
        p.oval(id===0||id===2?0x793936:0xf68a76,[s*.12,.047,.043],[.059,.141,.04],[0,0,-s*1.037],12,.524);
        p.ring(honey,[s*.135,-.05,.014],.052,.012);
      });
      joint(hips,'arm'+s,[s*.268,.565,0],p=>{
        p.oval(skin,[0,-.307,0],[.082,.217,.08],null,12);
        p.oval(sleeve,[0,-.113,0],[.148,.202,.141],null,12,.13);
        p.oval(trim,[0,-.258,0],[.108,.041,.113],null,10);
        p.oval(skin,[0,-.481,.021],[.094,.109,.094]);
        p.oval(skin,[-s*.048,-.469,.068],[.052,.064,.047]);
      });
      joint(hips,'leg'+s,[s*.141,0,0],p=>{
        p.oval(pants?cloth:trim,[0,-.187,0],[pants?.163:.114,.308,.144],null,14);
        p.oval(0x5f3236,[0,-.464,.013],[.116,.158,.13],null,12);
        p.oval(0x954932,[0,-.379,0],[.135,.051,.146]);
        p.oval(0x803e37,[0,-.566,.057],[.131,.105,.181],null,14);
        p.oval(0x492632,[0,-.628,.055],[.133,.05,.186],null,14);
      });
    }
    hips.scale.setScalar(.942);
    hips.position.y*=.942;
    return root;
  }

  function model(kind,num,size,build) {
    const id=Number.isInteger(num)&&num>=0&&num<size?num:0;
    const key=kind+id;
    if(!templates.has(key))templates.set(key,build(id));
    return templates.get(key).clone();
  }
  function animate(root,time,walking=false,joy=false) {
    let rig=rigs.get(root);
    if(!rig) {
      const limbs={};
      root.traverse(n=>{if(n.name)limbs[n.name]=n;});
      rig={limbs,base:limbs.body.position.y,dragon:root.userData.kind==='dragon',phase:root.userData.id*.713};
      rigs.set(root,rig);
    }
    const {dragon,limbs:a,base,phase}=rig, t=time+phase;
    const stride=walking?sin(t*(dragon?13:9.5)):0;
    const nod=sin(t*2.8);
    const hop=joy?.124*abs(sin(t*7)):0;
    a.body.position.y=base+abs(stride)*.043+hop+nod*.006;
    a.body.rotation.z=stride*.045;
    a.head.rotation.x=-.28+nod*.043+hop*.383;
    a.head.rotation.y=walking?0:sin(t*1.561)*.119;
    a.head.rotation.z=(joy?.21:.055)*sin(t*(joy?6:1.72));
    if(a.tail) {
      a.tail.rotation.y=.14+.32*sin(t*(walking?8:3.94));
      a.tail.rotation.x=sin(t*3.02)*.142;
    }
    // The player can jump, change size or fly. Keep its shadow on the ground.
    root.updateWorldMatrix(true,false);
    const m=root.matrixWorld.elements;
    a.shade.visible=m[5]>.01&&abs(m[4])+abs(m[6])<.01;
    if(a.shade.visible)a.shade.position.y=(.016-m[13])/m[5];
    const blink=max(.058,min(1,abs(t%3.32-2.1)*13));
    for(const s of both) {
      a['eye'+s].scale.y=blink;
      a['ear'+s].rotation.z=s*(.064*sin(t*3.85)+.126*stride+.061*nod);
      if(dragon) {
        const wing=a['wing'+s];
        if(wing)wing.rotation.z=s*(joy||walking?.54*sin(t*14):.15*nod);
        for(const front of both){
          const leg=a['leg'+s+':'+front], step=s*front*stride;
          leg.rotation.x=step*.598;
          leg.position.y=-.064+max(0,-step)*.037;
        }
      } else {
        const arm=a['arm'+s];
        arm.rotation.z=s*(.137+(joy?2.03+nod*.31:0));
        arm.rotation.x=-(s*stride*.551+.152+sin(2.1*t)*.09);
        a['leg'+s].rotation.x=s*stride*.545;
      }
    }
  }
  window.Critters={
    dragon:id=>model('dragon',id,traits.length,makeDragon),
    keeper:id=>model('keeper',id,villagers.length,makeKeeper),
    animate
  };
})(window.THREE);
