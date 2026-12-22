// The workbench always edits a draft. Keep, Sell or Save applies it.
(() => {
 'use strict';
 const {$,esc,pick,icon,svg,button,photo,feel,blank,state:s,save,track,toast,sound,burst,panel,close}=SQ;
 const molds=['dumpling','cat','bunny','bear','star','heart','cloud','strawberry','flower','donut'];
 const colors=['#ffb6ce','#ff789f','#eb565e','#ffa67b','#ffdb6f','#fff0d3','#baf47b','#72e3be','#70d7fa','#8eabfc','#c3a2f7','#ecc0ed','#bc8265','#fdf8f0','#798bb4'];
 const specials={sorbet:['#ff5d78','#ffb74e','#dbe84b'],lagoon:['#2ce4dc','#2896f0','#9c77ff'],night:['#844bcb','#644ea5','#ee6ccb']};
 const eyes=['sparkle','happy','sleepy','wink','dot','love'],mouths=['smile','cat','open','o','tongue','tiny'];
 const names=['Peaches','Bean','Mallow','Poppy','Noodle','Pudding','Sunny','Coco','Pip','Jelly','Pickle','Bonbon','Lulu','Biscuit','Tofu'];
 const cap=k=>k[0].toUpperCase()+k.slice(1);
 const join=(list,fn)=>list.map(fn).join('');
 const chip=(a,k,label,yes)=>button(a,label,'chip'+(yes?' on':''),k);
 const clamp=x=>Math.max(.015,Math.min(.985,x));
 function palette(){
   return colors.concat(s.owned.flatMap(k=>specials[k]||[]));
 }
 function swatches(list,value){
   return join(list,c=>'<button aria-label="Color '+c+'" class="swatch" data-act="color" data-val="'+c+'" style="background-color:'+c+'">'+(value===c?svg('check'):'')+'</button>');
 }
 function make(){
   const ways=[
     ['dough',photo({...blank(),shape:'ball',color:'#ffdb93'}),'Shape dough','Pull with your fingers'],
     ['mold',icon(3),'Pour a mold','Pick from 10 shapes'],
     ['draw',icon(7),'Draw a shape','Watch it puff up'],
     ['plain',photo(blank()),'Plain dumpling','Decorate right away']
   ];
   panel('Make a squishy','<p>How do you want to start?</p><div class="tiles games">'+join(ways,([mode,im,title,sub])=>button('start',im+'<b>'+title+'</b><small>'+sub+'</small>','tile',mode))+'</div>',(a,v)=>{
     const draft=blank(pick(names.filter(n=>!s.pets.some(p=>p.name===n)))||pick(names));
     if(v==='mold')pour(draft);
     else if(v==='plain')bench(draft);
     else outline(draft,v);
   },{size:'wide'});
 }
 function pour(d){
   panel('Pick a mold','<div class="tiles molds">'+join(molds,(shape,i)=>button('shape',photo({...d,shape,color:colors[[0,5,13,12,4,1,8,2,10,3][i]]})+cap(shape),'tile',shape))+'</div>',(a,v)=>{
     d.shape=v;fill(d);
   },{size:'wide',back:make});
 }
 function fill(d){
   let busy=false,timer;
   panel('Fill the '+d.shape+' mold','<div class="pouring"><div id="mold">'+photo(d)+photo(d)+'</div>'+icon(3)+'<b></b></div>'+
    '<div class="flex" id="mix"></div><div class="row">'+button('pour','Pour!','btn hot')+'</div>',(a,v)=>{
      if(busy)return;
      if(a==='color'){d.color=v;update();}
      if(a==='pour'){
        busy=true;sound('splash');$('mold').parentNode.classList.add('go');
        timer=setTimeout(()=>{sound('magic');bench(d);},1250);
      }
    },{size:'small',back:()=>pour(d)});
   function update(){
     $('mold').innerHTML=photo(d)+photo(d);$('mold').style.setProperty('--juice',d.color);
     $('mix').innerHTML=swatches(palette().slice(0,10),d.color);
     $('mold').parentNode.style.setProperty('--juice',d.color);
   }
   update();SQ.cleanup(()=>clearTimeout(timer));
 }
 // Resample with a bounded number of points and preserve the aspect ratio of the outline.
 function normalize(path){
   if(path.length<3)return null;
   const xs=path.map(p=>p[0]),ys=path.map(p=>p[1]);
   const l=Math.min(...xs),t=Math.min(...ys),w=Math.max(...xs)-l,h=Math.max(...ys)-t;
   if(Math.min(w,h)<.06)return null;
   const scale=.98/Math.max(w,h);
   return path.filter((_,i)=>!(i%Math.ceil(path.length/160))).map(([x,y])=>[+(.5+(x-l-w/2)*scale).toFixed(4),+(.5+(y-t-h/2)*scale).toFixed(4)]);
 }
 function point(e,c){
   const r=c.getBoundingClientRect();
   return [clamp((e.clientX-r.left)/r.width),clamp((e.clientY-r.top)/r.height)];
 }
 function outline(d,mode){
   const dough=mode==='dough';
   panel(dough?'Shape the dough':'Draw a shape','<p>'+(dough?'Drag the edges to pinch, stretch or squish.':'Draw one big outline with your finger.')+'</p>'+
     '<canvas id="outline" width="600" height="600"></canvas><div class="row">'+button('reset','Start over')+button('puff',dough?'Shape it!':'Puff it up!','btn hot')+'</div>',a=>{
       if(a==='reset')reset();
       else{
         const path=normalize(points);
         if(!path)return toast('Try a bigger shape!');
         d.shape='custom';d.path=path;bench(d);sound('magic');
       }
     },{size:'small',back:make});
   const c=$('outline'),g=c.getContext('2d');
   let points,previous,id;
   function reset(){
     points=dough?Array.from({length:96},(_,i)=>[.5+.324*Math.cos(i*Math.PI/48),.5+.324*Math.sin(i*Math.PI/48)]):[];
     paint();
   }
   function paint(){
     g.clearRect(0,0,600,600);g.beginPath();
     for(const [x,y] of points)g.lineTo(x*600,y*600);
     g.closePath();g.lineWidth=7;g.strokeStyle='#f67198';g.lineJoin='round';
     const grad=g.createRadialGradient(222,175,12,294,282,258);
     grad.addColorStop(0,'#fff3ef');grad.addColorStop(.54,d.color);grad.addColorStop(1,'#ec779b');
     g.fillStyle=grad;g.fill();g.stroke();
   }
   c.onpointerdown=e=>{
     if(id!==undefined)return;
     id=e.pointerId;c.setPointerCapture(id);previous=point(e,c);
     if(!dough)points=[previous];
     paint();
   };
   c.onpointermove=e=>{
     if(e.pointerId!==id)return;
     const [x,y]=point(e,c);
     if(dough){
       for(const p of points){
         const weight=Math.exp(-25*((p[0]-previous[0])**2+(p[1]-previous[1])**2));
         p[0]=clamp(p[0]+(x-previous[0])*weight);
         p[1]=clamp(p[1]+(y-previous[1])*weight);
       }
     }else if(points.length<3000)points.push([x,y]);
     previous=[x,y];paint();
   };
   c.onpointerup=c.onpointercancel=e=>{if(e.pointerId===id){id=undefined;sound('pop');}};
   reset();
 }
 function bench(d,original,tab='Color'){
   panel(original?'Makeover':'Decorate your squishy',
     '<div class="work"><div class="sample"><div id="preview"></div><span id="previewFeel"></span></div>'+
     '<div class="tools"><div id="tabs" class="flex"></div><div id="choices"></div></div></div>'+
     '<div class="finish"><label>Name <input type="text" id="petName" maxlength="16" value="'+esc(d.name)+'"></label>'+
     (original?button('save','Save changes','btn hot'):button('sell','Sell')+button('keep','Keep','btn hot'))+'</div>',act,
     {size:'wide workbench',back:original?null:make});
   const toy=Toy.mount($('preview'),d,()=>sound('pop'));toy.react('poof');
   SQ.cleanup(()=>toy.destroy());
   $('petName').oninput=e=>d.name=e.target.value;
   function tools(){
     $('previewFeel').textContent=feel[d.feel]+' · Try a squeeze!';
     $('tabs').innerHTML=join(['Color','Feel','Face','Extras'],k=>chip('tab',k,k,k===tab));
     let html='';
     if(tab==='Color'){
       html='<div class="swatches">'+swatches(palette(),d.color)+'</div><div class="row">'+button('random','Surprise me!')+'</div>';
     }else if(tab==='Feel'){
       html='<div class="textures">'+join(Object.keys(feel),k=>button('feel','<i class="'+k+'" style="--c:'+d.color+'"></i>'+feel[k],'tile'+(k===d.feel?' on':''),k))+'</div>';
     }else if(tab==='Face'){
       const line=(k,items,render)=>'<div class="face-row">'+join(items,(v,i)=>'<button data-act="'+k+'" data-val="'+v+'" aria-label="'+k+' '+v+'">'+photo({shape:'ball',color:'#fff0cd',...render(v,i)})+'</button>')+'</div>';
       html='<h3>Faces</h3>'+line('preset',eyes,(v,i)=>({eyes:v,mouth:mouths[[0,2,5,4,1,3][i]]}))+
        '<h3>Eyes</h3>'+line('eyes',eyes,v=>({eyes:v,mouth:d.mouth}))+
        '<h3>Mouths</h3>'+line('mouth',mouths,v=>({eyes:d.eyes,mouth:v}))+
        '<div class="row">'+button('ink',icon(7)+'Draw my face')+'</div>';
     }else{
       const extras=['bow','crown','sprout','glasses'].filter(k=>s.owned.includes(k));
       html='<div class="textures">'+join([null,...extras],k=>button('wear',photo({...d,accessory:k})+(k?cap(k):'No accessory'),'tile'+(d.accessory===k?' on':''),k||''))+'</div><p>Find more in the coin store under Style.</p>';
     }
     $('choices').innerHTML=html;
   }
   function act(a,v){
     if(a==='tab')tab=v;
     if(a==='color'||a==='feel')d[a]=v;
     if(a==='random'){
       d.color=pick(palette());d.eyes=pick(eyes);d.mouth=pick(mouths);d.faceInk=null;
     }
     if(a==='eyes'||a==='mouth'){d[a]=v;d.faceInk=null;}
     if(a==='preset'){d.eyes=v;d.mouth=mouths[[0,2,5,4,1,3][eyes.indexOf(v)]];d.faceInk=null;}
     if(a==='wear')d.accessory=v||null;
     if(a==='ink')return drawFace(d,original);
     if(['save','keep','sell'].includes(a)){
       d.name=d.name.trim()||pick(names);
       if(original){Object.assign(original,d);save();close();return;}
       s.pets.push(d);track('made');sound('yay');
       if(a==='sell')return SQ.list(d);
       s.active=d.id;save();SQ.refresh(true);
       panel('Meet '+d.name,'<div class="portrait">'+photo(d)+'</div><h2>Keep as a toy or bring to life?</h2>'+
        '<div class="row">'+button('toy','Keep as a toy')+button('life',icon(8)+'Give life','btn hot')+'</div>',
        a=>a==='life'?SQ.wake(d):close(),{size:'small'});return;
     }
     if(a!=='tab'){
       toy.update(d);toy.react(a==='feel'?(v==='stretchy'?'stretch':'squeeze'):'jump');sound('pop');
     }
     tools();
   }
   tools();
 }
 function drawFace(d,original){
   let pen='#542c45',id,old=[],count=0;
   const back=()=>bench(d,original,'Face');
   panel('Draw a face','<p>Draw eyes, a smile or anything you like!</p><div class="ink-base">'+
     photo({...d,faceInk:'blank'})+'<canvas id="ink" width="320" height="320"></canvas></div>'+
     '<div id="pen" class="flex"></div><div class="row">'+button('undo','Undo')+button('clear','Clear')+button('done','Done','btn hot')+'</div>',(a,v)=>{
       if(a==='color'){pen=v;paletteRow();}
       if(a==='undo'&&old.length){const prev=old.pop();g.putImageData(prev.image,0,0);count=prev.count;}
       if(a==='clear'){stash();g.clearRect(0,0,320,320);count=0;}
       if(a==='done'){d.faceInk=count?c.toDataURL():null;back();}
     },{size:'small',back});
   const c=$('ink'),g=c.getContext('2d');
   function paletteRow(){$('pen').innerHTML=swatches(['#542c45','#fa356c','#8c4cda','#218aed','#ffffff','#ffc338'],pen);}
   function stash(){old.push({image:g.getImageData(0,0,320,320),count});if(old.length>15)old.shift();}
   function mark(e){
     const [x,y]=point(e,c);
     g.lineTo(x*320,y*320);g.lineWidth=10;g.lineCap=g.lineJoin='round';g.strokeStyle=pen;g.stroke();
   }
   c.onpointerdown=e=>{
     if(id!==undefined)return;
     id=e.pointerId;c.setPointerCapture(id);stash();count++;
     g.beginPath();const [x,y]=point(e,c);g.moveTo(x*320-.1,y*320);mark(e);
   };
   c.onpointermove=e=>{if(e.pointerId===id)mark(e);};
   c.onpointerup=c.onpointercancel=e=>{if(e.pointerId===id)id=undefined;};
   paletteRow();
 }
 Object.assign(SQ,{make,edit:p=>bench({...p},p),specials});
})();
