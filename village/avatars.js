// Paper dolls. Every saved field is an index, so append new choices to the
// end of a list. The SVG has no external links or IDs and can be repeated.
const options = {
  hair: ['Waves', 'Bob', 'Braids', 'Pigtails', 'Ponytail', 'Buns'],
  bangs: ['Side sweep', 'Fringe', 'Curtains', 'Wisps'],
  clip: ['None', 'Ribbon', 'Daisies', 'Stars', 'Hearts', 'Cherries'],
  skin: ['Vanilla', 'Peach', 'Honey', 'Amber', 'Chestnut', 'Umber'],
  eyes: ['Sparkles', 'Lashes', 'Freckles', 'Round glasses', 'Wink'],
  mouth: ['Smile', 'Laugh', 'Whistle', 'Kitten', 'Grin'],
  outfit: ['Pinafore', 'Overalls', 'Kitten hoodie', 'Tea dress', 'Star cape'],
  color: ['Watermelon', 'Apricot', 'Mint', 'Bluebell', 'Lilac', 'Rose'],
  shoes: ['Buckles', 'Boots', 'Sneakers', 'Mary Janes', 'Rain boots'],
  hat: ['None', 'Sun hat', 'Beret', 'Chef', 'Flower crown', 'Sprout'],
  pack: ['None', 'Peach', 'Frog', 'Bunny', 'Bumblebee'],
  fur: ['Black', 'Charcoal', 'Cocoa', 'Biscuit', 'Cream', 'Cinnamon'],
  marks: ['None', 'White blaze', 'Tan brows', 'Eye patch', 'Snow socks'],
  collar: ['Rose', 'Honey', 'Aqua', 'Sky', 'Purple', 'Pink']
};
export function defaults(id) {
  return { hair: 2, bangs: 0, clip: 2, skin: 1, eyes: 0, mouth: 0, outfit: 0,
    color: 0, shoes: 0, hat: 0, pack: 1, fur: 0, marks: 2, collar: 0,
    ...(id === 'nora' ? {hair:3, bangs:1, clip:1, mouth:1, outfit:1, color:4, shoes:2, pack:3, collar:4} : {}) };
}
function clean(look) {
  const a = defaults();
  for (const key of Object.keys(a)) if (Number.isInteger(look?.[key]) && options[key][look[key]]) a[key] = look[key];
  return a;
}

const tones = [
  ['#ffe6d5','#f2b8a0'],['#ffd3ae','#eb997e'],['#f6b78e','#d77c62'],
  ['#d98d65','#b46251'],['#af694e','#8f4840'],['#82493d','#61303a']
];
// Main color, shadow and light thread.
const fabrics = [
  ['#fb666d','#c6435b','#ffb4a2'], ['#ffbc43','#eb772f','#ffe589'],
  ['#4fccac','#269185','#a1f5c8'], ['#6bb9f6','#4773b8','#b6ebff'],
  ['#b991f0','#8356bd','#f1c5ff'], ['#ff9ec5','#d85b93','#ffd8df']
];
const coats = [
  ['#393447','#272334','#5b5469'], ['#615b69','#3b3544','#9f94a3'],
  ['#845349','#53373b','#a6755f'], ['#eab676','#b57555','#ffe1ac'],
  ['#fff2d2','#eebf94','#fffef3'], ['#d47851','#a64840','#f5a065']
];
const ink = '#482838', dark = '#211929', hair = '#332d40', glint = '#554e67',
  cream = '#fff8df', gold = '#ffce4a', white = '#fffefd';
const path = (d, fill='none', width=0, stroke=ink) =>
  `<path d="${d}" fill="${fill}" stroke="${width ? stroke : 'none'}" stroke-width="${width}"/>`;
