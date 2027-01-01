// Athena's family. A jointed figure below root can stand in the courtyard,
// lie on a bed, or follow the player. Positive Z points toward the face.
((G,T) => {
  'use strict';
  const {sin,cos,PI,abs,sqrt,min,max}=Math, tau=PI*2, Vec=T.Vector3;
  const cream=0xf3e6c6, gold=0xb9823c, light=0xf2ce85, leather=0x57311d;
  const colors=[
    // Skin, hair, reflected light in the hair, linen, mantle, stone.
    [0xdc9974,0x4d281b,0x915534,0x314775,0x1a294d,0x4a9cb7],
    [0xedb698,0x996039,0xdcaa65,0xb65e67,0x804148,0x68b383],
    [0x9b5738,0x20151b,0x53302c,0x125942,0x092f27,0xce665d],
    [0xeaa27c,0x79311c,0xc26d3c,0x704579,0x4a254d,0x7acbc5]
  ];

  G.makeKin=function makeKin(person) {
    const spouse=person.kind==='husband', daughter=person.kind==='daughter';
    const age=spouse?3:person.age, baby=age===0, style=person.style||0;
    const [skin,hair,shine,cloth,cloak,jewel]=colors[style];
    const root=new T.Group(), sides=[-1,1];
    root.name=person.name;
    const finishes=new Map([[skin,1],[cloth,2],[cloak,2],[cream,2],[hair,3],[shine,3],[jewel,4]]);
    const {part,use,grid,oval,rings,cord,bake,dispose}=G.sculpt(root,true,finishes);
    function bead(c,x,y,z,w,h=w,d=w,a=0,n=7,polished=0) {
      oval(c,x,y,z,w,h,d,a,polished,n);
    }
    function ribbon(c,y,w,d,h,metal=0,n=14,z=0) {
      rings(c,[[y-h/2,w,d,z],[y+h/2,w,d,z]],metal,n);
    }
    const phase=(person.id||0)*1.974;
    const cradle=baby?part([0,0,0]):null;
    const figure=baby?part([0,.405,.471],cradle):part([0,0,0]);
    const scale=[.89,1.4/2.56,2/2.56,2.55/2.56][age];
    figure.scale.setScalar(scale);
    if(baby) figure.rotation.x=-1.026;
    const body=part([0,0,0],figure);
    // Shorter necks and legs in young children, broader shoulders with age.
    // The standing adult is about 7.3 heads tall, the child approximately 5.
    const faceScale=[.917,.972,.767,.687][age];
    const eyeY=baby?1.081:2.56-.295*faceScale;
    const shoulderY=baby?.806:eyeY-faceScale*(age===1?.362:age===2?.39:spouse?.419:.404);
    const broad=spouse?1.17:daughter?1:age===3?1.123:1.034;
    const shoulderX=baby?.168:.248*broad;
    const waistY=shoulderY-(age===1?.486:.508), hipY=waistY-.281;
    const arms=[],legs=[];
    let skirt,fruit,cape,ringlets;

    const head=part([0,eyeY,0],body);
    head.scale.setScalar(faceScale);
    const portrait=G.makeFace(head,{...person,skin});
    const jaw=spouse?1.064:baby?1.109:1;
    for(const s of sides) {
      const x=s*.184*jaw;
      bead(skin,x,-.041,-.012,.031,.061,.028,-s*.2,9);
      cord(skin,t=>.006+.004*sin(PI*t),[[x+.013*s,-.084,.001],[x+.025*s,-.05,.004],
        [x+.023*s,.008,-.004],[x+.004*s,.014,.002]],0,5,6);
      if(daughter&&!baby) {
        bead(gold,x+s*.008,-.092,.007,.013,.015,.01,0,7,1);
        cord(light,.003,[[x+.008*s,-.102,.007],[x+.018*s,-.131,.014]],1,5);
        bead(light,x+.018*s,-.146,.014,.017,.026,.012,0,7,1);
        bead(jewel,x+.018*s,-.149,.022,.011,.018,.009,0,7,1);
      }
    }

    // Tapered bundles have an uneven cross-section and streaks following
    // the length of the curl. Parallel transport avoids kinks at the tips.
    function tress(points,radius,n=8,bends=14) {
      const curve=new T.CatmullRomCurve3(points.map(p=>new Vec(...p)));
      const x=new Vec(1,0,0), z=new Vec(), tangent=new Vec(), mid=new Vec(), pos=new Vec();
      grid(hair,n,bends,(u,v,j,i)=>{
        if(!i) {
          curve.getPoint(v,mid);
          curve.getTangent(v,tangent);
          if(!j&&abs(tangent.x)>.94)x.set(0,1,0);
          z.crossVectors(x,tangent).normalize();
          x.crossVectors(tangent,z).normalize();
        }
        const a=tau*u+.83*v, glint=cos(3*tau*u+.45*v);
        const r=radius*(.34+.685*sin(v*PI)**.6)*(1-.98*v**5);
        pos.copy(mid).addScaledVector(x,r*sin(a)).addScaledVector(z,r*.82*cos(a));
        return [pos.x,pos.y,pos.z,(.89+.26*glint+.18*cos(tau*u*2))*(1.15-.29*v),1+.045*glint,1+.08*glint];
      });
    }
    // The hairline follows the forehead, clearing the face and curving
    // behind the ears. The crown, nape and side curls share the same dye.
    grid(hair,48,12,(u,v)=>{
      const a=tau*u, curl=sin(19*a+7*v);
      const base=1.81-.73*cos(a)+.014*cos(4*a)+.025*curl;
      const b=PI/2-(1-v)*(base-(baby?.06:0));
      const k=1+(.012*curl+.015*cos(7*a-3*v))*cos(b);
      const taper=.886+.114*min(1,v*9);
      return [.222*jaw*cos(b)*sin(a)*k*taper,.017+.281*sin(b)*k,-.012+.246*cos(a)*cos(b)*k*taper,
        .89+.18*curl+.19*sin(13*a-2*v)];
    });
    if(baby) {
      for(let i=-3;i<=3;i++) {
        const r=cos(8.5*i);
        tress([[i*.031,.24,.026],[i*.045-.036,.212-.023*r,.14],[i*.036,.169+.021*r,.178],
          [i*.041+.029,.151,.171],[i*.049,.169-.047*r,.167]],.031,7,12);
      }
      for(const s of sides) {
        tress([[.027*s,.206,.105],[s*.126,.148,.136],[s*.184,.113,.086],[s*.206,.028,.015]],.027);
      }
    } else {
      for(const s of sides) {
        const parting=style===1?.035:-.019;
        for(let j=0;j<4;j++) {
          const d=j*.029;
          const curl=(style===2?.024:.012)*cos(4.1*j+s);
          const path=[[parting-.023*s,.148+d,.165-1.06*d],[parting+s*.055,.188+d+curl,.168-1.09*d],
            [s*.135*jaw,.157+d,.136-.923*d],[s*.189*jaw,.095+d+curl,.082-1.42*d],
            [s*.203*jaw,.004+d,.009-1.93*d],[s*.154,-.036,-.151]];
          tress(path,.043,8,17);
          if(j%2===0)cord(shine,t=>.0021*sin(PI*t),
            path.map(([x,y,z])=>[x+s*.009,y-.004,z+.032]),0,4,14);
        }
        if(daughter) {
          for(let j=0;j<2;j++) {
            const dz=j*.058;
            tress([[s*.145,.135,.127],[s*.199,.037,.092-dz],[s*.188,-.082,.082-dz],
              [s*.225,-.176,.058-dz],[s*.214,-.245,.098-dz],[s*.239,-.346,.058-dz]],
              .021-j*.009,6,12);
          }
        } else {
          for(let j=0;j<3;j++) {
            const d=.031*j;
            tress([[s*.133,.16,-.052-d],[s*.181,.058,-.066-d],
              [s*.197,-.037,-.103-d],[s*.159,-.071,-.167-d],[s*.181,-.094,-.109-d]],.036,7,9);
          }
        }
      }
      if(daughter) {
        ringlets=part([0,0,0],head);
        // Loose, overlapping waves fall behind the shoulders.
        const wave=[.032,.022,.048,.04][style];
        for(let i=-5;i<=5;i++) {
          const pts=[], x=i*.038;
          for(let j=0;j<=7;j++){
            const wobble=i*1.7+j*(style===2?2.6:1.83);
            const y=.177-j*(.139+.009*sin(i*3.6));
            pts.push([x*(j===0?.51:1.06)+wave*sin(wobble),y,
              (j===0?-.141:-.226)+x*x*.67-.044*(j>2)+.032*cos(wobble)]);
          }
          tress(pts,.061,7,14);
        }
        for(const s of sides) for(let k=0;k<3;k++) {
          const winding=[11,9,17,14][style];
          const path=Array.from({length:12},(_,i)=>{
            const v=i/11, a=winding*v+k, x=.021*k+.027*sin(a);
            const sweep=Math.min(1,v*5);
            return [s*(.095+(.094+x)*sweep+.05*sin(v*PI)),.158-v*(.798+.061*cos(k*2.14+s)),
              -.039+.16*v+.021*cos(a)+.178*v*v];
          });
          tress(path,.031+.007*k,7,22);
          if(k===1)cord(shine,t=>.0022*sin(t*PI),path.map(([x,y,z])=>[x+.007*s,y,z+.032]),0,4,14);
        }
        use(head);
      } else {
        for(let i=-3;i<=3;i++) {
          const a=.042*i, j=sin(9*i+style);
          tress([[a*.57,.214,.042],[a,.257+.013*j,.092],[a+.028,.226,.126],
            [a-.023+.026*j,.174+.022*j,.168],[a+.014,.127+.023*j,.153]],style===2?.047:.036,7,9);
        }
      }
    }
    if(age===3||daughter&&(age===1||baby&&style===2)) {
      // Two curved stems and individual overlapping laurel leaves sit
      // against the sides of the hair, with narrow raised central veins.
      for(const s of sides) {
        if(baby&&s>0)continue;
        const crown=(a,lift=0,dz=0)=> {
          const r=(baby?.202:.246)+dz;
          return [s*jaw*r*sin(a),.145+.023*cos(a*2.6)+lift,r*cos(a)-.021];
        };
        cord(gold,.006,Array.from({length:8},(_,k)=>crown(.124+.237*k)),1,5,10);
        for(let j=0;j<10;j++) {
          const a=.144+.149*j, turn=j%2?1:-1;
          grid(j%3?gold:light,4,3,(u,v)=>{
            const p=crown(a+.31*u,turn*(.027*u+(v-.5)*.035*sin(PI*u)),.007+.007*sin(PI*v));
            return [...p,.79+.28*sin(PI*v)];
          },1,false);
        }
      }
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
        [.712,.207,.17],[.818,.19,.123],[.866,.127,.094]],0,25);
      rings(skin,[[.81,.115,.088],[.928,.091,.081]],0,12);
      rings(cream,[[.824,.191,.123],[.866,.143,.105],[.891,.106,.091]],0,24);
      ribbon(gold,.857,.161,.114,.012,1,26);
      // Each folded edge follows the round swaddle, returning underneath
      // the layer below instead of hanging loose at the sides.
      function wrap(i,a,v,offset=0) {
        const rise=sin(a)*(i%2?1:-1)*.077;
        const y=.143+i*.142+.204*v+rise*v;
        const r=.204+.009*i+.029*sin(v*PI*.75)+offset;
        return [r*sin(a),y,(r-.006)*cos(a),.82+.082*cos(a*6)+.109*sin(v*12)];
      }
      for(let i=0;i<3;i++){
        grid(i===1?cloak:cloth,32,5,(u,v)=>wrap(i,u*tau,v));
        grid(gold,32,1,(u,v)=>wrap(i,u*tau,.926+.066*v,.005),1);
      }
      for(let i=0;i<18;i++){
        const a=.11*i-.99;
        grid(light,6,1,(u,v)=>{
          const theta=a+.144*u, turn=i%2?-1:1;
          return wrap(2,theta,.736+turn*(.109*u+.102*sin(u*PI)*(v-.5)),.009);
        },1,false);
      }
    } else {
      use(body);
      const w=broad, waist=.179*w, upperHeight=shoulderY-waistY;
      const neck=spouse?.096:age===1?.091:.079;
      rings(skin,[[shoulderY-.031,.194,.118],[shoulderY+.015,.176,.104],
        [shoulderY+.071,neck+.018,neck+.006,-.013],[shoulderY+.121,neck,neck,-.019],
        [eyeY-.127*faceScale,neck,neck,-.025]],0,18);
      // The folds open below the shoulders and gather into the girdle.
      // A different phase at each height keeps the fabric from looking rigid.
      const gather=(p,a,v)=>{
        const f=cos(17*a+2.47*v+sin(6*a+v)), k=cos(8*a+v*3.72);
        return [p[0]*(1+.018*f+.017*k),p[1],p[2]*(1+.038*f+.026*k),
          (.86+.132*f+.108*k)*p[3]];
      };
      rings(cloth,[
        [waistY-.048,waist+.017,.148],[waistY+.047,waist,.14],
        [waistY+.068,waist+.018,.157],[waistY+.137,waist+.029,.16],
        [shoulderY-.211,.229*w,.168,.008],[shoulderY-.152,.242*w,.186,.021],
        [shoulderY-.088,.249*w,.171,.012],[shoulderY-.025,.267*w,.143],
        [shoulderY+.016,.252*w,.126],[shoulderY+.051,.177*w,.111],
        [shoulderY+.074,.115*w,.097,-.005]],0,56,gather);
      // The neck binding and fitted scalloped yoke share the same curve.
      const yoke=(a,v,dz=0)=>{
        const c=cos(a),f=sin(a);
        const d=max(0,c)**3;
        return [(neck+.018+.081*v)*f*w,shoulderY+.082-.034*v-d*(.018+v*.069),
          (.101+.042*v+.047*d*v+dz)*c-.006,.92+.09*sin(14*a)];
      };
      grid(cloak,44,5,(u,v)=>yoke(tau*u,v));
      for(const q of [0,.87]) grid(gold,44,1,(u,v)=>yoke(tau*u,q+v*.12,.006),1);
      for(const s of sides) for(let k=0;k<6;k++) {
        const a=s*(.049+k*.156);
        grid(light,5,1,(u,v)=>yoke(a+s*.149*u,.32+.35*u+.337*(v-.5)*sin(u*PI),.009),1,false);
      }
      // A wide, pinned mantle crosses the linen diagonally, with a gold
      // border. The drape is pleated in the direction of tension.
      const mantle=(u,v,trim=0)=>{
        const f=cos(v*PI*9+u*.861), p=sin(PI*u);
        const across=(v*2-1)*(.033+.08*p**.63);
        const y=shoulderY+.036-(upperHeight+.027)*u-.072*p-across*.763;
        const x=(.221-.367*u+across*.845-.036*p)*w;
        const contours=.116+.097*p**.74+.011*f;
        const depth=contours-.194*abs(x)+.052*sin(PI*min(1,u*1.63));
        return [x,y,min(depth,.108+max(0,y-waistY-.047)*1.6)+trim,.81+.162*f];
      };
      grid(style===2?cream:cloak,20,18,(u,v)=>mantle(u,v),0,false);
      for(const t of [.011,.062,.917,.967]) grid(t<.5?gold:light,20,1,
        (u,v)=>mantle(u,t+.018*v,.009),1,false);
      for(let i=0;i<18;i++) {
        const s=i%2?1:-1;
        grid(light,6,1,(u,v)=>mantle(.083+i*.044+.064*u,
          .521+s*(.133*u+.075*(v-.5)*sin(u*PI)),.014),1,false);
      }
      if(spouse||!daughter&&age===3) {
        cape=part([0,shoulderY,-.098],body);
        const panel=(u,v,h=0)=>{
          const x=2*u-1, fall=1-v, f=cos(6*PI*x+.84*v);
          return [x*(.272+.202*fall)*w,-1.69*fall+(.133*x*x+.021*f)*fall,
            -.008-.329*fall-.124*sin(v*PI)+.031*f+h,.85+.173*f];
        };
        grid(cloak,38,9,(u,v)=>panel(u,v),0,false);
        for(const v0 of [.024,.046]) grid(gold,38,1,(u,v)=>panel(u,v0+.009*v,-.009),1,false);
        for(const c of [.016,.972]) grid(gold,1,10,(u,v)=>panel(c+.012*u,v,-.009),1,false);
        use(body);
      }
      // Hammered gold shoulder pin and fine waist belt.
      const x=.221*w, pinY=shoulderY+.015;
      bead(gold,x,pinY,.112,.052,.052,.018,0,11,1);
      bead(light,x,pinY,.126,.04,.04,.014,0,9,1);
      bead(jewel,x,pinY,.136,.025,.025,.011,0,8,1);
      rings(cloak,[[waistY-.056,waist+.042,.197],[waistY-.016,waist+.032,.175],
        [waistY+.04,waist+.022,.166],[waistY+.061,waist+.027,.175]],0,32);
      for(const [y,b,d] of [[-.054,.044,.202],[-.028,.041,.19],[.034,.027,.174],[.056,.028,.178]]) {
        ribbon(gold,waistY+y,waist+b,d,.011,1,32);
      }
      bead(gold,0,waistY,.188,.061,.048,.018,0,9,1);
      bead(light,0,waistY,.203,.046,.036,.015,0,9,1);
      bead(jewel,0,waistY,.216,.033,.027,.012,0,8,1);

      skirt=part([0,waistY,0],body);
      const hem=(daughter?(age===1?.307:.109):hipY*.532)-waistY;
      const bottom=daughter?(age===1?.377:.395):.282*w;
      const drape=(v,a,offset=0)=>{
        const y=hem*(1-v)-.022*v, f=cos(18*a+1.093*v+.469*sin(5*a+v));
        const slack=cos(9*a-v*2.3+sin(a*3));
        const r=waist+.009+(bottom-waist-.009)*(1-v)**.92+.032*sin(PI*v);
        const pleat=((.011+.009*(1-v))*f+.009*slack)*min(1,(1-v)*6);
        const width=r+pleat+offset;
        return [width*sin(a),y+(.007*slack-.004*f)*(1-v),
          (.812*r+pleat+offset)*cos(a)-.027*(1-v),.867+.162*f+.113*slack];
      };
      grid(cloth,72,9,(u,v)=>drape(v,tau*u));
      for(const [t,h,c] of [[.011,.072,cloak],[.009,.012,light],[.032,.008,gold],[.074,.01,light]]) {
        grid(c,72,1,(u,v)=>drape(t+v*h,tau*u,c===cloak?.004:.009),+(c!==cloak));
      }
      for(let k=0;k<32;k++) grid(gold,6,1,(u,v)=>
        drape(.044+.027*u+.022*sin(PI*u)*(v-.5),(k+.072+.864*u)*tau/32,.013),1,false);

      for(const s of sides) {
        const length=hipY*.502, h=hipY-length;
        const hip=part([s*.111*w,hipY,0],body);
        const kneeRadius=spouse?.081:.073;
        rings(skin,[[-length-.026,kneeRadius,.077],[-length+.029,.078,.086,.004],
          [-length*.694,.091,.104],[-length*.337,.103,.118],[.023,.108,.121]],0,14);
        const knee=part([0,-length,0],hip);
        rings(skin,[[-h+.058,.048,.063,-.009],[-h+.111,.043,.053,-.014],
          [-h*.655,.052,.066,-.02],[-h*.389,.074,.089,-.031],
          [-h*.27,.079,.096,-.025],[-h*.116,.071,.077,-.015],
          [-.035,kneeRadius,.081,.002],[.029,.068,.071]],0,14);
        // A foot's arch is higher on the inside. Leather follows the
        // ankle and the toe straps arch over the instep, never through it.
        rings(skin,[[-h+.031,.064,.165,.083],[-h+.052,.071,.165,.083],
          [-h+.082,.059,.144,.071],[-h+.103,.053,.103,.038],
          [-h+.132,.043,.066,-.015]],0,16,(p,a,v)=>{
            p[0]*=.927+.151*cos(a);p[1]-=.019*max(0,cos(a))*v;return p;
          });
        rings(leather,[[-h,.066,.164,.082],[-h+.015,.079,.181,.084],
          [-h+.035,.075,.179,.084]],0,18);
        for(const sign of sides) cord(leather,.012,[[sign*.064,-h+.029,.176],
          [sign*.049,-h+.073,.148],[0,-h+.104,.124],[-sign*.053,-h+.119,.004]],0,6,6);
        cord(gold,.007,[[0,-h+.043,.246],[0,-h+.094,.185],[0,-h+.107,.123],
          [0,-h+.136,.067],[0,-h+.189,.047]],0,5,7);
        for(let k=0;k<2;k++) ribbon(k?gold:leather,-h+.163+.029*k,.053,.067,k?.014:.034,0,12,-.013);
        legs.push({hip,knee,s});
      }
    }

    // The upper and lower arm lengths change with the character's age.
    // The IK target is the center of the hand, past the wrist joint.
    const upper=baby?.172:age===1?.393:.454;
    const lower=baby?.178:age===1?.408:.458;
    for(const s of sides) {
      const shoulder=part([s*shoulderX,shoulderY,0],body);
      const w=baby?.96:spouse?1.153:daughter?.92:1;
      rings(skin,[[-upper-.023,.051*w,.055*w],[-upper+.011,.059*w,.061*w],
        [-upper*.69,.066*w,.069*w],[-upper*.418,.074*w,.081*w],
        [-upper*.209,.087*w,.092*w],[-.018,.081*w,.088*w],[.036,.061*w,.067*w],[.06,.028,.037]],0,13);
      const sleeve=baby?.084:upper*(daughter?.236:.431);
      const sleeveW=w*.106;
      rings(cloth,[[-sleeve,sleeveW,.115*w],[-sleeve*.719,sleeveW+.01,.116*w],
        [-.023,sleeveW,.112*w],[.034,.082*w,.094*w],[.053,.061*w,.071*w],[.065,0,0]],0,23,
        ([x,y,z],a,v)=>[x,y+.013*sin(a*2.8)*sin(v*PI),z,.86+.184*cos(a*8+v*2)]);
      ribbon(gold,-sleeve+.009,sleeveW+.007,.122*w,.016,0,20);
      rings(cloak,[[-sleeve,.057*w,.057*w],[-sleeve,sleeveW,.115*w]],0,18);
      const elbow=part([0,-upper,0],shoulder);
      bead(skin,0,0,0,.061*w,.057*w,.061*w,0,10);
      const wrist=baby?.129:lower-.076;
      rings(skin,[[-wrist-.024,.039*w,.033*w],[-wrist,.043*w,.035*w],
        [-wrist*.862,.039*w,.036*w],[-wrist*.53,.054*w,.051*w],
        [-wrist*.31,.067*w,.065*w],[-wrist*.12,.066*w,.067*w],[.021,.057*w,.058*w],
        [.044,.023*w,.026*w]],0,13);
      if(!baby) for(const k of [0,1,2]) {
        ribbon(k===1?gold:light,-wrist+.033+.02*k,.047*w+.002*k,.043*w+.003*k,k===1?.022:.009,0,14);
      }
      const palm=part([0,-wrist,0],elbow);
      if(baby)palm.scale.set(.758,.552,.851);
      rings(skin,[[-.12,.041*w,.021],[-.101,.058*w,.027],[-.064,.056*w,.032],
        [-.023,.043*w,.032],[.014,.036*w,.033]],0,11);
      cord(skin,t=>.021*w*(1-.496*t*t),[[-s*.023,-.026,.004],[-s*.061,-.067,.011],
        [-s*.075,-.097,.035],[-s*.067,-.116,.049]],0,7,6);
      for(let i=0;i<4;i++) {
        const x=s*(i-1.5)*.028*w, len=[.089,.104,.097,.074][i];
        cord(skin,t=>(.0167-.00091*i)*w*(1-.217*t)*(1-.636*t**15),
          [[x,-.094,.003],[x*1.03,-.104-len*.4,.007],
           [x*1.057,-.099-len*.763,.018],[x,-.095-len,.026+.004*i]],0,6,7);
      }
      arms.push({shoulder,elbow,palm,s});
      if(s===1&&!baby) {
        fruit=part([0,-lower,0],elbow);
        bead(0x9d1e21,0,.086,0,.071,.073,.071,0,12);
        cord(leather,.005,[[0,.147,0],[.01,.18,.003]],0,5);
        bead(0x547d2e,.029,.166,.004,.014,.036,.007,-.93,8);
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
      const reachLength=upper+lower-.016;
      step+=dt*(5+speed*4.35);
      const stride=sin(step)*speed, breath=sin(t*2.46), bite=(.5+.5*cos(t*2.76))**2;
      const clap=.5+.5*cos(7.9*t);
      portrait.update(time,dt,state);
      head.rotation.x=sleep?.024:meal?bite*.224:talk?.106*sin(t*6.03):fly?-.145:.044*breath;
      head.rotation.y=sleep?-.16:talk?.15*sin(t*2.74):.121*cos(t*1.57);
      head.rotation.z=play?.118*sin(t*3.3):.035*breath;
      if(ringlets) {
        ringlets.rotation.x=-head.rotation.x*.67+.036*stride+.229*fly;
        ringlets.rotation.y=-head.rotation.y*.41;
        ringlets.rotation.z=.04*sin(t*3.36)+.073*stride;
      }
      if(baby) {
        cradle.rotation.z=(sleep?.016:.049)*sin(t*2.27);
        body.position.z=.008*breath;
        head.rotation.x+=sleep?.042:.389;
      } else {
        body.position.y=.007*breath+(play?.077*clap**2:0)-abs(stride)*.063+(fly?.055*sin(t*3.16):0);
        body.rotation.x=sleep?0:fly?.12:meal?.049:.034*speed;
        body.rotation.y=.091*stride+(play?.19*sin(t*2.7):0);
        skirt.rotation.x=fly?.163:.028*stride;
        skirt.rotation.z=play?.092*sin(t*5):.019*stride;
        skirt.scale.z=sleep?.729:1;
        if(cape) {
          cape.visible=!sleep;
          cape.rotation.x=.023*cos(3*t)+.137*speed+.533*fly;
          cape.rotation.z=-.037*stride;
        }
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
        a.palm.rotation.y=baby?.08*s:s*(meal||play||talk||battle?.13:.53);
        a.palm.rotation.x=meal?.214:play?.109:.031;
        if(baby) {
          const joy=sin(t*(play?8.5:4.32)+s*1.5);
          if(sleep) reach(a,-s*.115,-.092,.237);
          else reach(a,s*(.101+.053*joy),.066+(play?.16:.111)*joy,.265);
        } else if(sleep) reach(a,.076*s,-reachLength,.106);
        else if(meal&&s>0) reach(a,.019-shoulderX+.205*(1-bite),.286*faceScale-.092-.581*(1-bite),.423+(.198*faceScale-.361)*bite);
        else if(play) reach(a,s*(.321*(1-clap)+.066-shoulderX),-.148+.112*clap,.597);
        else if(battle) reach(a,.229*s+.095*s*cast,-.334+.484*cast,.388+.388*cast);
        else if(fly) reach(a,s*(reachLength-.061),-.198+.082*breath,.113);
        else if(talk) reach(a,s*(.184+.116*sin(4.78*t+s)),-.233+.179*cos(t*4.3+s),.484);
        else if(activity==='idle'&&!speed&&s>0&&sin(t*1.061)>.65) {
          const lift=min(1,(sin(t*1.061)-.65)*5);
          reach(a,s*(.111+(.173+.123*sin(14*t))*lift),-reachLength+1.193*lift,.145+.181*lift);
        } else reach(a,s*(.115+.013*breath),-reachLength+.04*abs(stride),.109+stride*s*.36);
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
    return {root,update,dispose(){portrait.dispose();ward.geometry.dispose();ward.material.dispose();dispose();}};
  };
})(window.Gods,THREE);
