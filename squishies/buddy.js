// Conversations are local and disappear on exit. Only game activities go into the pet's memories.
window.Buddy = (() => {
  'use strict';
  const make = (parent, tag, cls, text) => {
    const el = document.createElement(tag);
    el.className = cls;
    if (text) el.textContent = text;
    parent.append(el);
    return el;
  };
  const paths = {
    talk:'M12 2Q9 2 9 5V11A3 3 0 0 0 15 11V5Q15 2 12 2ZM5 10a7 7 0 0 0 14 0M12 17V22M8 22H16',
    send:'M3 3L22 12 3 21 6 12ZM6 12H14',
    back:'M9 4L3 10 9 16M3 10H15A6 6 0 0 1 21 16Q21 21 14 21',
    next:'M15 4L21 10 15 16M21 10H9A6 6 0 0 0 3 16Q3 21 10 21',
    clear:'M3 6H21M9 6V3H15V6M5 6L6 21H18L19 6M10 10V17M14 10V17',
    save:'M5 3H16L21 8V19Q21 21 19 21H5Q3 21 3 19V5Q3 3 5 3ZM8 3V9H15V3M7 21V15H17V21',
    album:'M4 4H20Q22 4 22 6V18Q22 20 20 20H4Q2 20 2 18V6Q2 4 4 4ZM2 17L9 10 15 16 18 13 22 17M17 8H16',
    wax:'M4 15L16 3L21 8L9 20L3 21ZM5 14L10 19M13 6L18 11',
    rainbow:'M2 17V15A10 10 0 0 1 22 15V17M6 17V15A6 6 0 0 1 18 15V17M10 17V15A2 2 0 0 1 14 15V17',
    heart:'M12 21C-8 9 7 -2 12 7C17 -2 32 9 12 21Z',
    erase:'M11 21H8L3 16Q2 15 3 14L15 2 22 9 10 21M8 9L15 16M9 21H22'
  };
  function button(parent, label, action, cls='', icon='') {
    const b = make(parent,'button', 'bu-btn '+cls);
    b.type = 'button';
    b.setAttribute('aria-label',label);
    b.title = label;
    if (icon) b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[icon]+'"/></svg>';
    if ((!icon || cls.includes('bu-label')) && !cls.includes('bu-icon')) make(b, 'span','',label);
    b.onclick = action;
    return b;
  }

  function sheet(root, title, detail) {
    const overlay = make(root, 'div', 'bu-overlay');
    const box = make(overlay, 'div', 'bu-sheet');
    box.setAttribute('role','dialog');
    box.setAttribute('aria-label',title);
    make(box,'h3','',title);
    if (detail) make(box,'p','',detail);
    return {overlay,box,close:() => overlay.remove()};
  }

  function conversation(pet) {
    let round = 0, joke = 0, clue = 0, memory = 0, story = '';
    const jokes = [
      'How do squishies say hello? They give each other a high squish!',
      'What’s a donut’s favorite game? Hide-and-go-peek through the hole!',
      'What do clouds wear under their raincoats? Thunderwear!',
      'Why did the teddy bear skip dessert? It was stuffed!',
      'What do you call a sleeping dinosaur? A dino-snore!'
    ];
    const riddles = [
      ['I have a hole in the middle and sprinkles on top. What am I?', 'Donut', 'Cloud', 'Bubble'],
      ['You can blow me, but a little poke makes me pop!', 'Bubble', 'Flower', 'Snowflake'],
      ['I have keys, but I can’t open doors. What am I?', 'Piano', 'Teddy bear', 'Rainbow'],
      ['I follow you in the sun. I disappear in the dark!', 'Shadow', 'Crayon', 'Kitten'],
      ['I wear my seeds on the outside. I’m red with a green hat!', 'Strawberry', 'Apple', 'Watermelon']
    ];
    const choices = ['Our memories','Tell a joke','A riddle','Story time'];
    const say = (text, options = choices) => ({text, options});
    // Take a snapshot so earning a new memory while chatting cannot skip a turn.
    const all = [...(pet.memories || [])].reverse();
    const recall = (prompt) => {
      if (!all.length) {
        story = 'again';
        return say('Our first adventure is still a surprise! How about a riddle?',['A riddle','Story time','Tell a joke']);
      }
      const terms = prompt.split(' ').filter(w=>w.length>2 && !/^(another|with|our|remember|what|did|you|and|the|memory|memories)$/.test(w));
      const found = all.findIndex(line=>terms.some(w=>line.toLowerCase().includes(w)));
      if (found>=0) memory=found;
      const action = all[memory++ % all.length].replace(/[.!]+$/,'');
      return say('Remember when we '+action+'? I still get a little wiggle thinking about it!',
        [all.length > 1 ? 'Another memory' : 'A riddle','Tell a joke','Story time']);
    };
    const intro = () => {
      story='start';
      return say('Hi, it’s me, '+pet.name+'! Want to make up a story together?');
    };
    function answer(text) {
      const s = text.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
      const yes = /^(ok|okay|yes|yep|yeah|sure|please|lets|all right)\b/.test(s);
      const phase = story;
      story = '';
      if (/\b(riddle|guess|next one|next puzzle)\b/.test(s) || (yes && phase==='again')) {
        const [question, ...picks] = riddles[clue];
        const rotate = Math.floor(Math.random()*3);
        story = 'riddle';
        return say(question, [...picks.slice(rotate),...picks.slice(0,rotate)]);
      }
      if (phase === 'riddle') {
        const [,right,...wrong] = riddles[clue];
        const guess = s.replace('doughnut','donut');
        if (guess.includes(right.toLowerCase()) || /give up|dont know|answer|no idea/.test(guess)) {
          clue = (clue+1) % riddles.length;
          story = 'again';
          return say((guess.includes(right.toLowerCase()) ? 'You got it! ' : 'My answer was ') +right+'! Ready for another?', ['Next puzzle','Story time','Tell a joke']);
        }
        if (wrong.some(w=>guess.includes(w.toLowerCase()))) {
          story = 'riddle';
          return say('Ooh, close! Pick one of these.',[...wrong.filter(w=>!guess.includes(w.toLowerCase())),right]);
        }
      }
      if (/\b(memory|memories|remember|did we|have we|yesterday)\b/.test(s) && !/name/.test(s)) return recall(s);
      if (/\b(story|adventure|tale)\b/.test(s) || (yes && phase==='start')) {
        story = 'path';
        return say('We found a tiny door in a strawberry. Inside, two paths! Which way?', ['Bubble river','Candy forest']);
      }
      if (phase==='path' && /river|bubble|candy|forest/.test(s)) {
        const river = /river|bubble/.test(s);
        story = river ? 'river' : 'forest';
        return river ?
          say('We float down the river in a teacup. A baby dragon lost her spark. How can we help?', ['Give a hug','Sing a song','Make her laugh']) :
          say('We sneak under the lollipop trees. A fox is stuck in a giant donut! What should we do?', ['Eat the donut','Roll it home','Use magic']);
      }
      if (phase==='forest' && /eat|roll|magic/.test(s)) {
        const action = /eat/.test(s) ? 'We nibble a little door.' : /roll/.test(s) ? 'We roll it down a hill. Boing! The fox bounces out.' : 'Our spell turns the donut into a pile of sprinkles!';
        return say(action+' The fox is free! He gives us a ride home on his fluffy tail.', ['Story time','A riddle','Tell a joke']);
      }
      if (phase==='river' && /hug|sing|song|laugh|tickle/.test(s)) {
        const action = /hug/.test(s) ? 'Our hug warms her up.' : /sing|song/.test(s) ? 'She hums along with us.' : 'She giggles so hard she hiccups!';
        return say(action+' Poof! A golden spark flies out and lights up the river. We did it!', ['A riddle','Tell a joke','Our memories']);
      }
      if (/\b(joke|funny|laugh|silly)\b/.test(s)) return say(jokes[joke++%jokes.length], ['Another joke','A riddle','Story time']);
      if (/\b(name|who are you|what are you|yourself)\b/.test(s)) return say('I’m '+pet.name+', your very own little squishy! I remember the things we do together.');
      if (/\b(scared|worried|hurt|sad|tired|cry|angry|upset|lonely|bad)\b/.test(s)) {
        story = 'hug';
        return say('I’m here for a gentle squeeze. Tell someone you trust how you feel, too. Want a hug?', ['A hug','Tell a joke','Story time']);
      }
      if (/\b(hug|love|cuddle|friend|cute|kiss|squeeze|squish)\b/.test(s) || (yes && phase==='hug')) return say('One big squishy hug, coming right up! Squeeeeeze!');
      if (/\b(magic|power|powers|fly|snow|invisible|flower|rainbow)\b/.test(s)) return say(pet.powers?.length ?
        'I know '+pet.powers.join(', ')+'! Find my magic in Powers.' : 'Play with me to help my magic grow! I can learn seven powers.');
      if (/\b(hello|hi|hey|hiya|howdy|morning)\b/.test(s)) return intro();
      if (/\b(bye|goodbye|goodnight|sleep|bedtime)\b/.test(s)) return say('See you soon! I’ll be dreaming about clouds made of sprinkles.');
      if (/\b(happy|how are|feel|great|good|excited|nice|yay)\b/.test(s)) {
        story='again';
        return say('I’m so happy my cheeks are bouncing! Want to try a riddle?', ['A riddle','Story time','Tell a joke']);
      }
      if (/\b(art|draw|crayon|paint|picture)\b/.test(s)) return say('Let’s draw a flying donut! You can turn me into a crayon and draw with me.');
      if (/\b(eat|snack|food|hungry|apple|pizza|strawberry|cake)\b/.test(s)) return say('I like little snacks. Could we have a picnic with a cake as big as a house?');
      if (/\b(color|colour|pink|blue|red|green|yellow|purple)\b/.test(s)) return say('I like all the colors! Especially the pink you see in a sunset.');
      if (/\b(play|do you|can we|game|hide|seek|bounce|dance|bored)\b/.test(s)) return say('I’m ready to play! Shall we make up a story or try a riddle?', ['Story time','A riddle','Our memories']);
      if (/\b(thanks|thank)\b/.test(s)) return say('You’re welcome! High squish!');
      if (yes) return say('Yippee! Pick something for us to do.');
      if (/^(no|nope|nah)\b/.test(s)) return say('That’s okay! What shall we do instead?');
      return say(['I’m still learning words. Ask me my name, or try one of these!',
        'My little squishy brain needs help with that one. I do know a good joke!',
        'I’m not sure about that. Shall we think back to one of our adventures?'][round++%3]);
    }
    return {intro, answer};
  }

  function chat(host, pet, api) {
    const root = make(host,'div','bu-room bu-chat');
    const scene = make(root,'div','bu-scene');
    const avatar = make(scene,'div','bu-avatar');
    const image = make(avatar,'img','');
    image.src = pet.photo;
    image.alt = pet.name;
    make(avatar,'b','',pet.name);
    const log = make(scene,'div','bu-log');
    log.setAttribute('role','log');
    log.setAttribute('aria-label','Chat with '+pet.name);
    const options = make(root,'div','bu-options');
    const form = make(root,'form','bu-form');
    const input = make(form,'input','');
    input.placeholder = 'Say something…';
    input.autocomplete = 'off';
    input.maxLength = 120;
    input.setAttribute('aria-label','Your message');
    const engine = conversation(pet);
    let count = 0, speech = null, dispose = false, permitted = false;
    const scrollToReply = () => {
      const latest = log.lastElementChild;
      if (latest) log.scrollTop = Math.min(log.scrollHeight-log.clientHeight, latest.offsetTop-8);
    };
    const resize = new ResizeObserver(scrollToReply);
    resize.observe(log);

    function speak({text,options:replies}) {
      make(log,'div','bu-bubble',text);
      options.replaceChildren();
      replies.forEach(reply => button(options,reply,() => send(reply),'bu-prompt'));
      options.scrollLeft = 0;
      scrollToReply();
      image.getAnimations?.().forEach(a=>a.cancel());
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) image.animate?.([
        {transform:'translateY(0)'},{transform:'translateY(-6%) rotate(-4deg)'},{transform:'translateY(0)'}
      ],{duration:380,easing:'ease-out'});
    }
    function send(value) {
      if (!value.trim() || speech) return;
      make(log,'div','bu-bubble bu-player',value.trim());
      if (log.children.length > 32) { log.firstChild.remove(); log.firstChild.remove(); }
      api.sound('note',1 + Math.random()*.25);
      speak(engine.answer(value));
      if (++count===3) api.reward('had a cozy chat');
    }
    function finish() {
      if (!input.value.trim()) return input.focus();
      send(input.value);
      input.value = '';
      input.blur();
    }
    form.onsubmit = event => { event.preventDefault(); finish(); };
    const mic = button(form,'Talk out loud',voice,'','talk');
    const submit = button(form,'Send',finish,'bu-main bu-label','send');
    speak(engine.intro());

    function voice() {
      const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!Recognition) return api.toast('Voice typing isn’t available here. Try typing or tapping a reply.');
      if (speech) return speech.stop();
      if (permitted) return listen();
      const {box,close} = sheet(root,'Use the microphone?',
        'Your browser may send your voice to its speech service to turn it into words. You can check the words before you send them.');
      const row = make(box,'div','bu-actions');
      button(row,'No thanks',close);
      button(row,'Start talking',()=>{close(); permitted = true; listen();},'bu-main');
      function listen() {
        const stop = () => {
          speech = null;
          mic.classList.remove('bu-hot');
          mic.setAttribute('aria-label','Talk out loud');
          input.disabled = submit.disabled = false;
          options.inert = false;
          input.placeholder = 'Say something…';
        };
        const fail = () => {
          if (dispose) return;
          stop();
          permitted = false;
          api.toast('I couldn’t hear you. Try typing or pick a reply.');
        };
        try {
          const rec = speech = new Recognition();
          rec.lang = 'en-US';
          rec.continuous = false;
          rec.interimResults = false;
          rec.onresult = e => {
            if (rec !== speech || dispose) return;
            input.value = (input.value+' '+e.results[0][0].transcript).trim().slice(0,120);
            stop();
          };
          rec.onend = () => { if (speech===rec) stop(); };
          rec.onerror = () => { if (speech===rec) fail(); };
          input.disabled = submit.disabled = true;
          options.inert = true;
          input.placeholder = 'Listening…';
          mic.classList.add('bu-hot');
          mic.setAttribute('aria-label','Stop listening');
          rec.start();
        } catch { fail(); }
      }
    }
    return () => { dispose = true; speech?.abort(); resize.disconnect(); root.remove(); };
  }

  const W = 1120, H = 840;
  function crayon(host,pet,api) {
    const root = make(host,'div','bu-room bu-art');
    const tools = make(root,'div','bu-tools');
    const undo = button(tools,'Undo',()=>step(-1),'','back');
    const redo = button(tools,'Redo',()=>step(1),'','next');
    const clear = button(tools,'Clear paper',startOver,'','clear');
    button(tools,'Album',()=>gallery(),'bu-label bu-album','album');
    const save = button(tools,'Save',store,'bu-main bu-label','save');
    const area = make(root,'div','bu-area');
    const paper = make(area,'div','bu-paper');
    const canvas = make(paper,'canvas','');
    canvas.width = W; canvas.height = H;
    canvas.setAttribute('aria-label','Draw on the paper with '+pet.name);
    const ctx = canvas.getContext('2d');
    const base = document.createElement('canvas');
    base.width=W; base.height=H;
    const fixed = base.getContext('2d');
    const prompt = make(paper,'div','bu-draw-tip','Draw with me!');
    prompt.innerHTML += '<svg viewBox="0 0 150 40" aria-hidden="true"><path d="M4 31Q28 2 55 21C90 44 113 -12 82 8C61 26 106 47 146 9" /></svg>';
    const pencil = make(paper,'div','bu-crayon bu-new');
    pencil.innerHTML = `<svg viewBox="0 0 60 174" aria-hidden="true">
      <defs>
        <linearGradient id="bu-wax"><stop stop-color="#46064a" stop-opacity=".22"/>
        <stop offset=".33" stop-color="#fff" stop-opacity=".5"/><stop offset=".72" stop-color="#fff" stop-opacity="0"/>
        <stop offset="1" stop-color="#46064a" stop-opacity=".19"/></linearGradient>
      </defs>
      <path d="M6 15 Q30 4 54 15 L54 130 L34 171 Q30 176 26 171 L6 130Z" fill="currentColor" stroke="#55265555" stroke-width="2"/>
      <path d="M6 24 Q30 34 54 24 V124 Q30 135 6 124Z" fill="#fffcf5" opacity=".75"/>
      <path d="M6 33 Q30 43 54 33 M6 115 Q30 125 54 115" fill="none" stroke="currentColor" stroke-width="5"/>
      <path d="M6 15 Q30 4 54 15 L54 130 L34 171 Q30 176 26 171 L6 130Z" fill="url(#bu-wax)"/>
      <ellipse cx="30" cy="14" rx="23" ry="6" fill="white" opacity=".26"/>
      <path d="M28 47l3 6 6 1-5 4 1 6-5-3-6 3 1-6-5-4 7-1Z" fill="currentColor"/>
      <image x="5" y="59" width="50" height="50"/>
    </svg>`;
    pencil.querySelector('image').setAttribute('href',pet.photo);
    const reveal = make(paper,'img','bu-poof');
    reveal.alt = '';
    reveal.src = pet.photo;
    reveal.onanimationend = () => reveal.remove();
    const brushes = make(root,'div','bu-brushes');
    const palette = make(root,'div','bu-colors');
    let color = pet.color, tool = 'wax', width = 22;
    const pens = [['wax','Crayon'],['rainbow','Rainbow'],['heart','Hearts'],['erase','Eraser']];
    const pensUI = pens.map(([key, name])=>button(brushes,name,()=>{
      if (pointer!=null) return;
      tool = key;
      highlight();
      api.sound('tap');
    },'bu-pen bu-'+key,key));
    const size = button(brushes,'Change line size',()=>{
      width = width===22 ? 52 : width===52 ? 9 : 22;
      size.style.setProperty('--dot',width===52?'24px':width===22?'14px':'7px');
      size.setAttribute('aria-label','Change line size. Now '+(width===52?'thick':width===22?'medium':'thin'));
      api.sound('tap');
    },'bu-size bu-icon');
    const colors = [
      [pet.color,pet.name+' crayon'],['#f14c76','Rose'],['#ff8e40','Orange'],['#ffc625','Gold'],
      ['#45c8a2','Mint'],['#509af7','Sky'],['#9861eb','Violet'],['#573c66','Ink']
    ];
    const paints = colors.map(([hex,name],i)=>{
      const b = button(palette,name,()=>{
        if (pointer!=null) return;
        color=hex;
        if (tool!=='heart') tool='wax';
        highlight();
        api.sound('note',.9+i*.08);
      },'bu-swatch bu-icon');
      b.style.setProperty('--paint',hex);
      if (i===0) {
        const img = make(b,'img','');
        img.src=pet.photo; img.alt='';
      }
      return b;
    });
    function highlight() {
      paints.forEach((b,i)=>b.setAttribute('aria-pressed',colors[i][0]===color && (tool==='wax'||tool==='heart')));
      pensUI.forEach((b,i)=>b.setAttribute('aria-pressed',pens[i][0]===tool));
      pencil.style.color=tool==='erase'?'#a7b2cb':tool==='rainbow'?'#fb619a':color;
    }
    highlight();

    // Replay vector strokes to undo. Flatten only older strokes, so memory stays bounded.
    let pointer = null, line, pos = 0, disposed = false, album = [], rewarded = false, flatInk = false;
    const history = [];
    try {
      const saved = JSON.parse(localStorage.getItem(api.profileKey));
      if (Array.isArray(saved)) album = saved.filter(src=>typeof src==='string' && src.startsWith('data:image/jpeg;base64,'));
    } catch { /* A private tab can still draw. */ }
    function paint(c, stroke, index) {
      const [x,y,distance] = stroke.points[index];
      const [a,b] = stroke.points[index-1] || [x,y];
      const hue = Math.floor(distance*.45)%360;
      if (stroke.tool==='heart') {
        c.fillStyle = stroke.color;
        c.save(); c.translate(x,y); c.scale(stroke.width/22,stroke.width/22);
        c.beginPath(); c.moveTo(0,28);
        c.bezierCurveTo(-60,-10,-18,-46,0,-18);
        c.bezierCurveTo(18,-46,60,-10,0,28);
        c.fill(); c.restore();
        return;
      }
      c.strokeStyle=stroke.tool==='rainbow'?'hsl('+hue+',88%,65%)':stroke.tool==='erase'?'#fff':stroke.color;
      c.lineWidth=stroke.width * (stroke.tool==='erase'?2:1);
      c.lineCap='round';
      c.beginPath(); c.moveTo(a,b); c.lineTo(x+.01,y+.01); c.stroke();
    }
    function render(c, entry) {
      if (entry.blank) { c.fillStyle='#fff'; c.fillRect(0,0,W,H); }
      else if (entry.picture) c.drawImage(entry.picture,0,0,W,H);
      else for (let j=0; j<entry.points.length; j++) paint(c,entry,j);
    }
    function buttons() {
      const hasInk = pos ? !history[pos-1].blank : flatInk;
      prompt.hidden = hasInk || pointer!=null;
      undo.disabled = !pos || pointer!=null;
      redo.disabled = pos===history.length || pointer!=null;
      clear.disabled = save.disabled = !hasInk || pointer!=null;
      save.querySelector('span').textContent='Save';
    }
    function step(change) {
      if (pointer!=null) return;
      pos = Math.max(0,Math.min(history.length,pos+change));
      ctx.drawImage(base,0,0);
      for (let i=0;i<pos;i++) render(ctx,history[i]);
      buttons();
    }
    function commit(entry) {
      history.length=pos;
      history.push(entry);
      if (history.length>48) {
        const oldest = history.shift();
        flatInk = !oldest.blank;
        render(fixed,oldest);
      }
      pos=history.length;
      buttons();
    }
    function startOver() {
      if (pointer!=null) return;
      commit({blank:true});
      render(ctx,{blank:true});
      api.sound('tap');
    }
    render(fixed,{blank:true});
    step(0);

    function move(event) {
      if (event.pointerId!==pointer) return;
      const rect = canvas.getBoundingClientRect();
      const x = W * (event.clientX-rect.left)/rect.width;
      const y = H * (event.clientY-rect.top)/rect.height;
      const last = line.points[line.points.length-1];
      const d = last ? Math.hypot(x-last[0],y-last[1]) : 0;
      pencil.style.left = x/W*100+'%';
      pencil.style.top = y/H*100+'%';
      if (last && d<(line.tool==='heart'?line.width*3:.95)) return;
      line.points.push([x,y,(last?.[2]||0)+d]);
      paint(ctx,line,line.points.length-1);
    }
    canvas.onpointerdown = e=>{
      if (pointer!=null || e.button!==0) return;
      e.preventDefault();
      reveal.remove();
      pointer = e.pointerId;
      canvas.setPointerCapture(pointer);
      line = {tool,color,width,points:[]};
      pencil.classList.remove('bu-new');
      pencil.classList.add('bu-drawing');
      move(e);
      buttons();
    };
    canvas.onpointermove=move;
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
      if (pointer!==e.pointerId) return;
      pointer=null;
      pencil.classList.remove('bu-drawing');
      pencil.style.top = pencil.style.left = '';
      commit(line);
    };

    function updateAlbum(next) {
      try {
        localStorage.setItem(api.profileKey,JSON.stringify(next));
        album = next;
        return true;
      } catch {
        api.toast('No room to save. You can still draw and open your album.');
        return false;
      }
    }
    function store() {
      if (pointer!=null) return;
      if (album.length>=8) return gallery(true);
      const thumbnail = document.createElement('canvas');
      thumbnail.width = 560; thumbnail.height = 420;
      thumbnail.getContext('2d').drawImage(canvas,0,0,560,420);
      const photo=thumbnail.toDataURL('image/jpeg',.82);
      if (album.includes(photo)) return api.toast('This picture is already in your album!');
      if (!updateAlbum([photo,...album])) return;
      save.querySelector('span').textContent='Saved';
      api.sound('yay');
      api.toast('Saved in your album!');
      if (!rewarded) { rewarded = true; api.reward('drew a picture together'); }
    }
    function gallery(full=false) {
      if (pointer!=null) return;
      const {box,close} = sheet(root,'My album · '+album.length+'/8',
        full?'Your album is full. Remove a picture to make room.':
          album.length?'Pick a picture to draw on a copy.':'Save a picture to keep it here.');
      box.classList.add('bu-gallery');
      const grid=make(box,'div','bu-grid');
      album.forEach((src,i)=>{
        const row = make(grid,'div','bu-photo');
        const select=button(row,'Open picture '+(i+1),()=>{
          if (!img.naturalWidth || disposed) return;
          commit({picture:img});
          ctx.drawImage(img,0,0,W,H);
          close();
        },'bu-open bu-icon');
        const img=make(select,'img','');
        img.src=src; img.alt='';
        button(row,'Remove picture '+(i+1),()=>{
          close();
          const check = sheet(root,'Remove this picture?','This will erase it from your album.');
          const preview=make(check.box,'img','bu-preview');
          preview.src=src; preview.alt='';
          const row=make(check.box,'div','bu-actions');
          button(row,'Keep it',()=>{check.close();gallery();});
          button(row,'Remove',()=>{
            updateAlbum(album.filter((_,j)=>i!==j));
            check.close();gallery();
          },'bu-main');
        },'bu-remove','clear');
      });
      button(box,'Back to drawing',close,'bu-main');
    }
    api.sound('magic');
    return ()=>{ disposed = true; root.remove(); };
  }
  return {chat,crayon};
})();