const line = (d, color=ink, w=2) => path(d, 'none', w, color);
const oval = (x,y,rx,ry,c,w=0,s=ink) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" stroke="${w ? s : 'none'}" stroke-width="${w}"/>`;
const dot = (x,y,r,c,w,s) => oval(x,y,r,r,c,w,s);
const g = (t, inside, style='') => `<g transform="${t}" ${style}>${inside}</g>`;
const at = (x,y,inside,scale=1,angle=0) => g(`translate(${x} ${y}) rotate(${angle}) scale(${scale})`,inside);
const pair = (inside, width=132) => inside + g(`translate(${width} 0) scale(-1 1)`,inside);
const motion = (cls,inner) => `<g class="ss-${cls}">${inner}</g>`;
function svg(inner, pose, box) {
  return `<svg xmlns="http://www.w3.org/2000/svg" class="ss-doll ss-${pose === 'walk' || pose === 'happy' ? pose : 'idle'}" viewBox="${box}" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${inner}</svg>`;
}
const star = path('M0-9 Q1-10 3-4 L9-3 Q11-3 5 2 L6 8 Q6 10 0 6 L-6 9 Q-7 9-5 2 L-10-3 Q-11-4-3-4Z',gold,1.8)
  + line('M-4-1 L-1-2 L0-4',cream,1.5);
const flower = path('M-4-5 C-4-13 5-13 5-5 C14-7 13 2 7 3 C12 11 3 13 0 7 C-5 13-12 9-7 3 C-14 1-12-7-4-5',cream,1.7)
  + dot(0,0,4,gold,1.3,'#ee862f');
const heart = (c) => path('M0-5 C5-13 14-5 7 2 L0 8 L-7 2 C-14-5-5-13 0-5Z', c,1.9) + dot(-5,-4,1.7,white);
const bow = ([c,shadow,light]) =>
  pair(path('M0-2 Q-12-16-14-8 Q-17 8-13 9 Q-9 11 0 4Z',c,2) +
    path('M-13 6 Q-9 8 -1 0 L-2 4 Q-12 12 -13 6',shadow) +
    line('M-11-6 Q-10-7-7-4',light,2.5) + line('M-8 0 Q-4-1-2 1',shadow,2),0)
  + dot(0,0,4.5,c,1.8) + dot(-1,-1,1.7,light);

// Back of hair and accessories behind the cheeks.
function back(a) {
  const locks = [
    path('M21 58 Q20 80 11 95 Q8 106 16 108 Q12 122 26 119 Q30 134 47 124 L86 124 Q104 133 107 118 Q121 122 116 107 Q125 105 120 94 Q112 81 111 56Z',hair,3,dark) +
      pair(line('M25 87 Q16 104 24 102 M32 94 Q22 115 32 114',glint,3)),
    path('M19 48 Q13 69 12 86 Q9 105 34 103 Q46 112 63 101 L99 104 Q124 104 119 83 Q117 59 113 48Z',hair,3,dark),
    '', '',
    path('M98 33 C93-1 127 8 122 39 Q122 50 129 61 Q124 65 120 60 Q119 70 108 75 L96 37Z',hair,3,dark) +
      line('M106 20 Q117 15 116 36',glint,4),
    pair(dot(32,32,22,hair,3,dark) + line('M18 28 Q20 17 31 17 M22 35 Q24 26 29 25',glint,3.2))
  ][a.hair];
  return locks + oval(66,63,51,47,dark,2.8,dark);
}
function sideHair(a, fabric) {
  // Plaits sit on top of the backpack.
  if (a.hair === 2) return pair(
    path('M24 125 Q11 134 26 140 L32 140 Q28 137 33 130Z',hair,2.8,dark) +
    [0,1,2].map(i=>at([30,24,27][i],94+12*i,
      path('M0-13 C-10-19-22 7 0 14 Q21 6 10-11 Q6-16 0-13Z',hair,2.8,dark) +
      line('M-8-5 Q-6 1-1 3 M8-3 Q7 0 4 2',glint,2.8),1-i*.09,i%2?14:-10)).join('') +
    at(26,128,bow(fabric),.62,-9));
  if (a.hair === 3) return pair(
    path('M24 34 Q2 32 3 61 Q8 92 2 100 Q8 102 12 97 Q15 111 32 111 Q22 97 27 81 L33 60Z',hair,3,dark) +
    line('M10 51 Q8 56 10 64 M13 75 Q16 84 13 91',glint,3.1));
  return '';
}

