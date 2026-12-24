// Rally Rush • animal players. Each moving part has one baked, vertex-painted
// mesh, shared across matches and portraits. All dimensions are in court units.
(function (T) {
  'use strict';
  const {sin, cos, PI, max, min} = Math, tau = 2 * PI;
  const v = (x,y,z) => new T.Vector3(x,y,z), up = v(0,1,0);
  const clamp = x => max(0,min(1,x));
  const step = x => (x=clamp(x), x*x*(3-2*x));
  const ink = 0x211932, snow = 0xfffaff, sole = 0x152045;
  const kits = {
    fox:   {fur:0xff7615, light:0xffab25, dark:0x7e322a, cream:0xffedd3, kit:0x00bbb9, trim:0x005585, flash:0xffed35},
    bunny: {fur:0xfffafa, light:0xffefff, dark:0xff7b9e, cream:0xfffbff, kit:0xff3788, trim:0x9e1c67, flash:0xffef56},
    panda: {fur:0xfff9e7, light:0xfffbf0, dark:0x242137, cream:0xfffdf2, kit:0xffbb0b, trim:0x2d2759, flash:0xff5232},
    cat:   {fur:0xc896ff, light:0xe3bfff, dark:0x8148ce, cream:0xffedfb, kit:0x9143fa, trim:0x4231a3, flash:0x44ffdf}
  };
  const material = new T.MeshPhongMaterial({vertexColors:true, shininess:24, specular:0x030303});
  const meshes = new Map(), colors = new Map();
  function paint(hex) {
    if (!colors.has(hex)) colors.set(hex, new T.Color(hex).convertSRGBToLinear().multiplyScalar(.55));
    return colors.get(hex);
  }

  // Accumulate local geometry, including each sculpt's normals and paint,
  // before uploading it as one buffer for a joint.
  class Part {
    constructor() { this.p=[]; this.n=[]; this.c=[]; this.i=[]; }
    add(g,color,at,rot,scale) {
      if (scale) g.scale(...scale);
      if (rot) g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)));
      if (at) g.translate(...at);
      const a=g.attributes.position.array, n=g.attributes.normal.array, start=this.p.length/3;
      for (let i=0;i<a.length;i+=3) {
        const col=paint(typeof color === 'function' ? color(a[i],a[i+1],a[i+2]) : color);
        this.p.push(a[i],a[i+1],a[i+2]); this.n.push(n[i],n[i+1],n[i+2]);
        // Soft ambient occlusion under folds and on the undersides of tufts.
        const ao=.76+.24*step(.56+.71*n[i+1]);
        this.c.push(col.r*ao,col.g*ao,col.b*(.88+.12*ao));
      }
      for (const i of g.index.array) this.i.push(start+i);
    }
    egg(color,at,scale,rot,n=12) {
      this.add(new T.SphereGeometry(1,n,Math.ceil(n*.65)),color,at,rot,scale);
    }
    line(color,points,r,n=8,m=6) {
      const path=new T.CatmullRomCurve3(points.map(p=>v(...p)));
      this.add(new T.TubeGeometry(path,n,r,m),color);
    }
    // Horizontal cross-sections, from the bottom up. Each row is
    // [height, lateral radius, depth radius, x offset, z offset, paint].
    shape(color,rows,n=16,at,rot) {
      const p=[], indices=[], c=[];
      for (let i=0;i<rows.length;i++) {
        const [y,w,d,x=0,z=0,col=color]=rows[i];
        for (let j=0;j<n;j++) {
          const a=j*tau/n, a0=i*n+j, a1=i*n+(j+1)%n;
          p.push(x+w*sin(a),y,z+d*cos(a));
          c.push(col);
          if(i) indices.push(a0-n,a1-n,a0, a0,a1-n,a1);
        }
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      g.setIndex(indices); g.computeVertexNormals();
      let i=0; this.add(g,()=>c[i++],at,rot);
    }
    finish() {
      const g=new T.BufferGeometry();
      for(const [name,data] of [['position',this.p],['normal',this.n],['color',this.c]])
        g.setAttribute(name,new T.Float32BufferAttribute(data,3));
      g.setIndex(this.i);
      return g;
    }
  }

  function makeMascot(kind='fox') {
    const {fur,light,dark,cream,kit,trim,flash}=kits[kind];
    const fox=kind==='fox', cat=kind==='cat', bunny=kind==='bunny', panda=kind==='panda';
    const root=new T.Group();
    function joint(parent,x=0,y=0,z=0) {
      const j=new T.Group(); parent.add(j); j.position.set(x,y,z); return j;
    }
    function part(name,parent,build,x=0,y=0,z=0) {
      const key=kind+':'+name;
      if (!meshes.has(key)) {
        const p=new Part();
        build(p); meshes.set(key,p.finish());
      }
      const mesh=new T.Mesh(meshes.get(key),material);
      parent.add(mesh); mesh.position.set(x,y,z); mesh.castShadow=true; mesh.name=key;
      return mesh;
    }

    const hips=joint(root,0,.58), body=joint(hips), head=joint(body,0,1.063,0);
    const ears=[], eyes=[], ribbons=[], feet=[], legs=[], arms=[];
    const sides=[-1,1], paw=panda?dark:cream;
    part('shirt',body,p=>{
      // Tennis polo, side piping, collar and zip.
      p.shape(kit,[[-.07,.24,.17],[0,.33,.235],[.18,.28,.222],[.36,.319,.242],
        [.47,.302,.196],[.56,.155,.16],[.57,.01,.01]],20);
      p.shape(trim,[[.46,.219,.192],[.51,.207,.198],[.575,.19,.18],[.64,.14,.14]]);
      p.line(snow,[[0,.32,.239],[0,.44,.21],[0,.51,.195]],.012,3);
      for (const s of sides) {
        p.line(flash,[[s*.315,.008,0],[s*.279,.18,0],[s*.298,.30,.04],[s*.316,.39,.05]],.026);
        p.line(snow,[[s*.315,.008,.063],[s*.269,.19,.065],[s*.28,.32,.10]],.014);
        p.line(snow,[[s*.01,.42,.21],[s*.12,.45,.205],[s*.21,.485,.14]],.019);
      }
      // A lightning bolt in the player's team colors on both sides.
      for(const s of sides) {
        const size=s<0 ? .071 : .034, x=s<0?0:.143, y=s<0 ? .265 : .31;
        p.line(flash,[[x+.6*size,y+size*1.4,s*.205],[x-size*.6,y,s*.236],
          [x+.6*size,y,s*.236],[x-size*.65,y-size*1.4,s*.22]],size*.32,5);
      }
      p.egg(trim,[0,-.006,0],[.345,.175,.239]);
      for (const s of sides) p.egg(panda?dark:fur,[s*.16,-.151,0],[.113,.129,.118]);
      if(bunny||cat) {
        p.shape(kit,[[-.13,.395,.296],[-.1,.403,.293],[.025,.34,.257],[.072,.32,.244]],24);
        p.shape(trim,[[.035,.342,.263],[.08,.319,.246]],24);
        p.shape(snow,[[-.112,.405,.298],[-.086,.398,.295]],24);
      } else {
        for(const s of sides) {
          p.egg(trim,[s*.16,-.074,0],[.197,.132,.219]);
          p.shape(snow,[[-.14,.177,.196],[-.11,.195,.214]],14,[s*.16,0,0]);
        }
        p.shape(snow,[[.002,.34,.245],[.041,.328,.238]],20);
      }
    });

    // A continuous cheek-to-chin contour for each face with a lighter bib.
    part('face',head,p=>{
      p.shape(fur,[[-.514,.001,.001,0,.044],[-.485,.269,.244,0,.04],[-.392,.49,.395,0,.028],
        [-.297,.606,.47,0,.021],[-.18,.677,.516],[-.038,.684,.552],[.085,.648,.549],
        [.21,.6,.515],[.334,.54,.45],[.44,.428,.349],[.505,.296,.224],[.544,.0001,.0001]],32);
      for(const s of sides) {
        if (fox) {
          p.shape(cream,[[-.385,.09,.101,s*.36,.085],[-.324,.182,.204,s*.445,.073],
            [-.201,.184,.251,s*.539,.087],[-.137,.13,.171,s*.612,.128],[-.103,.075,.11,s*.697,.141],
            [-.079,.006,.01,s*.785,.127]]);
          p.shape(fur,[[-.247,.08,.125,s*.545,.032],[-.118,.129,.203,s*.555,.04],
            [-.046,.113,.134,s*.594,.05],[.064,.006,.009,s*.712,.062]]);
        }
        if (panda) p.egg(dark,[s*.28,-.032,.472],[.227,.25,.081],[.04,s*.38,s*.58],20);
        if (cat) {
          for (const a of [0,.12]) {
            p.egg(dark,[s*.649,-.005-a,.014],[.045,.036,.217],[s*.21,0,0]);
          }
          for(const x of [.05,.24,.43]) {
            p.egg(dark,[s*x,.007,-.526+x*x*.665],[.05,.176-x*.15,.065],[.19,-s*x*.86,-s*.24]);
          }
        }
        p.egg(cream,[s*.312,-.234,.383],[.344,.166,.111],[.32,s*.45,s*.25],20);
        p.egg(cream,[s*.134,-.226,.477],[.22,.131,.125],[.16,s*.243,.136*s],20);
        p.egg(0xff8b89,[s*.447,-.163,.458],[.076,.034,.021],[.23,s*.69,s*.16]);
        p.egg(panda?dark:fox?0x983718:cat?0x6c38a7:0xde5882,[s*.25,.122,.529],
          [.134,.031,.026],[-.1,s*.34,s*.41]);
        for(const j of [0,1]) {
          const x=.207+j*.047;
          p.egg(fox?0xc86e46:cat?dark:0xfb90a4,[s*x,-.222+j*.029,.582-j*.022],[.011,.011,.01],null,6);
        }
      }
      p.egg(cream,[0,-.357,.378],[.302,.153,.179],[.346,0,0],20);
      p.shape(0x501734,[[-.445,.012,.012,0,.528],[-.431,.07,.035,0,.518],
        [-.376,.11,.04,0,.539],[-.302,.135,.04,0,.563],[-.267,.153,.031,0,.575],
        [-.26,.152,.001,0,.575]],16);
      p.egg(0xff6280,[0,-.388,.571],[.085,.045,.021],[.36,0,0]);
      for(const s of sides) {
        p.line(ink,[[0,-.232,.602],[s*.047,-.266,.607],[s*.112,-.267,.602],[s*.159,-.243,.6]],.01);
        if (fox||cat) p.egg(snow,[s*.105,-.278,.608],[.016,.019,.007]);
      }
      p.egg(bunny||cat?0xce4264:ink,[0,-.188,.592],[.081,.049,.05]);
      p.egg(snow,[-.023,-.166,.64],[.023,.012,.008],null,8);

      // Wrap around the whole skull, including the rear view on court.
      p.shape(trim,[[.189,.631,.552],[.218,.637,.56],[.368,.557,.472],[.385,.543,.453]],36);
      p.shape(kit,[[.212,.636,.56],[.232,.638,.562],[.337,.589,.502],[.365,.562,.472]],36);
      p.shape(snow,[[.323,.605,.517],[.345,.589,.501]],36);
      p.line(flash,[[.032,.357,.507],[-.046,.289,.542],[.043,.29,.548],[-.042,.216,.568]],.021,6);
      if(!panda) {
        for(const s of sides) p.shape(s<0?light:fur,[[.388,.102,.118,s*.107,.11],
          [.472,.136,.144,s*.104,.09],[.549,.111,.104,s*.134,.08],
          [.612+s*.034,.039,.049,s*.176,.035],[.631+s*.035,.002,.002,s*.219,.006]],12);
      }
      p.egg(kit,[.309,.257,-.447],[.116,.104,.097]);
    });

    for (const s of sides) {
      const eye=part('eye'+s,head,p=>{
        p.egg(ink,[0,0,0],[.157,.157,.046],null,18);
        p.egg(snow,[0,-.007,.012],[.152,.148,.045],null,18);
        p.egg(ink,[-.028*s,-.007,.029],[.118,.133,.043]);
        p.egg(fox?0xd85811:cat?0x008b9c:0x7e43bb,[-.028*s,-.026,.036],[.107,.115,.042]);
        p.egg(0x130f28,[-.028*s,.006,.046],[.086,.104,.048]);
        p.egg(snow,[-.035-.028*s,.05,.091],[.042,.044,.012]);
        p.egg(snow,[.036-.028*s,-.036,.095],[.018,.018,.009],null,8);
        if(cat||bunny) p.egg(ink,[s*.111,.076,.012],[.046,.019,.016],[0,0,s*.65],8);
      },s*.266,-.042,panda ? .554 : .508);
      eye.rotation.y=s*.365; eyes.push(eye);
      const ear=part('ear'+s,head,p=>{
        if (panda) {
          p.egg(dark,[0,.085,0],[.252,.243,.166],null,20);
          p.egg(0x5c425a,[0,.11,.129],[.144,.149,.047]);
        } else if (bunny) {
          p.egg(fur,[0,.345,0],[.172,.485,.128],null,20);
          p.egg(0xff8faa,[0,.37,.076],[.115,.373,.069],null,16);
          p.egg(0xffbad3,[0,.321,.119],[.065,.229,.033]);
        } else {
          const h=fox ? .56 : .45;
          p.shape(fur,[[-.127,.211,.133],[.056,.244,.158],[h*.51,.2,.127],
            [h*.79,.121,.089,0,0,fox?dark:fur],[h*.95,.068,.054,0,0,fox?dark:fur],
            [h,.01,.01,0,0,fox?dark:fur]]);
          p.shape(fox?dark:cream,[[.028,.128,.05,0,.126],[h*.29,.153,.061,0,.115],
            [h*.63,.081,.042,0,.101],[h*.79,.012,.01,0,.091]],14);
          p.shape(fox?0xffaa7e:0xff81c2,[[.057,.104,.034,0,.155],[h*.32,.119,.043,0,.144],
            [h*.62,.046,.021,0,.141],[h*.69,.003,.003,0,.135]],14);
        }
      },s*(bunny ? .225 : panda ? .455 : .386),panda ? .302 : .334,-.064);
      ear.rotation.z=-s*(bunny ? .199 : .40); ears.push(ear);
      const ribbon=part('ribbon'+s,head,p=>{
        const r=s>0 ? .71 : .54;
        p.shape(kit,[[-r,.064,.019,.06,-.21],[-r+.045,.073,.021,.057,-.204],
          [-r+.069,.073,.022,.055,-.2,snow],[-r+.083,.074,.024,.044,-.199,snow],
          [-r+.099,.071,.022,.039,-.192],[-.23,.084,.024,.01,-.175],
          [-.096,.072,.034,.01,-.095],[.016,.053,.039,0,0],[.021,0,0]],10);
      },.309,.252,-.46);
      ribbons.push(ribbon);
    }

    const tail=part('tail',hips,p=>{
      if (fox) p.shape(fur,[[0,.055,.061,0,0],[.076,.105,.113,.057,-.102],
        [.215,.17,.166,.208,-.267],[.344,.221,.212,.364,-.379],[.477,.246,.24,.459,-.444],
        [.567,.246,.24,.496,-.466],[.594,.241,.236,.505,-.475,cream],
        [.719,.198,.203,.51,-.466,cream],[.823,.15,.155,.496,-.438,cream],
        [.919,.091,.094,.451,-.391,cream],[1.012,.007,.005,.36,-.337,cream]],20);
      else if(cat) {
        p.line(fur,[[0,0,0],[.324,.157,-.243],[.669,.49,-.4],[.595,.806,-.476],[.406,.758,-.464]],.082,22,12);
        p.egg(dark,[.42,.777,-.462],[.124,.106,.109]);
        p.line(dark,[[.633,.424,-.381],[.669,.49,-.4],[.683,.527,-.411]],.089,6,12);
        p.line(dark,[[.69,.612,-.429],[.683,.656,-.441],[.667,.696,-.451]],.089,6,12);
      } else p.egg(panda?dark:snow,[0,.08,-.119],[.175,.184,.17],null,18);
    },0,-.059,-.162);

    for(const s of sides) {
      const leg=part('shin',root,p=>{
        p.egg(panda?dark:fur,[0,.146,0],[.103,.198,.101]);
        p.shape(snow,[[.001,.094,.094],[.157,.112,.112],[.178,.123,.123],[.224,.114,.114]],12);
        p.shape(kit,[[.147,.114,.114],[.18,.124,.124]],12);
      });
      legs.push(leg);
      const foot=part('shoe',root,p=>{
        p.shape(sole,[[.006,.02,.025,0,.066],[.012,.147,.214,0,.063],[.049,.176,.25,0,.066]],18);
        p.shape(snow,[[.044,.178,.254,0,.066],[.082,.188,.264,0,.07],[.123,.175,.258,0,.065]],18);
        p.egg(kit,[0,.138,.063],[.178,.116,.249],null,16);
        p.egg(trim,[0,.173,-.072],[.147,.113,.143]);
        p.egg(snow,[0,.14,.196],[.159,.081,.126]);
        for(const s of sides)
          p.line(flash,[[s*.144,.193,-.084],[s*.175,.13,.079],[s*.158,.193,.111]],.019,5);
        for(const z of [.071,.127]) p.egg(snow,[0,.249-z*.131,z],[.098,.016,.019]);
      });
      feet.push(foot);

      const sleeve=part('arm',root,p=>{
        p.egg(panda?dark:fur,[0,.65,0],[.101,.39,.101]);
        p.egg(kit,[0,.196,0],[.132,.291,.131]);
        p.shape(snow,[[.343,.117,.117],[.4,.107,.107]],12);
        p.shape(trim,[[.69,.11,.11],[.86,.117,.117]],12);
        p.shape(flash,[[.716,.112,.112],[.781,.116,.116]],12);
      });
      const hand=part('glove',root,p=>{
        p.egg(paw,[0,0,0],[.132,.131,.132]);
        p.egg(paw,[.086,.04,.071],[.06,.068,.064]);
      });
      arms.push({sleeve,hand});
    }

    const racket=part('racket',root,p=>{
      p.shape(sole,[[-.203,.002,.002],[-.199,.068,.068],[-.156,.068,.068],
        [-.141,.051,.051],[.22,.052,.052],[.228,.03,.03]],10);
      p.shape(flash,[[-.194,.071,.071],[-.159,.071,.071]],10);
      p.shape(kit,[[.135,.058,.058],[.191,.058,.058]],10);
      for(const s of sides) {
        p.line(trim,[[0,.187,0],[s*.076,.307,0],[s*.211,.415,0]],.038,5,8);
        p.line(snow,[[s*.036,.253,0],[s*.084,.318,0],[s*.151,.37,0]],.041,4);
      }
      for(let i=-4;i<=4;i++) {
        const h=i*.2, a=Math.sqrt(1-h*h);
        p.line(snow,[[h*.345,.771-.41*a,0],[h*.345,.771+.41*a,0]],.007,1,4);
        p.line(snow,[[-.345*a,.771+h*.41,0],[.345*a,.771+h*.41,0]],.007,1,4);
      }
      p.add(new T.TorusGeometry(.368,.045,10,40),trim,[0,.771,0],null,[1,1.164,1]);
      p.add(new T.TorusGeometry(.368,.051,10,30,PI),kit,[0,.771,0],null,[1,1.164,1]);
      for(const s of sides) {
        p.add(new T.TorusGeometry(.368,.017,6,40),snow,[0,.771,s*.039],null,[1,1.159,1]);
        p.add(new T.TorusGeometry(.368,.055,8,6,.35),flash,[0,.771,0],[0,0,s<0?PI-.17:-.17],[1,1.16,1]);
      }
    });

    // Contact sits at 30% of the swing. The wrist and racket follow separate
    // arcs so that the racket lags the wrist on the way into a forehand.
    const a=v(), dir=v(), wrist=v(), shaft=v(), face=v(), basis=new T.Matrix4();
    const axis=v(), bend=v(), grip=v(), aim=v();
    function pose(state={},t=0) {
      const {run=0,charge=0,swing:s=0,side=-1,dash=0,serve=false,win=false,lose=false,impact}=state;
      const back=side>0, overhead=serve||impact?.type==='serve';
      const contact=step((s-.105)/.165), release=step((s-.31)/.31);
      const reach=contact-release, follow=release-step((s-.62)/.38);
      const pre=max(step(s/.105),charge)*(1-contact);
      const breath=sin(t*3.9)*.014, stride=sin(t*16)*run;
      const lunge=max(dash,run), spring=win?Math.pow(Math.abs(sin(t*5)),1.6):0;
      const height=impact?.y ?? (overhead ? 2.38 : state.super ? 2.4 : 1.1);
      const x=impact?.x ?? (overhead ? .96 : 1.25);
      const wide=reach*step((x-1.25)/.64);
      const hop=(.04+clamp((height-1.9)/1.35))*reach+spring*.32;
      const bob=breath-.116*pre-.059*run+.064*stride*stride-.126*dash-.05*lose;
      hips.position.set(side*(reach*(back ? .165 : .096)+.255*wide),.58+bob+hop,0);
      const yaw=.23+stride*.13+pre*(back ? .936 : -.945)+reach*(back ? .818 : -.02)+wide*(back ? .3 : -.3)+follow*(back ? -.298 : .858);
      body.rotation.set(.037+.24*lunge+.113*pre+.11*lose-.138*reach,yaw,
        -.07*stride+.112*side*pre-.122*spring+.079*follow,'YXZ');
      head.rotation.set(-.067-.19*lunge+.273*lose-.14*spring-(overhead ? .164*(pre+reach) : 0),
        -.76*yaw+.082*sin(2*t),-.069*sin(t*2)-.14*follow+.04*stride);
      const blink=(t*1.14+(fox ? .41 : cat ? .19 : 0))%3.9;
      for(let i=0;i<2;i++) {
        const f=sides[i];
        eyes[i].scale.y=.06+.94*step(Math.abs(blink-.142)/.089);
        ears[i].rotation.x=.023*sin(t*5+f)+.201*stride+.34*pre-.29*follow-.33*lunge;
        ears[i].rotation.z=-f*((bunny ? .199 : .40)+.037*sin(t*4+f)+.241*lose+.053*spring);
        ribbons[i].rotation.z=.57+.494*f+.122*sin(t*5+f);
        ribbons[i].rotation.x=.21+.078*sin(t*7+f)+lunge*.63+.37*reach;
        const phase=stride*f, lift=max(0,cos(t*16)*f)*run;
        const shoe=feet[i];
        shoe.position.set((.206+.078*pre+.147*dash)*f+wide*.24*side,hop+.224*lift,.328*phase+.064*f+.12*f*side*reach);
        shoe.rotation.set(.55*lift-.269*phase,-.21*f,.068*phase);
        const leg=legs[i];
        leg.position.copy(shoe.position); leg.position.y+=.144;
        dir.copy(hips.position); dir.x+=.155*f; dir.y-=.078; dir.sub(leg.position);
        leg.scale.y=dir.length()/.32;
        leg.quaternion.setFromUnitVectors(up,dir.normalize());
      }
      tail.rotation.set(-.058+.085*sin(t*6.4)-.142*lunge,.24*sin(t*3.5)+.17*stride-.367*pre,
        -.058+.129*sin(t*4)-.282*run-.22*pre+.139*reach);

      function swingArc(idle,fore,reverse,impact,cut,finish,stop) {
        return idle+pre*((back?reverse:fore)-idle)+reach*((back?cut:impact)-idle)+follow*((back?stop:finish)-idle);
      }
      const armAngle=swingArc(.436+.47*stride,-.92,2.67,.59,2.42,1.87,.592);
      const racketAngle=swingArc(.17+.249*stride,-.955,3.067,.31,2.914,2.302,.411);
      const lift=swingArc(.892+.083*sin(t*3),.482,.258,.195,.219,.541,.652);
      const elevation=win?1.113:lose ? -.337 : lift+(overhead ? .62*pre : 0);
      shaft.set(-cos(racketAngle)*cos(elevation),sin(elevation),sin(racketAngle)*cos(elevation));
      for(let i=0;i<2;i++) {
        const f=sides[i], {hand,sleeve}=arms[i];
        a.set(f*.265,.424,0).applyQuaternion(body.quaternion).add(hips.position);
        const raised=win ? .399 : lose ? -.439 : 0;
        if(i===0) {
          const y=win||lose?raised:-.177+.037*sin(t*4)-.124*pre+.102*reach+.29*follow;
          const length=win||lose ? .315 : .427+.086*pre+reach*(back ? .176 : .077);
          wrist.set(-length*cos(armAngle),y,length*sin(armAngle));
          if(reach) {
            // The grip and racket form two links. Bend the wrist below the
            // ball, keeping overhead hits and low scoops on the string bed.
            axis.set(side*max(.16,x),max(.34,height),max(.83-.86*x,impact?.z??.46)).sub(a);
            const d=max(.34,axis.length()), arm=max(.53,min(.72,d-.765));
            axis.normalize();
            const extension=min(arm,(d*d+arm*arm-.771*.771)/(2*d));
            const offset=Math.sqrt(max(0,arm*arm-extension*extension));
            bend.set(side*.2,-1,.3).addScaledVector(axis,-bend.dot(axis)).normalize();
            grip.copy(axis).multiplyScalar(extension).addScaledVector(bend,offset);
            aim.copy(axis).multiplyScalar(d).sub(grip).normalize();
            wrist.lerp(grip,reach);
            shaft.lerp(aim,reach).normalize();
          }
        } else {
          wrist.set(win ? .322 : lose ? .153 : .303+.071*pre,-.212+.102*stride+.237*pre+raised*.76,
            .219-.249*stride+.242*pre-.417*reach);
          if (serve) wrist.set(.65,.865,.35).sub(a).lerp(dir.set(.145,.42,.37),step((state.toss||0)*5));
        }
        hand.position.copy(wrist).add(a);
        sleeve.position.copy(a); sleeve.scale.y=wrist.length();
        sleeve.quaternion.setFromUnitVectors(up,wrist.normalize());
      }
      racket.position.copy(arms[0].hand.position);
      face.set(sin(racketAngle),0,cos(racketAngle));
      dir.crossVectors(shaft,face).normalize();
      face.crossVectors(dir,shaft);
      racket.quaternion.setFromRotationMatrix(basis.makeBasis(dir,shaft,face));
    }
    pose();
    return {root,pose};
  }
  window.makeMascot=makeMascot;
})(THREE);
