/* Shared input layer. Each pointer owns just its stick or button. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const keys = [
    {up:'KeyW',down:'KeyS',left:'KeyA',right:'KeyD',hit:'Space',slice:'KeyF',flat:'KeyG',lob:'KeyR',drop:'KeyT',dash:'KeyQ',power:'KeyE',slow:'ShiftLeft'},
    {up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',hit:'KeyJ',slice:'KeyK',flat:'KeyL',lob:'KeyU',drop:'KeyI',dash:'KeyO',power:'KeyP',slow:'KeyH'}
  ];
  const shots=['hit','slice','flat','lob','drop','dash','power','slow'];
  const labels=['Hit','Slice','Flat','Lob','Drop','Dash','Power','Slow'];
  const gamepadButtons=[0,1,2,3,4,5,7,6];
  const pressed=new Set(), taps=new Set(), fingers=new Map(), clickAim=[];
  const pads = () => {
    try { return Array.from(navigator.getGamepads?.() || []).filter(Boolean); }
    catch { return []; }
  };
  const controlPanel = (i) => '<div class="hands side'+i+'" data-id="'+i+'"><div class="stick"><span></span></div>'+
    '<div class="shots">'+shots.map((s,j)=>'<button class="'+s+'" data-key="'+s+'">'+labels[j]+'</button>').join('')+'</div></div>';
  const keyCode = k => k.replace(/^(Key|Arrow)/,'').replace('ShiftLeft','Shift');
  const kb = (i,act) => keyCode(keys[i][act]);
  let local=false, touch=matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints>0;
  let usingPad=false, padPaused=false;
  function mode() {
    const changed=$('match').classList.contains('touch')!==touch;
    $('match').classList.toggle('touch',touch);
    if(changed)window.dispatchEvent(new Event('resize'));
    $('keys').innerHTML=usingPad ? 'Left stick &nbsp; Move & aim &nbsp; · &nbsp; A &nbsp; Hit &nbsp; · &nbsp; RB &nbsp; Dash &nbsp; · &nbsp; RT &nbsp; Power &nbsp; · &nbsp; LT &nbsp; Slow' :
      (local?'<b>P1</b> WASD &nbsp; Space / F / G &nbsp; Q / E / Shift &nbsp; &nbsp; <b>P2</b> Arrows &nbsp; J / K / L &nbsp; O / P / H':
      [['WASD','Move & aim'],['Space','Hit'],['F','Slice'],['G','Flat'],['Q','Dash'],['Shift','Slow'],['E','Power']].map(([k,v])=>'<span><kbd>'+k+'</kbd>'+v+'</span>').join(''));
  }
  function clear(){
    pressed.clear();taps.clear();fingers.clear();clickAim.length=0;
    document.querySelectorAll('#inputs .held').forEach(e=>e.classList.remove('held'));
    document.querySelectorAll('.stick span').forEach(e=>e.style.transform='');
  }
  function start(two){
    clear(); local=two;
    $('match').classList.toggle('two',local);
    $('inputs').innerHTML=controlPanel(0)+(local?controlPanel(1):'');
    mode();
  }
  const active = () => !$('match').hidden && $('shade').hidden;
  function patchPointer(v,e){
    if(v.key) return;
    const r=v.elem.getBoundingClientRect(), span=v.stick ? r.width*.36:r.width*.38;
    const x=(e.clientX-(r.x+r.width*.5))/span, z=(e.clientY-(r.y+r.height*.5))/(v.stick?span:r.height*.42);
    const len=Math.max(1,Math.hypot(x,z));
    v.x=x/len;v.z=z/len;
    if(v.stick)v.elem.firstChild.style.transform='translate('+(span*v.x)+'px,'+(span*v.z)+'px)';
  }
  $('match').addEventListener('pointerdown',e=>{
    if(!active() || e.target.closest('[data-action]'))return;
    e.preventDefault();
    if(e.pointerType==='touch' && !touch){touch=true;usingPad=false;mode()}
    const elem=e.target.closest('[data-key],.stick') || $('match');
    const id=Number(elem.closest('.hands')?.dataset.id || (local && e.clientY<innerHeight/2?1:0));
    const key=elem.dataset.key, stick=elem.classList.contains('stick');
    const v={id,key,elem,stick};
    fingers.set(e.pointerId,v);
    elem.setPointerCapture(e.pointerId);
    if(key){elem.classList.add('held');taps.add(keys[id][key])}
    else if(!stick)taps.add(keys[id].hit);
    patchPointer(v,e);
  });
  $('match').addEventListener('pointermove',e=>{
    const v=fingers.get(e.pointerId);
    if(v)patchPointer(v,e);
  });
  function up(e){
    const v=fingers.get(e.pointerId);
    if(!v)return;
    if(!v.key&&!v.stick&&taps.has(keys[v.id].hit))clickAim[v.id]=v;
    v.elem.classList.remove('held');
    if(v.stick)v.elem.firstChild.style.transform='';
    fingers.delete(e.pointerId);
  }
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])$('match').addEventListener(ev,up);
  $('match').addEventListener('contextmenu',e=>e.preventDefault());
  addEventListener('keydown',e=>{
    if(!active() || e.metaKey || e.ctrlKey || e.altKey)return;
    if(!keys.some(map=>Object.values(map).includes(e.code)))return;
    e.preventDefault();
    if(e.repeat)return;
    if(touch || usingPad){touch=usingPad=false;mode()}
    taps.add(e.code);pressed.add(e.code);
  });
  addEventListener('keyup',e=>pressed.delete(e.code));
  addEventListener('blur',clear);
  function poll(){
    const down=k=>pressed.has(k)||taps.has(k), controllers=pads();
    const paused=controllers.some(g=>g.buttons[9]?.pressed);
    if(paused && !padPaused && active())$('pause').click();
    padPaused=paused;
    const result=keys.map((map,i)=>{
      const k=act=>down(map[act])||(!local && !i && ['up','down','left','right'].includes(act) && down(keys[1][act]));
      const v={x:Number(k('right'))-Number(k('left')),z:Number(k('down'))-Number(k('up'))};
      for(const s of shots)v[s]=k(s);
      if(clickAim[i]){v.x=clickAim[i].x;v.z=clickAim[i].z}
      for(const f of fingers.values())if(f.id===i){
        if(f.key)v[f.key]=true;
        else {v.x=f.x;v.z=f.z;if(!f.stick)v.hit=true}
      }
      const gp=controllers[i];
      if(gp){
        const b=j=>gp.buttons[j]?.pressed || false;
        const axis=n=>Math.abs(gp.axes[n])>.2?gp.axes[n]:0;
        const x=axis(0)||Number(b(15))-Number(b(14)),z=axis(1)||Number(b(13))-Number(b(12));
        if((x||z||gamepadButtons.some(b))&&!usingPad){usingPad=true;touch=false;mode()}
        v.x=x||v.x;v.z=z||v.z;
        shots.forEach((s,n)=>v[s] ||= b(gamepadButtons[n]));
      }
      return v;
    });
    taps.clear();clickAim.length=0;
    return result;
  }
  function hint(i,act){
    if(usingPad && pads()[i])return ['A','B','X','Y','LB','RB','RT','LT'][shots.indexOf(act)];
    if(touch)return labels[shots.indexOf(act)];
    return kb(i,act);
  }
  // Menus can be operated from the couch with a standard gamepad.
  let lastButton=-1;
  function navigate(){
    const pad=pads()[0];
    if(!pad){lastButton=-1;padPaused=false;return}
    const current=[0,1,9,12,13,14,15].find(j=>pad.buttons[j]?.pressed)??-1;
    const fresh=lastButton!==current;
    lastButton=current;
    if(current!==9)padPaused=false;
    if(!fresh||current<0||(current===9&&padPaused))return;
    usingPad=true;touch=false;
    const area=$('shade').hidden?$('title'):$('modal');
    const all=Array.from(area.querySelectorAll('button:not([hidden])'));
    const selected=area.querySelector('.padActive') || area.querySelector('.primary');
    if(!selected)return;
    if(current===1){
      area.querySelector('.close')?.click();
    }else if(current===0||current===9){
      if(current===9)padPaused=true;
      selected.click();
    }else{
      const delta=current===12||current===14?-1:1;
      const next=all[(all.indexOf(selected)+delta+all.length)%all.length];
      selected.classList.remove('padActive');
      next.classList.add('padActive');next.focus();
    }
  }
  window.Controls={start,poll,hint,clear,navigate};
})();