function fringe(a) {
  const swell = path('M18 76 Q10 70 14 49 C17 28 34 15 57 15 Q73 9 88 19 C112 23 124 50 115 76 L107 80 L98 53 L66 39 L31 53 L25 81Z',hair,3,dark);
  const shapes = [
    // Dark undershadow, then silhouette, then glossy highlights.
    [ 'M18 69 Q11 26 58 18 Q101 9 115 55 Q119 71 107 84 Q99 77 100 63 Q85 57 82 44 Q71 67 44 62 Q52 57 51 54 Q42 62 32 61 Q34 81 21 84 Q24 76 18 69Z',
      'M31 45 Q33 41 39 38 M46 37 Q52 34 58 33 M92 37 L96 41' ],
    [ 'M17 72 Q10 18 62 16 Q120 14 115 70 Q110 84 103 83 L101 60 Q94 61 87 59 L82 51 L82 61 Q74 63 61 61 L59 56 L57 61 Q46 63 35 60 L34 53 Q28 59 29 74 Q26 81 22 81Z',
      'M29 44 L34 39 M43 38 Q48 35 53 35 M61 34 L66 34 M91 36 L97 40' ],
    [ 'M17 72 Q8 27 54 17 Q65 15 69 20 Q82 9 106 35 Q127 54 108 84 Q101 78 101 63 Q79 61 68 41 Q57 61 31 63 Q32 80 23 84Z',
      'M29 46 Q32 40 36 39 M43 35 Q48 32 52 32 M84 36 L91 41' ],
    [ 'M18 69 Q9 23 56 18 Q85 9 104 32 Q124 52 109 82 Q99 79 100 62 Q87 59 80 48 Q80 56 86 60 Q75 58 68 47 Q63 57 47 60 Q54 55 53 50 Q46 58 31 59 Q33 72 24 84Z',
      'M31 43 L37 38 M45 35 L57 32 M67 31 L72 32 M92 38 L96 41']
  ];
  const [d, shine] = shapes[a.bangs];
  return swell + g('translate(0 3)',path(d,tones[a.skin][1]), 'opacity=".62"')
    + path(d,hair,2.8,dark) + path('M21 54 Q29 20 60 21 Q41 27 39 33 Q60 22 75 22 Q50 28 41 46 Q34 42 21 54',glint)
    + line(shine,'#766b84',4.6) + oval(41,41,1.9,2.4,'#aea4bd') + dot(99,45,1.6,'#9a8baa');
}
function headwear(a, fabric) {
  const [base,shade,light] = fabric;
  const x = [3,5].includes(a.hair) ? 22 : 29;
  const clip = [
    '', at(x,43,bow(fabric),1,-31), at(x,44,flower,1,-10)+at(x+11,33,flower,.65,19),
    at(x,47,star,.94,-15)+at(x+11,34,star,.6,15), at(x,47,heart(base),.9,-24)+at(x+12,36,heart('#ff8494'),.62,24),
    at(x,43,line('M-5 4 Q-7-7 2-10 Q5-6 6 4','#87c573',3)
      +path('M3-9 Q11-19 15-11 Q10-5 3-9','#9ade80',1.7)
      +dot(-6,4,5.5,'#fa5668',1.8)+dot(6,5,5.5,'#fa5668',1.8)+dot(-8,2,1.7,white)+dot(4,3,1.7,white))
  ][a.clip];
  return (a.hair === 3 || a.hair === 5 ? pair(clip) : clip) + [
    '',
    path('M28 34 C29-6 103-6 104 34Z','#ffdb86',2.8) + line('M40 19 Q52 8 71 11','#fff0b4',4) +
    path('M26 34 L30 23 Q63 14 102 23 L107 35Z',base,2.2) +
    path('M7 39 Q10 27 63 26 Q124 26 126 40 Q125 49 111 43 Q73 32 23 43 Q5 49 7 39Z','#ffe6a4',2.8) +
    at(103,27,flower,1,12),
    at(72,23,path('M-43 6 Q-52-4-32-12 Q-8-23 12-17 L15-21 Q22-23 20-16 Q49-12 47 0 Q47 14 26 14 Q-26 7-43 6Z',base,2.8)
      + line('M-30-5 Q-16-11-5-10',light,5)
      + path('M-40 2 Q-6-4 37 7 L36 14 Q-5 9-40 9Z',shade,2)
      + at(31,0,star,.87,5),1,8),
    path('M33 33 Q12 23 26 13 Q36 5 47 11 Q65-6 84 11 Q107 2 110 20 Q111 30 101 33Z',white,2.8)
      + line('M48 12 Q45 15 46 20 M84 12 Q87 15 86 21','#edd8cd',3)
      +path('M32 28 Q67 20 100 28 L100 41 Q67 34 32 41Z',cream,2.4) + at(66,31,heart(base),.65),
    line('M20 41 Q62 8 112 40','#71bc7c',8) + [0,1,2,3,4,5,6].map(i=>at(24+i*14,22+(i-3)**2*1.7, i%2 ? heart(base):flower,.95,i*13)).join(''),
    path('M64 22 Q48 28 41 8 Q60 4 65 19 Q73-1 91 5 Q85 23 67 22Z','#7ad981',2.4) + line('M52 14 L65 21 L81 10','#399876')
  ][a.hat];
}

