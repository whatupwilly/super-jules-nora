// Rounded line icons and illustrated gear for Coach Maya's tack box.
window.drawIcon = (() => {
  const symbols = {
    back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
    next:'<path d="m9 5 7 7-7 7"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    home:'<path d="m2 11 10-8 10 8M5 10v11h5v-7h4v7h5V10"/>',
    sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9q3 3 0 6M19 5q7 7 0 14"/>',
    muted:'<path d="M3 9h4l5-5v16l-5-5H3zM17 10l5 5m-5 0 5-5"/>',
    check:'<path d="m4 13 5 5L21 6"/>',
    play:'<path fill="currentColor" d="M6 4v16l14-8Z"/>',
    star:'<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2L5.8 21 7 14.2 2 9.3l6.9-1Z" fill="#ffcf50" stroke="#a65716" stroke-width="1.5"/>',
    heart:'<path fill="currentColor" d="M12 21C-8 8 7-2 12 7c5-9 20 1 0 14Z"/>',
    book:'<path d="M3 4q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1ZM12 5v15M6 8h2m8 0h2M6 12h2m8 0h2"/>',
    hint:'<path d="M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 21h4"/>',
    player:'<circle cx="12" cy="7" r="4"/><path d="M4 21c0-10 16-10 16 0Z"/>',
    horse:'<path fill="currentColor" stroke-width="1" d="M17 5c-2-1-4-1-6 0L8 2l-.4 5-5 8q-1 2 2 3l5-2 3-3q0 4-5 8h13q-3-2-2-7 .5-5-2-7 3 1 5 4 0-5-5-6Z"/><circle cx="10.4" cy="9.2" r="1.25" fill="#fff" stroke="none"/>',
    magic:'<path d="m4 21-2-2L14 7l3 3ZM12 10l2 2M18 2v4m-2-2h4m0 10v4m-2-2h4M6 4v4M4 6h4"/>',
    ribbon:'<path d="m8 13-3 9 5-2 2-4 2 4 5 2-3-9" fill="#ef7b97"/><circle cx="12" cy="9" r="7" fill="#ffbe43"/><circle cx="12" cy="9" r="3" fill="#fff6cf"/>',
    tree:'<path d="m12 2-7 9h3l-5 7h18l-5-7h3ZM12 18v4"/>',
    help:'<circle cx="12" cy="12" r="10"/><path d="M9 9c0-5 8-4 6 0-1 2-3 2-3 4m0 4v.1"/>'
  };

  // All tack is drawn in a 96-unit square. Wide silhouettes and bright rims
  // keep the different materials legible in both the tray and the drag preview.
  const umber='#522538', cocoa='#773826', gilt='#8e4827', iron='#39415e';
  const gradients={
    hide:['down','#ffcc87','#d56c36','#a64326','#702627'],
    saddle:['across','#ffe092','#d57b35','#983c21','#b84e29','#641f23'],
    seat:['down','#ea9150','#a54425','#75302b','#431d2b'],
    leather:['across','#6c2d24','#c1592e','#9d3d23','#622422'],
    suede:['down','#ffc471','#d77530','#9e4221'],
    gold:['diag','#fffcc1','#ffda51','#db7317','#ffe779','#ad4910'],
    steel:['diag','#effeff','#ffffff','#7e9fba','#d5f3ff','#ffffff','#7a88ac'],
    pewter:['down','#687b9a','#b5d5e9','#53637b'],
    mint:['diag','#99ffe6','#2ddacc','#129e9a','#085873'],
    seam:['down','#b7fff1','#44d7cf','#129c9d'],
    ruby:['down','#ffb480','#fc6861','#db3e58','#941c45'],
    rose:['diag','#ffc8c0','#f76294','#c51d67','#731a56'],
    violet:['diag','#f8ceff','#c27ae4','#773ca8','#502970'],
    wool:['down','#ffffea','#ffe4b0','#d58d53'],
    straw:['down','#fff795','#ffc74b','#e87f1b'],
    water:['down','#cdfdff','#6addff','#4ea9f0'],
    pool:['across','#098685','#57e4cf','#1ab5bc','#007e92','#074b64']
  };
  const shape=(d,f='none',s=umber,w=2.7)=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
  const flat=(d,f)=>shape(d,f,'none',0);
  const line=(d,s,w=2)=>shape(d,'none',s,w);
  const seam=d=>`<path d="${d}" fill="none" stroke="#ffe4a0" stroke-width="1.5" stroke-dasharray="3 3"/>`;
  const oval=(x,y,rx,ry,f,s='none',w=2)=>shape(`M${x-rx} ${y}a${rx} ${ry} 0 1 0 ${rx*2} 0a${rx} ${ry} 0 1 0 ${-rx*2} 0Z`,f,s,w);
  const layer=(transform,art)=>`<g transform="${transform}">${art}</g>`;
  const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
  const shine=(x,y,r=1)=>layer(`translate(${x} ${y}) scale(${r})`,flat('M0-7Q1-1 6 0Q1 1 0 7Q-1 1-6 0Q-1-1 0-7Z','#fffdf0'));
  const rivet=(x,y,r=3)=>oval(x,y,r,r,'$gold',gilt,1.4)+oval(x-.29*r,y-.33*r,r*.43,r*.32,'#fffde6');
  const rim=(d,metal='$gold',w=4)=>line(d,metal==='$gold'?gilt:iron,w+3)+line(d,metal,w);
  const ring=(x,y,r,metal='$gold',w=4)=>rim(`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`,metal,w)+line(`M${x-r} ${y}q0 ${-r} ${r} ${-r}`,'#ffffda',1.6);
  const strap=(d,w=6,tint='$leather',edge=umber)=>line(d,edge,w+3.3)+line(d,tint,w)+layer('translate(-.7 -1)',line(d,tint==='$leather'?'#ffb15b':'#b8fff1',1.35));
  const badge=(x,y,r=1)=>layer(`translate(${x} ${y}) scale(${r})`,
    shape('M0-10 3-3 10-2 5 3 6 10 0 6-6 10-5 3-10-2-3-3Z','$gold',gilt,1.6)+flat('M0-9 0 1-9-2-3-3Z','#fffbc1'));

  const english={
    saddle:
      // Cantle and padded underside, skirt, knee roll, and the curved seat.
      shape('M8 36Q11 20 30 24C48 31 61 26 76 16Q88 10 91 24C86 39 69 49 45 48L42 70Q30 87 15 80C6 73 10 55 8 36Z','$seat')+
      shape('M38 34C53 41 78 29 89 24Q88 37 70 44L44 50Z','$hide')+
      seam('M47 45Q71 42 84 30')+
      shape('M19 28C3 34 2 62 12 74Q18 86 41 80C51 76 43 59 59 43Q42 42 31 31Z','$saddle')+
      flat('M19 34C6 39 7 67 18 73Q30 78 32 66C32 55 25 50 34 38Z','#833324')+
      shape('M18 31C4 39 5 67 15 71C23 74 28 69 26 61Q22 45 32 35Q28 28 18 31Z','$hide',cocoa,2)+
      line('M17 37Q9 48 14 61','#ffcd85',3)+
      seam('M12 70Q19 83 39 76Q42 58 51 48')+
      shape('M14 34L22 19Q35 17 44 27Q63 30 85 16Q81 33 59 39Q45 44 42 53Q26 46 27 35Z','$hide')+
      shape('M9 31C10 22 19 15 30 18C48 25 54 26 77 13Q87 9 90 19C80 31 52 42 31 31Q21 26 9 31Z','$seat')+
      line('M14 24Q21 17 32 22Q52 32 78 17','#ffc283',3)+
      line('M59 31Q74 28 86 18','#5b2429',2)+
      rivet(33,35,3.4)+shine(32,34,.57),
    pad:
      shape('M9 24Q15 12 30 17Q53 24 81 18L91 66C92 75 79 79 65 76L44 73Q21 83 8 76Q2 70 5 49Z','$wool')+
      shape('M9 19Q16 10 30 15Q54 22 82 15L91 62C90 71 77 74 65 71L44 68Q20 80 8 71Q0 61 9 19Z','$mint','#16465a')+
      line('M13 22Q20 17 30 20Q53 27 78 20L86 62Q84 70 66 66L44 63Q20 74 12 67Q6 63 13 22Z','#d0fff0',2.8)+
      line('M15 40 31 24M13 61 47 27M28 65 66 26M51 60 79 32M69 62 81 50M15 30 43 58M15 48 30 63M29 25 65 61M50 28 82 59M69 27 79 37','#0b7d88',2)+
      line('M15 38 29 24M13 59 45 27M28 63 64 26M51 58 78 31M69 60 81 48M16 29 44 57M16 47 31 62M30 24 66 60M51 27 82 58M70 26 79 35','#87f6de',1.35)+
      shape('M16 15Q17 9 21 10L27 13 24 33 16 34Z','$leather',umber,2)+
      shape('M26 56 46 52 47 62 27 66Z','$seam','#136a70',2)+badge(71,50,1.04),
    girth:layer('rotate(-44 48 48)',
      repeat(2,i=>layer(`translate(${i===0?32:49} -2)`,
        shape('M0 15H15V35H0Z','$seat')+rim('M1 18V7Q1 5 4 5H12Q15 5 15 8V18Z','$steel',3.6)+line('M8 19V5',iron,3)+line('M8 18V5','#ffe6af',1.4)))+
      shape('M30 24Q48 29 66 24Q59 49 66 72Q48 67 30 72Q36 49 30 24Z','$saddle')+
      seam('M35 28Q40 48 35 68M61 28Q56 48 61 68')+
      flat('M41 29Q43 47 40 65H55Q52 49 55 29Z','#733334')+
      line('M43 30V64','#d8814e',2)+
      repeat(2,i=>layer(`translate(${i===0?32:49} 72)`,
        shape('M0-5H15V8H0Z','$seat')+rim('M1 6V17Q1 20 4 20H12Q15 20 15 17V6Z','$steel',3.6)+line('M8 6V19',iron,3)+line('M8 6V19','#ffe6af',1.35)))+
      rivet(48,48,4)+shine(33,7,.75)),
    stirrups:repeat(2,i=>layer(i?'translate(6 4) rotate(-8 25 48)':'translate(52 -1) scale(.97) rotate(9 18 40)',
      rim('M11 31Q0 39 1 72H36Q38 41 27 31Z','$steel',5.3)+
      shape('M1 68H36Q41 70 38 78L3 80Q-4 77 1 68Z','$pewter',iron,2.5)+
      line('M3 70 36 69','#f6ffff',3)+
      line('M7 74V77M14 74V77M21 74V77M28 74V77',iron,2)+
      rim('M9 30V23Q11 18 28 21V31Z','$steel',3.8)+
      shape('M11 5H26V24Q27 29 19 29T11 24Z','$saddle')+
      line('M15 8V24','#ffcd81',1.7)+rivet(20,17,2.9)+shine(5,46,.87)))
  };

  const western={
    saddle:
      shape('M7 42Q23 25 48 32L85 24L92 54Q91 69 75 70L57 70Q49 78 41 79H20Q7 78 5 68Z','$seat')+
      shape('M6 40Q20 26 47 31L83 24L90 51Q90 63 73 65L55 64Q46 74 39 74H17Q4 71 4 61Z','$hide')+
      seam('M10 45 9 59Q9 68 22 69H37Q47 69 52 59L75 60Q88 58 84 47L80 32')+
      shape('M22 32C39 39 56 40 71 21Q76 13 85 18L80 39Q56 53 31 45Z','$seat')+
      shape('M30 32C43 39 56 37 69 20Q74 13 83 18Q76 34 56 40Q43 44 30 39Z','$suede')+
      shape('M68 20Q73 10 83 12Q90 15 86 20Q78 19 70 30Z','$saddle')+
      line('M76 16Q79 14 84 15','#ffdf91',2)+
      shape('M12 44Q11 25 23 23Q42 18 42 36L40 48Q26 52 12 44Z','$saddle')+
      shape('M21 29Q24 21 21 14L31 12Q29 21 34 27Z','$hide')+
      oval(25,12,11.5,5.5,'$gold',umber,2.8)+oval(25,10,9,3,'#ffdfa1')+
      shape('M15 42Q28 46 39 36C53 45 72 44 82 33L86 47Q73 58 58 52Q48 48 44 66L26 68Q14 65 15 42Z','$saddle')+
      line('M18 45Q29 50 39 40Q55 50 77 40','#ffc570',2)+
      seam('M19 52Q20 64 37 63M58 47Q73 53 82 43')+
      strap('M30 52 23 82M35 51 37 83',3.5)+
      rivet(32,50,6)+rivet(71,45,5)+shine(29,47,.83)+shine(19,10,.76),
    pad:
      shape('M4 20Q21 11 51 19L85 15 92 64Q93 77 80 77L50 76Q36 75 13 80Q4 79 4 66Z','$wool',cocoa)+
      shape('M4 18Q19 11 51 17L85 13 92 60Q92 69 80 70L50 69Q34 68 13 73Q4 73 4 61Z','$ruby')+
      flat('M7 25Q24 19 51 24L85 20 86 27 52 31Q25 27 7 32Z','#ffda69')+
      flat('M7 36Q24 30 51 35L86 31 89 51 52 55Q24 50 7 56Z','#0b777e')+
      repeat(4,i=>layer(`translate(${16+i*20} ${[45,43,45,43][i]})`,
        shape('M0-11 10 0 0 11-10 0Z','#fff1b1','#693042',1.5)+flat('M0-6 5 0 0 6-5 0Z','#f16a34')))+
      line('M9 63Q22 57 53 61L88 57','#ffc552',3.3)+
      shape('M19 64Q21 48 27 49L46 49Q55 50 55 68L19 71Z','$saddle')+
      seam('M23 64Q24 53 29 53H45Q50 54 51 65')+rivet(36,61,3.2),
    girth:layer('rotate(-44 48 48)',
      shape('M31 24Q48 19 65 24V73Q48 78 31 73Z','$wool')+
      rim('M31 22V17C31-1 65-1 65 17V22Z','$steel',5)+
      rim('M31 74V79C31 97 65 97 65 79V74Z','$steel',5)+
      line('M48 22V6M48 74V90',iron,4)+line('M47 22V6M47 74V90','#eefbff',1.8)+
      repeat(6,i=>line(`M${34+i*5.4} 24v48`,'#ae6743',2.1)+line(`M${36+i*5.4} 24v48`,'#fff4d9',2.3))+
      shape('M30 26Q48 30 66 26V32Q48 37 30 32ZM30 70Q48 65 66 70V64Q48 59 30 64Z','$hide',cocoa,2)+
      ring(29,48,6,'$steel',3.5)+ring(67,48,6,'$steel',3.5)+
      shape('M31 40Q48 42 65 40V56Q48 54 31 56Z','$saddle')+rivet(48,48,4.3)+shine(34,9,.79)),
    stirrups:repeat(2,i=>layer(i?'translate(4 3) rotate(-6 23 45)':'translate(51 -1) rotate(7 16 44) scale(.94)',
      shape('M7 39C7 34 6 30 3 18L12 6H32Q31 22 29 42Z','$saddle')+
      seam('M9 20 15 10 27 10 25 33')+
      shape('M8 35H29Q41 43 40 74Q40 84 33 84H9Q-2 86 1 66Q1 43 8 35ZM12 46Q8 53 9 71H32Q32 50 25 46Z','$hide')+
      line('M6 50Q3 59 5 72M25 80 32 79','#ffe099',2.2)+
      shape('M6 31Q18 29 31 31L32 43Q19 47 5 43Z','$seat')+
      rivet(19,36,4)+shine(17,34,.55)+
      shape('M4 70H37V79L5 80Z','$seat')+
      seam('M8 75H34')))
  };
  const aqua=(d,w=8)=>strap(d,w,'$mint','#194258');
  const drawings={
    halter:
      aqua('M18 57 32 19Q55 28 76 25L57 64 49 74',6.7)+
      aqua('M77 26Q66 3 48 10Q35 13 32 20M44 18 40 51',8.2)+
      aqua('M50 76Q32 89 15 72L11 63Q16 51 24 46L49 53 57 63 75 28',8.5)+
      aqua('M10 62Q30 47 53 64L50 75Q36 63 13 73',7)+
      ring(75,25,6.3)+ring(31,19,5.1)+ring(53,64,6.5)+ring(13,65,5.7)+ring(32,82,6.8)+
      rim('M61 37 72 42 67 52 56 47Z','$gold',3.5)+
      rivet(24,58,2.5)+rivet(34,57,2.5)+rivet(44,60,2.5)+shine(71,20,.9),
    bridle:
      strap('M14 69 27 18Q54-2 77 26L58 78',5.5)+
      strap('M29 20 45 39 63 47M76 26C94 62 75 71 43 56',3.7)+
      strap('M28 17Q49 2 65 17L46 78',6.8)+
      strap('M27 22Q39 31 62 31L76 27',7.5)+
      strap('M20 51Q39 59 51 56L60 53',7.6)+
      line('M21 48Q34 54 48 53M27 19Q39 27 60 28','#ffbe76',2.2)+
      rim('M18 75 32 80 46 79','$steel',4.4)+
      ring(14,73,8,'$gold',4.1)+ring(46,79,8,'$gold',4.1)+
      rim('M16 36 25 38 23 47 14 45ZM51 38 60 40 58 49 49 47Z','$gold',2.8)+
      rivet(27,22,3)+rivet(60,30,3.4)+rivet(35,55,2.7)+shine(40,74,.8),
    reins:
      strap('M75 14C96 46 78 78 48 78C26 78 19 58 35 46C48 36 73 54 51 66',6)+
      strap('M20 22C-6 53 15 89 44 86C71 84 80 52 58 40C45 33 26 42 39 55L50 65',6.5)+
      seam('M13 36C5 56 14 83 38 86M82 36Q84 62 64 74')+
      layer('rotate(28 22 18)',ring(22,14,7,'$gold',4)+shape('M17 19H27L27 33H17Z','$hide',umber,2)+rivet(22,24,2.4))+
      layer('rotate(-23 73 17)',ring(73,13,7,'$gold',4)+shape('M68 18H78V32H68Z','$hide',umber,2)+rivet(73,24,2.4))+
      rim('M42 58 50 50 59 59 51 67Z','$gold',2.7)+shine(18,9,.8),
    lead:
      aqua('M31 23C-10 57 20 96 62 82C97 70 92 24 57 29C23 34 18 76 53 71C81 67 76 42 58 44C48 44 36 55 48 59',7.5)+
      line('M17 44Q6 69 36 80M62 32Q80 34 80 53M34 58Q35 68 45 68','#93fff4',2)+
      line('M16 35 25 40M11 46 20 49M10 57 20 58M13 69 21 66M22 79 26 72M35 85 37 76M47 87 47 78M58 83 56 75M70 79 65 72M80 71 73 66M87 59 79 58M86 46 77 48M79 34 73 41M67 26 66 35M55 25 57 34M43 30 48 38M34 39 41 44M28 51 36 53M29 63 37 59M39 73 43 64M53 75 52 67M64 71 60 64','#0c797b',2)+
      layer('rotate(38 34 19)',ring(34,14,8)+shape('M29 21H39L41 34H27Z','$gold',gilt,2)+line('M31 26H37','#fff9cc',2))+shine(39,8),
    brush:layer('rotate(-17 48 48)',
      shape('M10 46 11 68Q48 85 84 66L86 42Z','$wool')+
      repeat(12,i=>line(`M${16+i*5.8} 50v${16+7*Math.sin(i*3.14/11)}`,'#ab633a',1.9))+
      shape('M8 32Q41 14 88 33V48C76 63 17 64 8 47Z','$rose')+
      oval(48,33,40,14,'$ruby',umber,2.7)+
      line('M15 33Q28 21 63 25','#fff6c5',3)+
      shape('M32 40Q26 8 46 10Q68 10 64 40Q48 47 32 40ZM40 34Q42 18 48 19Q56 20 55 35Z','$violet')+
      rivet(38,38)+rivet(59,38)+shine(31,17,.85)),
    comb:layer('rotate(-16 48 48)',
      shape('M9 19Q47 14 87 19V38H9Z','$mint')+
      repeat(9,i=>shape(`M${9+i*9} 33v36q3 9 6 0V33`,'$seam','#174455',2.2))+
      shape('M10 17Q46 13 86 17V36Q44 32 10 36Z','$mint','#174455',2.5)+
      line('M15 21Q31 18 72 20','#b8fff1',3)+badge(75,25,.68)),
    water:
      rim('M13 38C19-1 76-1 84 39','$steel',4.5)+
      shape('M10 33H86L76 78Q49 91 19 78Z','$pool','#12445d')+
      oval(48,33,38,11,'$pewter','#153b53',2.7)+oval(48,35,33,7,'$water','#176eaa',1.4)+
      line('M24 35Q40 31 58 34M67 35H71','#f0ffff',2.5)+
      line('M19 45 25 72Q30 76 33 76','#91f9ef',3)+
      shape('M51 48C27 77 72 80 51 48Z','$water','#035989',1.5)+
      rivet(16,38,4)+rivet(79,38,4)+shine(29,28,.8),
    hooves:layer('rotate(35 48 48)',
      shape('M35 51 50 51V72Q65 76 71 57Q76 47 75 58Q74 91 42 84L35 82Z','$steel',iron)+
      line('M40 58 41 78Q56 85 68 73','#ffffef',2.8)+
      shape('M29 29H11L15 55H32Z','$wool')+
      line('M13 35H28M14 41H28M15 48H28','#9b593f',2)+
      shape('M28 15Q40 1 54 12L56 54Q41 61 29 55Z','$ruby')+
      line('M35 16V49','#ffd2aa',3)+oval(44,18,4,4,'#6b2c44')+rivet(43,45,4)+shine(64,79,.85)),
    hay:
      shape('M5 31 28 12 90 20V63L65 83 5 74Z','$straw')+
      shape('M65 39 90 20V64L65 83Z','$suede')+
      shape('M5 31 28 12 90 20 65 39Z','$wool')+
      line('M12 30 29 17M32 32 47 20M52 32 65 22M8 40 22 42M11 59 21 60M33 52 45 54M31 70 42 72M53 64 61 65M69 55 83 45M69 69 82 57','#fff2a2',3.2)+
      line('M18 76V33L40 14M52 80V37L74 18','#6c522e',6)+
      line('M17 75V33L40 14M51 80V37L74 18','#47aca0',3),
    clean:
      shape('M8 49Q12 38 38 47Q77 34 86 50L85 77Q51 88 8 75Z','$straw')+
      shape('M8 50C12 36 34 42 50 38Q77 31 86 50Q81 64 46 62Q20 65 8 50Z','$wool')+
      oval(20,43,13,13,'$water','#3685b4')+oval(40,26,17,17,'$water','#3685b4')+
      oval(60,44,13,13,'$water','#3685b4')+oval(74,22,8,8,'$water','#3685b4')+
      line('M16 40Q16 36 21 36M31 25Q32 17 39 17M54 41Q55 37 60 37','#fff',3.3)+
      line('M17 67H20M31 72H34M48 69H50M64 73H67M75 67H77','#c9661e',4)+shine(53,17),
    rake:layer('translate(5 2) scale(.9) rotate(39 48 48)',
      shape('M43 14H53V60H43Z','$hide')+
      rim('M41 4H55Q62 5 59 13L50 21H46L37 13Q34 5 41 4Z','$steel',4.5)+
      repeat(5,i=>line(`M${22+i*13} 54v26l3 6`,iron,6.3)+line(`M${21+i*13} 54v26l3 6`,'$steel',3.5))+
      shape('M18 49 77 49Q82 54 77 60H18Q13 54 18 49Z','$mint',iron,2.6)+rivet(48,54,4))
  };

  // Give each inline SVG its own paint servers. Use only the gradients it needs.
  let instance=0;
  function illustrate(art) {
    const prefix='tack'+(++instance)+'-';
    const used=new Set();
    const content=art.replace(/\$(\w+)/g,(_,key)=>{
      used.add(key);
      return 'url(#'+prefix+key+')';
    });
    const defs=Array.from(used,key=>{
      const [axis,...colors]=gradients[key];
      const stops=colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('');
      return `<linearGradient id="${prefix+key}" x2="${axis==='down'?0:1}" y2="${axis==='across'?0:1}">${stops}</linearGradient>`;
    }).join('');
    return '<defs>'+defs+'</defs><ellipse cx="48" cy="86" rx="32" ry="5" fill="#582345" opacity=".12"/>'+content;
  }
  return (name,style='english')=>{
    const art=(style==='western'?western:english)[name]||drawings[name];
    const size=art?96:24;
    return '<svg aria-hidden="true" class="ico'+(art?' drawing':'')+'" viewBox="0 0 '+size+' '+size+'" fill="none" fill-rule="evenodd" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">'+(art?illustrate(art):symbols[name]||symbols.star)+'</svg>';
  };
})();
