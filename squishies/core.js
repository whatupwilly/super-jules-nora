// Shared state, controls and feedback. Everything except optional dictation runs locally.
window.SQ = (() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pick = a=>a[Math.floor(Math.random()*a.length)];
  const icon = (n,cls='') => {
    const second = n>=12;
    if(second)n-=12;
    return '<i aria-hidden="true" class="icon '+(second?'set2 ':'')+cls+'" style="--x:'+((n%4)*100/3)+'%;--y:'+ (Math.floor(n/4)*100/(second?3:2))+'%"></i>';
  };
  const paths={
    gear:'M10 2h4l.7 2.8 2 .9 2.5-1.3 2.1 3.7-2.2 2v3.8l2.2 2-2.1 3.7-2.5-1.3-2 .9L14 22h-4l-.7-2.8-2-.9-2.5 1.3-2.1-3.7 2.2-2v-3.8l-2.2-2 2.1-3.7 2.5 1.3 2-.9z M15.4 12a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 0 1 6.8 0',
    sound:'M2 8h4l6-5v18l-6-5H2z M16 8q4 4 0 8 M19 4q7 8 0 16',
    mute:'M2 8h4l6-5v18l-6-5H2z M16 9l6 6m0-6-6 6',plus:'M12 5v14M5 12h14',x:'M5 5l14 14M19 5 5 19',back:'M14 5l-7 7 7 7',
    edit:'M4 16l12-12a3 3 0 0 1 4 4L8 20l-5 1z M14 6l4 4', heart:'M12 21C-8 9 6-3 12 6 18-3 32 9 12 21Z',
    lock:'M5 10H19V21H5Z M8 10V6a4 4 0 0 1 8 0v4',check:'M4 12l5 5L20 6'
  };
  const svg = key => '<svg class="svg" aria-hidden="true" viewBox="0 0 24 24" fill="'+(key==='heart'?'currentColor':'none')+'" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>';
  const button=(act,label,cls='btn',val='')=>'<button class="'+cls+'" data-act="'+act+'" data-val="'+esc(val)+'">'+label+'</button>';
  const price=amount=>'<span class="price">'+icon(9)+' '+amount+'</span>';
  const photo=p=>'<img src="'+Toy.thumb(p)+'" alt="">';
  const feel={soft:'Super soft',jiggly:'Jiggly',stretchy:'Stretchy',doughy:'Doughy'};
  const powers=['Fly','Snow','Flowers','Bubbles','Rainbow','Invisible','Big & small'];
  const steps=[3,8,15,23,32,42,54];
  const powerCount=p=>p.alive?steps.filter(n=>n<=p.xp).length:0;
  function blank(name='Mochi'){
    return {id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),name,color:'#ffb6ce',shape:'dumpling',feel:'soft',eyes:'sparkle',mouth:'smile',alive:false,xp:0,memories:[],accessory:null};
  }
  const key=Arcade.key('squishySave');
  const starter={...blank(),alive:true,starter:true};
  const state={pets:[starter],active:starter.id,coins:75,sound:true,music:false,theme:'pastel',place:0,owned:[],stats:{},claimed:[],shelf:[],open:false,offer:null,furniture:[],...read()};
  function read(){
    try{const o=JSON.parse(localStorage.getItem(key));if(o?.pets?.length)return o;}catch{}
    return {};
  }
  const current=()=>state.pets.find(p=>p.id===state.active)||state.pets[0];
  const snapshot=p=>({...p,photo:Toy.thumb(p),powers:powers.slice(0,powerCount(p))});
  function save(){
    try{localStorage.setItem(key,JSON.stringify(state));return true;}
    catch{toast('Storage is full or unavailable. New changes may not be saved.');return false;}
  }
  function track(type,n=1){state.stats[type]=(state.stats[type]||0)+n;}
  function remember(p,memory){
    if(!memory)return;
    p.memories=p.memories.filter(s=>s!==memory).slice(-19);
    p.memories.push(memory);
  }
  function gain(p,points,memory){
    remember(p,memory);
    if(!p.alive)return '';
    const was=powerCount(p);
    p.xp+=points;
    if(powerCount(p)===powers.length)state.stats.master=1;
    if(powerCount(p)>was){
      track('unlock',powerCount(p)-was);
      return powers.slice(was,powerCount(p)).join(' + ');
    }
    return '';
  }
  let messageTimer;
  function toast(message){
    $('toast').textContent=message;
    $('toast').hidden=false;
    clearTimeout(messageTimer);
    messageTimer=setTimeout(()=>$('toast').hidden=true,2850);
  }
  let ctx, musicTimer, beat=0;
  function wakeAudio(){
    if(!state.sound&&!state.music)return;
    try{
      ctx??=new (window.AudioContext||window.webkitAudioContext)();
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
      if(state.music&&!musicTimer)musicTimer=setInterval(tune,335);
    }catch{}
  }
  function note(pitch,duration,gain,delay=0,slide=1){
    const osc=ctx.createOscillator(),vol=ctx.createGain(),t=ctx.currentTime+delay;
    osc.frequency.setValueAtTime(pitch,t);
    osc.frequency.exponentialRampToValueAtTime(pitch*slide,t+duration);
    vol.gain.setValueAtTime(.0001,t);
    vol.gain.exponentialRampToValueAtTime(gain,t+.012);
    vol.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(vol);vol.connect(ctx.destination);osc.start(t);osc.stop(t+duration+.01);
  }
  function tune(){
    if(!state.music){clearInterval(musicTimer);musicTimer=null;return;}
    if(document.hidden)return;
    const f=[523,659,784,0,880,784,659,0,587,659,523,392,0,440,392,0,440,523,659,784,880,0,1047,0,988,784,659,587,523,0,0,0][beat%32];
    if(f)note(f,.45,.032);
    if(!(beat%4))note([131,165,196,196,110,175,196,131][beat%32/4],1.1,.045);
    beat++;
  }
  function sound(id='tap',pitch=1){
    if(!state.sound||!ctx||document.hidden)return;
    const seq={pop:[435],splash:[570,710,880,760],tap:[610],yay:[523,659,784,1047],magic:[659,880,988,1319,1568],note:[523]}[id]||[570];
    seq.forEach((f,i)=>note(f*pitch,id==='tap'?.105:id==='pop'?.22:.36,.083,i*.072,id==='pop'?2.1:id==='tap'?.75:1));
  }
  document.addEventListener('pointerdown',wakeAudio,{passive:true});
  document.addEventListener('keydown',wakeAudio);
  function burst(n=27,x=50,y=50,count=15){
    for(let i=0;i<count;i++){
      const a=i*Math.PI*2/count,dist=9+Math.random()*23;
      const part=document.createElement('i');
      part.style.cssText='left:'+x+'%;top:'+y+'%;--dx:'+Math.cos(a)*dist+'vmin;--dy:'+Math.sin(a)*dist+'vmin;--spin:'+(Math.random()-.5)*280+'deg';
      part.innerHTML=icon(i%3?n:27);
      $('celebrate').append(part);setTimeout(()=>part.remove(),1300);
    }
  }
  let cleanup,onAction,back,origin;
  function dispose(){cleanup?.();cleanup=onAction=back=null;}
  function panel(title,html,handler,opts={}){
    SQ.endMagic?.();
    if($('shade').hidden)origin=document.activeElement;
    dispose();
    $('shade').hidden=false;$('home').inert=true;
    $('panel').className=opts.size||'';
    $('title').textContent=title;
    $('page').innerHTML=html;$('page').scrollTop=0;
    back=opts.back;$('back').hidden=!back;
    onAction=handler;
    $('title').focus({preventScroll:true});
    return $('page');
  }
  function close(){
    dispose();$('page').replaceChildren();$('shade').hidden=true;$('home').inert=false;
    if(origin?.isConnected)origin.focus({preventScroll:true});
    SQ.refresh();
  }
  function ask(title,copy,yes,ok='Yes',cancel=close,image=''){
    panel(title,image+'<p>'+copy+'</p><div class="row">'+button('no','No')+button('yes',ok,'btn hot')+'</div>',a=>(a==='yes'?yes:cancel)(),{size:'small',back:cancel===close?null:cancel});
  }
  $('back').innerHTML=svg('back');$('close').innerHTML=svg('x');
  $('back').onclick=()=>back?.();$('close').onclick=close;
  document.addEventListener('keydown',e=>{
    if(document.querySelector('.arc-veil'))return;
    if(e.key==='Escape'){if(!$('shade').hidden)(back||close)();else SQ.endMagic?.();}
  });
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-act]');
    if(!b||b.disabled||!b.isConnected)return;
    $('toast').hidden=true;
    sound();
    if(b.closest('#page'))onAction?.(b.dataset.act,b.dataset.val,b);
    else if(b.closest('#home')&&$('shade').hidden)SQ.action(b.dataset.act,b.dataset.val,b);
  });
  return {$,esc,pick,icon,svg,button,price,photo,feel,powers,steps,powerCount,blank,state,current,snapshot,
    save,track,remember,gain,toast,wakeAudio,sound,burst,panel,close,ask,cleanup:fn=>cleanup=fn};
})();