function eye(x,y,wide=1) {
  return at(x,y,
    oval(0,0,5.7,8.1,'#321c30') + oval(.2,4.8,3.4,2,'#915649') +
    dot(-1.6,-3.7,2.25,white) + dot(2.1,1.1,1.05,white),wide);
}
function face(a, happy) {
  const [skin,shade] = tones[a.skin];
  const smile = line('M60 89 Q66 96 72 89', ink, 2.8);
  const laugh = path('M59 88 Q66 89 73 88 C72 100 60 100 59 88Z','#762939',2.5) + oval(66,93,4,2.5,'#ff8991');
  const wink = line('M38 79 Q44 71 50 79',ink,3.5);
  const cheeks = pair(oval(36,86,8,4.5,a.skin>3 ? '#dc7a68':'#ff9489') +
    line('M32 86 L34 84 M37 86 L39 84','#ffc6ad',1.5));
  const eyes = happy ? pair(wink) : a.eyes===4 ? wink + eye(88,77) : pair(eye(44,77)) +
    (a.eyes===1 ? pair(line('M38 75 Q36 75 35 72 M41 71 Q38 70 38 68', ink, 2.4)):'');
  return pair(oval(24,79,9,10,skin,2.5)+oval(23,79,5,5,shade)) +
    path('M26 71 Q26 34 64 33 Q106 31 106 71 C113 95 92 105 66 105 C40 105 19 95 26 71Z',skin,2.9) +
    path('M30 88 Q39 101 66 100 Q95 100 102 88 Q93 104 66 103.4 Q38 103 30 88Z',shade) +
    pair(line('M40 65 Q44 63 49 65','#78453f',2.3)) + cheeks +
    (a.eyes===2 ? pair(dot(47,86,1.4,'#aa5644') + dot(51,84,1.4,'#aa5644') + dot(54,87,1.4,'#aa5644')):'') +
    motion('eyes',eyes) +
    (a.eyes===3 ? pair(dot(44,78,14,'none',2.7,ink) + line('M29 77 L24 75',ink,2.4) + line('M34 75 L40 69',white,2.5)) +
       line('M58 77 Q66 73 74 77',ink,2.5) : '') +
    oval(66,83,2.2,1.5,shade) +
    (happy ? laugh : [smile,laugh,oval(66,91,3,3.7,ink),line('M58 89 Q62 95 66 89 Q70 95 74 89',ink,2.5),
      path('M59 88 Q65 90 73 88 C73 95 60 97 59 88Z',white,2.1)][a.mouth]);
}

