// The shelf belongs to the player. A visitor can only offer coins for a listed toy.
(() => {
 'use strict';
 const {$,esc,pick,icon,svg,button,price,photo,blank,state:s,current,save,track,remember,gain,toast,sound,burst,panel,close,ask}=SQ;
 const destinations=['My playroom','Candy Hills','Moon Room','Shell Beach','Butterfly Woods'];
 const items={
   Toys:[['ball','Beach ball',15,13],['kite','Kite',20,3]],
   Furniture:[['chair','Star chair',25,4],['table','Flower table',35,5],['books','Little library',45,6],['lamp','Star lamp',30,7],['chest','Teddy chest',40,8]],
   Treats:[['cake','Berry cake',20,0],['cookie','Cookie',15,1],['juice','Juice',15,2]],
   Style:[['bow','Pink bow',15],['sprout','Leaf',20],['glasses','Glasses',30],['crown','Crown',50]],
   Colors:[['sorbet','Sorbet',15],['lagoon','Lagoon',15],['night','Amethyst',20]],
   Places:destinations.slice(1).map((label,i)=>['place'+(i+1),label,[0,0,40,60][i],i+1])
 };
 const tips={
   Toys:'Take your new toys to the playground.',
   Furniture:'Tap a piece to put it in your playroom or put it away.',
   Treats:'These treats keep coming back at snack time.',
   Style:'Tap an accessory to put it on or take it off.',
   Colors:'Each paint set adds three new colors in Make new.',
   Places:'Tap a place to visit. Every trip has a treasure hunt.'
 };
 const free=id=>id==='place1'||id==='place2';
 const has=id=>free(id)||s.owned.includes(id);
 const art=i=>'<i aria-hidden="true" class="item-art" style="--x:'+(i%3*50)+'%;--y:'+Math.floor(i/3)*50+'%"></i>';
 const scene=i=>'<i class="scene" data-place="'+i+'"></i>';
 function image(tab,[id,,cost,i]){
   if(tab==='Places')return scene(i);
   if(tab==='Style')return photo({...current(),accessory:id});
   if(tab==='Colors')return '<div class="paints">'+SQ.specials[id].map(c=>'<i style="background:'+c+'"></i>').join('')+'</div>';
   return i===13?icon(13):art(i);
 }
 function equipped(tab,id){
   return (tab==='Style'&&current().accessory===id)||(tab==='Furniture'&&s.furniture.includes(id));
 }
 function use(tab,id,i,bought=false){
   if(tab==='Places')return travel(i);
   if(tab==='Furniture'){
     if(s.furniture.includes(id))s.furniture=s.furniture.filter(k=>k!==id);
     else{s.furniture.push(id);s.place=0;}
   }
   if(tab==='Style')current().accessory=current().accessory===id?null:id;
   save();
   if(tab==='Style'||tab==='Furniture'){close();return;}
   if(!bought&&['Toys','Treats'].includes(tab))return SQ.play();
   if(!bought&&tab==='Colors')return SQ.make();
   buy(tab);
 }
 function purchase(tab,item,back){
   const [id,label,cost,i]=item;
   if(has(id))return use(tab,id,i);
   if(s.coins<cost)return toast('Earn '+(cost-s.coins)+' more coins by playing or selling squishies.');
   ask('Buy '+label+'?',price(cost)+' · '+tips[tab],()=>{
     if(has(id)||s.coins<cost)return;
     s.coins-=cost;s.owned.push(id);save();sound('yay');burst(9);
     use(tab,id,i,true);
   },'Buy',back,'<div class="product">'+image(tab,item)+'</div>');
 }
 function buy(tab='Toys'){
   panel('Coin store · '+s.coins,'<div class="flex">'+Object.keys(items).map(k=>button('tab',k,'chip'+(tab===k?' on':''),k)).join('')+'</div>'+
     '<p class="store-tip">'+tips[tab]+'</p><div class="tiles">'+items[tab].map((item,i)=>{
       const [id,label,cost]=item,used=equipped(tab,id);
       return button('item',image(tab,item)+label+'<small>'+(used?'Take off':has(id)?(tab==='Places'?'Visit':tab==='Style'?'Wear':tab==='Furniture'?'Place':'Use'):price(cost))+'</small>','tile'+(used?' on':''),i);
     }).join('')+'</div><div class="row">'+button('shop',icon(1)+'My shop')+'</div>',(a,v)=>{
       if(a==='shop')return shop();
       if(a==='tab')return buy(v);
       purchase(tab,items[tab][+v],()=>buy(tab));
     },{size:'wide'});
 }
 function furnish(){
   $('furniture').innerHTML=s.place?'':s.furniture.map(id=>{
     const i=items.Furniture.find(it=>it[0]===id)[3];
     return '<div class="prop '+id+'">'+art(i)+'</div>';
   }).join('');
 }
 function travel(i){
   s.place=i;
   const memory=i?'visited '+destinations[i]:'came back home';
   remember(current(),memory);save();close();sound('magic');
   if(current().alive)SQ.speak(i?'Let’s try the hunt!':'Home sweet home!');
 }
 function explore(){
   panel('Let’s explore!','<div class="tiles destinations">'+destinations.map((label,i)=>{
     const open=!i||has('place'+i);
     return button('go',scene(i)+label+'<small>'+(i===s.place?'You’re here':open?'Visit':price(items.Places[i-1][2]))+'</small>','tile'+(s.place===i?' on':''),i);
   }).join('')+'</div>'+(s.place?'<div class="row">'+button('hunt',icon(27)+'Treasure hunt','btn hot')+'</div>':''),(a,v)=>{
     if(a==='hunt')return startHunt();
     if(+v&&!has('place'+v))return purchase('Places',items.Places[v-1],explore);
     travel(+v);
   },{size:'wide'});
 }
 function startHunt(){
   const i=s.place;
   if(!i)return;
   SQ.hunt(i,()=>{
     if(!s.stats['found'+i])track('places');
     track('found'+i);track('hunt');s.coins+=15;
     const learned=gain(current(),4,'found treasure in '+destinations[i]);
     save();sound('yay');burst(9);
     panel('Treasure found!',icon(10)+'<h2>'+price('+15')+(current().alive?' &nbsp; '+icon(8)+' +4':'')+'</h2>'+
       (learned?'<p>You learned '+learned+'!</p>':'')+'<div class="row">'+button('again','Play again')+button('more','Explore','btn hot')+'</div>',
       a=>a==='again'?startHunt():explore(),{size:'small'});
   });
 }
 const shoppers=[['Hazel','bear','#f7bb86','bow'],['Pip','bunny','#ffdfec','glasses'],['Pancake','cat','#ffdb88','sprout'],['Fifi','bear','#baa6ff','crown']];
 const toys=()=>s.pets.filter(p=>!p.starter);
 const shelf=()=>s.pets.filter(p=>s.shelf.includes(p.id));
 let arrival;
 function unlist(id){
   s.shelf=s.shelf.filter(k=>k!==id);
   if(s.offer?.id===id)s.offer=null;
 }
 function list(p){
   if(p.starter){toast('Make a new squishy to sell. Your starter stays with you.');return shop();}
   if(!s.shelf.includes(p.id))s.shelf.push(p.id);
   if(s.active===p.id)s.active=s.pets.find(t=>!s.shelf.includes(t.id)).id;
   save();SQ.refresh();shop();
 }
 function stock(){
   const more=toys().filter(p=>!s.shelf.includes(p.id));
   if(!more.length)return SQ.make();
   panel('Fill the shelf','<p>Choose a squishy for the shop.</p><div class="tiles">'+more.map((p,i)=>button('toy',photo(p)+esc(p.name),'tile',i)).join('')+
     button('make',icon(3)+'Make new','tile')+'</div>',(a,v)=>a==='make'?SQ.make():list(more[+v]),{back:shop});
 }
 function shopper(){
   if(!s.open||s.offer||!shelf().length)return;
   const p=pick(shelf());
   s.offer={id:p.id,who:Math.floor(Math.random()*shoppers.length),amount:25+Math.floor(Math.random()*4)*5+Math.min(10,p.xp)};
   save();sound('note',1.35);SQ.refresh();
   if($('shopCounter'))shop();
 }
 function shop(){
   const stockList=shelf(),p=stockList.find(p=>p.id===s.offer?.id);
   let visitor='';
   if(s.open&&p){
     const [name,shape,color,accessory]=shoppers[s.offer.who];
     visitor='<div class="customer">'+photo({...blank(),shape,color,accessory,mouth:'open'})+'<div><small>'+name+'</small><h2>Can I buy '+esc(p.name)+'?</h2><div class="flex">'+button('decline','No thanks')+button('sell','Sell for '+price(s.offer.amount),'btn hot')+'</div></div></div>';
   }else{
     visitor='<div class="customer">'+icon(1)+'<div><h2>'+(s.open?(stockList.length?'Someone’s coming!':'The shelf is empty'):'Free time')+'</h2><p>'+
       (s.open?(stockList.length?'Let’s see what they pick.':'Make a toy or add one to the shelf.'):'Make squishies while your shop is closed.')+'</p></div></div>';
   }
   panel('My squishy shop','<div id="shopCounter" class="flex">'+button('open',s.open?'Close shop':'Open shop',s.open?'btn':'btn mint')+
     button('buy',price(s.coins)+' Store')+'</div>'+visitor+'<div class="tiles sale">'+
     stockList.map((toy,i)=>button('take',photo(toy)+esc(toy.name)+'<small>Take back</small>','tile'+(toy===p?' on':''),i)).join('')+
     button('stock',svg('plus')+'Add a toy','tile')+'</div><div class="row">'+button('make',icon(3)+'Make new','btn hot')+'</div>',aShop,{size:'wide'});
   clearTimeout(arrival);
   if(s.open&&stockList.length&&!s.offer)arrival=setTimeout(shopper,1800);
   function aShop(a,v){
     if(a==='open'){s.open=!s.open;s.offer=null;}
     if(a==='stock')return stock();
     if(a==='make')return SQ.make();
     if(a==='buy')return buy();
     if(a==='take'){unlist(stockList[+v].id);}
     if(a==='decline')s.offer=null;
     if(a==='sell'&&p){
       const amount=s.offer.amount;
       return ask('Say goodbye to '+p.name+'?','This will move '+esc(p.name)+' out of your collection and into a new home.',()=>{
         s.coins+=amount;unlist(p.id);s.pets=s.pets.filter(t=>t.id!==p.id);track('sold');
         save();shop();sound('yay');burst(9);toast('Sold for '+amount+' coins!');
       },'Sell',shop,'<div class="portrait">'+photo(p)+'</div>');
     }
     save();shop();
   }
 }
 Object.assign(SQ,{explore,startHunt,furnish,buy,list,unlist,shop});
 if(s.open&&!s.offer&&shelf().length)arrival=setTimeout(shopper,3000);
})();
