// Shared content and validation. Keep option order stable in published games,
// as existing collectibles remember the index of each choice.
export const recipes = [
  {id:'muffin', name:'Berry Muffin', fruit:'berry', fruitName:'Strawberry', scoops:2, rarity:'Common'},
  {id:'tart', name:'Carrot Tart', fruit:'carrot', fruitName:'Carrot', scoops:1, rarity:'Uncommon'},
  {id:'cake', name:'Moonberry Cake', fruit:'moon', fruitName:'Moonberry', scoops:3, rarity:'Magical'}
]
export const toys = [
  {id:'bun', name:'Sugar Bun', color:0, rarity:'Common'},
  {id:'kitty', name:'Mochi Cat', color:1, rarity:'Common'},
  {id:'sprout', name:'Sprout', color:2, rarity:'Uncommon'},
  {id:'whale', name:'Tiny Tide', color:3, rarity:'Rare'},
  {id:'star', name:'Starlight', color:4, rarity:'Magical'}
]
export const choices = {
  color:['Peach','Honey','Mint','Sky','Lilac','Opal'],
  texture:['Smooth','Dots','Stardust'],
  scent:['Peach','Cocoa','Vanilla'],
  filling:['Foam','Jelly','Beads'],
  face:['Happy','Wink','Sleepy'],
  icing:['Vanilla','Berry','Mint','Twilight'],
  topping:['Flowers','Sprinkles','Stars'],
  ribbon:['Rose','Mint','Plum']
}
export const tones = [
  ['#ffdad1','#ff97ab','#df6583'], ['#ffefac','#ffc567','#f09a43'],
  ['#d7ffb4','#86dcaa','#45afa0'], ['#cdf8ff','#82cefb','#6294de'],
  ['#f7dfff','#cfa3ff','#9975ed'], ['#b9fffb','#ffcede','#b99bff'],
  ['#fffcf4','#ffefd7','#efc48d']
]
export const icings = [6,0,2,4]
export const ribbons = ['#f86a83','#35b2a0','#a477de']

function keys(id) {
  if (toys.some(t => t.id === id)) return ['color','texture','scent','filling','face']
  if (recipes.some(r => r.id === id)) return ['icing','topping','ribbon']
}
const allowed = (key,i) => Number.isInteger(i) && i >= 0 && i < choices[key].length
export function validDesign(id,d) {
  const fields = keys(id)
  return !!(fields && d && typeof d === 'object' && !Array.isArray(d)
    && Object.keys(d).length === fields.length
    && fields.every(k => Object.hasOwn(d,k) && allowed(k,d[k])))
}
export function describe(id,d) {
  return validDesign(id,d) ? keys(id).map(k => choices[k][d[k]]).join(' · ') : ''
}