const packColor = [0,5,2,4,1];
function backpack(n) {
  if (!n) return '';
  const [color,shade,light] = fabrics[packColor[n]];
  return pair(g('translate(-6 0)',
    path('M56 105 Q36 95 32 113 L31 128 Q31 135 42 136 L57 135Z',color,2.5) +
    path('M34 124 Q33 134 39 134 L47 134 L47 125Z',shade) +
    [
      '', at(37,120,heart(light),.67,-10),
      dot(36,108,5,light,2)+dot(36,108,2,ink)+oval(36,119,3,2,'#fea38b'),
      oval(38,102,5,13,cream,2)+oval(38,102,2,8,'#ffb7cb')+dot(38,119,3,white),
      line('M33 115 L43 115 M33 125 L43 125',ink,4)+oval(33,108,5,7,white,2)
    ][n]));
}
function legs(a, preview=false) {
  const [c,,light] = fabrics[a.color];
  const leg = (preview?'': oval(55,144,7,14,tones[a.skin][0],2.4) +
    path('M48 145 Q55 147 62 145 L62 155 L48 155Z',cream,2)) +
    [
      path('M62 152 L62 160 Q59 164 45 161 Q41 153 51 153Z','#a46545',2.4) +
        line('M50 151 L60 151','#7a3b32',3.3)+dot(55,152,1.9,gold),
      path('M47 145 L62 145 L62 161 Q56 164 44 161 Q40 155 47 152Z','#a86f48',2.5) +
        line('M47 148 L61 148','#ffd07d',3.8),
      path('M62 151 L63 160 Q54 164 44 161 Q41 153 50 152 L53 149Z',c,2.7) +
        line('M46 159 L60 159 M50 153 L53 155 M54 152 L56 154',white),
      path('M61 151 L62 160 Q57 164 45 161 Q41 153 49 153Z',dark,2.2) +
        line('M50 151 L60 151',dark,3)+at(55,152,heart(c),.45),
      path('M46 143 L63 143 L62 161 Q56 164 44 161 Q40 155 47 152Z',gold,2.4) +
        line('M47 146 L62 146','#ed892d',2.8)+line('M48 158 L55 158',white)
    ][a.shoes];
  const pant = (a.outfit===1 || a.outfit===2) ? path('M46 130 L65 130 L64 143 Q57 147 46 143Z',a.outfit===1?c:'#6a698d',2.4)
    + line('M48 141 L62 141',a.outfit===1?light:'#9f9ad0',3):'';
  return motion('left-shoe',leg+pant) + g('translate(132 0) scale(-1 1)',motion('right-shoe',leg+pant));
}
function sleeve(a, happy) {
  const [c,,light] = fabrics[a.color];
  const mitten = oval(39,131,6.6,7.2,tones[a.skin][0],2.4)
    + path('M52 105 Q39 106 34 124 Q37 129 46 130 L56 112Z',a.outfit===1 ? cream : c,2.5) +
    line('M37 122 Q41 126 46 126',a.outfit===1?'#ffcd92':light,4);
  return happy ? g('rotate(51 50 110)',mitten) : mitten;
}
function clothes(a) {
  const [c,shade,light] = fabrics[a.color];
  const frock = path('M49 105 Q66 100 83 105 Q83 117 92 137 Q67 148 40 137 Q49 117 49 105Z',c,2.7);
  const ruffle = path('M40 135 Q39 144 50 142 Q55 149 61 144 Q66 150 72 144 Q78 148 83 142 Q94 144 92 135Z',cream,2.3);
  const shirt = (color) => path('M49 104 L83 104 Q87 121 86 133 Q66 139 46 133 Q45 118 49 104Z',color,2.4);
  let outfit = [
    ruffle + frock +
      path('M53 112 L79 112 L79 119 Q83 126 85 135 Q65 141 47 135 Q49 126 53 119Z',cream,1.9)
      + at(66,127,heart(c),.86) + pair(dot(51,109,2.5,gold,1.3)) +
      line('M54 117 L78 117','#f1c3ad',2.3),
    shirt(cream) + path('M49 101 L57 101 L59 112 L73 112 L75 101 L83 101 L81 119 L86 123 L86 136 L46 136 L46 123 L51 119Z',c,2.4) +
      pair(dot(55,115,2.8,gold,1.6)) +
      path('M56 120 L76 120 L76 128 Q66 137 56 128Z',light,1.7,shade) + at(66,125,star,.57),
    shirt(c) + line('M49 131 Q66 134 83 131',shade,3.6) +
      path('M55 122 L55 113 L62 117 L70 117 L77 113 L77 122 Q80 130 66 130 Q52 130 55 122Z',cream,1.7) +
      pair(dot(61,122,1.8,ink)) + dot(66,125,1.5,'#f77676') + pair(line('M49 103 L55 114',cream,2.6)),
    ruffle + frock + path('M49 114 Q65 119 83 114 L85 120 Q67 125 47 120Z',shade) +
      pair(oval(57,106,9,5.6,cream,1.6)+at(53,130,flower,.53)) +
      at(66,118,bow([cream,'#f1b783',white]),.63) + at(66,132,flower,.46),
    frock + line('M45 134 Q66 142 87 134',gold,3) + at(66,130,star,.52) +
      path('M47 103 Q46 113 35 123 Q52 128 66 115 Q81 128 97 123 Q87 112 85 103Z',shade,2.7) +
      pair(line('M43 120 Q51 122 60 115',light,2.4)) + at(66,111,star,.85)
  ][a.outfit];
  if (a.pack) outfit += pair(line('M46 101 Q52 110 51 119',ink,5.8) +
    line('M46 101 Q52 110 51 119',fabrics[packColor[a.pack]][0],2.8) + dot(51,118,2.2,gold,1));
  return outfit;
}

