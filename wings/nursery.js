/* The nursery shares its saved family and flying companion with the main game. */
window.Nursery=(()=>{
  'use strict';
  const foods={winter:'Snow pears',fire:'Ember figs',wind:'Cloud berries',nature:'Honey plums'};
  const names={winter:['Rime','Lumi','Flurry'],fire:['Spark','Ruby','Flicker'],wind:['Wisp','Breeze','Gale'],nature:['Sprig','Willow','Clover']};
  const safe=s=>String(s).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
  const btn=(key,label,cls='',attrs='')=>'<button type="button" data-n="'+key+'" class="'+cls+'" '+attrs+'>'+label+'</button>';
  const meter=(n,total)=>'<div class="n-meter"><span style="width:'+Math.min(100,n/total*100)+'%"></span></div>';
  const check=done=>done?' <span class="n-done">✓</span>':'';
  const skin=`<style>
  .panel:has(#nursery) header{overflow-wrap:anywhere}
  #nursery{--tint:#b4edff}
  #nursery .n-grid{display:grid;grid-template-columns:1fr 1.14fr;gap:20px;align-items:center}
  #nursery .n-pic{border:1px solid var(--line);background:radial-gradient(ellipse at 50% 50%,#33465d,transparent 70%),linear-gradient(120deg,#091828,#0e2831);position:relative;isolation:isolate;overflow:hidden;border-radius:10px;text-align:center;display:flex;flex-direction:column;justify-content:center;align-items:center;min-height:185px}
  #nursery .n-pic:before{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(ellipse at 50% 55%,var(--tint),transparent 70%);opacity:.23}
  #nursery .n-pic canvas{width:100%;height:clamp(160px,31vh,266px);display:block}
  #nursery .n-pic .sub{margin:8px 10px 15px;color:#e4ebde;text-wrap:balance}
  #nursery .n-tag{font-size:10px;letter-spacing:.2em;color:var(--gold);text-transform:uppercase;font-weight:600;margin:15px 0 0}
  #nursery .n-meter{height:6px;background:#071521;border-radius:12px;margin:8px 0 14px;overflow:hidden}
  #nursery .n-meter span{display:block;height:100%;background:linear-gradient(90deg,#298b90,#bbfff1);border-radius:12px}
  #nursery .n-done{color:var(--jade);font-size:13px}
  #nursery .n-choices{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  #nursery .n-choices button{padding:8px 5px;font-size:14px;gap:7px}
  #nursery .n-choices button.on svg{color:var(--jade)}
  #nursery .n-message{min-height:2.8em;font:17px/1.4 var(--serif);color:#ffedcb;margin:0 0 12px;text-wrap:balance;overflow-wrap:anywhere}
  #nursery .n-skills{margin:10px 0;display:flex;flex-wrap:wrap;gap:6px 14px;font-size:13px;color:var(--mist)}
  #nursery .n-egg{padding:15px 0}
  #nursery .n-egg .egg{position:relative;z-index:1;animation:n-rock 4s ease-in-out infinite;transform-origin:50% 85%}
  #nursery .n-egg .egg.ready{animation-duration:1.12s}
  #nursery .n-egg .egg:after{content:"";position:absolute;inset:0;border-radius:inherit;background:radial-gradient(ellipse at 50% 88%,var(--tint),transparent 59%);opacity:.58}
  #nursery .n-egg .egg svg{width:47%;height:auto;position:absolute;left:27%;top:45%;color:#ffeba5;filter:drop-shadow(0 0 6px #ffe805)}
  #nursery .n-egg:after{content:"";width:160px;height:42px;border-radius:50%;border:2px solid #deac65;position:absolute;bottom:31px;background:radial-gradient(ellipse,#ffcb646b,#6f4619);box-shadow:0 4px #755527,0 8px #b89252,0 12px #492f1a,0 18px 18px #03121e}
  #nursery .n-stars{position:absolute;inset:0;pointer-events:none;z-index:-1}
  #nursery .n-stars i{position:absolute;width:3px;height:3px;background:#fff9d3;border-radius:50%;box-shadow:0 0 8px #ffed77;animation:n-drift 5s ease-in-out infinite alternate}
  #nursery .n-game{position:relative;height:clamp(168px,35vh,270px);overflow:hidden;isolation:isolate;border:1px solid var(--line);border-radius:10px;background:linear-gradient(155deg,#17384e,#1f5262 66%,#8a7265);margin:14px 0;touch-action:manipulation}
  #nursery .n-game:before{content:"";position:absolute;inset:0;background:linear-gradient(140deg,#0f1a2bcc,#070a1b66);clip-path:polygon(0 72%,18% 43%,31% 66%,50% 35%,80% 79%,100% 39%,100% 100%,0 100%);z-index:-1}
  #nursery .n-fly{position:absolute;left:0;top:0;width:55px;height:55px;min-height:0;background:transparent;color:#ffeb95;border:none;filter:drop-shadow(0 0 9px #ffcc30);padding:6px;transition:none}
  #nursery .n-fly svg{width:32px;height:32px;color:#fff6c4;fill:#ffda69a3}
  #nursery .n-gate{position:absolute;top:0;bottom:0;left:33%;width:34%;background:linear-gradient(90deg,#a8ffff33,#f2ffb430,#a8ffff33);border-inline:2px solid #fff8bc;color:#fff6c0;text-align:center;letter-spacing:.1em;text-transform:uppercase;font-size:11px;padding:12px 0}
  #nursery .n-runner{position:absolute;top:50%;color:#fff9d6;transform:translate(-50%,-50%);filter:drop-shadow(0 0 11px #ffed82)}
  #nursery .n-runner svg{width:42px;height:42px}
  #nursery .n-runes{display:flex;gap:10px;justify-content:center;padding:28px 0;flex-wrap:wrap}
  #nursery .n-runes span{width:clamp(37px,10vw,53px);height:clamp(37px,10vw,53px);display:grid;place-items:center;background:#071926;border:1px solid #dfbd764a;border-radius:50%;color:var(--gold)}
  #nursery .n-runes span.on{color:var(--jade);border-color:var(--jade);box-shadow:inset 0 0 20px #6fffe044}
  #nursery .n-runes svg{width:28px;height:28px}
  #nursery .n-foot{display:flex;align-items:center;flex-wrap:wrap;gap:9px;margin-top:16px}
  #nursery .n-foot button{flex:1;min-width:115px;font-size:14px}
  #nursery .n-row{display:flex;align-items:center;gap:12px}
  #nursery .n-row svg{flex-shrink:0;width:27px;height:27px;color:var(--tint)}
  #nursery .n-row span{min-width:0;text-align:left;overflow-wrap:anywhere}
  #nursery input{margin:4px 0 0}
  @keyframes n-rock{0%,100%{transform:rotate(0)}26%{transform:rotate(-4deg)}65%{transform:rotate(4deg)}}
  @keyframes n-drift{from{transform:translateY(12px);opacity:.2}to{transform:translateY(-17px);opacity:1}}
  @media(max-width:635px){
    #nursery .n-grid{grid-template-columns:1fr;gap:12px}
    #nursery .n-pic{min-height:0}
    #nursery .n-pic canvas{height:163px}
    #nursery .n-message{min-height:0}
    #nursery .n-foot button{min-width:102px;padding:8px 6px;font-size:13px}
  }
  @media(prefers-reduced-motion:reduce){#nursery .n-egg .egg,#nursery .n-stars i{animation:none}}
  </style>`;
  const stars='<div class="n-stars">'+Array.from({length:36},(_,i)=>'<i style="left:'+(i*83%101)+'%;top:'+(i*i*71%101)+'%;animation-delay:-'+(i%6)+'s"></i>').join('')+'</div>';
  const titleOf=e=>e.rare?'Rare '+cap(e.zone)+' egg':cap(e.zone)+' egg';
  // Reuse one small WebGL surface for every portrait, even after closing this panel.
  let renderer, portraitEnd=()=>{};
  function portrait(canvas,kid,pose){
    portraitEnd();
    const T=window.THREE;
    if(!T||!window.Dragon)return;
    if(!renderer){
      renderer=new T.WebGLRenderer({alpha:true,antialias:true});
      renderer.outputEncoding=T.sRGBEncoding;
      renderer.setPixelRatio(Math.min(2,devicePixelRatio));
    }
    canvas.appendChild(renderer.domElement);
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.1,70);
    const d=Dragon.make(kid,true);scene.add(d);
    const key=new T.DirectionalLight(0xffefd6,1.82);key.position.set(-7,11,7);
    const rim=new T.DirectionalLight(0x7ee6ff,1.44);rim.position.set(2,5,-8);
    scene.add(key,rim,new T.HemisphereLight(0xffeeff,0xd7a4fd,.8));
    const baby=kid.age==='hatchling',scale=baby?.75:kid.age==='young'?.88:1;
    const start=performance.now();
    let frame,ended=false;
    const stop=()=>{if(!ended){ended=true;cancelAnimationFrame(frame);d.userData.dispose();renderer.domElement.remove()}};
    portraitEnd=stop;
    function draw(now){
      if(!canvas.isConnected){stop();return}
      const w=canvas.clientWidth,h=renderer.domElement.clientHeight;
      if(w&&h){
        if(camera.aspect!==w/h||!frame){
          renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
          camera.position.set(0,3.4,Math.max(10,13.2/camera.aspect));
          camera.lookAt(0,.34,0);
        }
        let t=(now-start)/1000, jump=Math.max(0,1-t*1.3);
        d.rotation.y=-2.3+.13*Math.sin(t*.8);
        d.position.y=kid.asleep?-.68:pose==='cheer'?Math.sin(jump*Math.PI)*.9:0;
        d.scale.set(scale,scale*(kid.asleep?.68:1),scale);
        d.userData.animate(kid.asleep?t*.26:t,pose==='fly'?.74:0,0,pose==='magic'?jump:0);
        renderer.render(scene,camera);
      }
      frame=requestAnimationFrame(draw);
    }
    draw(start);
  }
  function open({s,panel,save,toast,sound,close,edit,updateAlly,family},index){
    const ui=document.querySelector('#ui');
    let root;
    function show(kicker,title,html,back,handler,wide=false){
       portraitEnd();
       panel(kicker,title,'<section id="nursery">'+skin+html+'</section>',wide,back);
       root=ui.querySelector('#nursery');
       root.onclick=e=>{
         const key=e.target.closest('[data-n]')?.dataset.n;
         if(key)handler(key);
       };
    }
    function list(){
      const eggs=s.eggs.map((e,i)=>btn('egg'+i,icon(e.zone)+'<span><span class="big">'+titleOf(e)+'</span><span class="note">'+(e.readyAt?(Date.now()>=e.readyAt?'Ready to hatch':'Resting in the nest'):Math.min(3,e.care||0)+' of 3 comforts')+'</span></span>','n-row','style="--tint:'+realms[e.zone].shade+'"')).join('');
      const kids=s.kids.map((k,i)=>btn('kid'+i,icon(k.type)+'<span><span class="big">'+safe(k.name)+'</span><span class="note">'+cap(k.type)+' · '+cap(k.age)+(s.escort==='kid'+i?' · Flying with you':k.asleep?' · Asleep':'')+'</span></span>','n-row','style="--tint:'+realms[k.type].shade+'"')).join('');
      show('Family','Nursery',
       (eggs?'<small>Eggs in your nest</small><div class="list">'+eggs+'</div>':'<p>Look for a glowing nest in each kingdom to bring an egg home.</p>')+
       (kids?'<small>Your dragons</small><div class="list">'+kids+'</div>':'')+
       '<div class="n-foot">'+btn('family',icon('left')+'Family')+btn('fly',icon('compass')+'Go flying','gold')+'</div>',family,
       a=>{if(a==='family')family();else if(a==='fly')close();else if(a.startsWith('egg'))egg(+a.slice(3));else child(+a.slice(3))},true);
    }
    function egg(i,message=''){
      const e=s.eggs[i];if(!e)return list();
      e.comforts ||= ['warm','sing','cuddle'].slice(0,e.care||0);
      const care=e.comforts;
      const waiting=e.readyAt>Date.now(),ready=care.length===3&&!waiting;
      const actions=[['warm','Warm','The shell glows softly in your wings.'],['sing','Sing','A little voice answers your song.'],['cuddle','Cuddle','A tiny heartbeat settles against yours.']];
      const note=ready?'A crack of light crosses the shell. Choose your baby’s element.':waiting?'The egg is rocking. Stay to watch or come back when it’s ready.':message||'A tiny dragon is stirring. Offer all three comforts to help it hatch.';
      const art='<div class="n-pic n-egg" style="--tint:'+realms[e.zone].shade+'">'+stars+'<div class="egg '+(e.rare?'rare ':'')+(care.length===3?'ready':'')+'">'+icon(e.zone)+'</div></div>';
      let controls=ready?'<div class="n-choices">'+elements.map(type=>btn('type'+type,icon(type)+cap(type))).join('')+'</div>':
         meter(care.length,3)+(waiting?'<p role="status" id="n-wait"></p>':'<div class="row">'+actions.map(([key,name])=>btn(key,name+check(care.includes(key)),care.includes(key)?'on':'')).join('')+'</div>');
      show('Nursery',titleOf(e),'<div class="n-grid">'+art+'<div><p class="n-message">'+note+'</p>'+controls+(e.rare?'<p class="sub">This shell carries a rare pattern of stars.</p>':'')+'</div></div><div class="n-foot">'+btn('back',icon('left')+'Nursery')+'</div>',list,a=>{
        if(a==='back')return list();
        if(a.startsWith('type')&&ready)return hatch(i,a.slice(4));
        const action=actions.find(row=>row[0]===a);if(!action)return;
        if(!care.includes(a))care.push(a);
        e.care=care.length;
        if(e.care===3)e.readyAt=Date.now()+5000;
        save();sound('tap');egg(i,action[2]);
      },true);
      if(waiting){
        const label=root.querySelector('#n-wait');
        function count(){
          if(!label.isConnected)return;
          const remaining=Math.ceil((e.readyAt-Date.now())/1000);
          if(remaining<=0){sound('win');egg(i);return}
          label.textContent='Hatching in '+remaining+' s';
          setTimeout(count,180);
        }
        count();
      }
    }
    function hatch(i,type){
       const e=s.eggs[i];
       if(!e||!elements.includes(type))return list();
       const k={...design(type,e.rare?1:0),age:'hatchling',name:names[type][s.kids.length%3],zone:e.zone,rare:!!e.rare,favorite:foods[type],milestones:[],bond:0};
       if(e.rare){k.markings=2;k.accessory=2}
       function finish(custom){
          if(!root.isConnected||s.eggs[i]!==e)return;
          k.name=root.querySelector('input').value.trim().slice(0,24)||k.name;
          s.eggs.splice(i,1);const j=s.kids.push(k)-1;
          save();sound('win');if(custom)edit(j);else child(j,'A new voice joins your family. Try a cuddle!');
       }
       show('Ready to hatch',cap(type)+' hatchling',
         '<div class="n-grid"><div class="n-pic" style="--tint:'+realms[type].shade+'">'+stars+'<div class="n-portrait full"></div></div>'+
         '<div><label for="n-name">Name your baby</label><input id="n-name" maxlength="24" value="'+k.name+'"><p class="sub">'+(k.rare?'Rare star markings · ':'')+'Favorite food · '+k.favorite+'</p>'+
         '<div class="n-foot">'+btn('hatch','Hatch','gold')+btn('edit','Hatch & customize')+'</div></div></div>'+
         '<div class="n-foot">'+btn('back',icon('left')+'Change element')+'</div>',()=>egg(i),a=>a==='back'?egg(i):finish(a==='edit'),true);
       portrait(root.querySelector('.n-portrait'),k);
    }
    const tasks={feed:'Favorite food',cuddle:'Cuddle',sleep:'Bedtime',play:'Play',fly:'Flight',magic:'Magic'};
    const stages={hatchling:['feed','cuddle','sleep','play'],young:['fly','magic'],adult:[]};
    function child(i,message='',pose=''){
       const k=s.kids[i];if(!k)return list();
       k.milestones ||= [];k.favorite ||= foods[k.type];k.bond ||= 0;
       const done=name=>k.milestones.includes(name);
       const goals=stages[k.age]||[],count=goals.filter(done).length;
       const mature=k.age==='adult',asleep=!!k.asleep,escort=s.escort==='kid'+i;
       const next=k.age==='hatchling'?'young':'adult';
       const prompt=message||(asleep?'Dreaming of a quiet sky. Wake your dragon to play.':mature?'Ready to protect you on your next flight.':count===goals.length?'Your dragon is ready to grow!':'Complete the activities below to help your dragon grow.');
       const activities=[['feed','Feed'],['cuddle','Cuddle'],['sleep',asleep?'Wake up':'Bedtime'],['play','Play'],['fly','Teach flight'],['magic','Teach powers']];
       const progress=mature?'':'<div class="n-skills">'+goals.map(g=>'<span>'+tasks[g]+check(done(g))+'</span>').join('')+'</div>'+meter(count,goals.length);
       const picture='<div class="n-pic" style="--tint:'+realms[k.type].shade+'">'+stars+'<div class="n-tag">'+(k.rare?'Rare · ':'')+cap(k.type)+' · '+cap(k.age)+'</div><div class="n-portrait full"></div><div class="sub">Favorite food · '+safe(k.favorite)+'<br>Bond · '+k.bond+(escort?' · Flying with you':'')+'</div></div>';
       const buttons='<div class="n-choices">'+activities.map(([a,label])=>btn(a,label+check(done(a)&&a!=='sleep'),asleep&&a==='sleep'?'on':'',asleep&&a!=='sleep'?'disabled':'')).join('')+'</div>';
       show('Nursery',k.name,'<div class="n-grid">'+picture+'<div><div class="n-message" role="status">'+safe(prompt)+'</div>'+progress+buttons+
         (!mature&&count===goals.length?'<div class="row">'+btn('grow','Grow into '+(next==='adult'?'an adult':'a young dragon'),'gold')+'</div>':'')+'</div></div>'+
         '<div class="n-foot">'+btn('back',icon('left')+'Nursery')+btn('edit','Customize')+btn('ally',escort?'Stay home':'Explore together',escort?'on':'gold')+'</div>',list,a=>{
           if(a==='back')return list();
           if(a==='edit')return edit(i);
           if(a==='ally'){
              s.escort=escort?null:'kid'+i;
              if(!escort)k.asleep=false;
              save();updateAlly();sound('tap');
              if(!escort){close();toast('Your dragon is flying with you.');return}
              return child(i,'Waiting for you in the nest.');
           }
           if(a==='grow'&&!mature&&count===goals.length){
              k.age=next;k.asleep=false;
              save();if(escort)updateAlly();sound('win');
              return child(i,next==='young'?'Look at those wings! Practice flight and magic together.':'All grown up! Your dragon can protect you in battle.','cheer');
           }
           if(a==='sleep'){
              if(asleep){k.asleep=false;save();sound('tap');return child(i,'A sleepy stretch and a happy little chirp.')}
              k.asleep=true;
              if(escort){s.escort=null;updateAlly()}
              return reward(i,'sleep',s.home?.chosen?'Curled up for a nap at '+s.home.chosen+'.':'Curled up for a nap in the nest.');
           }
           if(asleep)return;
           if(a==='feed')return feed(i);
           if(a==='cuddle')return reward(i,a,'Your dragon nuzzles you and purrs.','cheer');
           if(a==='play')return play(i);
           if(a==='magic')return practice(i);
           if(a==='fly')return fly(i);
         },true);
       portrait(root.querySelector('.n-portrait'),k,pose);
    }
    function reward(i,task,message,pose=''){
       const k=s.kids[i],first=!k.milestones.includes(task);
       if(first)k.milestones.push(task);
       k.bond+=first?3:1;
       save();sound(first?'win':'tap');child(i,message,pose);
    }
    function feed(i){
       const k=s.kids[i];
       show('Snack time','Feed '+k.name,'<p class="n-message">Favorite food · '+safe(k.favorite)+'</p><div class="n-choices">'+elements.map(t=>btn(t,icon(t)+foods[t])).join('')+'</div>',()=>child(i),a=>{
         if(foods[a]===k.favorite)return reward(i,'feed','Every bite disappears. That’s a favorite!','cheer');
         k.bond++;save();sound('tap');child(i,'A tasty snack! Try '+k.favorite.toLowerCase()+' for a special treat.');
       });
    }
    function play(i){
       const k=s.kids[i];
       const target=6;
       let hits=0,start=performance.now(),speed=1;
       show('Play with '+safe(k.name),'Firefly chase',
         '<p>Find six golden fireflies together. Tap the light to catch one.</p><div class="n-game">'+stars+
         btn('catch',icon('star'),'n-fly','aria-label="Catch the firefly"')+'</div><div class="n-foot"><span class="n-count" role="status">0 / 6 caught</span>'+btn('slow','Slow down')+btn('back','Back')+'</div>',()=>child(i),a=>{
           if(a==='back')return child(i);
           if(a==='slow'){
             speed=speed===1?.35:1;
             root.querySelector('[data-n=slow]').textContent=speed===1?'Slow down':'Speed up';return;
           }
           if(++hits===target)return reward(i,'play','Six lights dance around your dragon’s wings!','cheer');
           sound('tap');root.querySelector('.n-count').textContent=hits+' / 6 caught';
           start=performance.now();
         });
       const firefly=root.querySelector('.n-fly'),box=firefly.parentElement;
       function animate(now){
          if(!firefly.isConnected)return;
          const t=(now-start)*.001*speed;
          firefly.style.transform='translate('+((box.clientWidth-55)*(.5+.41*Math.sin(1.2*t+hits*2.35)))+'px,'+((box.clientHeight-55)*(.5+.39*Math.cos(1.65*t+hits*2.4)))+'px)';
          requestAnimationFrame(animate);
       }
       animate(start);
    }
    function fly(i){
       let streak=0,x=.5;
       show('Flight lesson','Catch the updraft',
         '<p>Tap <strong>Flap</strong> while the wing is inside the bright band. Catch three updrafts to fly together.</p>'+
         '<div class="n-game">'+stars+'<div class="n-gate">Updraft</div><div class="n-runner">'+icon('wind')+'</div></div><div class="n-count" role="status">0 / 3 updrafts</div><div class="n-foot">'+btn('back','Back')+btn('flap','Flap','gold')+'</div>',
         ()=>child(i),a=>{
           if(a==='back')return child(i);
           const count=root.querySelector('.n-count');
           if(x>=.33&&x<=.67){
             if(++streak===3)return reward(i,'fly','Three soaring turns, then a perfect landing.','fly');
             count.textContent='Wings up! '+streak+' / 3 updrafts';
             x=.09;wing.style.left='9%';start=performance.now();
           }else count.textContent='Wait for the bright band. '+streak+' / 3 updrafts';
           sound('tap');
         });
       const wing=root.querySelector('.n-runner');
       let start=performance.now();
       function move(now){
          if(!wing.isConnected)return;
          const c=Math.cos((now-start)*(.00155+streak*.00012));
          x=.5-.41*c*Math.abs(c);
          wing.style.left=x*100+'%';requestAnimationFrame(move);
       }
       move(start);
    }
    function practice(i){
       const k=s.kids[i],power=spells[k.type][0][0];
       const sequence=[k.type,...Array.from({length:3},()=>elements[Math.floor(Math.random()*4)]),k.type];
       let step=0;
       show('Power lesson',power,
       '<p>Cast a spell together. Match each symbol from left to right.</p><div class="n-runes">'+sequence.map(t=>'<span aria-label="'+cap(t)+'">'+icon(t)+'</span>').join('')+'</div>'+
       '<div class="n-choices">'+elements.map(t=>btn(t,icon(t)+cap(t))).join('')+'</div><p class="n-help" role="status">Begin with '+cap(sequence[0])+'.</p>'+btn('back','Back','full'),()=>child(i),a=>{
         if(a==='back')return child(i);
         sound('tap');
         if(a===sequence[step]){
            root.querySelectorAll('.n-runes span')[step++].classList.add('on');
            if(step===sequence.length)return reward(i,'magic',power+' sparkles in the air. Your dragon has learned a spell!','magic');
         }
         root.querySelector('.n-help').textContent='Next symbol · '+cap(sequence[step]);
       });
    }
    if(Number.isInteger(index)&&s.kids[index])child(index);else list();
  }
  return {open};
})();
