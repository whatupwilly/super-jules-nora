/* Nora's surprise stickers. The solid silhouettes under the artwork make a
   single white cut edge, including where the ears, bows and stars overlap. */
(() => {
  'use strict';
  const plum = '#694466', ink = '#502e53', white = '#fff';
  const candy = {
    cream:    ['#fffefa', '#fff5e2', '#ffd5bd'],
    rose:     ['#fff0ee', '#ff9fc4', '#f6649d'],
    berry:    ['#ffadb1', '#ff6983', '#e23b71'],
    lemon:    ['#fff9ae', '#ffde61', '#ffac49'],
    lilac:    ['#fcf1ff', '#deb9ff', '#ad84e5'],
    sky:      ['#dafbff', '#88dfff', '#6799ef'],
    aqua:     ['#c9fff6', '#6cf2db', '#23bcd2'],
    biscuit:  ['#ffebbf', '#ffc789', '#e9976f'],
    cocoa:    ['#bd7770', '#8d4f58', '#623951'],
    ice:      ['#ffffff', '#eff8ff', '#bad8ff'],
  };
  const prizes = [];
  const paint = c => candy[c] ? 'url(#slimePrize' + prizes.length + c + ')' : c;
  const path = (d, fill='none', width=3.8, stroke=plum) =>
    `<path d="${d}" fill="${paint(fill)}" stroke="${stroke}" stroke-width="${width}"/>`;
  const oval = (x,y,rx,ry,fill,angle=0) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${paint(fill)}" transform="rotate(${angle} ${x} ${y})"/>`;
  const spot = (x,y,r,fill=white) => oval(x,y,r,r,fill);
  const line = (d, color=white, width=4) => path(d,'none',width,color);
  const twinkle = (x,y,s,color=white) =>
    `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -10 Q1 -1 8 0 Q1 1 0 10 Q-1 1 -8 0 Q-1 -1 0 -10" fill="${color}"/>`;

  function face(x,y,scale=1,expression='smile') {
    const eye = dx => oval(dx,0,5.5,7,ink) + spot(dx-1.6,-2.6,2.2) + spot(dx+1.6,3.2,1.15,'#edb6ea');
    const cheek = dx => oval(dx,8,6.9,3.9,'#ff7897') + oval(dx-2,7,1.6,.9,'#ffe5e6');
    const smile = expression === 'paws'
      ? 'M-7 6 Q-3 12 0 6 Q3 12 7 6 M0 6 v-2'
      : 'M-4.3 5.5 Q0 11 4.3 5.5';
    return `<g transform="translate(${x} ${y}) scale(${scale})">` +
      cheek(-24) + cheek(24) + eye(-17) +
      (expression === 'wink' ? line('M12 1 Q17 -6 22 1',ink,4) : eye(17)) +
      line(smile,ink,2.8) + (expression === 'paws' ? oval(0,3,3,2,ink) : '') + '</g>';
  }

  function sticker(name,group,layers,details) {
    const rim = layers.map(([d]) => path(d,white,13,white)).join('');
    const art = layers.map(([d,fill,decor='']) => path(d,fill) + decor).join('') + details;
    const defs = Object.keys(candy).filter(c => art.includes(paint(c))).map(c => {
      const [top,mid,base] = candy[c];
      return `<linearGradient id="slimePrize${prizes.length}${c}" x2="0" y2="1"><stop stop-color="${top}"/><stop offset=".55" stop-color="${mid}"/><stop offset="1" stop-color="${base}"/></linearGradient>`;
    }).join('');
    prizes.push({name, group, art:
      `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 144 144" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><defs>${defs}</defs>${rim}${art}</svg>`
    });
  }

  sticker('Berry Bunny','Pets',[
    ['M41 65 C12 10 49 -17 62 53 Q71 51 81 53 C91 -18 132 13 104 65 C145 100 113 132 72 131 C29 132 0 100 41 65Z','cream']
  ], oval(48,38,6,18,'rose',-17) + oval(97,38,6,18,'rose',18) +
    line('M32 86 Q35 76 46 71',white,6) + face(72,91,1.23,'paws') +
    path('M97 61 C90 47 106 41 113 48 C127 45 129 60 111 74 Q106 77 97 61Z','berry',3.1) +
    path('M105 50 Q90 45 101 42 Q100 33 109 40 Q114 30 116 42 Q128 43 111 51Z','aqua',2.8) +
    spot(102,55,2) + spot(115,57,1.6,'#fff1b4') + spot(108,64,1.6,'#fff1b4'));

  sticker('Sugar Kitty','Pets',[
    ['M21 70 Q17 45 24 25 Q28 14 56 37 Q74 32 89 37 Q118 13 122 28 Q127 50 123 69 C152 123 83 130 72 128 C19 129 2 102 21 70Z','lilac']
  ], path('M29 56 Q27 43 31 34 L47 45Z M98 45 L114 34 Q117 45 115 56Z','#ff9dbb',2.6) +
    path('M60 38 Q65 63 69 36 L74 36 Q80 65 85 38 Q72 33 60 38','#b783df',0) +
    line('M27 69 Q31 61 37 59',white,5) +
    oval(72,99,30,20,'#fff1f7') + face(72,82,1.26,'paws') +
    line('M17 87 l11 2 M17 100 l12 -3 M126 87 l-11 2 M126 100 l-12 -3',plum,3) +
    path('M106 48 Q109 41 112 50 L119 52 Q126 54 118 59 L117 65 Q117 72 109 67 L102 69 Q95 70 99 61 L94 55 Q91 51 102 51Z','lemon',2.9) +
    twinkle(107,55,.52));

  sticker('Boba Bear','Pets',[
    ['M31 63 A20 20 0 1 1 54 36 M90 36 A20 20 0 1 1 113 63','biscuit',
      spot(34,43,10,'#df857b') + spot(110,43,10,'#df857b')],
    ['M19 76 C19 21 125 22 125 76 C133 102 107 118 72 117 C35 118 11 102 19 76Z','biscuit'],
    ['M70 115 Q42 92 44 117 Q41 142 71 126 Q102 142 100 117 Q102 92 70 115Z','aqua']
  ], line('M34 62 Q42 50 55 49',white,5) + oval(72,88,18,14,'cream') +
    face(72,76,1.26,'paws') + line('M56 118 l10 2 M89 118 l-11 2','#3fb3bd',3) +
    path('M65 120 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0Z','aqua',3) + spot(70,117,2));

  sticker('Splash','Pets',[
    ['M58 40 C34 31 43 9 57 22 C63 5 84 15 58 40Z','rose'],
    ['M99 88 Q107 94 116 82 C103 82 95 68 99 60 Q111 55 117 67 Q121 48 134 54 Q139 73 128 83 C121 125 75 132 41 122 C7 115 3 80 21 58 C40 34 88 32 99 88Z','sky']
  ], path('M17 101 C47 115 90 106 112 98 C97 125 36 135 17 101Z','ice',0) +
    line('M26 69 Q32 56 47 54',white,6) + spot(55,52,2.4) + face(53,80,1.07) +
    path('M78 100 Q102 112 94 92','sky',3) + line('M124 66 l5 -6',white,3) + spot(51,26,2.8));

  sticker('Sweetheart','Charms',[
    ['M72 129 C60 129 9 81 11 50 C13 19 48 7 72 36 C95 7 130 18 133 50 C135 82 84 129 72 129Z','rose']
  ], line('M24 54 C21 42 34 28 46 32',white,8) + spot(55,35,3) +
    path('M53 108 Q82 112 118 68 Q113 87 76 121 Q70 126 53 108Z','#ea518c',0) +
    twinkle(104,42,1.22) + twinkle(116,50,.63) + face(72,72,1.16));

  sticker('Sunny Star','Charms',[
    ['M61 22 Q72 -1 83 22 L95 44 L120 47 Q145 50 127 69 L108 88 L113 113 Q117 137 94 126 L72 114 L50 126 Q26 138 31 113 L36 88 L17 69 Q-1 50 24 47 L49 44Z','lemon']
  ], line('M60 48 L72 25',white,6) + line('M25 59 l16 -2',white,5) + spot(72,38,2.8) +
    twinkle(103,63,.94) + face(72,74,1.05,'wink') +
    line('M94 115 l9 4 -1 -9 M50 115 l-9 4 1 -9','#ffea9a',4));

  sticker('Mint Jewel','Charms',[
    ['M13 62 Q8 56 14 49 L35 26 Q38 22 43 22 H101 Q107 22 111 27 L131 50 Q136 56 130 62 L79 120 Q72 128 65 120Z','aqua']
  ], path('M40 24 L49 53 H15Z M104 24 L95 53 H129Z','#65dadc',0) +
    path('M72 24 L49 53 H95Z','#e1ffff',0) +
    path('M13 56 H48 L71 122Z M131 56 H96 L73 122Z','sky',0) +
    line('M14 55 H130 M40 24 L49 55 L72 24 L95 55 L104 24 M49 55 L72 121 L95 55','#50acca',3) +
    line('M26 47 L39 32',white,5) + twinkle(92,41,1.1) + twinkle(108,35,.7) +
    face(72,72,.97));

  sticker('Moonbeam','Charms',[
    ['M92 17 C39 -7 4 46 24 86 Q37 115 77 111 Q110 109 118 76 Q119 69 111 72 C66 90 50 32 92 24 Q100 21 92 17Z','lemon'],
    ['M51 124 C26 122 28 96 44 93 C44 73 65 69 76 79 C89 59 117 74 116 95 C137 95 138 124 114 124Z','ice'],
    ['M101 33 Q105 19 110 34 L122 37 Q129 40 118 46 L117 56 Q116 62 105 55 L94 59 Q88 61 91 47 Q76 36 92 36Z','lilac']
  ], line('M30 51 Q33 35 52 27',white,5.5) + twinkle(43,62,1) + face(82,99,1.03) + spot(101,41,3));

  // Rounded candy sprinkles.
  const sprinkles = list => list.map(([x,y,angle,color]) => oval(x,y,2.6,6,color,angle)).join('');
  sticker('Peach Puff','Treats',[
    ['M26 71 L36 120 Q38 131 72 131 Q106 131 108 120 L118 71Z','lilac',
      line('M44 81 l6 39 M100 81 l-6 39','#ac78ce',4)],
    ['M19 65 Q16 53 32 46 Q28 32 49 32 Q64 16 91 31 Q112 31 110 47 Q133 52 125 72 Q116 89 97 78 Q84 94 68 80 Q46 92 39 78 Q17 84 19 65Z','rose'],
    ['M58 26 C59 9 83 9 85 26 C86 46 58 45 58 26Z','berry'],
    ['M80 19 Q91 2 105 14 Q100 29 80 19Z','aqua']
  ], line('M31 65 Q33 56 41 56',white,5) + spot(66,22,3.6) +
    line('M32 46 Q44 50 58 46 M110 47 Q96 43 88 48','#eb6997',3.5) +
    sprinkles([[52,65,-35,'#fff6a6'],[67,56,44,'#5ee8db'],[86,67,-23,'#fff'],[108,59,50,'#ffd648']]) +
    face(72,100,1.02));

  sticker('Choco Dip','Treats',[
    ['M62 95 V123 C62 138 82 138 82 123 V95Z','biscuit'],
    ['M29 93 V55 C29 -2 115 -2 115 55 V93 Q115 110 98 110 H46 Q29 110 29 93Z','aqua'],
    ['M29 56 C24 1 116 -9 115 56 Q107 68 99 55 C97 45 88 46 86 58 Q79 73 69 58 Q65 41 56 50 Q36 68 29 56Z','cocoa']
  ], line('M44 37 Q49 29 57 27','#ffded0',4.5) + line('M37 69 v19',white,4) +
    sprinkles([[60,40,19,'#ffa4c1'],[76,30,40,'#ffe370'],[78,50,-22,'#a2f7eb'],[99,37,-36,'#ff9cc7']]) +
    face(72,81,1.03,'wink'));

  sticker('Sugar Ring','Treats',[
    ['M12 72 C12 0 132 0 132 72 C132 150 12 150 12 72Z','biscuit'],
    ['M12 70 C11 -6 133 -6 132 70 Q129 88 111 81 C102 115 81 115 70 103 Q44 124 34 84 Q8 92 12 70Z','rose'],
    ['M54 59 C54 39 90 39 90 59 C90 79 54 79 54 59Z','biscuit']
  ], oval(72,62,15.6,10.5,'cream') + line('M29 46 Q35 35 48 33',white,6) +
    sprinkles([[34,64,-18,'#fff8aa'],[63,31,44,'#ff6488'],[83,30,55,'#69f6ec'],[106,45,-30,'#fff8aa'],[102,64,48,'#fff']]) +
    face(72,86,.97));

  sticker('Bubble Tea','Treats',[
    ['M77 45 L91 12 Q92 9 98 11 L106 15 Q110 16 108 20 L94 52Z','rose'],
    ['M28 51 L38 119 Q39 133 72 133 Q105 133 106 119 L116 51Z','cream',
      path('M35 72 Q52 65 70 72 Q88 80 109 70 L103 119 Q101 131 72 131 Q43 131 41 119Z','biscuit',0)],
    ['M31 44 C39 13 105 13 113 44Z','lilac'],
    ['M29 43 H115 Q129 43 122 60 H22 Q15 43 29 43Z','lilac']
  ], line('M32 52 H65 M45 37 Q51 30 64 30',white,4) + line('M39 68 l3 22',white,4) +
    [50,65,80,95].map((x,i) => {
      const y=[113,119,115,111][i];
      return spot(x,y,7,'cocoa') + spot(x-2,y-2.5,2,'#ffdbcf');
    }).join('') + face(72,86,.98));

  window.Prizes = prizes;
})();