export function avatar(look, pose='idle') {
  const a = clean(look), happy = pose === 'happy', fabric = fabrics[a.color];
  const body = legs(a) + motion('body',back(a) + backpack(a.pack) + sideHair(a,fabric)
    + pair(sleeve(a,happy)) + clothes(a) + face(a,happy) + fringe(a) + headwear(a,fabric));
  return svg(motion('bounce',body),pose,'0 0 132 166');
}

export function dog(look, pose='idle') {
  const a = clean(look), happy = pose === 'happy';
  const [fur,shade,shine] = coats[a.fur], [color] = fabrics[a.collar];
  const edge = a.fur < 2 ? dark : ink;
  const tail = motion('tail',path('M89 65 Q91 46 102 50 C120 58 119 36 108 41 Q103 45 101 39 C101 29 119 26 118 46 Q117 67 96 62Z',fur,3,edge));
  const paw = oval(62,85,10,11,fur,2.6,edge) + oval(62,92,9,5,a.marks===4?cream:shine,2,edge);
  const body = tail + oval(73,72,33,21,fur,3,edge) + oval(57,78,16,14,shade) +
    motion('left-paw',g('translate(-26 0)',paw) + g('translate(33 -2)',paw)) +
    motion('right-paw',paw + g('translate(15 -4)',paw)) +
    path('M19 44 Q19 8 56 8 Q93 8 94 44 Q99 74 56 74 Q15 73 19 44Z',fur,3,edge) +
    path('M27 31 Q33 12 57 12 Q73 13 79 22 Q66 14 49 22 Q39 20 27 31Z',shine) +
    pair(path('M36 14 Q24 2 10 17 Q-1 29 6 42 C19 45 28 31 36 14Z',shade,3,edge)
      +line('M10 30 Q13 19 22 17',fur,4),112) +
    ['',path('M54 9 Q43 19 51 29 Q56 33 45 54 L70 54 Q57 43 64 26 Q64 17 58 9Z',cream),
      pair(oval(37,29,6,3.6,'#dc9768'),112),oval(35,40,15,17,cream),''][a.marks] +
    path('M29 66 Q56 77 81 66 L77 74 Q56 83 32 74Z',color,2.3,edge) +
    dot(56,78,6,gold,2.1,edge) + dot(54,76,2,cream) +
    pair(oval(27,53,6.2,3.4,'#f48289'),112);
  const eyes = motion('pup-eyes',pair(happy ? line('M28 45 Q36 34 43 45',dark,3.6) :
    oval(36,43,8.7,9.5,white) + eye(37,43,1.15),112));
  const snout = oval(56,58,17,13,shade,1.8,edge) +
    pair(oval(49,58,9,7,a.fur===0?'#786472':'#a47a69'),112) +
    path('M49 52 Q47 46 56 47 Q65 46 63 52 Q56 59 49 52Z', dark) +
    oval(54,50,3.2,1.1,'#aaa0aa') +
    motion('tongue',path('M50 62 Q56 59 62 62 L62 66 Q56 76 50 66Z','#ff7f94',2,dark) + line('M56 61 L56 65','#c64769',1.5)) +
    pair(line('M56 54 Q56 64 47 61',dark,2.3),112);
  return svg(motion('bounce', body + eyes + snout),pose,'0 0 120 100');
}

