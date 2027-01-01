// The three painted school horses and the custom coat use 1402 × 1122 art.
// Anchors follow each face, back and hoof. These points also drive touch targets.
window.stableArt = (() => {
  'use strict';
  const maple = {
    feet:[[290,1066],[481,1080],[812,1050],[1067,1065]],
    pad:[589,380,330,201], strap:[563,691], stirrup:[697,411],
    nose:'M257 330 Q295 274 396 274', cheek:'M257 330 Q206 303 198 233 L190 201', far:'M396 274 Q421 236 385 177',
    brow:'M193 220 Q254 106 372 136', jaw:'M258 328 Q280 424 347 427 Q431 410 397 282',
    crest:[586,291],bit:[281,362], buckle:[258,328], other:[397,274], studs:[[292,301],[333,286],[374,280]],
    chin:[319,414],poll:[307,103],noseband:[325,285],browSpot:[264,167],throat:[270,372],mane:[491,323],
    shoulder:[434,560],neck:[436,414],rump:[950,477],tail:[1246,715],
  };
  const fit = {
    maple, custom:maple,
    honey:{
      feet:[[331,1044],[480,1059],[836,1034],[1034,1050]],
      pad:[612,399,315,205],strap:[600,714],stirrup:[710,426],
      nose:'M313 369 Q372 261 479 264',cheek:'M313 369 Q237 342 224 259 L214 243',far:'M479 264 Q476 225 443 175',
      brow:'M222 255 Q317 143 435 164',jaw:'M314 369 Q411 476 476 415 Q547 371 478 265',
      crest:[642,308],bit:[356,386],buckle:[313,369],other:[479,264],studs:[[347,321],[395,286],[448,269]],
      chin:[400,430],poll:[325,100],noseband:[390,287],browSpot:[328,175],throat:[347,397],
      mane:[551,330],shoulder:[460,555],neck:[486,422],rump:[945,490],tail:[1215,703]
    },
    midnight:{
      feet:[[274,1066],[461,1078],[810,1051],[1046,1070]],
      pad:[546,375,346,208],strap:[530,682],stirrup:[630,409],
      nose:'M216 352 Q261 291 365 282',cheek:'M215 352 Q169 330 155 275 L141 246',far:'M365 282 Q392 227 350 188',
      brow:'M141 256 Q211 167 329 161',jaw:'M214 352 Q249 473 337 422 Q384 393 366 283',
      crest:[499,286],bit:[224,390],buckle:[216,352],other:[365,282],studs:[[248,324],[293,301],[343,288]],
      chin:[274,436],poll:[235,120],noseband:[285,303],browSpot:[226,190],throat:[230,400],
      mane:[473,319],shoulder:[400,568],neck:[378,434],rump:[907,465],tail:[1204,694]
    }
  };
  const tag=horse=>horse.custom?'custom':horse.pony?'honey':horse.name==='Midnight'?'midnight':'maple';
  function anchors(f,style) {
    const [x,y,w]=f.pad;
    return {nose:f.noseband,chin:f.chin,shoulder:f.shoulder,back:[x+w*.42,y+99],rump:f.rump,
      withers:[x+22,y-10],neck:f.neck,mane:f.mane,tail:f.tail,
      front:f.feet[1],farFront:f.feet[0],hind:f.feet[3],farHind:f.feet[2],
      seat:[x+w*.48,y+8],belly:[f.strap[0]+21,f.strap[1]-60],flank:[f.stirrup[0]+13,f.stirrup[1]+214],
      mouth:f.bit,poll:f.poll,brow:f.browSpot,throat:f.throat,noseband:f.noseband,
      fastener:[f.strap[0]+51,y+(style==='western'?123:184)],crease:[x+163,y+84],
      bucket:[110,955],feeder:[135,714],straw:[1285,1055]};
  }
  // Custom coats use the same shaded painting with separate fur and hair palettes.
  function tone(id,hex,hair) {
    const rgb=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255);
    const stops=hair?[0,.24,.44,.63,.84,1.5]:[0,.29,.58,.92,1.19,1.55];
    return `<filter id="${id}" color-interpolation-filters="sRGB">
      <feColorMatrix type="saturate" values="0"/><feComponentTransfer>
      ${rgb.map((v,i)=>`<feFunc${'RGB'[i]} type="table" tableValues="${stops.map((k,j)=>
        Math.min(1,(v*k+(j===5?.28:j===4?.06:0))).toFixed(3)).join(' ')}"/>`).join('')}
      </feComponentTransfer></filter>`;
  }
  const image=name=>`<image href="art/${name}.webp" width="1402" height="1122"/>`;
  function customHorse(horse){
    const base=image(horse.pony?'honey':'custom');
    const hair=horse.pony?
      `M0 0H170Q144 88 189 154Q205 112 247 92L170 0H355L336 93Q389 82 424 101L385 0H769L737 408Q717 426 660 416Q682 485 602 485Q582 529 646 515Q632 566 569 532Q543 482 538 548Q542 582 584 556Q559 598 526 578L568 601Q526 613 498 564Q467 551 474 514Q430 476 509 420L502 371Q529 282 457 209Q458 141 362 123Q382 186 293 220L310 154Q287 218 214 251Q237 372 311 398Q342 488 326 557L312 668H0Z
       M1009 378Q1136 486 1055 638L1050 706Q1102 786 1091 895L1123 1032L1402 1122V253H1022Z`:
      `M0 0H156L134 60Q126 96 160 144L200 79L144 0H297L284 34L295 98L350 108Q360 43 298 0H1030V373Q1140 450 1061 618L1055 688L1140 960L1160 1122H1402V0H401L708 358Q701 400 652 390C669 460 564 444 548 461Q603 501 523 560Q505 584 475 562C556 572 476 518 452 512Q411 494 440 452Q400 417 446 360C476 310 421 305 412 234Q370 126 296 115C280 185 202 183 200 231Q217 348 265 351L307 479L248 716H0Z`;
    const mark=(horse.pony?{
      star:'M335 175L352 193L375 184L365 209L380 227L353 222L333 241L334 215L311 203L333 197Z',
      blaze:'M315 148Q354 161 373 138Q345 220 431 286L376 307Q367 247 315 148Z',
      socks:'M317 869Q382 899 438 883L406 1030L323 1033L273 1011Z M449 878L568 862L560 1054L458 1040Z M823 908L947 887L898 1020L775 1006Z M990 892L1085 882L1103 1044L968 1025Z',
      paint:'M271 87Q399 145 355 229L409 343L312 365L211 308ZM328 406Q501 347 606 556T799 540Q839 424 772 310L1044 298Q1120 458 988 509T1109 918L846 884Q747 581 650 819L354 707Z'
    }:{
      star:'M284 145L296 162L314 154L305 175L318 191L295 188L281 203L280 182L259 174L277 163Z',
      blaze:'M268 143Q294 159 309 140Q296 205 332 256L368 314L310 326Q323 271 268 143Z',
      socks:'M244 887Q302 915 396 890L368 1025L345 1046L239 1034Z M439 860L558 876L541 1046L433 1039Z M820 873L952 895L888 1035L758 1015Z M1019 899L1144 873L1137 1056L996 1028Z',
      paint:'M224 70Q308 153 301 237L348 346L275 367L188 285ZM290 413Q512 352 577 574T819 570Q857 464 784 288L1022 291Q1111 447 989 507T1114 931L840 889Q736 567 653 822L350 685Z'
    })[horse.marking]||'';
    const keep=horse.pony?
      'M245 285Q258 213 312 276Q260 315 245 285M414 192Q448 172 453 221L425 232Q411 217 414 192M364 368Q375 306 446 275Q503 264 507 339Q503 468 364 368M229 1008L337 1024L425 1051L481 1034L564 1054L580 1122H228ZM761 1006L894 1026L986 1030L1120 1047V1122H751Z':
      'M208 254Q218 214 251 251Q221 276 208 254M350 217Q346 175 385 209Q372 225 350 217M287 319Q389 266 404 339Q415 415 340 410Q283 405 287 319M186 1024L337 1044L406 1064L448 1047L550 1056L572 1122H165ZM762 1024L894 1041L1003 1033L1146 1048V1122H700Z';
    return `<defs>
      ${tone('furTone',horse.coat,false)}${tone('hairTone',horse.mane,true)}${tone('ivoryTone','#ffe9cf',false)}
      <clipPath id="locks"><path d="${hair}"/></clipPath>
      <clipPath id="whiteMark"><path d="${mark}"/></clipPath>
      <clipPath id="keep"><path d="${keep}"/></clipPath>
    </defs>
    <g filter="url(#furTone)">${base}</g>
    ${mark?`<g clip-path="url(#whiteMark)" filter="url(#ivoryTone)">${base}</g>`:''}
    <g clip-path="url(#locks)" filter="url(#hairTone)">${base}</g>
    <g clip-path="url(#keep)">${base}</g>`;
  }
  function defs(){
    return `<defs>
      <linearGradient id="goldwork" x2=".24" y2="1"><stop stop-color="#fff6ae"/><stop offset=".24" stop-color="#ffca53"/><stop offset=".49" stop-color="#c9791d"/><stop offset=".72" stop-color="#ffe685"/><stop offset="1" stop-color="#a04b11"/></linearGradient>
      <linearGradient id="hide" x2=".8" y2=".9"><stop stop-color="#6a3022"/><stop offset=".4" stop-color="#af6036"/><stop offset=".87" stop-color="#763519"/><stop offset="1" stop-color="#421c1b"/></linearGradient>
      <linearGradient id="shade" x2="0" y2="1"><stop stop-color="#ffffff" stop-opacity=".29"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#4a0f1d" stop-opacity=".41"/></linearGradient>
      <linearGradient id="fold"><stop stop-color="#340d1d" stop-opacity="0"/><stop offset=".35" stop-color="#2c0f18" stop-opacity=".6"/><stop offset=".72" stop-color="#fff" stop-opacity=".65"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <radialGradient id="ground"><stop stop-color="#541906" stop-opacity=".55"/><stop offset="1" stop-color="#5f2111" stop-opacity="0"/></radialGradient>
      <pattern id="quilt" patternUnits="userSpaceOnUse" width="38" height="38">
        <path d="M-1 -1L39 39M39 -1L-1 39" stroke="#2d1234" opacity=".27" stroke-width="2"/>
        <path d="M-1 2L39 42M39 2L-1 42" stroke="white" opacity=".31" stroke-width="2"/>
      </pattern>
      <g id="stud"><circle r="6.6" cy="1.5" fill="#633116"/><circle r="6.4" fill="url(#goldwork)"/><circle cx="-2" cy="-2" r="2" fill="#fff3c6"/></g>
      <g id="buckle" fill="none"><circle r="16" stroke="#722f16" stroke-width="9"/><circle r="16" stroke="url(#goldwork)" stroke-width="7"/></g>
    </defs>`;
  }
  const use=(id,[x,y],scale=1)=>`<use href="#${id}" transform="translate(${x} ${y}) scale(${scale})"/>`;
  const strap=(d,w,c)=>`<g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="${d}" stroke="#350d19" stroke-opacity=".46" stroke-width="${w+4}" transform="translate(1 4)"/>
    <path d="${d}" stroke="${c}" stroke-width="${w}"/>
    <path d="${d}" stroke="url(#shade)" stroke-width="${w}"/>
    <path d="${d}" stroke="#ffedbe" stroke-width="${w*.075}" stroke-opacity=".7" stroke-dasharray="3 4" transform="translate(0 ${-w*.31})"/>
  </g>`;
  function headgear(f,bridle,pad) {
    const c=bridle?'url(#hide)':pad;
    return `${strap(f.jaw,bridle?9:13,c)}<g class="crown">${strap(f.far,14,c)}${strap(f.cheek,bridle?14:17,c)}
        ${bridle?strap(f.brow,14,c):''}</g>
      ${bridle?strap(`M${f.buckle}L${f.bit}`,14,c):''}
      ${strap(f.nose,bridle?16:22,c)}
      ${use('buckle',f.buckle,.85)}${use('buckle',f.other,.72)}
      ${f.studs.map(p=>use('stud',p,bridle?.57:.76)).join('')}
      ${bridle?use('buckle',f.bit,1.05):use('buckle',f.chin,.75)}`;
  }
  function padShape(f,pad,western) {
    const [x,y,w,h]=f.pad;
    const d=western?'M-15 0Q160 25 360 -4L380 182Q376 215 340 216L25 216Q-10 214 -12 180Z':
      'M-4 2Q137 13 319 -5Q350 62 333 145Q309 176 166 163Q101 234 23 208Q-14 138 -4 2Z';
    return `<g transform="translate(${x} ${y-7}) scale(${w/330} ${h/201})">
      <path d="${d}" fill="#572121" stroke="#65202c" stroke-width="9" opacity=".34" transform="translate(0 7)"/>
      <path d="${d}" fill="${pad}" stroke="#592d2d" stroke-width="6"/>
      <path d="${d}" fill="url(#quilt)" stroke="#ffeeaf" stroke-width="4"/>
      <path d="${d}" fill="url(#shade)"/>
      <path d="${d}" fill="none" transform="translate(10 9) scale(.94 .91)" stroke="#fff7dd" stroke-width="3" stroke-dasharray="5 4"/>
      <g transform="translate(283 ${western?167:122})"><circle r="26" fill="#6b3a30" opacity=".46"/>
      <path d="M0 -28L8 -9L29 -8L14 6L17 27L0 16L-17 27L-14 6L-29 -8L-8 -9Z" fill="url(#goldwork)" stroke="#ffedbe" stroke-width="3"/></g>
      <path class="wrinkle" d="M146 5Q116 69 148 166L232 165Q190 91 212 6Z" fill="url(#fold)"/>
    </g>`;
  }

  function saddle(f,western){
    const [x,y,w]=f.pad;
    return western?
      `<image href="art/western.webp" x="${x-9}" y="${y-107}" width="${w+39}" height="222" preserveAspectRatio="none"/>`:
      `<image href="art/english.webp" x="${x-4}" y="${y-67}" width="${w-21}" height="242" preserveAspectRatio="none"/>`;
  }
  function belt(f,western) {
    const [x,y]=f.strap, top=f.pad[1]+(western?56:117);
    return `<g transform="translate(${x} ${top})">
      <path d="M42 0L-8 ${y-top-20}q6 24 56 24L97 0Z" fill="#4f2113" opacity=".45"/>
      <path d="M42 0L-5 ${y-top-15}Q0 ${y-top} 48 ${y-top}L93 0Z" fill="url(#hide)" stroke="#461d13" stroke-width="4"/>
      <path d="M50 0L3 ${y-top-12} M83 0L39 ${y-top-8}" stroke="#eead76" stroke-width="3" stroke-dasharray="4 5"/>
      <g transform="translate(51 67) rotate(12)">
        <rect x="-24" y="-12" width="48" height="29" rx="6" fill="#71371e" stroke="url(#goldwork)" stroke-width="7"/>
        <path class="prong" d="M0 -13V15" stroke="#ffdb91" stroke-width="5"/>
      </g></g>`;
  }
  function stirrups(f,western) {
    const [x,y]=f.stirrup;
    return `<g transform="translate(${x} ${y}) rotate(-4)" stroke-linejoin="round">
      ${strap('M0 0L0 184',western?36:22,'url(#hide)')}
      ${western?`<path d="M-14 12Q-80 83 -34 148L28 159Q77 77 17 20Z" fill="url(#hide)" stroke="#59271a" stroke-width="4"/>
        <path d="M-9 27Q-63 89 -30 140L23 149Q64 74 12 26Z" fill="none" stroke="#dea05f" stroke-width="3" stroke-dasharray="4 5"/>`:''}
      ${use('stud',[0,9])}${use('stud',[0,169])}
      <path d="M-41 243Q-34 151 0 183Q34 151 41 243Z" fill="none" stroke="#441817" stroke-width="16"/>
      <path d="M-41 240Q-34 148 0 180Q34 148 41 240Z" fill="none" stroke="url(#goldwork)" stroke-width="10"/>
      <rect x="-47" y="232" width="94" height="16" rx="6" fill="#45211e" stroke="#c88444" stroke-width="4"/>
    </g>`;
  }
  function equipment(f,h,style) {
    const west=style==='western', [x,y]=f.chin, [cx,cy]=f.crest;
    return {
      halter:headgear(f,false,h.pad),
      lead:`${strap(`M${x} ${y+12}C${x-17} 699 97 649 -300 511`,13,h.pad)}
        <path d="M${x} ${y}l-3 38" stroke="url(#goldwork)" stroke-width="14" stroke-linecap="round"/>`,
      pad:padShape(f,h.pad,west),girth:belt(f,west),saddle:saddle(f,west),stirrups:stirrups(f,west),
      reins:strap(`M${f.bit}Q${cx-224} 636 ${cx} ${cy+31}q16 -24 0 -31`,12,'url(#hide)'),
      bridle:headgear(f,true,h.pad)
    };
  }
  function props({water,hay,dirty}){
    const straw=(x,y,n)=>Array.from({length:n},(_,i)=>{
      const a=i*53%145-75,b=i*17%41-20;
      return `<path d="M${x+a-28} ${y+b+9}l${i%2?45:56} ${(i*23%39)-19}" stroke="${['#e7a130','#a75a23','#ffcf67','#ffe492','#c88722'][i%5]}" stroke-width="8"/>`;
    }).join('');
    return `<g stroke-linecap="round">
      <ellipse cx="120" cy="1008" rx="152" ry="36" fill="url(#ground)"/>
      <path d="M45 893L61 1001Q118 1027 172 1001L188 893" fill="#138b89" stroke="#095156" stroke-width="6"/>
      <ellipse cx="116" cy="893" rx="72" ry="19" fill="#124b58" stroke="#82e0d5" stroke-width="9"/>
      ${water?'<ellipse cx="116" cy="898" rx="61" ry="13" fill="#7ae6ff"/><path d="M82 897q8 -5 21 -3" stroke="white" stroke-width="4"/>':''}
      <path d="M51 902Q106 1015 182 901" fill="none" stroke="#c8ede0" stroke-width="6"/>
      <path d="M34 681H237L219 788L80 788Z" fill="#a35c30" stroke="#683317" stroke-width="7"/>
      ${hay?straw(136,677,72):''}
      <path d="M32 710H237L225 753L63 753Z" fill="#d18045" stroke="#6f381b" stroke-width="7"/>
      ${use('stud',[63,726])}${use('stud',[216,726])}
      ${dirty?straw(1285,1055,42):''}
    </g>`;
  }
  const layers=document.getElementById('painting');
  let currentArt='',points={},gear=[];
  // Warm up the portraits while the player is choosing. The SVG and the
  // matching saddle stay together even on a slow first visit.
  const pictures=new Map();
  function prepare(name){
    if(pictures.has(name))return pictures.get(name);
    const img=new Image();
    const ready=new Promise(resolve=>{
      img.onload=()=>resolve(true);
      img.onerror=()=>{pictures.delete(name);resolve(false);};
      img.src='art/'+name+'.webp';
    });
    pictures.set(name,ready);
    return ready;
  }
  function waitForArt(cache,body,style){
    const box=layers.parentElement;
    box.setAttribute('aria-busy','true');
    box.removeAttribute('data-error');
    Promise.all([prepare(body),prepare(style)]).then(loaded=>{
      if(currentArt!==cache)return;
      box.removeAttribute('aria-busy');
      if(!loaded.every(Boolean)){
        box.setAttribute('data-error','');
        currentArt='';
      }
    });
  }
  function show(h,style,state,animate=false,care=false) {
    const name=tag(h),f=h.pony?fit.honey:fit[name];
    const cache=JSON.stringify([name,h.coat,h.mane,h.marking,h.pad,h.pony,style]);
    if(cache!==currentArt){
      currentArt=cache;
      waitForArt(cache,h.pony?'honey':name,style||'english');
      points=anchors(f,style);
      const pieces=equipment(f,h,style);
      const body=name==='custom'?customHorse(h):image(name);
      layers.innerHTML=`${defs()}<ellipse cx="672" cy="1067" rx="610" ry="67" fill="url(#ground)"/>
        ${f.feet.map(([x,y])=>`<ellipse cx="${x}" cy="${y+21}" rx="110" ry="24" fill="url(#ground)"/>`).join('')}
        ${body}
        ${Object.entries(pieces).map(([id,svg])=>`<g data-gear="${id}">${svg}</g>`).join('')}
        <g id="stableProps"></g>`;
    }
    for(const piece of layers.querySelectorAll('[data-gear]')) {
      const key=piece.dataset.gear, fitted=state.gear.includes(key);
      piece.classList.toggle('fitted',fitted);
      piece.classList.toggle('settle',animate && fitted && !gear.includes(key));
    }
    layers.classList.toggle('bridling',!!state.bridling);
    gear=state.gear;
    document.getElementById('stableProps').innerHTML=care?props(state):'';
  }
  // Frame a detail for tacking up while keeping the targets anchored to the art.
  function layout(box,detail,withRider,pony) {
    let focus=[690,558],width=1410,height=1190;
    if(detail==='face'){focus=[325,250];width=670;height=555;}
    if(detail==='back'){focus=[700,513];width=970;height=643;}
    if(withRider){ focus=[802,542];width=1640;height=1220; }
    const scale=Math.min(box.width/width,box.height/height);
    const left=box.left+box.width/2-scale*focus[0];
    const extra=detail?0:(box.height-scale*height)*.22;
    const top=box.top+box.height/2-scale*focus[1]+extra;
    Object.assign(layers.style,{left:left+'px',top:top+'px',width:1402*scale+'px',height:1122*scale+'px'});
    const at=([x,y])=>({x:left+x*scale,y:top+y*scale});
    return {spot:key=>at(points[key]),owner:at([1378,1095]),ownerHeight:scale*(pony?956:844)};
  }
  return {show,layout,prepare};
})();
