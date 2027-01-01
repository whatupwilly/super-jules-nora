// Saddle Stars • a single rider design for the dressing room and the saddle.
(() => {
  'use strict';
  const T = window.THREE;
  if (!T) return;
  const {sin,cos,sqrt,abs,exp,PI} = Math, tau=2*PI;
  const color = c => c.isColor ? c : new T.Color(c).convertSRGBToLinear();
  const mix = (a,b,k) => color(a).clone().lerp(color(b),k);
  const tint = (a,k) => color(a).clone().multiplyScalar(k);
  const sides = [-1,1], cream='#fff1d9', gold='#ffbd42', ink='#201422', boots='#332333';

  let shadowMaterial;
  function bootShadow() {
    if (!shadowMaterial) {
      const n=64, data=new Uint8Array(n*n*4);
      for(let j=0;j<n;j++) for(let i=0;i<n;i++) {
        const x=(i+.5)*2/n-1, y=(j+.5)*2/n-1, k=(j*n+i)*4;
        const sole=((abs(x)-.26)/.227)**2+(y/.66)**2;
        data[k]=data[k+1]=data[k+2]=255;
        data[k+3]=84*Math.max(0,1-x*x-y*y)**2+94*Math.max(0,1-sole)**2;
      }
      const texture=new T.DataTexture(data,n,n,T.RGBAFormat);
      texture.magFilter=texture.minFilter=T.LinearFilter;
      texture.needsUpdate=true;
      shadowMaterial=new T.MeshBasicMaterial({map:texture,color:0x2b1531,transparent:true,depthWrite:false});
    }
    const shadow=new T.Mesh(new T.PlaneGeometry(.85,.49),shadowMaterial);
    shadow.position.set(0,.005,.05);
    shadow.rotation.x=-PI/2;
    return shadow;
  }

  window.makeRider = function makeRider(spec={},seated=false) {
    const {oval,loft,strand,surface,finish,fibers}=window.horseSculptor();
    const group=window.horseGroup, rider=group();
    if(!seated) rider.add(bootShadow());
    const boy=spec.riderType==='boy', style=spec.hairStyle || (boy?'short':'pony');
    const shirt=color(spec.shirt||'#38bdb5'), pale=mix(shirt,cream,.38), trim=tint(shirt,.52);
    const helmet=color(spec.helmet||'#664189'), capBand=tint(helmet,.55);
    const skin=tint(spec.skin||'#e7a579',.91), pants=color(spec.pants||'#e5d6bd');
    const hair=color(spec.hair||'#632f24'), root=tint(hair,.54), gloss=mix(hair,'#ffbb73',.082);
    const eyes=color(spec.eyes||'#875023');
    // Both poses use the same upper body. Only the seat, leg and arm profiles differ.
    const body=group(rider,0,seated?0:-1.03,seated?0:.063);
    const head=group(body,0,2.278,-.027);
    const lids=group(head,0,-.019,0);
    const helmetTop=.294;
    const detail=seated?1:2;

    function star(g,x,y,z,r,side=1) {
      surface(g,(_,y0,z0,t,u)=>u%0.2<.1 ? '#ffe08a':gold,1,10,(t,u)=>{
        const a=tau*u, radius=r*(1-t)*(Math.round(u*10)%2 ? .46 : 1);
        return [x-side*radius*sin(a),y+radius*cos(a),z+side*t*r*.27];
      });
    }
    // The nose, cheeks, eyes and smile follow the same curved face.
    const jaw=[
      [-.222,.06,.002,.002],[-.215,.063,.052,.05],[-.194,.05,.105,.101],
      [-.156,.032,.157,.147],[-.107,.014,.196,.183],[-.061,.003,.215,.207],
      [.004,0,.222,.218],[.063,-.005,.218,.218],[.137,-.008,.187,.183],
      [.18,-.01,.145,.151],[.216,-.012,.061,.068],[.223,-.012,.002,.002]
    ];
    function profile(y) {
      let i=0; while(i<jaw.length-2 && y>jaw[i+1][0]) i++;
      const a=jaw[i], b=jaw[i+1], prev=jaw[i-1]||a, next=jaw[i+2]||b;
      const h=b[0]-a[0], t=(y-a[0])/h;
      return [1,2,3].map(j=>{
        const start=(b[j]-prev[j])/(b[0]-prev[0]);
        const end=(next[j]-a[j])/(next[0]-a[0]);
        return a[j]+(b[j]-a[j])*t*t*(3-2*t)+h*t*(1-t)*((1-t)*start-t*end);
      });
    }
    const nose=(x,y)=>.026*exp(-((y+.074)**2/.00028+x*x/.00067))
      +.014*exp(-((y+.047)**2/.00165+x*x/.00035));
    function faceZ(x,y) {
      const [z,w,d]=profile(y);
      return z+d*sqrt(Math.max(0,1-(x/w)**2))+nose(x,y);
    }
    const rosy=mix(skin,'#c24138',.27);
    surface(head,(x,y,z)=>{
      const cheek=exp(-((abs(x)-.13)**2/.0024+(y+.083)**2/.0011));
      return z>0?mix(skin,rosy,cheek+.61*nose(x,y)/.036):skin;
    },seated?25:48,seated?36:72,(t,u)=>{
      const y=-.222+.445*t,[z,w,d]=profile(y),x=w*cos(tau*u),k=sin(tau*u);
      return [x,y,z+d*k+(k>0?nose(x,y):0)];
    });
    for(const s of sides) {
      oval(head,skin,.208*s,-.044,-.007,.036,.06,.038);
      oval(head,rosy,.226*s,-.048,.018,.014,.033,.009,0,s*.56);
      if(!boy) oval(head,gold,.221*s,-.087,.02,.011,.011,.009);
      // Lenses conform to the cheeks. Scaling the shared lid group makes a quick blink.
      const cx=.09*s, cy=lids.position.y;
      function lens(col,dx,dy,w,h,d,tilt=0) {
        surface(lids,col,3,detail*11+7,(t,u)=>{
          const a=tau*u, x=cx+dx+(1-t)*cos(a)*w;
          const y=dy+(1-t)*sin(a)*h+(x-cx)*s*tilt;
          const bulge=.011*(1-((x-cx)/.06)**2-(y/.053)**2);
          return [x,y,faceZ(x,y+cy)+bulge+d];
        });
      }
      lens(ink,0,.001,.059,.051,.003,.072);
      lens('#fff7e9',0,-.001,.056,.047,.005,.072);
      lens(ink,-.003*s,0,.043,.048,.007);
      lens((x,y)=>mix(tint(eyes,.45),mix(eyes,'#ffca68',.15),Math.max(0,Math.min(1,.42-y*13))),
        -.003*s,0,.04,.044,.009);
      lens('#1e1320',-.003*s,.006,.027,.032,.011);
      lens('#ffffff',-.013,.022,.011,.012,.014);
      lens('#fffbe6',.012,-.017,.005,.005,.014);
      if(!boy) for(const [x,y] of [[.142,.006],[.135,.017]]) {
        strand(lids,ink,[[x*s,y,faceZ(x*s,y+cy)+.005,.005],
          [(x+.009)*s,y+.003,faceZ(x*s,y+cy)+.003,.004],
          [(x+.018)*s,y+.013,faceZ(x*s,y+cy)+.003,.0005]],.004,5,[0,1,0],2);
      }
      const brow = [[.047,.045,.002],[.073,.056,boy ? .011 : .008],[.109,.061,.009],[.142,.049,.002]];
      strand(head,mix(root,ink,.24),brow.map(([x,y,r])=>[x*s,y,faceZ(x,y)+.003,r]),.009,7,[0,1,0]);
      for (const [x,y] of [[.092,-.085],[.112,-.077],[.131,-.087],[.141,-.073],[.076,-.075]]) {
        oval(head,tint(skin,.56),x*s,y,faceZ(x,y),.0035,.0035,.0036,0,0,0,6);
      }
      oval(head,tint(rosy,.53),.017*s,-.084,faceZ(.017,-.084),.005,.002,.003,0,0,0,7);
    }
    // A curved smile with tapered corners, a small sliver of teeth and a soft lower lip.
    function smile(col,width,top,bottom,offset) {
      surface(head,col,3,20,(t,u)=>{
        const k=2*u-1, x=k*width, y=-.109+(top+t*(bottom-top))*(1-k*k);
        return [x,y,faceZ(x,y)+offset];
      },false,true);
    }
    smile(mix(skin,'#b33743',.53),.068,-.005,-.046,.002);
    smile('#652437',.066,-.012,-.039,.004);
    smile('#fff7ef',.062,-.012,-.026,.006);

    // Glossy, shaped locks tuck under the helmet. All four styles fit every rider.
    oval(head,root,0,.008,-.066,.227,.215,.189,0,0,0,20);
    function lock(keys,c=hair,n=9) {
      fibers(2);
      strand(head,c,keys,.026,n,[1,0,0],detail+1);
      fibers(0);
    }
    for(const s of sides) {
      const fringe=s===-1 ? .034 : -.034;
      lock([[fringe,.115,.13,.031],[s*.096,.083,.143,.041],[s*.154,.059,.135,.035],
        [s*.195,.014,.099,.024],[s*.18,-.03,.11,.001]]);
      lock([[s*.078,.092,.18,.002],[s*.133,.064,.16,.008],[s*.176,.043,.139,.005],
        [s*.194,.014,.112,.001]],gloss,6);
      lock([[s*.192,.069,.048,.023],[s*.209,.024,.046,.029],
        [s*.195,-.026,.074,.017],[s*.19,-.063,.067,.001]],gloss);
      if(style==='pony'||style==='curls') {
        lock([[s*.201,.014,.063,.016],[s*.224,-.034,.082,.012],
          [s*.197,-.081,.103,.009],[s*.222,-.132,.105,.007],[s*.212,-.167,.119,.001]],hair,7);
      }
      if(style==='short') {
        for(let j=0;j<4;j++) {
          lock([[s*(.19-j*.044),.033,-.098-.032*j,.057],[s*(.192-j*.045),-.072,-.106-.035*j,.053],
            [s*(.211-j*.055),-.125-j*.012,-.139-.031*j,.002]],j%2?hair:gloss);
        }
      }
      if(style==='braids') {
        // Interwoven locks sit outside the shoulder, with a tie and a soft tuft.
        for(let j=0;j<3;j++) {
          const path=[];
          for(let i=0;i<=17;i++) {
            const k=i/17,a=2.094*j+11.3*k;
            path.push([s*(.156+.077*sin(k*2.28)+.028*cos(a)),-.036-.404*k,
              -.119+.285*sin(1.8*k)+.022*sin(a),.04-.018*k]);
          }
          lock(path,[hair,gloss,root][j],7);
        }
        oval(head,shirt,.217*s,-.445,.161,.049,.026,.046);
        lock([[.217*s,-.454,.16,.027],[.215*s,-.496,.161,.045],[.187*s,-.55,.156,.001]]);
      }
      if(style==='curls') {
        for(let row=0;row<2;row++) for(let j=0;j<5;j++) {
          const a=(j+.43*row)*PI/9;
          const x=s*(.21+.012*row)*cos(a), z=-.222*sin(a)+.008;
          const y=-.048-row*.115-.035*sin(a+j*2);
          oval(head,j%2?hair:root,x,y,z,.074,.097,.075,.26,0,-.2*s,11);
          lock([[x+.03*s,y+.077,z,.017],[x+.063*s,y+.011,z+.025,.028],
            [x+.029*s,y-.046,z+.069,.024],[x-.017*s,y-.027,z+.074,.003]],gloss,7);
        }
      }
    }
    if(style==='pony') {
      for(const s of [-1,0,1]) {
        const x=s*.063;
        lock([[0,-.035,-.194,.061],[x*.8,-.092,-.305,.062],
          [x,-.19,-.31,.069],[x*.88+.046,-.28,-.278,.055],
          [x+.063,-.359,-.293,.039],[x+.031,-.422,-.343,.001]],s===0?gloss:hair,11);
      }
      oval(head,shirt,0,-.059,-.254,.105,.089,.036,-.66);
      for(const s of sides) oval(head,pale,.057*s,-.061,-.289,.056,.035,.021,-.69,0,s*.36);
      oval(head,gold,0,-.049,-.299,.024,.023,.017);
    }
    // Fastened helmet with binding, peak and the academy star on both sides.
    for(const s of sides) {
      strand(head,boots,[[.232*s,.073,.047],[.215*s,-.04,.064],[.18*s,-.121,.08],
        [.123*s,-.179,.086],[.066*s,-.211,.082],[0,-.22,.078]],.011,8);
      strand(head,boots,[[.22*s,.066,-.102],[.222*s,-.052,-.05],[.18*s,-.121,.08]],.01,7);
      oval(head,gold,.18*s,-.121,.082,.017,.021,.018,0,0,0,9);
      oval(head,boots,.19*s,-.122,.09,.011,.014,.011,0,0,0,9);
    }
    loft(head,helmet,[
      [.038,-.046,.244,.225],[.083,-.028,.255,.255],[.146,-.021,.24,.241],
      [.208,-.018,.2,.198],[.251,-.018,.148,.142],[.281,-.015,.083,.084],
      [helmetTop,-.015,.001,.001]
    ],seated?23:40);
    oval(head,capBand,0,.091,.169,.241,.024,.173,-.052,0,0,26);
    oval(head,helmet,0,.098,.169,.242,.021,.173,-.052,0,0,26);
    for(const s of sides) {
      strand(head,capBand,[[.139*s,.076,.187],[.123*s,.153,.188],[.092*s,.233,.137],
        [0,.291,-.015],[.092*s,.233,-.166],[.123*s,.153,-.231],[.139*s,.067,-.241]],.004,6,[1,0,0],4);
    }
    oval(head,pale,0,.292,-.015,.026,.009,.026);
    for(const s of sides) {
      const insignia=group(head,0,s===1 ? .163 : .14,s===1 ? .216 : -.266);
      insignia.rotation.x=-s*.4;
      star(insignia,0,0,0,.047,s);
    }

    // Riding jacket, piped seams, a turned-down collar, and a gold belt buckle.
    oval(body,pants,0,1.605,-.081,seated ? .227 : .181,.118,seated ? .207 : .141);
    loft(body,shirt,[
      [1.637,-.08,.154,.12],[1.68,-.074,.189,.142],[1.814,-.064,boy ? .185 : .168,.134],
      [1.958,-.052,.202,.139],[2.014,-.049,.18,.109],[2.049,-.044,.099,.086]
    ],20);
    oval(body,skin,0,2.073,-.04,.078,.121,.08);
    oval(body,cream,0,2.031,-.041,.138,.041,.115);
    loft(body,boots,[[1.625,-.08,.185,.145],[1.667,-.08,.19,.147]],20);
    oval(body,gold,0,1.645,.069,.045,.029,.008);
    oval(body,boots,0,1.645,.076,.029,.015,.004);
    strand(body,trim,[[0,1.673,.067],[0,1.797,.069],[0,1.948,.087],[0,2.016,.06]],.006,6);
    for(let i=0;i<4;i++) oval(body,gold,0,1.951-i*.075,.092-.007*i,.01,.01,.008,0,0,0,7);
    oval(body,trim,.102,1.926,.064,.047,.047,.011,0,.39);
    const crest=group(body,.105,1.928,.075); crest.rotation.y=.39;
    star(crest,0,0,0,.034);
    for(const s of sides) {
      strand(body,cream,[[s*.13,2.016,-.008,.032],[s*.082,2.02,.044,.036],
        [s*.042,1.975,.091,.001]],.028,8);
      if(!boy) strand(body,pale,[[s*.165,1.95,.029],[s*.133,1.87,.035],
        [s*.117,1.784,.035],[s*.139,1.675,.024]],.005,6);
      const sleeve=seated ? [
        [.127*s,1.975,-.041,.05],[.182*s,1.943,-.038,.078],[.246*s,1.793,.029,.068],
        [.245*s,1.79,.149,.061],[.227*s,1.819,.249,.055]
      ] : s>0 ? [
        [.127*s,1.975,-.046,.05],[.184*s,1.947,-.044,.073],[.269*s,1.844,-.067,.067],
        [.294*s,1.759,-.048,.061],[.211*s,1.656,.038,.05]
      ] : [
        [.127*s,1.975,-.046,.05],[.184*s,1.947,-.044,.076],[.238*s,1.785,-.025,.065],
        [.25*s,1.695,.018,.057],[.245*s,1.591,.041,.051]
      ];
      strand(body,shirt,sleeve,.074,12);
      const glove=group(body,...sleeve[4].slice(0,3));
      if(seated) glove.rotation.x=-1.83;
      else if(s>0) glove.rotation.set(-.67,0,-.64);
      oval(glove,pale,0,0,0,.056,.027,.059);
      oval(glove,boots,0,-.063,0,.049,.07,.056);
      oval(glove,boots,-.034*s,-.062,.035,.026,.046,.028);
      oval(glove,gold,.046*s,-.05,.009,.007,.013,.012);
      const thigh=seated ? [
        [.082*s,1.638,-.112,.09],[.262*s,1.557,-.018,.114],[.375*s,1.43,.134,.104],
        [.441*s,1.321,.2,.076],[.45*s,1.272,.19,.058],[.45*s,1.26,.186,.034]
      ] : [
        [.085*s,1.597,-.095,.085],[.092*s,1.537,-.068,.098],[.099*s,1.425,-.05,.087],
        [.107*s,1.336,-.044,.067],[.108*s,1.285,-.047,.052]
      ];
      strand(body,pants,thigh,.1,13);
      const leg=group(rider,s*(seated ? .449 : .11),seated ? .94 : 0,seated ? .045 : 0);
      const high=seated ? .15 : .022;
      loft(leg,boots,[[.037,.015,.056,.054],[.097,.006,.054,.06],
        [.185,high*.47,.066,.071],[.271,high*.89,.082,.082],[.347,high,.078,.078]],15);
      loft(leg,'#522f32',[[.297,high*.93,.085,.083],[.349,high,.086,.088],
        [.355,high,.081,.084],[.355,high,.052,.052]],18,false,1);
      oval(leg,gold,.085*s,.321,high,.008,.018,.02);
      const shoe=group(leg,0,seated ? .019 : .032,.043);
      shoe.rotation.x=seated?-.138:-.023;
      oval(shoe,boots,0,.028,.002,.064,.049,.132,.114,0,0,16);
      oval(shoe,ink,0,-.004,.003,.066,.019,.137,0,0,0,16);
      oval(shoe,ink,0,-.017,-.071,.063,.016,.061);
    }
    finish();
    rider.userData.head=head;
    rider.userData.pose=t=>{
      const blink=Math.pow(Math.max(0,cos(t*1.69-2.3)),132);
      lids.scale.y=Math.max(.04,1-blink*1.33);
      if(!seated) {
        body.position.y=-1.03+.002*sin(t*2.15);
        head.rotation.y=.09*sin(t*.89);
        head.rotation.z=.021*cos(t*1.37);
      }
    };
    rider.userData.pose(0);
    return rider;
  };
})();