// Wardrobe. Work on a private draft until Save, including Peaches' markings.
const groups = [
  ['Hair','hair','bangs','clip'],
  ['Face','skin','eyes','mouth'],
  ['Clothes','outfit','color','shoes'],
  ['Extras','hat','pack'],
  ['Peaches','fur','marks','collar']
];
const labels = {
  hair:'Hairstyle', bangs:'Bangs', clip:'Hair clips', skin:'Skin tone',
  eyes:'Eyes', mouth:'Expression', outfit:'Outfit', color:'Color',
  shoes:'Shoes', hat:'Hat', pack:'Backpack', fur:'Fur color',
  marks:'Markings', collar:'Collar'
};
const swatches = {skin:tones, color:fabrics, fur:coats, collar:fabrics};
function packIcon(n) {
  const [base,shade,light] = fabrics[packColor[n]];
  const bag = path('M24 15 Q32-1 40 15', 'none',4)
    + path('M11 31 Q11 12 32 12 Q53 12 53 31 L53 49 Q53 56 46 56 L18 56 Q11 56 11 49Z',base,2.8)
    + path('M12 39 Q32 33 52 39 L52 47 Q52 54 47 54 L17 54 Q12 54 12 49Z',light,1.9,shade)
    + line('M17 42 L47 42',shade,2.8) + dot(22,45,2.6,gold,1);
  return svg(bag + [
    '',
    at(32,26,heart(cream),1.2),
    pair(dot(20,15,8,base,2.6)+dot(20,15,3,ink),64)+line('M25 27 Q32 34 39 27',ink,2.6),
    pair(oval(20,12,5,10,cream,2.3)+oval(20,12,1.9,6,'#ffb3ce')+dot(22,27,2.7,ink),64)+at(32,31,heart(cream),.49),
    line('M13 25 L51 25 M14 32 L50 32',ink,4)+pair(oval(10,28,6,9,white,2),64)
  ][n],'','0 0 64 64');
}
function sample(key,index,draft) {
  const colors = swatches[key]?.[index];
  if (colors) return `<span class="ss-swatch" style="--thread:${colors[0]};--fold:${colors[1]}"></span>`;
  const a = {...draft,[key]:index}, f = fabrics[a.color];
  if (key==='marks') return dog(a);
  if ((key==='clip' || key==='pack' || key==='hat') && !index) {
    return svg(dot(20,20,12,'none',3,'#dbad99')+line('M12 28 L28 12','#dbad99',3),'','0 0 40 40');
  }
  switch (key) {
    case 'hat': return svg(headwear({...a,clip:0},f), '', '4 -31 124 124');
    case 'clip': return svg(headwear({...a,hair:0,hat:0},f), '', '9 19 43 43');
    case 'shoes': return svg(legs({...a,outfit:0},true), '', '38 126 56 56');
    case 'outfit': return svg(legs(a)+pair(sleeve(a,false))+clothes({...a,pack:0}), '', '26 89 80 80');
    case 'pack': return packIcon(index);
    case 'hair': case 'bangs':
      return svg(back(a)+sideHair(a,f)+face(a,false)+fringe(a), '', key==='hair' ? '-8 3 148 148':'1 4 130 130');
    default: return svg(back({...a,hair:1})+face(a,false)+fringe(a), '', '4 -1 124 124');
  }
}
const tabArt = [
  svg(back({hair:1})+face(defaults(),false)+fringe(defaults()), '', '2 0 128 128'),
  svg(dot(32,32,27,'#ffd29a',4)+pair(oval(22,30,3.5,5.5,ink)+dot(16,38,4,'#ff8989'),64)
    +line('M26 40 Q32 46 38 40',ink,3.2),'','0 0 64 64'),
  sample('outfit',0,defaults()),
  svg(headwear({...defaults(),clip:0,hat:1},fabrics[2]), '', '-1 -42 134 134'),
  svg(pair(oval(10,24,7,9,'#ff9ba2',2.8)+oval(24,13,7,9,'#ff9ba2',2.8),64)
    +path('M21 34 Q32 19 43 34 Q66 62 40 57 Q32 53 24 57 Q-1 62 21 34Z','#ff9ba2',3.4),'','0 0 64 64')
];
const dice = svg(g('rotate(-14 24 24)',path('M14 6 H34 Q42 6 42 14 V34 Q42 42 34 42 H14 Q6 42 6 34 V14 Q6 6 14 6Z',cream,3)
  +dot(24,24,3,ink)+pair(dot(15,15,3,ink)+dot(15,33,3,ink),48)),'','0 0 48 48');
const undo = svg(line('M10 22 Q17 7 31 11 Q43 15 40 28 Q35 45 15 37 M8 10 L9 23 L22 23',ink,4),'','0 0 48 48');
const tick = svg(line('M7 24 L19 36 L41 11',white,6),'','0 0 48 48');
const mirror = svg(
  pair(line('M0 4 Q33 59 121 7','#bd835b',2.4)+at(24,24,star,.9,-20)+at(51,30,flower,1)+at(79,24,heart('#ff7795'),.95,10),240)
  +pair(at(19,145,flower,.93,-11)+at(25,173,star,.87,11),240),
  '','0 0 240 200');

