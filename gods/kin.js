// Athena's family. All joints live below root, so the same model can stand
// in the courtyard, lie on a bed, or fly alongside the player.
((G,T) => {
  'use strict';
  const {sin,cos,PI,abs,sqrt,min,max}=Math, tau=PI*2, Vec=T.Vector3;
  const cream=0xffefd3, gold=0xd99936, light=0xffda81, leather=0x76411e;
  const colors=[
    // skin, hair, highlight, eye, chiton, mantle, jewel
    [0xda936d,0x542719,0xa64e25,0x68503b,0x254787,0x183461,0x30d5cd],
    [0xf0b89c,0xb8753a,0xffca65,0x777a51,0xba5268,0x842e46,0x53db91],
    [0x975337,0x21161e,0x55302c,0x814424,0x08745b,0x0a473d,0xff6389],
    [0xe4a079,0x8e301b,0xe77231,0x476e54,0x754399,0x512285,0x7feaff]
  ];

  G.makeKin=function makeKin(person) {
    const spouse=person.kind==='husband', daughter=person.kind==='daughter';
    const age=spouse?3:person.age, baby=age===0, style=person.style||0;
    const [skin,hair,shine,iris,cloth,cloak,jewel]=colors[style];
    const root=new T.Group(), sides=[-1,1];
    root.name=person.name;
    const {part,use,grid,oval,rings,cord,bake,dispose}=G.sculpt(root,true);
    function bead(c,x,y,z,w,h=w,d=w,a=0,n=7,polished=0) {
      oval(c,x,y,z,w,h,d,a,polished,n);
    }
    function ribbon(c,y,w,d,h,metal=0,n=14,z=0) {
      rings(c,[[y-h/2,w,d,z],[y+h/2,w,d,z]],metal,n);
    }

    const phase=(person.id||0)*1.974;
    const cradle=baby?part([0,0,0]):null;
    const figure=baby?part([0,.414,.462],cradle):part([0,0,0]);
    const scale=[.883,1.4/2.56,2/2.56,2.55/2.56][age];
    figure.scale.setScalar(scale);
    if(baby) figure.rotation.x=-1.01;
    const body=part([0,0,0],figure);
    const faceScale=[1.29,1.29,1.106,1][age];
    const eyeY=baby?1.075:2.56-.293*faceScale;
    const shoulderY=baby?.683:eyeY-.423*faceScale;
    const broad=spouse?1.24:daughter?1:age===3?1.137:1.043;
    const shoulderX=baby?.184:.285*broad;
    const waistY=shoulderY-.422, hipY=waistY-.265;
    const arms=[],legs=[];
    let skirt,fruit,cape;

    // The skull, cheeks, nose and chin narrow gradually from the brow.
    const head=part([0,eyeY,0],body);
    head.scale.setScalar(faceScale);
    const jaw=spouse?1.105:baby?1.093:1;
    rings(skin,[
      [-.236,.023,.046,.064,0,.75],[-.221,.079,.097,.041,0,.85],
      [-.18,.117,.129,.035],[-.113,.155,.16,.016],[-.074,.172,.172,.012],
      [-.035,.185,.18,.006],[.015,.19,.18,.001],[.071,.189,.19],
      [.148,.181,.183,-.011],[.214,.137,.136,-.016],[.251,.065,.074,-.013],[.259,0,0]
    ],0,24,(p,a)=>{
      const [x,y,z,v]=p;
      const smile=cos(a)>0 ? Math.exp(-((x/.091)**2))*max(0,.022-abs(y+.133)*.28):0;
      const blush=max(0,1-abs(y+.069)*16)*abs(sin(2*a))*max(0,cos(a));
      const cheeks=baby&&y<0?1-.915*y:1;
      return [x*jaw*cheeks,baby&&y<0?y*.81:y,z+smile,v,1-(baby?.46:.32)*blush,1-.2*blush];
    });
    rings(skin,[[-.092,.01,.01,.196],[-.08,.028,.018,.201],[-.059,.025,.025,.207],
      [-.015,.016,.013,.189],[.052,.016,.005,.183]],0,10,
      ([x,y,z])=>[x,baby?y*.665:y,baby?z-.007:z]);
    for(const s of sides) {
      bead(skin,s*.184*jaw,-.041,0,.037,.059,.032,-s*.2);
      bead(0xb35b48,s*.198*jaw,-.046,.018,.016,.034,.013);
      if(daughter&&!baby) bead(light,s*.196,-.093,.027,.017,.031,.018,0,6,1);
    }
    const eyes=part([0,0,0],head),closed=part([0,0,0],head);
    const dark=0x29171f;
    for(const s of sides) {
      use(eyes);
      const size=baby?.034:age===1?.025:spouse?.018:.022;
      const depth=x=>.188*sqrt(max(0,1-(x/(.193*jaw))**2))+.005;
      const center=.078*jaw;
      const lens=(u,v)=>{
        const x=center+(u-.5)*.104;
        return [s*x,(u-.5)*(baby?.002:.008)+sin(u*PI)**.75*(v-.47)*2.18*size,depth(x)];
      };
      grid(0xfff8e9,10,3,(u,v)=>lens(s===1?u:1-u,v),0,false);
      cord(dark,t=>.001+.004*sin(PI*t),Array.from({length:6},(_,i)=>lens(i/5,1)),0,4,7);
      for(const [c,r,dz] of [[dark,size,.002],[iris,size*.81,.003],[0x15131c,size*.55,.004]]) {
        grid(c,12,1,(u,v)=>{
          const x=center-.004+r*v*sin(u*tau);
          return [s*x,.002+r*v*cos(u*tau),depth(x)+dz];
        });
      }
      const glint=baby?.008:.0056;
      bead(0xffffff,s*(center-.004)-.006,.012,depth(center-.004-s*.006)+.006,glint,glint,glint,0,5);
      use(closed);
      cord(dark,t=>.005*sin(PI*t)**.5,Array.from({length:5},(_,i)=>lens(i/4,.21)),0,6,7);
      use(head);
      cord(hair,t=>(.009+.003*spouse)*sin((.17+t*.83)*PI)**.7,
        [[s*.037,baby?.063:.055,.19],[s*.072,.07,.18],[s*.114,.065,.154],[s*.142,.041,.127]],0,6,7);
    }
    const smile=part([0,baby?-.108:-.138,.187],head);
    const lip=style===2?0x7d3231:0xbb5150;
    const smilePath=[[-.056,.021,-.012],[-.022,.003,.006],[0,.002,.008],[.022,.003,.006],[.056,.021,-.012]];
    cord(lip,t=>.009*sin(t*PI)**.7,smilePath,0,6,8);
    cord(0x5d222a,t=>.0037*sin(t*PI),smilePath.map(([x,y,z])=>[x,y+.003,z+.006]),0,5,8);

    use(head);
    function lock(points,r) {
      cord(hair,t=>r*(.68+.32*sin(t*PI))*(1-t**5),points,0,7,8);
      cord(shine,t=>.004*sin(t*PI),points.map(([x,y,z],i)=>[x+.012,y,z+r*(i===1?.96:.67)]),0,4,6);
    }
    if(baby) {
      grid(hair,19,6,(u,v)=>{
        const a=tau*u,b=PI/2-(1-v)*(1.46-.627*cos(a));
        return [.209*cos(b)*sin(a),.021+.249*sin(b),-.014+.213*cos(a)*cos(b)];
      });
      for(const s of sides) lock([[s*.027,.218,.121],[s*.126,.156,.106],
        [s*.171,.10,.082],[s*.19,.047,.021]],.027);
      lock([[-.086,.184,.101],[-.039,.169,.155],[.026,.18,.172],[.05,.243,.107],
        [.008,.276,.093],[-.014,.24,.111]],.047);
      if(daughter&&style===2) for(let i=0;i<4;i++) {
        const a=.27+i*.294;
        bead(light,-.218*sin(a),.155,.185*cos(a),.016,.034,.014,.79,6,1);
      }
    } else {
      grid(hair,20,7,(u,v)=>{
        const a=tau*u,b=PI/2-(1-v)*(1.69-.635*cos(a));
        return [.216*jaw*cos(b)*sin(a),.03+.252*sin(b),-.03+.241*cos(a)*cos(b)];
      });
      for(const s of sides) {
        const parting=style===1?.056:0;
        lock([[parting,.164,.176],[s*.106,.132,.159],[s*.182*jaw,.062,.093],[s*.193*jaw,-.049,-.055]],.046);
        lock([[parting,.207,.138],[s*.093,.199,.13],[s*.18,.152,.039],[s*.19,.016,-.107]],.055);
        if(daughter) {
          lock([[s*.171,.105,.083],[s*.207,.009,.056],[s*.226,-.093,.019],[s*.213,-.246,.079]],.029);
        }
      }
      if(style===2) {
        for(let i=0;i<14;i++) {
          const a=i*tau/14;
          bead(hair,.179*sin(a),.151+.032*cos(a)+.027*(i%2),.153*cos(a)-.022,.079,.099,.084,0,6);
        }
      }
      if(daughter&&style===1) {
        for(let i=0;i<8;i++) bead(hair,.036*(i%2?1:-1),-.017-i*.069,-.212,.068,.094,.069,i%2?.55:-.55);
        bead(gold,0,-.586,-.206,.052,.028,.064);
        bead(hair,0,-.642,-.215,.042,.073,.047);
      } else if(daughter) {
        for(let i=-3;i<=3;i++) {
          const x=i*.055;
          lock([[x*.85,.125,-.15],[x,-.069,-.214+x*x],[x+.03*sin(i),-.291,-.225],
            [x-.061*sin(i),-.577-.064*cos(i*2),-.215]],style===3?.068:.062);
        }
      } else if(style!==2) {
        for(let i=-3;i<=3;i++) {
          const a=i*.376;
          bead(hair,.2*sin(a),.21-.014*(i%2),.111*cos(a),.058,.063,.065,-.614,7);
        }
      }
      if(spouse) {
        const beard=style===1?0x744124:hair;
        rings(beard,[[-.268,.012,.022,.091],[-.234,.107,.092,.055],[-.17,.143,.128,.042],
          [-.122,.168,.161,.009],[-.056,.19,.173,-.011]],0,18,(p,a,v)=>{
            p[1]-=max(0,cos(a))**3*v*.093;
            p[2]+=max(0,cos(a))**4*.02;
            return p;
          });
        for(const s of sides) cord(beard,t=>.015*sin((t*.88+.12)*PI),
          [[0,-.106,.203],[s*.051,-.111,.191],[s*.088,-.156,.157]],0,7,7);
      }
    }
    if(age===3 || daughter&&age===1) {
      // Twin laurel sprays with a colored cabochon.
      rings(gold,[[.105,.236*jaw,.259,-.024],[.133,.237*jaw,.257,-.022]],1,28,
        ([x,y,z],a)=>[x*(.945+.055*cos(a)),y,z+.045*max(0,-cos(a))]);
      for(const s of sides) for(let j=0;j<4;j++) {
        const a=.23+j*.34;
        bead(j%2?gold:light,s*.236*jaw*sin(a),.145+.014*sin(2*a),
          .254*cos(a)-.019,.023,.047,.023,-s*.81,6,1);
      }
      bead(light,0,.111,.239,.036,.046,.019,0,7,1);
      bead(jewel,0,.111,.255,.022,.031,.012,0,7,1);
    }

    if(baby) {
      // Two bent rocker feet support a woven bassinet and its padded liner.
      use(cradle);
      for(const s of sides) {
        cord(leather,.04,[[-.458,.144,.441*s],[-.246,.069,.441*s],[0,.04,.441*s],
          [.246,.069,.441*s],[.458,.144,.441*s]],0,7,10);
        for(const k of sides) cord(gold,.032,[[k*.217,.065,s*.441],[k*.251,.228,s*.464]],1,6);
      }
      rings(0x9d572d,[[.126,0,0],[.148,.346,.569],[.24,.424,.628],[.449,.478,.689],
        [.503,.475,.681],[.517,.412,.625],[.368,.381,.572]],0,52,(p,a,v)=>{
          const grain=sin(26*a+v*5);
          return [p[0],p[1],p[2],.98+.21*grain];
        });
      ribbon(gold,.46,.487,.698,.062,1,36);
      ribbon(light,.482,.492,.701,.012,1,36);
      ribbon(gold,.212,.416,.625,.043,1,36);
      for(let i=0;i<25;i++) {
        const a=tau*i/25;
        cord(0xd8974a,.012,[[.411*sin(a),.213,.611*cos(a)],[.476*sin(a+.085),.44,.688*cos(a+.085)]],0,4);
      }
      bead(cream,0,.444,-.021,.465,.125,.67,0,20);
      bead(cloth,0,.561,-.335,.379,.184,.311,0,13);
      bead(gold,0,.44,.698,.083,.081,.021,0,9,1);
      bead(jewel,0,.44,.715,.058,.054,.017,0,7,1);
      use(body);
      rings(cloth,[[.026,0,0],[.053,.13,.146],[.174,.209,.197],[.565,.226,.205],
        [.695,.198,.179],[.774,.102,.1]],0,22);
      for(let i=0;i<3;i++) {
        const band=(p,a)=>[p[0],p[1]+sin(a)*(i%2?1:-1)*.097,p[2],.9+.12*cos(a*4)];
        const h=.296+i*.129;
        const r=.223+i*.009;
        rings(i===1?cloak:cloth,[[h-.081,r,r-.007],[h+.076,r+.004,r-.003]],0,26,band);
        rings(gold,[[h+.051,r+.008,r+.001],[h+.073,r+.008,r+.001]],1,26,band);
      }
    } else {
      use(body);
      rings(skin,[[shoulderY-.046,.231,.107],[shoulderY+.073,.117,.106],
        [eyeY-.169*faceScale,.09,.089]],0,12);
      // A pleated chiton, contrasted by a folded mantle draped over one arm.
      const folds=(p,a,v)=>{
        const f=cos(10*a+v*1.7);
        return [p[0]*(1+.032*f),p[1],p[2]*(1+.05*f),.89+.14*f];
      };
      const w=broad;
      rings(cloth,[[waistY-.035,.215*w,.167],[waistY+.122,.213*w,.161],
        [shoulderY-.158,.276*w,.207,.013],[shoulderY-.023,.301*w,.182],
        [shoulderY+.044,.255*w,.159],[shoulderY+.083,.122,.117]],0,32,folds);
      const mantle=(u,v,trim=0)=>{
        const f=cos(v*PI*6);
        const across=.044*(v*2-1)*(.46+.68*sin(PI*u)**.5);
        const y=shoulderY+.018-.424*u-.035*sin(PI*u)-across;
        const depth=.12+.118*sin(u*PI)**.73+.009*f+trim;
        return [(.249-.347*u+across)*w,y,min(depth,.158+max(0,y-waistY-.073)*.87),.94+.16*f];
      };
      grid(cream,14,12,(u,v)=>mantle(u,v),0,false);
      for(const t of [.02,.88]) grid(gold,14,1,(u,v)=>mantle(u,t+.078*v,.008),1,false);
      if(spouse) {
        // The royal mantle hangs from the same two shoulder pins in back.
        cape=part([0,0,0],body);
        const cloakPanel=(u,v,h=0)=>{
          const x=2*u-1, wave=sin(PI*x*4);
          return [x*(.459-.128*v),.616+v*(shoulderY-.566)+.092*x*x*(1-v),
            -.364+.222*v-.116*sin(PI*v)+.024*wave+h,.89+.128*wave];
        };
        grid(cloak,24,8,(u,v)=>cloakPanel(u,v),0,false);
        for(const v0 of [.024,.073]) grid(gold,24,1,(u,v)=>cloakPanel(u,v0+.016*v,-.014),1,false);
        grid(light,16,1,(u,v,j,i)=>{
          const a=tau*u,r=v*(i%2?.43:1);
          return cloakPanel(.5+.243*r*sin(a),.45+.154*r*cos(a),-.014);
        },1);
        use(body);
      }
      ribbon(cloak,waistY,.239*w,.206,.13,0,24);
      for(const y of [waistY-.061,waistY+.061]) {
        rings(gold,[[y-.012,.241*w,.208],[y+.012,.241*w,.208],[y+.012,.203*w,.151]],1,24);
      }
      for(const [x,y,z] of [[0,waistY,.219],[.249*w,shoulderY+.018,.125]]) {
        bead(gold,x,y,z,.065,.063,.037,0,9,1);
        bead(jewel,x,y,z+.032,.038,.039,.015,0,7,1);
      }
      rings(light,[[shoulderY+.057,.216,.164],[shoulderY+.086,.15,.126],
        [shoulderY+.086,.102,.089]],1,20);
      for(const s of sides) cord(light,.008,[[s*.132,shoulderY+.084,.06],
        [s*.093,shoulderY+.024,.167],[0,shoulderY-.041,.193]],1,5,6);
      bead(jewel,0,shoulderY-.061,.21,.025,.037,.018,0,6,1);

      skirt=part([0,waistY,0],body);
      const hem=(daughter?(age===1?.42:.143):hipY*.62)-waistY;
      const radius=daughter?(age===1?.398:.434):.31*w;
      const drape=(v,a,offset=0)=>{
        const f=cos(12*a+v*1.56), r=.202*w+(radius-.202*w)*(1-v)**1.12+.025*sin(v*PI)+offset;
        const d=r*(.837-.148*(w-1)*v);
        return [r*sin(a)*(1+.04*f),hem*(1-v)-.027*v,d*cos(a)*(1+.058*f)-.017*(1-v),.89+.15*f];
      };
      grid(cloth,48,6,(u,v)=>drape(v,tau*u));
      for(const t of [.019,.119]) grid(light,48,1,(u,v)=>drape(t+v*.021,tau*u,.006),1);
      grid(cloak,48,1,(u,v)=>drape(.04+v*.078,tau*u,.006));
      // Tiny stars stitched between the two gilded borders.
      for(let k=0;k<16;k++) grid(gold,8,1,(u,v,j,i)=>{
        const r=(i%2?.4:1)*v;
        return drape(.078+.036*r*cos(u*tau),(k+.5)*PI/8+.09*r*sin(u*tau),.013);
      },1);
      for(const s of sides) {
        const length=hipY*.5;
        const hip=part([s*.139*w,hipY,0],body);
        rings(skin,[[-length-.017,.079,.081],[-length*.74,.103,.111],[0,.116,.119]],0,9);
        const knee=part([0,-length,0],hip);
        rings(skin,[[-length+.071,.054,.063],[-length*.48,.068,.078,-.019],
          [-length*.26,.087,.089],[-.037,.074,.082],[.041,.072,.079]],0,9);
        bead(skin,0,-length+.08,.043,.079,.062,.139,0,7);
        bead(leather,0,-length+.031,.052,.086,.031,.161,0,8);
        bead(gold,0,-length+.078,.124,.084,.064,.041,0,7);
        for(const sign of sides) cord(gold,.013,[[sign*.065,-length+.107,.032],[0,-length+.17,.067],
          [-sign*.052,-length+.231,.042]],0,5,5);
        ribbon(gold,-length+.229,.068,.077,.026,0,10);
        legs.push({hip,knee,s});
      }
    }

    // Two-bone arms keep hands on their targets through every activity.
    const upper=baby?.167:.371, lower=baby?.165:.393;
    for(const s of sides) {
      const shoulder=part([s*shoulderX,shoulderY,0],body);
      const w=spouse?1.19:1;
      rings(skin,[[-upper-.022,.068*w,.069*w],[-upper*.55,.082*w,.084*w],[.02,.089*w,.094*w]],0,10);
      rings(cloth,[[-upper*.42,.123*w,.119*w],[-.044,.131*w,.136*w],[.067,.094,.099],[.082,0,0]],0,12);
      ribbon(gold,-upper*.39,.132*w,.129*w,.032,0,12);
      const elbow=part([0,-upper,0],shoulder);
      rings(skin,[[-lower,.051*w,.054*w],[-lower*.72,.052*w,.056*w],
        [-lower*.24,.077*w,.077*w],[0,.068*w,.074*w],[.035,.032,.034]],0,10);
      if(!baby) {
        ribbon(gold,-lower*.76,.067*w,.071*w,.045,0,12);
        ribbon(light,-lower*.82,.066*w,.069*w,.012,0,12);
      }
      bead(skin,0,-lower,0,.067*w,.079,.056*w,0,8);
      bead(skin,-s*.05,-lower+.008,.021,.026,.054,.031,-s*.46,6);
      for(let i=0;i<4;i++) bead(skin,(i-1.5)*.028*w,-lower-.041,.015,.021*w,.046,.029,0,7);
      arms.push({shoulder,elbow,s});
      if(s===1&&!baby) {
        fruit=part([0,-lower,0],elbow);
        bead(0xd52535,0,.103,0,.1,.099,.091,0,10);
        cord(leather,.008,[[0,.187,0],[.009,.225,.003]],0,5);
        bead(0x79a535,.036,.211,.004,.022,.042,.015,-.93,7);
      }
    }
    const glints=part([0,0,0],body);
    for(let i=0;i<14;i++) {
      const a=tau*i/14;
      bead(i%2?gold:light,.947*sin(a),1.25+.876*sin(a*4),.849*cos(a),.038,.122,.038,.5*sin(a),4,1);
    }
    bake();
    const ward=new T.Mesh(new T.SphereGeometry(1,18,10),new T.MeshBasicMaterial({
      color:new T.Color(light).convertSRGBToLinear(),transparent:true,depthWrite:false,opacity:.19
    }));
    ward.position.y=baby?.677:1.28*scale;
    root.add(ward);

    const down=new Vec(0,-1,0), hand=new Vec(), direction=new Vec(), bend=new Vec(), tip=new Vec();
    const forearm=new T.Quaternion();
    function reach({s,shoulder,elbow},x,y,z) {
      hand.set(x,y,z);
      const dist=max(abs(upper-lower)+.001,min(upper+lower-.0001,hand.length()));
      direction.copy(hand).normalize();
      const a=(upper*upper-lower*lower+dist*dist)/(2*dist);
      bend.set(s*.62,-1,-.55);
      bend.addScaledVector(direction,-bend.dot(direction)).normalize();
      bend.multiplyScalar(sqrt(max(0,upper*upper-a*a))).addScaledVector(direction,a);
      tip.copy(direction).multiplyScalar(dist).sub(bend).normalize();
      shoulder.quaternion.setFromUnitVectors(down,bend.normalize());
      forearm.setFromUnitVectors(down,tip);
      elbow.quaternion.copy(shoulder.quaternion).invert().multiply(forearm);
    }

    let step=phase;
    function update(time,dt,state={}) {
      const t=time+phase, activity=state.activity||'idle', sleep=activity==='sleep';
      const meal=activity==='meal', talk=activity==='talk', play=activity==='play';
      const fly=state.flying||activity==='flight', battle=activity==='battle';
      const cast=sin(PI*max(0,min(1,state.cast||0)));
      const speed=sleep||fly?0:state.moving||0;
      step+=dt*(5+speed*4.35);
      const stride=sin(step)*speed, breath=sin(t*2.46), bite=(.5+.5*cos(t*2.76))**2;
      const clap=.5+.5*cos(7.9*t);
      eyes.scale.y=min(1,.086+abs(sin(t*.76+sin(t*.49)*.26))*17);
      closed.visible=sleep||eyes.scale.y<.33;
      eyes.visible=!closed.visible;
      smile.scale.y=talk?1.55+.72*sin(18*t):meal?1+bite*(.56+.47*sin(t*13)):play?1.6:baby?1.46:1;
      head.rotation.x=sleep?.024:meal?bite*.224:talk?.106*sin(t*6.03):fly?-.145:.044*breath;
      head.rotation.y=sleep?-.16:talk?.15*sin(t*2.74):.121*cos(t*1.57);
      head.rotation.z=play?.118*sin(t*3.3):.035*breath;
      if(baby) {
        cradle.rotation.z=(sleep?.016:.049)*sin(t*2.27);
        body.position.z=.008*breath;
        head.rotation.x+=sleep?.042:.389;
      } else {
        body.position.y=.007*breath+(play?.158*clap**2:0)-abs(stride)*.063+(fly?.055*sin(t*3.16):0);
        body.rotation.x=sleep?0:fly?.178:meal?.049:.034*speed;
        body.rotation.y=.091*stride+(play?.19*sin(t*2.7):0);
        skirt.rotation.x=fly?.163:.028*stride;
        skirt.rotation.z=play?.092*sin(t*5):.019*stride;
        skirt.scale.z=sleep?.729:1;
        if(cape) cape.visible=!sleep;
        const long=daughter&&age>1;
        for(const {hip,knee,s} of legs) {
          hip.rotation.x=fly?(s>0?.208:-.112):stride*s*(long?.138:.439);
          knee.rotation.x=fly?(s>0?.16:long?.246:.616):max(0,s*cos(step))*speed*(long?.118:.614);
          hip.rotation.z=sleep?0:s*(fly?.097:.037);
        }
        fruit.visible=meal;
      }
      for(const a of arms) {
        const s=a.s;
        if(baby) {
          const joy=sin(t*(play?8.5:4.32)+s*1.5);
          if(sleep) reach(a,-s*.115,-.092,.237);
          else reach(a,s*(.135+.062*joy),.071+(play?.202:.133)*joy,.229);
        } else if(sleep) reach(a,.095*s,-.735,.113);
        else if(meal&&s>0) reach(a,.034-shoulderX+.145*(1-bite),.171*faceScale-.519*(1-bite),.464-.111*bite);
        else if(play) reach(a,s*(.321*(1-clap)+.066-shoulderX),-.092+.128*clap,.487);
        else if(battle) reach(a,.229*s+.095*s*cast,-.334+.484*cast,.312+.371*cast);
        else if(fly) reach(a,s*.7,-.196+.082*breath,.113);
        else if(talk) reach(a,s*(.184+.116*sin(4.78*t+s)),.052+.242*cos(t*5.4+s),.39);
        else if(activity==='idle'&&!speed&&s>0&&sin(t*1.061)>.65) {
          const lift=min(1,(sin(t*1.061)-.65)*5);
          reach(a,s*(.111+(.173+.123*sin(14*t))*lift),-.711+1.135*lift,.151+.105*lift);
        } else reach(a,s*(.123+.027*breath),-.727+.057*abs(stride),.136+stride*s*.33);
      }
      if(meal&&fruit) fruit.quaternion.copy(arms[1].shoulder.quaternion).multiply(arms[1].elbow.quaternion).invert();
      glints.visible=ward.visible=cast>.012;
      if(ward.visible) {
        glints.rotation.y=t*4;
        ward.scale.set(1.095*scale,1.464*scale,1.095*scale);
        ward.material.opacity=.236*cast;
      }
    }
    update(0,0);
    return {root,update,dispose(){ward.material.dispose();dispose();}};
  };
})(window.Gods,THREE);
