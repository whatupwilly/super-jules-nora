// Each trip starts with the toy in play. Store compact ids, never pictures or
// browser objects, so the album is local and each player's saves stay small.
'use strict';
window.Travel = function Travel({pop,burst,data,save}) {
  const $ = id => document.getElementById(id);
  const mobile = $('mobile'), apps = $('apps'), outing = $('outing'), host = $('trip');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const places = [
    {id:'bay', name:'Seashell Bay', find:'shells', treasure:'shell', prize:'sandcastle', trick:'Wave jump'},
    {id:'snow', name:'Snowy Peak', find:'snowflakes', treasure:'flake', prize:'snowman', trick:'Snow day'},
    {id:'candy', name:'Candy Town', find:'candies', treasure:'sweet', prize:'cake', trick:'Candy dance'},
    {id:'moon', name:'Starry Moon', find:'stars', treasure:'star', prize:'rocket', trick:'Moon jump'}
  ];
  const locals = [
    {name:'Coral',color:'#30dfdb',ears:'cat',accessory:'bow',eyes:'sparkle',mouth:'cat'},
    {name:'Flurry',color:'#b3f0ff',print:'stars',ears:'bear',eyes:'wink',mouth:'smile'},
    {name:'Taffy',color:'#ff90c6',print:'sprinkles',ears:'bunny',eyes:'sparkle',mouth:'tongue'},
    {name:'Orbit',color:'#9974ee',print:'galaxy',ears:'cat',accessory:'glasses',eyes:'sparkle',mouth:'open'}
  ].map((pet,i) => ({...pet,id:'local'+i,alive:true,feel:'jiggly',shape:'dumpling'}));
  const all = Surprises.toys.concat(locals);
  const byId = id => all.find(t => t.id===id);
  const defaults = ['Mama','Papa','Bean'];
  const short = (value,n=16) => typeof value==='string' ? value.trim().slice(0,n) : '';
  const previous = data.journeys;
  const family = Surprises.toys.map(t => defaults.map((s,i) => short(previous?.family?.[t.id]?.[i],14) || s));
  const met = locals.filter(t => previous?.met?.includes?.(t.id)).map(t => t.id);
  const stamps = Array.isArray(previous?.stamps) ? previous.stamps.filter(c =>
    c && places.some(p => p.id===c.theme) && short(c.name) && byId(c.mine) && byId(c.buddy) && byId(c.friend)
  ) : [];
  data.journeys = {family,met,stamps};
  let toy, buddy, companion, stop, returnFocus;
  function el(tag,cls,text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text!=null) node.textContent = text;
    return node;
  }
  function button(cls,label,action) {
    const b = el('button',cls,label);
    b.type = 'button';
    b.onclick = () => {pop();action();};
    return b;
  }
  function picture(pet) {
    const img = new Image();
    img.alt = '';
    img.src = Toy.thumb(pet);
    return img;
  }
  function badge(id) {
    const i = el('i','souvenir '+id);
    i.setAttribute('aria-hidden','true');
    if (id==='star') i.innerHTML=icon('star');
    return i;
  }

  // The phone is a real modal. Back goes up a page, Close returns to play.
  $('hangUp').onclick = () => mobile.close();
  $('upPage').onclick = main;
  mobile.onclick = e => {
    if (e.target===mobile) {
      const r = mobile.getBoundingClientRect();
      if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) mobile.close();
    }
  };
  function page(title,view) {
    apps.replaceChildren();
    $('mobileTitle').textContent=title;
    $('upPage').hidden = view==='main';
    mobile.dataset.page = view;
    if (!mobile.open) mobile.showModal();
    apps.scrollTop = 0;
  }
  function main() {
    page(toy.name+'’s phone','main');
    const shortcuts = el('div','shortcuts');
    const home = button('goHome','My family',homeVisit);
    home.id = 'family';
    home.prepend(el('i','homePhoto'));
    const cards = button('goCards','Postcards',album);
    cards.id='postcards';
    const stack = el('i','postmark');
    stack.innerHTML = icon('heart');
    cards.prepend(stack);
    shortcuts.append(home,cards);
    const booking = el('div','boarding');
    const head = el('h3',null,'Fly together');
    head.prepend(badge('plane'));
    const passengers = button('passengers',null,contacts);
    passengers.id='companions';
    passengers.setAttribute('aria-label','Choose a flying buddy');
    passengers.append(picture(toy),picture(buddy),el('span',null,'Change'));
    booking.append(head,passengers);
    const grid = el('div','destinations');
    for (const place of places) {
      const b = button('spot',null,()=>fly(place));
      b.dataset.place = place.id;
      b.append(el('span',null,place.name));
      grid.append(b);
    }
    const custom = button('custom-trip','Make up a place',invent);
    custom.prepend(badge('star'));
    apps.append(shortcuts,booking,grid,custom);
  }
  function contacts() {
    page('Fly with…','friends');
    const list = el('div','contacts');
    const candidates = all.filter(t => t!==toy && (t===companion || data.counts[t.id] || met.includes(t.id)));
    for (const t of candidates) {
      const b = button('passenger',t.name,()=>{buddy=t;main();});
      b.prepend(picture(t));
      b.setAttribute('aria-pressed',String(t===buddy));
      list.append(b);
    }
    apps.append(list,el('p',null,'Meet new friends on trips to invite them here.'));
  }
  function invent() {
    page('Make up a place','invent');
    const form = el('form','make-trip');
    const input = el('input');
    input.placeholder='Name your place';
    input.required=true;
    input.maxLength=16;
    input.autocomplete='off';
    input.setAttribute('aria-label','Name your place');
    const grid = el('div','destinations');
    let theme;
    function select(place) {
      theme=place;
      for (const b of grid.children) b.setAttribute('aria-pressed',String(b.dataset.place===theme.id));
    }
    for (const place of places) {
      const b = button('spot',null,()=>select(place));
      b.dataset.place=place.id;
      b.append(el('span',null,place.name));
      grid.append(b);
    }
    select(places[0]);
    const go=el('button','action','Take off!');
    go.prepend(badge('plane'));
    form.append(input,el('h3',null,'Pick the scenery'),grid,go);
    form.onsubmit=e=>{
      e.preventDefault();
      const name=short(input.value);
      if (!name) {input.focus();return;}
      pop();fly({...theme,name});
    };
    apps.append(form);
  }
  function album() {
    page('Postcards','cards');
    if (!stamps.length) {
      apps.append(badge('plane'),el('p',null,'Fly to a new place to bring home a postcard!'),button('action','Choose a trip',main));
      return;
    }
    for (const card of stamps) {
      const b = button('postcard',null,()=>fly({...places.find(p=>p.id===card.theme),name:card.name}));
      b.dataset.place = card.theme;
      b.setAttribute('aria-label','Fly to '+card.name);
      const shot=el('div','snapshot');
      shot.append(...[card.mine,card.buddy,card.friend].map(id=>picture(byId(id))));
      if (card.done) shot.append(badge(places.find(p=>p.id===card.theme).prize));
      b.append(shot,el('span',null,card.name),badge('plane'));
      apps.append(b);
    }
  }
  function chooseView(view) {
    mobile.close();
    stop?.();
    stop=null;
    host.replaceChildren();
    for (const id of ['seats','table','garden']) $(id).inert=true;
    outing.dataset.view=view;
    outing.hidden=false;
    $('album').hidden=true;
    $('reopen').hidden=view==='flight';
    $('outingBack').focus({preventScroll:true});
  }
  function homeVisit() {
    chooseView('family');
    stop=Family({host,toy,burst,pop,names:family[toy.id],onRename(i,name) {
      family[toy.id][i]=name;
      save();
    }});
  }
  function fly(place) {
    chooseView('flight');
    stop=Flight({host,toy,buddy,destination:place.name,pop,burst,arrive:()=>land(place)});
  }
  function land(place) {
    chooseView('visit');
    const index=places.findIndex(p=>p.id===place.id);
    const friend=locals[index]===buddy ? locals[(index+1)%locals.length] : locals[index];
    if (!met.includes(friend.id)) met.push(friend.id);
    const old = stamps.findIndex(s=>s.name===place.name && s.theme===place.id);
    const card = {theme:place.id,name:place.name,mine:toy.id,buddy:buddy.id,friend:friend.id,done:old>=0 && !!stamps[old].done};
    if (old>=0) stamps.splice(old,1);
    stamps.unshift(card);
    save();
    stop=visit(place,friend,card);
  }
  $('reopen').onclick = main;
  $('outingBack').onclick = () => {
    stop?.();stop=null;
    host.replaceChildren();
    outing.hidden=true;
    $('reopen').hidden=true;
    $('album').hidden=false;
    for (const id of ['seats','table','garden']) $(id).inert=false;
    (returnFocus?.offsetWidth ? returnFocus : $('album')).focus({preventScroll:true});
    pop();
  };
  function phone(pet,guest) {
    returnFocus=document.activeElement;
    toy=pet;
    const unlocked=Surprises.toys.filter(t=>data.counts[t.id] && t!==toy);
    companion=guest && guest!==pet ? guest : unlocked[0] || locals[0];
    buddy=companion;
    pop(); main();
  }

  // No timer at the destination. Any squishy can help gather the three
  // pieces, and the group can keep playing after finishing the postcard.
  function visit(place,friend,card) {
    const scene=el('div','holiday');
    scene.dataset.place=place.id;
    const title=el('h2',null,place.name);
    const message=el('div','holidayHint');
    message.setAttribute('role','status');
    const tokens=el('div','treasures');
    const party=el('div','travelers');
    const nav=el('nav','holidayNav');
    const group=button('action mint',place.trick,trick);
    group.id='trick';
    const again=button('action','Fly again',main);
    again.prepend(badge('plane'));
    nav.append(group,again);
    scene.append(title,message,party,tokens,nav);
    host.append(scene);
    const models=[], members=[], timers=new Set();
    function later(ms,fn) {
      const id=setTimeout(()=>{timers.delete(id);fn();},ms);
      timers.add(id);
    }
    function cue(line) { message.textContent=line; }
    for (const p of [toy,buddy,friend]) {
      const member=el('div','traveler');
      const body=el('div','travelToy');
      body.tabIndex=0;
      body.setAttribute('role','button');
      body.setAttribute('aria-label','Squish '+p.name);
      const name=el('span',null,p.name);
      if (p===friend) name.prepend(badge('star'));
      member.append(body,name);party.append(member);
      const view=Toy.mount(body,p,react);
      function react(kind) {
        pop();
        if (kind==='poke') view.react('squeeze');
        if (p===friend) cue('I’m '+friend.name+'! Let’s play!');
        else cue(p.name+' loves '+place.name+'!');
      }
      body.onkeydown=e=>{
        if (e.key==='Enter' || e.key===' ') {
          e.preventDefault();
          if (!e.repeat) react('poke');
        }
      };
      models.push(view);members.push(member);
    }

    let score;
    function gather() {
      score=0;
      tokens.replaceChildren();
      cue('Help '+friend.name+' find 3 '+place.find+'!');
      for (let i=0;i<3;i++) {
        const token=button('token',null,()=>{
          if (token.disabled) return;
          token.disabled=true;
          const a=token.getBoundingClientRect(), b=members[i].getBoundingClientRect();
          const dx=b.x+b.width/2-a.x-a.width/2,dy=b.y+b.height/2-a.y-a.height/2;
          if (!reduced.matches) token.animate([{transform:'none'},{transform:'translate('+dx+'px,'+dy+'px) scale(.2)',opacity:0}],
            {duration:320,fill:'forwards',easing:'ease-in'});
          else token.hidden=true;
          score++;
          cue(score+' of 3!');
          const done=score===3;
          later(reduced.matches?0:320,()=>{
            token.remove();
            models[i].react('jump');
            if (done) {
              card.done=true;save();
              const prize=button('prize',null,gather);
              prize.append(badge(place.prize));
              prize.setAttribute('aria-label','Play again');
              tokens.append(prize);
              burst(prize,true);
              cue('A '+place.prize+' for our postcard!');
              models.forEach(m=>m.react('jump'));
            }
          });
        });
        token.dataset.slot=i+1;
        token.setAttribute('aria-label','Collect '+place.treasure+' '+(i+1));
        token.append(badge(place.treasure));
        tokens.append(token);
      }
    }
    let playing=false;
    function trick() {
      if (playing) return;
      playing=true;
      const moon=place.id==='moon', snow=place.id==='snow', cake=place.id==='candy';
      cue(moon?'How high can we go?':snow?'Catch a snowflake!':cake?'Twirl together!':'Here comes a wave!');
      models.forEach((model,i)=>{
        later(reduced.matches ? 0 : i*190,()=>{
          pop();
          model.react(reduced.matches?'poke':cake?'spin':snow?'squeeze':'jump');
          if (reduced.matches) return;
          if (moon || place.id==='bay') {
            const path=Array.from({length:25},(_,n)=>{
              const t=n/24;
              return {translate:'0 '+(-4*t*(1-t)*(moon?20:8))+'dvh'};
            });
            members[i].animate(path,{duration:moon?1400:740});
          }
          if (cake) burst(members[i]);
        });
      });
      if (!reduced.matches && snow) {
        for (let i=0;i<32;i++) {
          const flake=badge('flake');
          flake.classList.add('snowfall');
          flake.style.left=Math.random()*98+'%';
          scene.append(flake);
          flake.animate([{translate:'0 -8dvh'},{translate:'5vw 82dvh',rotate:'190deg',opacity:0}],
            {delay:i*34,duration:1400+Math.random()*500,fill:'both'}).onfinish=()=>flake.remove();
        }
      }
      if (!reduced.matches && place.id==='bay') {
        const surf=el('div','surf');scene.insertBefore(surf,party);
        later(1600,()=>surf.remove());
      }
      later(1900,()=>{
        playing=false;
        cue(score<3?'Find '+(3-score)+' more!':'Tap the '+place.prize+' to play again!');
      });
    }
    gather();
    return () => {
      for (const timer of timers) clearTimeout(timer);
      models.forEach(model=>model.destroy());
      scene.remove();
    };
  }
  return {phone};
};
