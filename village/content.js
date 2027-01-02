// Coordinates are in the original 1536 × 1024 painting. The last two numbers
// are the walk-to point, typically the doorstep just below each sign.
export const places = {
  home: ['Treehill House', 327, 183, 343, 303],
  bakery: ['Bakery', 730, 164, 733, 277],
  forest: ['Whisper Wood', 1010, 100, 1002, 200],
  workshop: ['Squishy Shop', 1280, 173, 1240, 279],
  garden: ['Garden', 212, 427, 327, 546],
  library: ['Library', 1300, 437, 1230, 542],
  market: ['Market', 250, 681, 340, 760],
  pond: ['Lily Pond', 480, 894, 486, 795],
  glass: ['Glasshouse', 1280, 698, 1208, 806],
  tunnel: ['Underbridge', 772, 918, 768, 890]
}
export const sisters=['jules','nora']
export const names={jules:'Jules',nora:'Nora'}
export const other=id=>id==='jules'?'nora':'jules'
export const skills={baking:'Baking',gardening:'Gardening',crafting:'Crafting',exploring:'Exploring',art:'Art',puzzles:'Puzzle solving',care:'Animal care'}
export const quests=[
  {name:'A basket for Pip', icon:'berry', steps:[
    ['picked','Grow and pick a crop in the garden.','garden'],
    ['market','Sell something at the little market.','market']
  ],reward:'Pip reopens the stall and brings a bell.'},
  {name:'A pocket-sized friend',icon:'bun', steps:[
    ['made','Design a squishy at the Squishy Shop.','workshop'],
    ['lantern','Bring a squishy to the shy fox at Lily Pond.','pond']
  ],reward:'The fox lends you a firefly lantern.'},
  {name:'The sock thief',icon:'paw',steps:[
    ['sock','Visit Peaches and dig for a lost sock.','pet'],
    ['sun','Press the sun switch at home.','home'],
    ['rain','Press the rain switch at Lily Pond.','pond']
  ],reward:'The switches reveal a passage under the bridge.'},
  {name:'A page in the dark',icon:'book',steps:[
    ['book','Open the old recipe book in the library.','library'],
    ['lantern','Help the shy fox to borrow a lantern.','pond'],
    ['passage','Use both switches and search under the bridge.','tunnel'],
    ['trail','Use the hidden message to unseal the book.','library'],
    ['seed','Find the seed at the heart of Whisper Wood.','forest']
  ],reward:'Moonberry seeds appear in the garden.'},
  {name:'The moonberry cake',icon:'cake',steps:[
    ['seed','Follow the book’s trail to the moonberry seed.','library'],
    ['moon','Grow and harvest a moonberry.','garden'],
    ['cake','Bake a moonberry cake in the bakery.','bakery'],
    ['market','Help Pip reopen the market.','market'],
    ['key','Give a moonberry cake to the visitor at the market.','market'],
    ['greenhouse','Use the golden key at the glasshouse.','glass']
  ],reward:'Prism blooms, stardust and a new friend!'}
]
export const goal=(q,f)=>q.steps.find(([key])=>!f[key])
export const order=['muffin','tart','rose','star','whale','starflower','prism']
export const neighbors=i=>[i%3>0?i-1:-1,i%3<2?i+1:-1,i<3?i+3:i-3].filter(x=>x>=0)
export const maze=[
  '..#...#...E',
  '#.#.#.#.###',
  '#...#...#..',
  '###.#####.#',
  '....#.....#',
  '.####.###.#',
  '...#..#...#',
  '##.#.##.###',
  'S....#....#'
]
export const mazeStart=[0,8]
export const runeCode = ['moon','leaf','star']
// The passages carry a clue as well as a shortcut back to the forest.
export const unlock={starflower:'hybrid',moon:'seed',prism:'greenhouse'}
export const prices={berry:3,carrot:3,rose:4,moon:6,prism:8,starflower:7,muffin:9,tart:10,cake:15}
