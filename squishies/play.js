/* My Little Squishies • solo games and playdates.
   Coordinates are CSS pixels. Reserve the space above y=0 for the prompt. */
window.PlayGame = function PlayGame(host, mode, pets, api) {
  'use strict';
  const area = document.createElement('div');
  area.className = 'sq-play';
  area.innerHTML = `<canvas tabindex="0"></canvas>
    <div class="sq-play-hint" role="status" aria-live="polite">
      <span></span><div class="sq-play-progress">
        <svg viewBox="0 0 24 22" aria-hidden="true"><path fill="currentColor" d="M12 21C-8 9 2-5 12 4C22-5 32 9 12 21Z"/></svg>
        <span></span></div></div>`;
  host.append(area);
  const board = area.querySelector('canvas'), ctx = board.getContext('2d');
  const hud = area.querySelector('.sq-play-hint'), [label, tally] = hud.querySelectorAll('span');
  const art = pets.map(p => { const im = new Image(); im.src = p.photo; return im; });
  const count = art.length, {sound, owned = []} = api;
  let W, H, S, top, t = 0, prev, frame, completed, pointer, closed;
  const sin = Math.sin, cos = Math.cos, pi = Math.PI, tau = 2*pi, min = Math.min, max = Math.max, abs = Math.abs;
  const rnd = n => Math.floor(Math.random()*n);
  const pick = a => a[rnd(a.length)];
  const clamp = (val, lo=0, hi=1) => min(hi, max(lo, val));
  const dist = (x, y, a, b) => Math.hypot(x-a, y-b);
  const mix = (a,b,v) => a+(b-a)*v;
  const ease = x => x*x*(3-2*x);
  const colors = ['#ff739e','#ffcf55','#42cfbb','#9f80fa'];
  const pale = ['#ffdaea','#fff1b6','#ccfbed','#ede2ff'];
  function promptText(text, done, total) {
    label.textContent = text;
    tally.textContent = done + ' / ' + total;
    board.setAttribute('aria-label', text);
    layout();
  }
  function layout() {
    W = max(1, area.clientWidth);
    top = hud.offsetTop + hud.offsetHeight + 5;
    H = max(1, area.clientHeight - top);
    S = min(W, H);
    const scale = min(2,window.devicePixelRatio || 1, 2000 / max(W,H));
    if(board.width !== Math.round(W*scale) || board.height !== Math.round((H+top)*scale)){
      board.width = Math.round(W*scale);
      board.height = Math.round((H+top)*scale);
    }
    ctx.setTransform(scale, 0, 0, scale, 0, top*scale);
  }
  function end(message) {
    if (completed) return;
    completed = {time:t+.85, message};
    label.textContent = message;
    burst(.5*W,.4*H,24);
  }
  function at(x, y, size, fn, angle = 0, sy = 1) {
    ctx.save();
    ctx.translate(x,y);
    if (angle) ctx.rotate(angle);
    ctx.scale(size, size*sy);
    fn();
    ctx.restore();
  }
  function gradient(y1, y2, ...stops) {
    const grad = ctx.createLinearGradient(0,y1,0,y2);
    stops.forEach((c,i)=>grad.addColorStop(i/(stops.length-1),c));
    return grad;
  }
  function paint(fill, stroke, weight) {
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=weight;ctx.stroke();}
  }
  function rect(x,y,w,h,fill,r=0,stroke,width) {
    ctx.beginPath();
    const q = min(r, w*.5, h*.5);
    if(!q) ctx.rect(x,y,w,h);
    else {
      ctx.moveTo(x+q,y);
      ctx.arcTo(x+w,y,x+w,y+h,q);ctx.arcTo(x+w,y+h,x,y+h,q);
      ctx.arcTo(x,y+h,x,y,q);ctx.arcTo(x,y,x+w,y,q);
      ctx.closePath();
    }
    paint(fill,stroke,width);
  }
  function oval(x,y,rx,ry,fill,stroke,width) {
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,tau);paint(fill,stroke,width);
  }
  function dot(x,y,r,fill,stroke,width){oval(x,y,r,r,fill,stroke,width);}
  const paths = new Map();
  function path(d,fill,stroke,width) {
    if(!paths.has(d)) paths.set(d,new Path2D(d));
    const p=paths.get(d);
    if(fill){ctx.fillStyle=fill;ctx.fill(p);}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(p);}
  }
  function line(x,y,a,b,c,w) {
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);paint(null,c,w);
  }
  function heart(x,y,size,c='#fc78ac') {
    at(x,y,size,()=>path('M0 .41C-.98 -.23 -.26 -.65 0 -.31C.26 -.65 .98 -.23 0 .41Z',c));
  }
  function star(x,y,r,c,angle=0){
    ctx.beginPath();
    for(let i=0;i<10;i++){
      const a=angle+i*pi/5, rad=i%2?r*.56:r;
      ctx.lineTo(x+sin(a)*rad,y-cos(a)*rad);
    }
    ctx.closePath();paint(c,c,.18*r);
  }
  function pet(i,x,y,size,angle=0,squash=1) {
    const im=art[i];
    if(!im.naturalWidth) return;
    at(x,y,size,()=>{
      ctx.scale(1/Math.sqrt(squash),squash);
      ctx.drawImage(im,-.5,-.5,1,1);
    },angle);
  }
  function shadow(x,y,size) { oval(x,y,size*.38,size*.061,'#6d417727'); }
  function check(x,y,size) {
    at(x,y,size,()=>{
      dot(0,0,.48,'#43c694','#fff',.07);
      path('M-.21 0L-.052 .14L.22 -.14',null,'#fff',.098);
    });
  }
  function smile(x,y,r) {
    at(x,y,r,()=>{
      for (let i of [-1,1]) {
        oval(i*.18,0,.038,.06,'#694b6f');
        oval(i*.26,.073,.065,.036,'#ff97a8');
      }
      path('M-.065 .043Q0 .14 .065 .043',null,'#694b6f',.028);
    });
  }
  function cloud(x,y,size,c='#fff') {
    at(x,y,size,()=>path('M-.34 .11C-.57 .11 -.54 -.18 -.29 -.14C-.26 -.37 .07 -.41 .14 -.18C.27 -.28 .39 -.14 .38 -.07C.53 -.08 .54 .11 .4 .11Z',c));
  }
  function flower(x,y,r,c) {
    for(let i=0;i<5;i++)dot(x+sin(i*tau/5)*r*.62,y+cos(i*tau/5)*r*.62,r*.45,c);
    dot(x,y,r*.38,'#ffd35f');
  }
  function sky() {
    rect(0,-top,W,H+top,gradient(-top,H,'#80d8ff','#cef8ff','#fff4d9'));
    for(let i=0;i<6;i++) {
      const x=((i*.37+t*.006) % 1.4-.2)*W, y=H*(.1+(i%3)*.21);
      cloud(x,y,S*(.28+.07*(i%3)),i%2?'#ffffffa1':'#fffef5');
    }
  }
  function meadow(){
    sky();
    for (let i=0;i<4;i++){
      const y=H*(.55+.12*sin(i*8));
      oval(W*i/3,y,W*.38,H*.32,gradient(y-H*.33,y,'#9be2c0','#70cea6'));
    }
    oval(.46*W,H*1.25,W*1.28,H*.84,gradient(H*.4,H,'#c4ef93','#80e0aa'));
    rect(0,H*.67,W,H*.33,gradient(H*.4,H,'#c4ef93','#80e0aa'));
    for(let i=0;i<36;i++){
      const x=(i*.28213%1)*W, y=H*(.5+.45*(i*.7868%1));
      if(i%3===0)flower(x,y,S*(.011+.004*sin(i)),i%2?'#fff':'#fff2a6');
      else oval(x,y,.028*S,.006*S,'#64c39951');
    }
    for(let i=0;i<3;i++){
      const x=W*(.5+.426*sin(i*2+t*.61)), y=H*(.21+.138*sin(i+t*.9));
      at(x,y,S*.051,()=>{
        for(let sign of [-1,1]){
          const flap=sign*(.41+.17*sin(t*17));
          oval(flap*.56,-.156,abs(flap)*.6,.26,pale[i]);
          oval(flap*.47,.16,abs(flap)*.43,.16,colors[i]);
        }
        oval(0,0,.062,.27,'#9770ae');
      },.4*sin(i+t*2.3));
    }
  }
  const fx=[];
  function burst(x,y,n=10) {
    for(let i=0;i<n;i++)fx.push({x,y,dx:(Math.random()-.5)*S,dy:-(Math.random()*.75+.15)*S,
      c:pick(colors),death:t+.55+Math.random()*.25,heart:i%3===0});
  }
  function sparkles(dt) {
    for(let i=fx.length-1;i>=0;i--){
      const v=fx[i],remaining=v.death-t;
      if(remaining<=0){fx.splice(i,1);continue;}
      v.x+=v.dx*dt; v.y+=v.dy*dt; v.dy+=dt*S*1.45;
      const r=S*.021*min(1,remaining*4);
      if(v.heart) heart(v.x,v.y,r*2.6,v.c);
      else star(v.x,v.y,r,v.c,6*remaining);
    }
  }

  // Look behind the flowering bushes. Toys peek out if the search takes a while.
  function hide(){
    let score=0, target=rnd(6), last=0, found=false;
    const tried=new Set(), goal=count===1?3:4;
    const ask=()=>promptText('Find '+pets[score%count].name+' in the bushes!',score,goal);
    ask();
    function layoutBush(i){
      const cols=W/H<.92?2:3, rows=6/cols;
      return [W*((i%cols+.5)/cols),H*((Math.floor(i/cols)+.62)/rows),min(W/cols*.92,H/rows*1.15)];
    }
    function bush(i){
      const [x,y,s]=layoutBush(i), hit=tried.has(i), here=i===target;
      const age=t-last, lifted=found&&here;
      const peek=here&&!found?clamp((age-1.8)*.5)*(1+sin(t*4))/2:0;
      shadow(x,y+s*.23,s*1.1);
      if(here)pet(score%count,x,y-s*(lifted?.26+.07*sin(age*9):.02+.22*peek),s*.68,.1*sin(t*5));
      at(x,y,s,()=>{
        const plants=['#5fcf98','#48b6ad','#78c685','#62cfb8','#74d28a','#3ec6a5'];
        path('M-.35 .23C-.51 .23 -.525 -.062 -.32 -.065C-.34 -.215 -.15 -.32 -.048 -.244C.048 -.4 .3 -.29 .29 -.128C.51 -.175 .54 .233 .34 .23Z',gradient(-.32,.24,'#d1f999',plants[i],'#339c84'),'#329e8028',.014);
        for(let j=0;j<6;j++){
          const x=(j/5-.5)*.69, y=sin(j*5+i)*.061+.005;
          at(x,y,1,()=>oval(0,0,.041,.023,'#efffbe79'),cos(j)*.71);
        }
        for(let j=0;j<3;j++)flower((j-1)*.284,.049-.18*(j%2),.06,pale[(i+j)%4]);
        if(hit)check(0,0,.21);
      },(hit?.025:.015)*sin(t*3+i),hit?.45:lifted?.37:1);
      if(peek>.35) star(x+.22*s,y-.38*s,.068*s*peek,'#fff79d',t);
    }
    function reveal(i) {
      if(found||tried.has(i))return;
      const [x,y]=layoutBush(i);
      if(i===target){
        sound('magic');burst(x,y,14);
        found=true;last=t;
        promptText('Found you!',score+1,goal);
        if(score+1===goal)end('Peekaboo!');
      }else{tried.add(i);sound('pop',1.25);burst(x,y,3);}
    }
    return {
      draw(){
        meadow();
        if(found&&t-last>1&&!completed) {
          score++; tried.clear(); last=t; found=false;
          target=(target+1+rnd(5))%6; ask();
        }
        for(let i=0;i<6;i++)bush(i);
      },
      tap(x,y) {
        for(let i=0;i<6;i++){
          const [a,b,s]=layoutBush(i);
          if(abs(x-a)<s*.51&&abs(y-b)<s*.42){reveal(i);break;}
        }
      },
      key(k) { if(k>=1&&k<=6) reveal(+k-1); }
    };
  }

  function catchGame(){
    let x=.5,y=.29,vx=.29,vy=0,pad=.5,score=0,running=false,splat=-2,miss=false;
    const goal=6;
    promptText('Tap to start bouncing!',0,goal);
    function steer(a) {
      pad=clamp(a,.07,.93);
      if(!running){
        running=true; sound('tap');
        promptText('Slide the cloud to catch!',score,goal);
      }
    }
    return {
      draw(dt){
        sky();
        const size=S*.255, base=H*.813, r=.1*S/W, floor=(base-size*.33)/H;
        const width=min(.62*W,max(.26*W,.57*S));
        if(running&&!completed) {
          x+=vx*dt; vy+=dt*1.7; y+=dt*vy;
          if(x<r||x>1-r){vx*=-1;x=clamp(x,r,1-r);}
          if(!miss&&vy>0&&y>=floor) {
            if(abs(x-pad)*W<width*.49+size*.16){
              vy=-Math.sqrt(3.4*(floor-.15));y=floor;
              vx=(vx>0?1:-1)*(.32+.17*Math.random());
              burst(x*W,base,7);splat=t;
              sound('pop',1+score*.11);
              score++;
              promptText('Slide the cloud to catch!',score,goal);
              if(score===goal)end('Sky high!');
            } else miss=true;
          }
          if(y>1.2){
            x=clamp(pad,.2,.8);y=.21;vy=0;miss=false;vx=x<.5?.24:-.24;
          }
        }
        for(let i=0;i<4;i++){
          cloud(i*W/3,H,.68*S,'#ffffffe0');
          star((i+.5)*W/4,H*(.5+.16*sin(i*2+t)),.026*S,'#ffe584',i+.6*sin(t));
        }
        if(count===2){
          cloud(W*.129,H*.18,S*.23);
          pet((score+1)%2,W*.129,H*.115+.012*S*sin(t*5),S*.19);
        }
        if(vy>0&&!miss){
          for(let i=1;i<6;i++)dot(x*W,mix(y*H,base,i/6),S*.006,'#fff');
        }
        const squish=clamp(1-(t-splat)*5);
        pet(score%count,x*W,y*H+(running?0:.017*S*sin(t*4)),size,vx*.45*sin(t*6),1-.32*squish);
        at(pad*W,base+.06*width,width,()=>{
          rect(-.49,-.05,.98,.17,'#ab77cb',.14);
          for(let j=-2;j<=2;j++)dot(j*.16,-.032,.114-.013*abs(j),'#fff');
          rect(-.49,-.075,.98,.17,gradient(-.075,.12,'#ffffff','#ffe6f7','#ff95d2'),.14,'#fff',.01);
          for(let k of [-1,1])star(k*.365,.011,.039,'#ffba4b');
          smile(0,.002,.49);
        },0,1-.22*squish);
      },
      tap(x){steer(x/W);}, drag(x){steer(x/W);},
      key(k){if(k==='ArrowLeft')steer(pad-.095);if(k==='ArrowRight')steer(pad+.095);if(k===' ')steer(pad);}
    };
  }

  function treat(kind,x,y,size,angle=0){
    at(x,y,size,()=>{
      switch(kind){
      case 'berry':
        path('M0 .46C-.08 .46 -.55 -.03 -.36 -.28Q-.22 -.46 0 -.33Q.25 -.46 .37 -.25C.55 -.02 .08 .46 0 .46',gradient(-.4,.45,'#ff9b9a','#ff486b','#d22160'));
        for(let i=0;i<7;i++)oval(((i%3)-1)*.16+(i===6?.16:0),-.14+.172*Math.floor(i/3),.022,.038,'#ffe394');
        for(let i=-1;i<=1;i++)at(0,-.32,1,()=>oval(0,-.065,.074,.123,'#58ba68'),i*1.25);
        break;
      case 'cake':
        rect(-.39,-.13,.78,.53,'#f4b078',.06);
        for(let i of [-.18,.08])rect(-.4,i,.8,.126,'#fff2d6',.05);
        for(let i=-2;i<=2;i++)dot(i*.15,-.16,.105,'#fff5ed');
        dot(0,-.29,.148,'#fc4670');dot(-.052,-.35,.033,'#fff');
        break;
      case 'cookie':
        dot(0,0,.425,'#ca824d');dot(0,-.046,.422,'#fbc277');
        for(let i=0;i<6;i++) dot(.26*cos(i*2.4)*sin(i+.7),.31*sin(i*2.4),.064,'#965338');
        break;
      case 'juice':
        line(.06,-.2,.13,-.45,'#ee547f',.062);line(.13,-.45,.296,-.48,'#ee547f',.062);
        path('M-.33 -.26H.33L.23 .42H-.24Z',gradient(-.26,.42,'#ffdc69','#ff7d57'),'#fff',.036);
        rect(-.375,-.32,.75,.11,'#fff9dd',.06);heart(0,.09,.31,'#fff');
        break;
      case 'cone':
        path('M-.26 -.05H.26L0 .5Z','#f6ab51');
        dot(0,-.15,.316,gradient(-.5,.12,'#fff0e9','#fb86c3'));
        for(let i=-1;i<=1;i++)dot(.196*i,.024,.11,'#fb8fc3');
        dot(-.077,-.254,.062,'#fff');
        break;
      case 'melon':
        path('M-.46 -.2H.46A.46 .46 0 0 1 -.46 -.2','#ff617d','#57c989',.083);
        for(let i=-1;i<=1;i++)oval(i*.18,-.04+.054*cos(i*2),.032,.043,'#673d4d');
        break;
      default:
        dot(0,0,.297,null,'#ce8155',.3);
        dot(0,-.055,.297,null,'#ff82bf',.29);
        for(let i=0;i<9;i++)at(.3*cos(i*tau/9),-.055+.3*sin(i*tau/9),1,()=>rect(-.05,-.024,.1,.048,pale[i%4],.02),i*1.83);
      }
    },angle);
  }
  function snack(){
    const menu=['berry','cone','ring','melon',...['cake','cookie','juice'].filter(item=>owned.includes(item))];
    const wants=Array.from({length:count},()=>rnd(menu.length));
    const goal=6, ate=[-3,-3];
    let score=0, drag=-1, dx, dy, shake=-10;
    const ask=()=>promptText('Tap the matching snack!',score,goal);
    const petX=i=>W*.5+(i-(count-1)*.5)*min(W*.44,S*.763);
    const plateX=i=>W*(i+.5)/menu.length;
    function feed(k,x) {
      if(k<0||k>=menu.length)return;
      let i=wants.indexOf(k);
      if(count>1&&wants[1]===k&&x>W*.5)i=1;
      if(i===-1){
        sound('tap',.72); shake=t; promptText('Look in the bubbles!',score,goal);return;
      }
      ate[i]=t;score++;
      burst(petX(i),H*.43);
      sound('pop',1.28);ask();
      wants[i]=(k+1+rnd(menu.length-1))%menu.length;
      if(score===goal)end('Yummy!');
    }
    ask();
    return {
      draw(){
        rect(0,-top,W,H+top,gradient(-top,H,'#ffd6ad','#fff7da'));
        for(let i=0;i<W;i+=.15*S)rect(i,-top,.069*S,H+top,'#ffffff35');
        for(let i=-1;i<W/(S*.132)+1;i++){
          const x=S*.132*i;
          rect(x,-top,S*.133,top+.052*S,i%2?'#ff86ab':'#fff8ea',.06*S);
        }
        const size=min(S*.51,W/count*.85), askSize=min(S*.23,H*.151);
        const py=.659*H-size*.34, ay=py-.476*size-.52*askSize;
        for(let i=0;i<count;i++){
          const x=petX(i), bite=clamp(1-(t-ate[i])*2);
          pet(i,x,py+sin(t*4+i)*.011*S,size,.042*sin(3*t+i),1-.14*bite*sin(bite*9));
          const a=x+.025*S*clamp(1-(t-shake)*2)*sin(t*36);
          dot(a+.17*size,ay+.65*askSize,askSize*.102,'#fff');
          dot(a,ay+.03*askSize,askSize*.652,'#ff9db4');
          dot(a,ay,askSize*.638,'#fff');
          if(bite>.35||completed)heart(x,ay,askSize*.82);
          else treat(menu[wants[i]],a,ay,askSize*.83,.095*sin(t*3));
        }
        rect(0,H*.655,W,H*.345,gradient(H*.65,H,'#84cdc8','#b8f6d9'));
        const tile=.072*S;
        for(let x=0;x<W;x+=tile*2)rect(x,H*.655,tile,H*.345,'#ffffff3a');
        for(let y=H*.655;y<H;y+=tile*2)rect(0,y,W,tile,'#ffffff3a');
        rect(0,H*.655,W,H*.02,'#fffde8');
        const sz=min(W/menu.length*.93,S*.29);
        menu.forEach((kind,i)=>{
          const x=plateX(i), y=H*.828;
          shadow(x,y+sz*.24,sz);
          oval(x,y+.085*sz,sz*.49,sz*.31,'#ae9fcd');
          oval(x,y+.04*sz,sz*.49,sz*.31,'#fff');
          oval(x,y+.04*sz,sz*.40,sz*.239,'#ffe7ed');
          if(i!==drag)treat(kind,x,y-sz*.056,sz*.74);
        });
        if(drag>=0)treat(menu[drag],dx,dy,sz*.92);
      },
      tap(x,y){if(y>=H*.635){drag=clamp(Math.floor(x/W*menu.length),0,menu.length-1);dx=x;dy=y;}},
      drag(x,y){dx=x;dy=y;},
      release(x){feed(drag,x);drag=-1;},
      cancel(){drag=-1;},
      key(k){if(k>=1&&k<=menu.length)feed(+k-1,0);}
    };
  }

  function bubble(x,y,r){
    dot(x,y,r,gradient(y-r,y+r,'#ffdbfbc9','#f9f7ff73','#72def798','#f5ccfdc8'),'#fff',r*.065);
    oval(x-.34*r,y-.45*r,.23*r,.172*r,'#fff');
    dot(x-.58*r,y-.13*r,r*.071,'#fff');
    oval(x+.41*r,y+.53*r,.19*r,.09*r,'#ffffffc9');
  }
  function bath(){
    const soap=[0,0], foam=[], per=5, goal=count*per;
    let rinsing=false, px,py,holding=false, latest=-2;
    const size=()=>min(S*.57,W/count*.88);
    const middle=i=>W*.5+(i-(count-1)*.5)*min(W*.38,S*.581);
    const water=()=>H*.59, petY=()=>water()-.257*size();
    const ask=()=>promptText(rinsing?'Pop all the bubbles!':'Rub the sponge on each squishy!',rinsing?goal-foam.length:foam.length,goal);
    function bubbleSpot(b){
      const a=b.n*tau/per, s=size();
      return [middle(b.i)+sin(a)*s*.261,petY()-s*(.07+cos(a)*.231)+.012*S*sin(t*3+b.n),s*.128];
    }
    function rub(x,y,tap){
      if(rinsing) {
        if(!tap)return;
        for(let j=foam.length-1;j>=0;j--){
          const [a,b,r]=bubbleSpot(foam[j]);
          if(dist(x,y,a,b)<=max(24,r*1.2)){
            foam.splice(j,1);burst(a,b,5);sound('pop',1+(goal-foam.length)*.08);ask();
            if(!foam.length)end('Squeaky clean!');
            break;
          }
        }
        return;
      }
      px=x;py=y;holding=true;
      if(!tap&&t-latest<.133)return;
      const i=count===2&&x>W*.5?1:0;
      if(dist(x,y,middle(i),petY())>.48*size()+S*.095||soap[i]>=per)return;
      latest=t;
      foam.push({i,n:soap[i]++});sound('splash',1+.12*soap[i]);
      if(foam.length===goal)rinsing=true;
      ask();
    }
    ask();
    return {
      draw(){
        const tile=.21*S;
        rect(0,-top,W,H+top,gradient(0,H,'#8ae1f6','#cbf9ec'));
        for(let x=0;x<W;x+=tile)for(let y=H*.84;y>-top-tile;y-=tile)
          rect(x+1,y+1,tile-2,tile-2,'#fff3',.016*S,'#ffffff80',2);
        for(let i=0;!rinsing&&i<7;i++) {
          const x=W*((i+.55)/7)+.021*S*sin(t*2+i);
          const y=H*(.42-((i*.163+.05*t)%.56));
          bubble(x,y,S*(.03+.014*sin(i*2)));
        }
        rect(0,H*.84,W,H*.16,'#e6d0f5');
        const w=min(S*1.35,W*.93),x=(W-w)*.5;
        shadow(W*.5,H*.93,w);
        for(let k of [-1,1])dot(W*.5+k*w*.328,H*.881,S*.059,'#bea0c6');
        rect(x,H*.466,w,H*.446,gradient(H*.54,H*.91,'#f2ddf6','#fffaff','#dcc5f1'),.212*S);
        rect(x,water()-.13*S,w,S*.213,'#FFF',.12*S);
        rect(x+.022*S,water()-.105*S,w-.044*S,S*.14,'#73cedb',.1*S);
        for(let i=0;i<count;i++)pet(i,middle(i),petY()+S*.011*sin(4*t+i),size(),.046*sin(t*5+i));
        rect(x,H*.59,w,H*.08,gradient(H*.59,H*.68,'#ffffff','#e5daff'),S*.04);
        for(let i=0;i<18;i++){
          const u=(i+.5)/18;
          dot(x+u*w,H*.59+S*.011*sin(i*32+t*2),S*(.03+.017*cos(i*13)),'#fff');
        }
        // A little rubber duck goes sailing beside the bath.
        at(x+w*.86,H*.779,S*.146,()=>{
          oval(0,.04,.43,.281,'#ffbc36');dot(-.164,-.145,.242,'#ffda4b');
          oval(.075,.087,.21,.134,'#ffe670');oval(-.35,-.11,.176,.063,'#ff8d36');
          dot(-.2,-.177,.036,'#65426b');
        },.16*sin(t*4));
        for(const b of foam)bubble(...bubbleSpot(b));
        if(!rinsing){
          const a=holding?px:W*.48,b=holding?py:H*.78;
          at(a,b,S*.222,()=>{
            rect(-.5,-.279,1,.558,'#f8ad53',.14);
            rect(-.5,-.368,1,.558,gradient(-.4,.3,'#fff7ad','#ffcd5e'),.14,'#fff9cd',.018);
            for(let i=0;i<5;i++)dot(.398*sin(i*1.61),-.089+.182*cos(i*7.1),.036,'#f5bb5a');
            smile(0,-.061,.86);
            dot(.31,-.34,.108,'#fff');dot(.15,-.33,.084,'#fff');
          },-.16+.056*sin(t*6));
        }
      },
      tap(x,y){rub(x,y,true);},drag(x,y){rub(x,y,false);},
      release(){holding=false;},cancel(){holding=false;},
      key(k) {
        if(k!==' '&&k!=='Enter')return;
        if(rinsing)rub(...bubbleSpot(foam[0]).slice(0,2),true);
        else rub(middle(soap[0]<per?0:1),petY(),true);
        holding=false;
      }
    };
  }

  // Each ride has a different motion and a different way to play.
  function park(){
    const rides=['slide','swing','bounce',...['kite','ball'].filter(k=>owned.includes(k))];
    const prompts={slide:'Tap the slide to zoom down!',swing:'Tap to swing higher!',bounce:'Tap to jump on the trampoline!',kite:'Move the kite through the stars!',ball:'Tap the bouncing ball!'};
    let round=0,pushes=0,last=-3,delay=0,dx=.32,dy=.36;
    const goal={slide:1,swing:5,bounce:4,kite:4,ball:4};
    const aim=[[.73,.25],[.25,.4],[.62,.52],[.29,.18]];
    const ask=()=>promptText(prompts[rides[round]],pushes,goal[rides[round]]);
    ask();
    function ballSpot(){return [W*(.5+.29*sin(t*2.14)),H*(.716-.49*abs(cos(t*2.9)))];}
    function action(x,y,drag=false){
      if(delay)return;
      const ride=rides[round], age=t-last;
      if(ride==='kite') {
        dx=clamp(x/W,.07,.93);dy=clamp(y/H,.073,.87);
        const [a,b]=aim[pushes];
        if(dist(x,y,a*W,b*H)>max(30,.132*S))return;
      }else if(drag)return;
      if(ride==='ball'&&dist(x,y,...ballSpot())>max(.141*S,38))return;
      if(ride==='bounce'&&age<.41)return;
      if(ride==='swing'&&age<.19)return;
      last=t;pushes++;
      sound(ride==='slide'?'magic':'pop',.82+pushes*.13);
      if(ride==='kite'||ride==='ball')burst(x,y,7);
      ask();
      if(pushes===goal[ride]) {
        delay=t+(ride==='slide'?1.46:ride==='swing'?1.2:.82);
        label.textContent=pick(['Wheee!','Again!','So much fun!']);
      }
    }
    function rail(s,c,w){path(s,null,c,w);}
    return {
      draw() {
        meadow();
        const ride=rides[round], age=t-last;
        const width=min(W*.85,H*1.38), left=(W-width)*.5;
        if(ride==='slide'){
          at(left,H*.303,width,()=>{
            for(let i=0;i<5;i++)line(.13,.493-i*.084,.2,.493-i*.084,'#fff9f0',.029);
            for(let x of [.13,.2])line(x,0,x,.526,'#838acb',.031);
            const d='M.062 0H.262C.47 0 .5 .471 .812 .471H.931';
            rail(d,'#bb6b93',.106);rail(d,'#ff8e9d',.091);rail(d,'#ffe391',.043);
          },0,H/width);
          for(let i=0;i<count;i++){
            const k=clamp((age-i*.407)/1.04)*(pushes?1:0);
            const s=min(.284*S,width*.238);
            const a=left+width*mix(.275-.201*i,.931-.204*i,k);
            const b=H*(.306+.469*ease(clamp((a-left-width*.262)/(.55*width))));
            pet(i,a,b-s*.35,s,-.28*sin(k*pi));
          }
        }else if(ride==='swing') {
          const length=H*.48+S*.109, x=W*.5, y=H*.108;
          const seat=min(W*.51,S*.75);
          const amplitude=Math.asin(clamp((width-seat)*.54/length,0,.79));
          const k=sin(t*4.19)*amplitude*(.18+pushes*.164);
          for(let i of [-1,1]){
            line(x+width*.398*i,y,x+width*.498*i,H*.848,'#9572c5',S*.05);
            line(x+width*.398*i,y,x+width*.318*i,H*.754,'#ba9be8',S*.039);
            star(x+width*.389*i,y,.065*S,'#fff085',i*.36);
          }
          line(x-width*.409,y,x+width*.409,y,'#ff96a8',S*.052);
          const sx=x+sin(k)*length, sy=y+cos(k)*length;
          for(let i of [-1,1]){
            line(x+i*seat*.433,y,sx+i*seat*.433,sy,'#fff9d2',S*.021);
            dot(x+i*seat*.433,y,S*.024,'#fff1b3');
          }
          rect(sx-seat*.5,sy-S*.03,seat,.069*S,'#e69850',S*.044);
          rect(sx-seat*.5,sy-S*.04,seat,.048*S,'#ffd65a',S*.044);
          const size=min(.35*S,seat*.48);
          for(let i=0;i<count;i++)pet(i,sx+(i-(count-1)*.5)*seat*.39,sy-size*.389,size,-k*.22);
        }else if(ride==='bounce'){
          const jump=pushes?sin(pi*clamp(age/.68)):0;
          const w=width*.75;
          for(let k of [-1,1])line(W*.5+k*.35*w,H*.718,W*.5+k*.35*w,H*.867,'#9f6db5',S*.04);
          oval(W*.5,H*.75,w*.5,S*.124,'#a660b9');
          oval(W*.5,H*.729,w*.5,S*.113,'#f58cba');
          oval(W*.5,H*.718,w*.432,S*.083,'#8a79c9');
          for(let i=0;i<count;i++)pet(i,W*.5+(i-(count-1)*.5)*w*.424,H*.72-.119*S-jump*H*.42,.345*S,jump*(i?-.51:.51),1-.15*clamp(1-age*6));
        }else{
          const playerX=i=>W*.5+(i-(count-1)*.5)*S*.277;
          if(ride==='kite')line(playerX(0),H*.71,W*dx,H*dy,'#a58099',S*.006);
          for(let i=0;i<count;i++){
            shadow(playerX(i),H*.834,S*.287);
            pet(i,playerX(i),H*.725,S*.29,.1*sin(4*t+i));
          }
          if(ride==='kite'){
            if(!delay)star(W*aim[pushes][0],H*aim[pushes][1],S*(.079+.008*sin(t*5)),'#ffcd38',t);
            at(W*dx,H*dy,S*.21,()=>{
              path('M-.451 -.04L0 -.466L.451 -.04L0 .57Z','#ffac71','#fff',.035);
              path('M0 -.466L.451 -.04H-.451L0 .57Z','#f479a8');
              smile(0,-.04,.87);
            },sin(4*t)*.23);
          }else{
            const [x,y]=ballSpot();
            shadow(x,H*.82,S*.252);
            at(x,y,S*.248,()=>{
              dot(0,0,.47,'#fff4df','#ffadc4',.04);
              path('M-.46 .08Q.21 .22 0 -.46A.46 .46 0 0 1 .46 0Q-.1 -.26 0 .46A.46 .46 0 0 1 -.46 .08','#ff659e');
              dot(-.15,-.24,.074,'#fff');
            },t*2);
          }
        }
        if(delay&&t>delay&&!completed){
          if(round===rides.length-1){end('Playground pals!');return;}
          round++;last=-3;pushes=0;delay=0;ask();
        }
      },
      tap(x,y){action(x,y);},drag(x,y){action(x,y,true);},
      key(k) {
        if(k!==' '&&k!=='Enter')return;
        if(rides[round]==='kite'&&!delay)action(aim[pushes][0]*W,aim[pushes][1]*H);
        else action(...ballSpot());
      }
    };
  }

  function dance(){
    const pitches=[1,1.25,1.5,2], steps=[rnd(4),rnd(4)];
    let round=0,pos=0,last=-3,lit=0,watch=0,next=.55,encore=false,error=-3;
    promptText('Watch the moves!',0,3);
    function note(i){
      sound('note',pitches[i]);lit=i;last=t;
    }
    function play(i) {
      if(watch!==null||encore)return;
      note(i);
      if(i!==steps[pos]){
        error=t;promptText('Try the glowing one!',round,3);return;
      }
      error=-3;
      if(++pos<steps.length){label.textContent='Keep dancing!';return;}
      round++;
      burst(W*.5,H*.47);
      promptText('Great moves!',round,3);
      encore=true;next=t+.73;
      if(round===3)end('Dance stars!');
    }
    function shape(i,x,y,s) {
      if(i===0)heart(x,y,s,colors[i]);
      if(i===1)star(x,y,.47*s,colors[i]);
      if(i===2)flower(x,y,s*.47,colors[i]);
      if(i===3)at(x,y,s,()=>{
        oval(-.149,.24,.239,.182,colors[i]);
        line(.043,.22,.043,-.376,colors[i],.086);
        path('M.022 -.425Q.139 -.445 .33 -.382L.345 -.1Q.21 -.165 .022 -.116Z',colors[i]);
      });
    }
    return {
      draw(){
        if(t>next&&!completed){
          if(encore){
            steps.push(rnd(4));pos=0;watch=0;encore=false;
            promptText('Watch the moves!',round,3);
          }
          if(watch!==null){
            if(watch===steps.length){
              watch=null;promptText('Your turn! Copy the moves.',round,3);
            }else{
              note(steps[watch++]);next=t+.64;
            }
          }
        }
        rect(0,-top,W,H+top,gradient(-top,H,'#56468f','#ae64ce','#fa9bd1'));
        const intensity=clamp(1-(t-last)*2.52), glow=sin(pi*intensity);
        for(let i=0;i<6;i++){
          at((i+.5)*W/6,-top,H,()=>path('M0 0L-.23 1H.23Z',gradient(0,1,'#fff9','#fff0')),.38*sin(t*1.46+i));
        }
        for(let i=0;i<24;i++)star(W*(i*.732%1),H*(i*.618%1)*.67,S*(.009+.007*sin(i+t*4)),'#fff69e',t);
        rect(0,H*.581,W,H*.419,gradient(.58*H,H,'#6848a8','#b579de'));
        for(let i=0;i<8;i++)for(let j=0;j<4;j++){
          const n=(j+i)%4;
          rect(W*i/8+.5,.581*H+j*.107*H,W/8-1,H*.107-1,n===lit&&intensity>.1?colors[n]+'99':'#ffffff19',S*.008);
        }
        const size=min(W/count*.78,.432*S);
        for(let i=0;i<count;i++){
          const sign=lit%2===0?-1:1;
          const x=count===1?W*.5:W*(i?.688:.312);
          shadow(x,H*.61,size);
          pet(i,x+.038*glow*S*sign,H*.61-size*.31-glow*S*.092,size,glow*sign*.42+.12*sin(t*5+i),1+.125*sin(6*t+i));
        }
        const s=min(S*.137,W*.193), showing=watch===null?steps.length:watch;
        steps.forEach((step,i)=>{
          const x=W*.5+(i-(steps.length-1)/2)*s*1.19,y=H*.108;
          dot(x,y,s*.5,i<showing?'#fff':'#fff3',i===pos&&watch===null?'#fff06f':'#fff8',s*.052);
          if(i<pos)check(x,y,s*.8);else if(i<showing)shape(step,x,y,s*.717);
        });
        for(let i=0;i<4;i++){
          const x=(i+.5)*W/4,r=min(W*.105,S*.128);
          const jump=(i===lit?glow:0);
          const y=H*.824-r*jump*.206;
          if(watch===null&&i===steps[pos]&&(t-last>2||t-error<1.6))dot(x,y,r*(1.13+.07*sin(9*t)),'#fff298');
          dot(x,y+r*.115,r,colors[i]);
          dot(x,y,r,jump>.4?'#fff':pale[i],'#fff',.067*r);
          shape(i,x,y,r*(1.21+.243*jump));
        }
      },
      tap(x,y){if(y>H*.619)play(clamp(Math.floor(x*4/W),0,3));},
      key(k){if(k>=1&&k<=4)play(+k-1);}
    };
  }

  function sleep(){
    const stars=[[.14,.26],[.28,.11],[.42,.228],[.57,.133],[.708,.256]];
    let fold=0,part=0,switchOff=0,seen=new Set(),held=false;
    promptText('Pull the blanket up!',0,7);
    const bed=()=>min(S*1.118,W*.672);
    const lampX=()=>W*.5+bed()*.51;
    function moon(){
      at(W*.853,H*.165,S*.203,()=>{
        dot(0,0,.614,'#fff3');
        path('M.348 .27A.47 .47 0 1 1 -.1 -.43A.397 .397 0 0 0 .348 .27','#fff3b2');
        path('M-.34 0Q-.28 .091 -.215 0',null,'#967693',.034);
        oval(-.329,.116,.084,.032,'#ffb192');
      },.11*sin(2*t));
    }
    function blanket(y){
      fold=clamp((.803-y/H)/.165);
      if(fold>=.9) {
        fold=1;part=1;
        sound('pop');
        promptText('Tap the bedside lamp!',1,7);
      }
    }
    function action(x,y,drag=false){
      if(part===0){
        if(!held&&!drag&&y>H*.53){held=true;fold=.17;sound('tap');}
        if(held&&drag)blanket(y);
      }else if(part===1&&!drag&&dist(x,y,lampX(),H*.566)<max(S*.177,42)){
        part=2;switchOff=t;
        if(window.Toy) pets.forEach((p,i)=>{
          if(!p.faceInk)art[i].src=Toy.thumb({...p,eyes:'sleepy'});
        });
        sound('magic');promptText('Light up five little stars!',2,7);
      }else if(part===2){
        for(let i=0;i<stars.length;i++){
          const [a,b]=stars[i];
          if(!seen.has(i)&&dist(a*W,b*H,x,y)<max(S*.096,27)){
            seen.add(i);sound('note',[1,1.26,1.5,1.26,2][seen.size-1]);burst(a*W,b*H,5);
            promptText('Light up five little stars!',2+seen.size,7);
            if(seen.size===5)end('Sweet dreams!');
            break;
          }
        }
      }
    }
    return {
      draw(){
        rect(0,-top,W,H+top,gradient(-top,H,'#3e498b','#a884d3','#efafd2'));
        for(let i=0;i<48;i++)dot((i*.7336%1)*W,(i*.7136%1)*H*.75,S*(.0035+.002*sin(i+3*t)),'#fffbdd');
        cloud(W*.14,H*.49,S*.47,'#fff7fa88');cloud(W*.736,H*.413,S*.59,'#fff7fa88');
        rect(0,H*.735,W,H*.265,gradient(.73*H,H,'#af8dd0','#7e70b0'));
        const size=bed(),x=W*.5-size*.14, y=H*(.801-.155*fold);
        rect(x-size*.5,H*.392,size,H*.54,gradient(H*.39,H*.93,'#ffb6c6','#c16fa3'),.091*S);
        rect(x-size*.5,H*.82,size,H*.134,'#9868a8',.041*S);
        rect(x-size*.445,H*.425,size*.89,H*.46,'#ffebec',.08*S);
        for(let i=0;i<count;i++){
          const center=x+(i-(count-1)*.5)*size*.421;
          const w=size*(count===1?.58:.425);
          rect(center-w*.5,H*.608-.14*S,w,.278*S,'#dfd5f5',.091*S);
          rect(center-w*.5,H*.60-.14*S,w,.241*S,'#fff',.084*S);
          pet(i,center,H*.601,min(w*.988,S*.405),.087*sin(t*2+i),1+.028*cos(t*4+i));
        }
        rect(x-size*.5,y,size,H*.928-y,gradient(y,H*.93,'#7fbaff','#8b78d9'),.056*S);
        for(let i=0;i<7;i++)star(x+size*.121*(i-3),mix(y,H*.929,i%2?.78:.57),S*.021,'#fff0bc',i);
        rect(x-size*.496,y-.023*S,size*.992,.083*S,'#c5e5ff',S*.04);
        if(!part){
          at(x,y-.036*S+.01*S*sin(5*t),S*.112,()=>{
            dot(0,0,.48,'#fff');path('M-.211 .086L0 -.144L.211 .086',null,'#f972a6',.099);
          });
        }
        at(lampX(),H*.568,min(.24*S,W*.192),()=>{
          rect(-.45,.375,.9,.688,'#ac70a9',.064);
          rect(-.49,.363,.98,.19,'#dda3cb',.092);
          dot(0,.787,.067,'#ffde98');
          if(part<2)dot(0,-.098,.737+.028*sin(t*6),'#ffdf8663');
          rect(-.061,0,.122,.35,'#ffd181',.056);oval(0,.314,.31,.069,'#ffd787');
          path('M-.403 .073L-.245 -.406H.245L.403 .073Z',part===2?'#c597be':'#ffea8b');
          if(part!==2)smile(0,-.122,.744);
        });
        if(part===2){
          ctx.save();ctx.globalAlpha=clamp((t-switchOff)*1.42);
          rect(0,-top,W,H+top,'#2c1e6756');
          ctx.restore();
          stars.forEach(([a,b],i)=>{
            if(seen.has(i))dot(a*W,b*H,S*.087,'#ffdc805f');
            star(a*W,b*H,S*(.054+.006*sin(5*t+i)),seen.has(i)?'#ffde68':'#fff4d7',.1*sin(4*t+i));
            if(seen.has(i))smile(a*W,b*H,S*.081);
          });
        }
        moon();
      },
      tap(x,y){action(x,y);},drag(x,y){action(x,y,true);},
      release(){if(held&&part===0)blanket(H*.63);held=false;},
      cancel(){held=false;},
      key(k){
        if(k!==' '&&k!=='Enter')return;
        if(part===0)blanket(H*.633);
        else if(part===1)action(lampX(),H*.57);
        else {const [a,b]=stars.find((_,i)=>!seen.has(i));action(a*W,b*H);}
      }
    };
  }

  const game=({hide,catch:catchGame,snack,bath,park,dance,sleep})[mode]();
  function loop(stamp){
    if(closed)return;
    if(W<=1||H<=1){frame=requestAnimationFrame(loop);return;}
    const dt=prev===undefined?0:clamp((stamp-prev)*.001,0,.05);
    prev=stamp;t+=dt;
    ctx.lineJoin=ctx.lineCap='round';
    game.draw(dt);
    sparkles(dt);
    if(completed&&t>=completed.time){api.win(completed.message);return;}
    frame=requestAnimationFrame(loop);
  }
  function input(e,method){
    if(completed||pointer!==e.pointerId)return;
    const box=board.getBoundingClientRect();
    game[method]?.((e.clientX-box.left)*W/box.width,(e.clientY-box.top)*(H+top)/box.height-top);
  }
  board.onpointerdown=e=>{
    if(pointer!=null||completed||e.button!==0)return;
    e.preventDefault();pointer=e.pointerId;
    board.setPointerCapture(pointer);
    board.focus({preventScroll:true});
    input(e,'tap');
  };
  board.onpointermove=e=>input(e,'drag');
  board.onpointerup=e=>{input(e,'release');if(pointer===e.pointerId)pointer=null;};
  board.onlostpointercapture=board.onpointercancel=e=>{
    if(e.pointerId===pointer){pointer=null;game.cancel?.();}
  };
  board.onkeydown=e=>{
    if(completed||e.ctrlKey||e.altKey||e.metaKey)return;
    if(['ArrowLeft','ArrowRight','Enter',' '].includes(e.key)||/^[1-7]$/.test(e.key)){
      e.preventDefault();
      if(!e.repeat||mode==='catch')game.key(e.key);
    }
  };
  const observer=new ResizeObserver(layout);
  observer.observe(area);
  observer.observe(hud);
  frame=requestAnimationFrame(loop);
  return function stop(){
    closed=true;
    observer.disconnect();
    cancelAnimationFrame(frame);
    area.remove();
  };
};