export function dressUp(container, look, save) {
  let draft = clean(look), page = 0;
  const history = [];
  container.innerHTML = `<div class="ss-closet">
    <div class="ss-preview">
      <div class="ss-mirror">${mirror}</div>
      <div class="ss-try"></div>
      <div class="ss-mirror-tools">
        <button type="button" data-event="undo" aria-label="Undo" title="Undo" disabled>${undo}</button>
        <button type="button" data-event="shuffle" aria-label="Surprise me" title="Surprise me">${dice}</button>
      </div>
      <button type="button" data-event="save">${tick}Save look</button>
    </div>
    <div class="ss-catalog">
      <div role="tablist" aria-label="Wardrobe" class="ss-tabs">
        ${groups.map(([name],i)=>`<button type="button" role="tab" data-tab="${i}">${tabArt[i]}${name}</button>`).join('')}
      </div>
      <div class="ss-tray" role="tabpanel"></div>
    </div>
  </div>`;
  const panel = container.firstElementChild;
  const tray = panel.querySelector('.ss-tray');
  const preview = panel.querySelector('.ss-try');
  const undoButton = panel.querySelector('[data-event=undo]');

  function paintPreview() {
    undoButton.disabled = !history.length;
    preview.classList.toggle('ss-pet', page === 4);
    preview.innerHTML = avatar(draft) + dog(draft);
    for (const sprite of preview.children) sprite.setAttribute('preserveAspectRatio','xMidYMax meet');
  }
  function draw() {
    paintPreview();
    const [title,...fields] = groups[page];
    panel.querySelectorAll('[role=tab]').forEach((tab,i)=>{
      tab.setAttribute('aria-selected',i===page);
      tab.tabIndex = i===page ? 0 : -1;
    });
    tray.setAttribute('aria-label',title);
    tray.innerHTML = fields.map(key=>
      `<div class="ss-set" role="group" aria-label="${labels[key]}">
        <div class="ss-label">${labels[key]}<span></span><small>${options[key][draft[key]]}</small></div>
        <div class="ss-grid">
          ${options[key].map((name,i)=>`<button type="button" data-key="${key}" data-index="${i}" aria-label="${name}" title="${name}" aria-pressed="${i===draft[key]}">${sample(key,i,draft)}</button>`).join('')}
        </div>
      </div>`).join('');
  }
  function pick(key, index) {
    if (draft[key] === index) return;
    history.push({...draft});
    draft[key] = index;
    if (['color','skin','fur','eyes','mouth','hair','bangs'].includes(key)) {
      const scroll = tray.scrollTop;
      draw();
      tray.querySelector(`[data-key="${key}"][data-index="${index}"]`).focus({preventScroll:true});
      tray.scrollTop = scroll;
    } else {
      const buttons = tray.querySelectorAll(`[data-key="${key}"]`);
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===index));
      buttons[index].closest('.ss-set').querySelector('small').textContent = options[key][index];
      paintPreview();
    }
  }
  panel.addEventListener('keydown', e=>{
    const tab = e.target.closest('[role=tab]');
    if (!tab) return;
    const n = groups.length;
    const next = {ArrowRight:(page+1)%n,ArrowLeft:(page+n-1)%n,Home:0,End:n-1}[e.key];
    if (next===undefined) return;
    e.preventDefault();
    const to=panel.querySelector(`[data-tab="${next}"]`);
    to.click();
    to.focus();
  });
  panel.addEventListener('click', e=>{
    const btn = e.target.closest('button');
    if (!btn || btn.disabled) return;
    const {event, key, index, tab} = btn.dataset;
    if (key) return pick(key,+index);
    if (event==='save') return save({...draft});
    if (tab !== undefined) {
      page = +tab;
      tray.scrollTop = 0;
    } else if (event==='undo') draft = history.pop();
    else if (event==='shuffle') {
      history.push({...draft});
      for (const key of groups[page].slice(1)) draft[key] = Math.floor(Math.random()*options[key].length);
    }
    draw();
  });
  draw();
}
