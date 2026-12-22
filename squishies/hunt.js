// On trips the room itself doubles as a small treasure hunt.
(() => {
  'use strict';
  const ink='#643f62';
  const art = (body) => '<svg viewBox="0 0 100 100" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+body+'</svg>';
  const face = '<g fill="'+ink+'"><ellipse cx="39" cy="49" rx="3" ry="4"/><ellipse cx="61" cy="49" rx="3" ry="4"/></g><path d="M46 52q4 6 8 0" stroke="'+ink+'" stroke-width="2.6" fill="none"/><g fill="#ff92ae"><ellipse cx="34" cy="55" rx="5" ry="2.6"/><ellipse cx="66" cy="55" rx="5" ry="2.6"/></g>';
  const wrapped = art(`
    <path d="M34 45L9 26 5 44 10 56 6 77 35 59M66 45L91 26 95 44 90 56 94 77 65 59" fill="#fa6597" stroke="#fff" stroke-width="4"/>
    <path d="M31 49L13 43 14 55ZM68 49L87 43 86 55Z" fill="#d64782"/>
    <circle cx="50" cy="51" r="30" fill="#ec508c" stroke="#fff" stroke-width="3"/>
    <circle cx="50" cy="48" r="28" fill="#ff8ca9"/>
    <path d="M48 48c9-7 13 6 5 10-20 10-23-30 4-26 14 2 22 18 15 32M26 59Q23 40 40 30" fill="none" stroke="#fff3da" stroke-width="7"/>
    <ellipse cx="39" cy="31" rx="7" ry="4" fill="#fff"/>`);
  const sweets = [
    art('<path d="M50 85C-43 24 38-9 50 30 68-9 143 24 50 85Z" fill="#ff5a88" stroke="#fff" stroke-width="4"/><ellipse cx="29" cy="29" rx="7" ry="5" fill="#ffbbc8"/>'+face),
    art('<circle cx="50" cy="50" r="38" fill="#b96948" stroke="#fff" stroke-width="4"/><circle cx="50" cy="46" r="34" fill="#ffd483"/><path d="M30 33h5M59 26h4M28 61h4M48 68h7M69 41h5" stroke="#985639" stroke-width="7"/>'+face),
    art('<path d="M15 47Q5 71 32 72C19 87 44 91 50 78C61 94 81 78 68 72C97 70 85 44 76 41A11 11 0 1 0 54 30H46A11 11 0 1 0 24 41Q17 40 15 47Z" fill="#64dca4" stroke="#fff" stroke-width="4"/><ellipse cx="34" cy="32" rx="6" ry="4" fill="#b7ffdf"/>'+face),
    art('<circle cx="50" cy="50" r="37" fill="#ad81ed" stroke="#fff" stroke-width="4"/><circle cx="50" cy="50" r="14" fill="#fff2dc" stroke="#9561bc" stroke-width="5"/><path d="M25 39l4 3M62 69l6-4M47 22l-5 5M30 66l6 4M68 34l6 3" stroke="#ffe899" stroke-width="6"/>')
  ];
  const star = art(`<path d="M43 14Q50 0 57 14L68 33 88 37Q100 40 90 51L76 65 79 83Q80 96 68 89L50 79 32 89Q20 96 21 83L24 65 10 51Q0 40 12 37L32 33Z" stroke="#fff" fill="#ffb33e" stroke-width="4"/>
    <path d="M47 15Q50 9 53 15L64 35 90 41 72 60 75 81 50 69 25 81 28 60 10 41 36 35Z" fill="#ffeb75"/>
    <path d="M42 32l7-12" stroke="white" stroke-width="5"/>`);
  const shell = art(`<path d="M39 83L10 55Q-2 37 16 34Q16 20 32 24Q36 14 50 14Q64 14 68 24Q84 20 84 34Q102 37 90 55L61 83Z" stroke="#fff" stroke-width="4" fill="#ffb5cf"/>
    <path d="M20 40L42 76M34 29L46 75M50 21V78M66 29L54 75M80 40L58 76" stroke="#fff1eb" stroke-width="7"/>
    <path d="M33 81Q50 72 67 81" stroke="#e777ab" stroke-width="8" fill="none"/>`);
  const pearl = art(`<ellipse cx="50" cy="70" rx="39" ry="17" fill="#eea2d1" stroke="#fff" stroke-width="4"/>
    <ellipse cx="50" cy="66" rx="34" ry="13" fill="#cf78b6"/>
    <circle cx="50" cy="45" r="30" fill="#b594eb" stroke="#fff" stroke-width="3"/>
    <circle cx="50" cy="41" r="27" fill="#b8effe"/><circle cx="50" cy="39" r="24" fill="#fff6ff"/>
    <ellipse cx="38" cy="32" rx="9" ry="6" fill="#fff"/>`+face);
  const crab = art(`<path d="M38 58L17 50M62 58L83 50M25 66L17 76M75 66L83 76M36 68L30 79M64 68L70 79" stroke="#db574f" stroke-width="5"/><path fill="#f87d6b" d="M7 24V46C32 62 35 36 28 29L17 40ZM93 24V46C68 62 65 36 72 29L83 40Z"/><ellipse cx="50" cy="56" rx="28" ry="18" fill="#ffa788"/>`+face);
  const names=['pink','blue','purple','orange'];
  const blooms=['#ff658c','#36b6ea','#ad7cf2','#ff9333'].map((fill,i) => {
    let petals='';
    for(let p=0;p<5+i;p++)petals+='<ellipse cx="50" cy="29" rx="'+(16-i)+'" ry="19" fill="'+fill+'" transform="rotate('+(p*360/(5+i))+' 50 50)"/>';
    return art(petals+'<circle cx="50" cy="50" r="20" fill="#fff2a2"/>'+face);
  });
  function shuffle(items) {
    for(let i=items.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [items[i],items[j]]=[items[j],items[i]];
    }
    return items;
  }

  SQ.hunt = function hunt(place, done){
    const candy=place===1, moon=place===2, beach=place===3, garden=place===4;
    const title=['','Candy pairs','Star trail','Hidden pearls','Flower bouquet'][place];
    const goal=candy||beach?4:8;
    const deck=shuffle(moon?[1,2,3,4,5,6,7,8]:[0,1,2,3,0,1,2,3]);
    const order=shuffle(deck.slice());
    const pet=SQ.current();
    let score=0, first=null, timer, locked=false;
    const page=SQ.panel(title,`
      <div class="hunt">
        <div class="scene" data-place="${place}"></div>
        <div class="huntGuide">
          ${SQ.photo(pet)}
          <div class="huntTip" role="status"><span></span><b></b></div>
        </div>
        <div class="huntField">${deck.map((key,i)=>{
          const label=candy?'Candy '+(i+1):moon?'Star '+key:beach?'Shell '+(i+1):names[key]+' flower';
          const pic=candy?wrapped:moon?star+'<strong>'+key+'</strong>':beach?shell:blooms[key];
          return '<button class="huntPick" data-act="find" data-val="'+i+'" aria-label="'+label+'" style="--delay:-'+(Math.random()*5)+'s">'+pic+'</button>';
        }).join('')}</div>
      </div>`,pick,{size:'stage'});
    const tip=page.querySelector('.huntTip span'),progress=page.querySelector('.huntTip b');
    const targets=page.querySelectorAll('.huntPick');
    function prompt(){
      progress.textContent=score+' / '+goal;
      if(score===goal){
        tip.textContent=['','All matched!','You lit the sky!','Four pearls!','A lovely bouquet!'][place];
      }else if(garden){
        tip.innerHTML='Pick a '+names[order[score]]+' flower '+blooms[order[score]];
      }else{
        tip.textContent=candy?'Find matching pairs!':moon?'Tap star '+(score+1)+' next!':'Find four pearls!';
      }
    }
    function pick(act,slot,b){
      if(act!=='find'||locked||first===b||b.disabled)return;
      const key=deck[slot];
      if(candy){
        b.innerHTML=sweets[key];
        b.setAttribute('aria-label',['Heart','Cookie','Gummy bear','Donut'][key]);
        b.classList.add('open');
        if(!first){first=b;tip.textContent='Find its twin!';return;}
        if(key!==deck[first.dataset.val]){
          locked=true;
          tip.textContent='Try another pair!';
          timer=setTimeout(()=>{
            for(const card of [first,b]){
              card.innerHTML=wrapped;
              card.classList.remove('open');
              card.setAttribute('aria-label','Candy '+(+card.dataset.val+1));
            }
            first=null;locked=false;prompt();
          },820);
          return;
        }
        first.disabled=true;first=null;
      }
      if(beach){
        b.disabled=true;
        b.classList.add('open');
        b.innerHTML=key%2?pearl:crab;
        b.setAttribute('aria-label',key%2?'Pearl':'Crab');
        if(!(key%2)){
          SQ.sound('splash');tip.textContent='Hello, little crab!';
          return;
        }
      }
      if((moon&&key!==score+1)||(garden&&key!==order[score])){
        b.animate([{rotate:'0deg'},{rotate:'-12deg'},{rotate:'12deg'},{rotate:'0deg'}],{duration:300});
        SQ.sound('tap',.68);
        return;
      }
      b.disabled=true;
      score++;
      SQ.sound('note',1+score/10);
      const box=b.getBoundingClientRect();
      SQ.burst(27,100*(box.left+box.width/2)/innerWidth,100*(box.top+box.height/2)/innerHeight,5);
      prompt();
      if(score===goal){
        locked=true;
        timer=setTimeout(done,810);
      }
    }
    prompt();
    SQ.cleanup(()=>clearTimeout(timer));
  };
})();