// Every SVG is self contained. Use local paint IDs so an outfit, a bag and
// several versions of the same collectible can appear on screen together.
const outline = '#6b3a41'
let paintId = 0
const group = (s,transform,attrs='') => `<g transform="${transform}" ${attrs}>${s}</g>`
const path = (spec, fill='none',attrs='') => `<path d="${spec}" fill="${fill}" ${attrs}/>`
const oval = (x,y,rx,ry,fill,attrs='') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${attrs}/>`
const flat = 'stroke="none"'
const shine = 'stroke="#fff" stroke-width="6" opacity=".83"'
function gradient(id,colors) {
  return `<linearGradient id="${id}" x2="12%" y2="100%">`+colors.map((color,i)=>`<stop offset="${i*50}%" stop-color="${color}"/>`).join('')+'</linearGradient>'
}
function flower(x,y,size=1,color='#fffce8') {
  return group(path('M0-9C-4-17-12-10-7-5C-17-6-15 5-7 4C-13 13-1 14 0 7C4 16 13 9 8 3C18 5 16-7 7-5C12-12 4-16 0-9Z',color,'stroke-width="2"')+oval(0,-1,4,4,'#ffb037',flat),`translate(${x} ${y}) scale(${size})`)
}
function star(x,y,size=1,color='#ffdd62') {
  return group(path('M-2-10Q0-15 3-10L5-5 10-4Q15-3 11 1L7 4 8 10Q8 14 4 12L0 10 -5 12Q-10 14-9 8L-8 4 -12 0Q-15-4-10-5L-5-5Z',color,'stroke-width="2"'),`translate(${x} ${y}) scale(${size})`)
}
export function face(i=0) {
  const eye = (x,closed) => closed
    ? path(`M${x-6} 0q6 ${i===2 ? 7 : -7} 12 0`,'none','stroke-width="4"')
    : oval(x,0,6,8,'#503041',flat)+oval(x-1.5,-3,2.1,2.1,'#fff',flat)
  return oval(-31,9,10,5,'#ff7987',flat)+oval(31,9,10,5,'#ff7987',flat)+eye(-25,i===2)+eye(25,i!==0)
    + path(i===2?'M-6 6Q0 12 6 6':i===1?'M-6 5Q0 8 6 5Q6 15 0 15Q-6 15-6 5Z':'M-9 4Q-5 11 0 5Q5 11 9 4',i===1?'#f77b88':'none','stroke-width="3.5"')
}
const shapes = {
  bun: 'M50 103C30 41 48 11 67 14Q93 14 94 78Q111 75 126 78C126 16 147 7 163 16C184 27 182 71 169 103C213 177 164 197 110 196C53 197 8 172 50 103Z',
  kitty: 'M40 103C36 74 33 34 53 31Q64 29 90 59Q110 55 131 59Q157 29 169 32C186 35 184 72 180 101C210 175 174 193 110 193C43 193 11 173 40 103Z',
  sprout: 'M25 135C30 90 58 53 108 53C154 53 187 85 195 133C204 181 169 194 110 194C48 194 19 180 25 135Z',
  whale: 'M14 134C14 80 54 57 91 57C162 57 145 129 195 115C191 161 157 186 93 186Q14 186 14 134Z',
  star: 'M85 48C96 12 124 12 136 48L143 67L173 69C212 71 215 99 187 121L166 137L173 167C180 197 149 205 125 189L110 179L90 191C65 207 40 193 48 161L54 137L30 119C4 98 11 70 48 69L77 67Z'
}
function toyArt(id,d,uid) {
  const color = tones[d.color], body = 'url(#'+uid+')', silhouette=shapes[id]
  let s = gradient(uid,color)+`<clipPath id="c${uid}">${path(silhouette,'white',flat)}</clipPath>`
  if (id==='whale') s+=path('M186 128Q146 83 167 75Q182 72 187 92Q199 69 209 80Q216 100 192 127Z',body)
  s+=path(silhouette,body)
  // A full bag can contain over a hundred toys. Tile a small swatch so the
  // cost of a Stardust finish stays close to that of a plain squishy.
  if(d.texture) {
    let texture=''
    for (let i=0;i<3;i++) for (let j=0;j<3;j++) {
      const large=(i+j)%3===0, x=i*18+9, y=j*18+9
      texture+=d.texture===1 ? oval(x,y,3,3,'#fff',flat)
        : star(x,y,large?.47:.22,large?'#fff8ad':'#fff')
    }
    s+=`<pattern id="p${uid}" width="54" height="54" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)" stroke="none">${texture}</pattern>`
    s+=path(silhouette,`url(#p${uid})`,flat+' opacity=".64"')
  }
  s+=`<g clip-path="url(#c${uid})">`
    +path(silhouette,'none',`stroke="${color[2]}" stroke-width="14" transform="translate(0 -4)" opacity=".56"`)
    +path(silhouette,'none',`stroke="#fff" stroke-width="11" transform="translate(0 6)" opacity=".32"`)
  let fx=110,fy=121
  if (id==='bun') {
    s+=oval(69,63,10,27,'#ec798a',flat+' transform="rotate(-10 69 63)"')+oval(149,63,10,27,'#ec798a',flat+' transform="rotate(10 149 63)"')
    s+=oval(110,145,50,46,'#fff6e9',flat)+path('M54 53Q54 39 61 32','none',shine)
    fy=130
  }
  if (id==='kitty') {
    s+=path('M53 76Q50 34 71 63L76 65Z M167 76Q170 34 149 63L144 65Z','#f88a93',flat)
    s+=path('M86 52Q88 94 98 54 M103 53Q109 101 116 53 M121 55Q131 93 134 55',color[2],flat)
    s+=oval(110,140,50,36,'#fff8e9',flat)+path('M44 117l12 4 M42 132l14-2 M176 117l-12 4 M178 132l-14-2','none','stroke-width="3"')
  }
  if (id==='sprout') s+=path('M53 101Q65 79 80 78','none',shine)+oval(110,143,52,55,'#fff7e7',flat)
  if (id==='whale') {
    s+=path('M-1 138Q75 188 205 131V200H5Z','#fff7ea',flat)+path('M44 90Q54 78 72 75','none',shine)
    fx=82; fy=116
  }
  if (id==='star') s+=path('M99 52Q103 36 113 36M34 88Q38 82 55 83','none',shine)
  s+='</g>'+path(silhouette)+group(face(d.face),`translate(${fx} ${fy})`)
  if (id==='bun') s+=flower(157,87,1.42)+flower(172,99,.7,'#fff08d')
  if (id==='kitty') s+=star(154,81,1.15)
  if (id==='sprout') s+=path('M109 59Q66 62 65 25Q102 15 109 59Q107 8 156 15Q151 51 109 59Z','#8ed466')+path('M83 39L109 59L137 29','none','stroke-width="3" stroke="#5d9358"')+flower(105,61)
  if (id==='whale') {
    s+=path('M72 50Q38 33 51 24Q65 13 72 50 M81 46Q72 9 94 14Q109 23 81 46 M94 51Q123 25 124 44Q122 56 94 51','#8ae5f9','stroke-width="3"')
    s+=path('M128 146Q139 182 162 155Q171 141 151 135',body)
  } else if (id!=='star') {
    s+=path('M64 159C66 145 89 150 86 165Q83 176 68 170 M156 159C153 145 131 150 134 165Q137 176 152 170',body,'stroke-width="3"')
  } else s+=flower(142,84,.9)+flower(155,95,.55,'#fffa9e')
  return s
}
export function bow(i=0) {
  const fill = ribbons[i]
  return path('M-8 3L-23 25L-10 22L-4 31L2 6L7 31L15 21L26 24L8 3Z',fill)
    +path('M0 0Q-39-34-36-3Q-40 23 0 5Q39 23 36-6Q38-34 0 0Z',fill)
    +path('M-19-5L0 3L19-5','none','stroke-width="2.5"')
    +oval(0,1,8,9,'#ffda72')+oval(-26,-10,4,2,'#fff8f6',flat)
}
function fruit(id) {
  if (id==='muffin') return path('M0 24C-23 6-27-13-11-16L0-14L10-16C29-15 18 11 0 24','#f85667')
    +path('M0-12Q-14-21-16-11Q-11-4-4-7Q-2 4 6-10Q12-5 17-10Q16-20 4-15L6-22L0-24Z','#90c763','stroke-width="2"')
    +path('M-9 0v2 M0 7v2 M9 0v2','#fff', 'stroke="#fff7bd" stroke-width="3"')
  if (id==='tart') return path('M0 25Q-27-15 0-13Q24-13 0 25','#ff9a39')
    +path('M-10-2h7 M8 5h-6','none','stroke="#cc582d" stroke-width="3"')
    +path('M-4-12Q-26-27-5-23Q1-43 7-24Q24-26 6-12Z','#88cf68','stroke-width="3"')
  return oval(0,1,17,17,'#7661c6')+star(0,-9,.61,'#d8d2ff')+oval(-8,-3,4,4,'#fff',flat)
}
function bakedArt(id,d,uid) {
  const icing = 'url(#'+uid+')', bread = 'url(#b'+uid+')', liner = 'url(#l'+uid+')'
  const col = id==='muffin'?0:id==='tart'?1:4
  let s=gradient(uid,tones[icings[d.icing] ?? 6])+gradient('b'+uid,['#fff4bf','#ffc36a','#dc8147'])+gradient('l'+uid,tones[col])
  let frost='', decor='', top=0
  if (id==='muffin') {
    s+=path('M38 134Q26 68 112 69Q196 67 182 135Z',bread)
    s+=path('M38 120Q108 146 182 120L165 183Q112 210 55 183Z',liner)
    for (let i=-3;i<=3;i++) s+=path(`M${110+i*17} ${136-i*i}l${-i*1.5} 49`,'none','stroke="#c45364" stroke-width="5" opacity=".5"')
    frost=path('M51 122C6 118 26 90 44 88Q41 67 67 61Q68 42 98 39L120 23Q151 30 149 51Q181 57 174 78Q211 103 179 117Q151 139 51 122Z',icing)
      +path('M43 90Q106 119 174 78M65 62Q113 85 149 51','none','stroke-width="3"')
      +path('M58 84Q84 93 95 90 M43 104Q46 114 60 115','none',shine)
    top=85
    decor=group(fruit(id),'translate(108 36) rotate(16)')
  } else if (id==='tart') {
    s+=path('M20 109L38 158Q45 184 111 184Q178 184 182 158L200 109Z',bread)
    for (let i=-4;i<=4;i++) s+=path(`M${110+i*20} ${138-i*i}l${-i*2} ${37-i*i*.45}`,'none','stroke-width="5" stroke="#c8743c"')
    s+=oval(110,107,90,40,'#ffb663')+oval(110,107,79,31,'#ed883e')
    frost=oval(110,102,80,31,icing)
    for(let i=0;i<14;i++) {
      const a=i/7*Math.PI
      frost+=group(path('M-12 4Q-18-6-1-18Q0-11 7-8Q17-2 12 5Q7 13-12 4Z',icing,'stroke-width="2.5"'),`translate(${110+80*Math.cos(a)} ${99+31*Math.sin(a)})`)
    }
    top=85
    decor=group(fruit(id),'translate(114 71) rotate(32) scale(1.27)')
  } else {
    s+=path('M31 84L31 164C31 205 189 205 189 164V84Z',bread)
      +path('M31 129C31 165 189 165 189 129V145C189 183 31 183 31 145Z',liner,'stroke-width="3"')
      +oval(110,82,79,27,'#ffcb78')
    frost=path('M29 82C31 59 189 59 191 82V116Q189 131 177 123Q170 145 156 131Q143 129 135 139Q121 165 108 132Q96 121 80 130Q64 138 56 123Q50 115 43 122Q29 129 29 109Z',icing)
      +oval(110,81,81,28,icing,'stroke-width="3"')
      +path('M47 84Q45 75 74 71','none',shine)
    top=85
    decor=group(fruit(id),'translate(89 65) rotate(-22)')+group(fruit(id),'translate(133 67) rotate(24)')
      +path('M114 15C58 18 81 95 131 60Q95 56 114 15Z','#ffe278')+star(129,34,.75)
  }
  const spots=[[49,12],[26,25],[-23,24],[-50,10],[-37,-4],[43,-5],[1,28]]
  if (d.topping===1) {
    for(let i=0;i<22;i++) {
      const x=(i*37%105)+58,y=top+(i*17%40)-7
      decor+=path(`M${x} ${y}l${i%2?3:-3} 4`,'none',`stroke-width="5" stroke="${['#e15b73','#fbd26d','#63c89e','#9c73d3'][i%4]}"`)
    }
  } else for (const [x,y] of spots) {
    decor+=d.topping===2?star(110+x,top+y,.69):flower(110+x,top+y,.69,x>0?'#fff9ec':'#ff9ba7')
  }
  if (d.icing>=0) s+=frost
  if (d.topping>=0) s+=decor
  if (d.ribbon>=0) s+=group(bow(d.ribbon),'translate(111 156) scale(.86)')
  return s
}
export function art(id,d={}) {
  if (!keys(id)) return ''
  const uid='good'+(++paintId)
  const toy=toys.find(t=>t.id===id)
  const clean={}
  for(const k of keys(id)) clean[k]=allowed(k,d?.[k])?d[k]:(k==='color'?toy.color:0)
  // A bake in progress can preview the base before frosting or decorating.
  if (!toy) for(const k of keys(id)) if(d?.[k]===-1) clean[k]=-1
  return `<svg viewBox="0 0 220 220" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke="${outline}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${toy?toyArt(id,clean,uid):bakedArt(id,clean,uid)}</svg>`
}
