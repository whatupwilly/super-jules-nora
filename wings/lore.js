"use strict";
const elements = ['winter','fire','wind','nature'];
const realms = {
 winter:{villain:"The Dark Queen",friend:"Sora",kin:"winter",secret:"The Mirror Grotto",story:"The queen stole the dawn and sealed it inside her ice palace. Ring the frost bells to break her spell.",task:"Ring the frost bells", treasure:"The Dawn Diamond",gift:"Aurora Veil",hint:"I heard an egg singing beneath the western lights.",shade:"#86deff"},
 fire:{villain:"The Ancient Beast",friend:"Koa",kin:"fire",secret:"The Ember Vault",story:"Something stirred beneath the mountain. Light the old braziers before the last lava bridge melts.",task:"Light the braziers",treasure:"The Molten Heart",gift:"Sunburst",hint:"Look for a warm nest in the east, past the flowing lava.",shade:"#ff9256"},
 wind:{villain:"The Storm King",friend:"Aella",kin:"wind",secret:"The Hidden Aerie",story:"The king has chained the winds. Set the sky chimes singing so the floating islands can drift again.",task:"Free the sky chimes",treasure:"The Sky Harp",gift:"Tailwind",hint:"A nest floats high in the western sky.",shade:"#fff3b0"},
 nature:{villain:"The Cursed Dragon",friend:"Fern",kin:"nature",secret:"The Orchid Hollow",story:"An ancient thorn has pierced the forest guardian. Wake the seed shrines to draw the poison out.",task:"Wake the seed shrines",treasure:"The First Seed",gift:"Wild Bloom",hint:"Over in the east the flowers grow around a hidden nest.",shade:"#98ffab"},
 shadow:{villain:"The Shadow Dragon",friend:"Nyx",kin:"wind",secret:"The Moon Library",story:"A jealous dragon hid the moonlight. Rekindle the lanterns that lead up to the black citadel.",task:"Rekindle the lanterns",treasure:"The Silver Eclipse",gift:"Moonstep",hint:"The west holds a moonlit nest. Visit it before you leave.",shade:"#da99ff"},
 ocean:{villain:"The Sea Serpent Queen",friend:"Pearl",kin:"winter",secret:"The Pearl Sanctuary",story:"The queen has silenced the whale song. Find the three singing shells to bring the pod home.",task:"Find the singing shells",treasure:"The Pearl of Tides",gift:"Tidal Wave",hint:"I saw a glimmer of shell in the east, beyond the tide.",shade:"#60ffee"}
};
const styles={
 winter:[["Glacier","#4084ba","#bdeaff","#63faff","#edf9ff"],["Northern lights","#383980","#8dfdea","#d699ff","#c2b0ff"],["Snowfall","#dee7fa","#7cb6d7","#2885ff","#f5d88b"]],
 fire:[["Ember","#ab3121","#ff9340","#ffdb50","#442731"],["Obsidian","#372531","#f25226","#ffbe29","#ba8b56"],["Sunstone","#d0872c","#ffdd87","#ff4b14","#fff1b6"]],
 wind:[["Zephyr","#6475ae","#e1d4ff","#6ffaff","#f3c480"],["Lightning","#333768","#aa9afb","#fff450","#ebcf77"],["Cloud dancer","#cfbde7","#fff5d1","#4936bc","#96efff"]],
 nature:[["Evergreen","#148076","#b2e199","#ffe053","#ddb86d"],["Wild rose","#954e77","#ffbfcb","#63ffca","#e3ca94"],["Golden leaf","#73792b","#ffc066","#86ffff","#925c38"]]
};
function design(type,index=0){
 const [style,color,accent,eye,hornColor]=styles[type][index];
 return {type,color,accent,eye,hornColor,horn:type==='nature'?2:index%2,hornSize:1,wingSize:1,wing:type==='wind'?1:index,pattern:index,tail:index,eyeShape:index,markings:1,accessory:0,
 name:{winter:'Frost',nature:'Briar',wind:'Cirrus',fire:'Cinder'}[type],age:'adult',gender:'Girl'};
}
const looks={pattern:["Scales","Stripes","Spots"],eyeShape:["Regal","Fierce","Gentle"],horn:["Swept","Ram","Antlers"],wing:["Classic","Scythe","Frilled"],tail:["Spade","Barbed","Plume"],markings:["None","Lightning","Stars"],accessory:["None","Gold armor","Crystal","Jewelry"]};
// Name, action, description, strength, radius. Distances use the same units as the flight compass.
const spells={
 winter:[
 ["Ice Breath","freeze","Trap a foe in ice for 3 seconds.",22,50],
 ["Blizzard","storm","Freeze every foe nearby in a snowstorm.",24,67],
 ["Ice Armor","guard","Stop incoming attacks for 12 seconds."],
 ["Ice Spikes","spikes","Drive a line of ice up through a foe.",36,44],
 ["Snow Camouflage","hide","Hide in a swirl of snow for 12 seconds."],
 ["Frozen Wings","frost","Speed over water, leaving stepping stones of ice."],
 ["Healing Snow","heal","Restore health to you and your companion."]],
 fire:[
 ["Fire Breath","breath","Scorch a foe with a jet of fire.",26,52],
 ["Fireballs","ball","Launch an explosive fireball.",32,72],
 ["Volcano Eruption","eruption","Raise a volcano beneath the nearest foe.",44,48],
 ["Flame Armor","guard","Burn attackers and deflect their blows for 12 seconds."],
 ["Meteor Shower","rain","Drop meteors on every nearby foe.",31,66],
 ["Phoenix Wings","boost","Race through the air on wings of fire."],
 ["Healing Flames","heal","Warm your family back to full health."],
 ["Lava Swimming","swim","Dive into Fire’s lava for a hidden egg. Fly low to dive."]],
 wind:[
 ["Tornado Blast","tornado","Spin a foe backward in a cyclone.",24,57],
 ["Lightning Strike","bolt","Strike a distant foe with lightning.",34,87],
 ["Super Speed","boost","Ride a powerful jet of air for 18 seconds."],
 ["Wind Shield","guard","Turn attacks aside for 12 seconds."],
 ["Cloud Camouflage","hide","Vanish in the clouds for 12 seconds."],
 ["Hurricane Wings","wave","Blow away every foe within reach.",28,63],
 ["Healing Breeze","heal","Restore your health and your companion’s."],
 ["Sky Portal","portal","Teleport straight to a place on your map."],
 ["Cloud Walking","cloud","Ride a cloud up to a secret nest in Wind."]],
 nature:[
 ["Vine Attack","vines","Bind a foe in twisting vines.",23,58],
 ["Poison Breath","poison","Weaken a foe with five seconds of poison.",16,54],
 ["Forest Armor","guard","Grow a shield of bark and crystals for 12 seconds."],
 ["Animal Summoning","summon","Call an eagle to fight with you for 20 seconds."],
 ["Flower Healing","heal","Grow flowers that heal you and your companion."],
 ["Earthquake","quake","Shake every enemy nearby.",36,65],
 ["Forest Camouflage","hide","Hide among enchanted leaves for 12 seconds."],
 ["Instant Growth","grow","Grow a bridge of blossoms and ride it up."],
 ["Animal Talking","talk","Ask an eagle to guide you to a secret nest."],
 ["Nature Revival","revive","Plant a living grove and recover 40 health."]],
 gifts:[
 ["Aurora Veil","guard","Shield yourself from attacks for 12 seconds."],
 ["Sunburst","rain","Rain huge meteors on nearby enemies.",48,85],
 ["Tailwind","boost","Fly faster on a magic current."],
 ["Wild Bloom","heal","Heal yourself and your flying friend."],
 ["Moonstep","portal","Teleport to a landmark."],
 ["Tidal Wave","wave","Push nearby foes back with a wave.",46,78]]
};
const keys=Object.keys(realms);
const cap=s=>s[0].toUpperCase()+s.slice(1);
const icons={
 winter:'M12 1v22M3 6l18 12M3 18L21 6M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4M17 19l-1-4 4-1M4 14l4 1-1 4M17 5l-1 4 4 1',
 fire:'M13 2c3 8-5 7-1 12 2 0 4-3 4-6 8 8 1 14-4 14S1 17 7 9c0 2 1 3 2 3-2-4 1-8 4-10Z',
 wind:'M2 9h13a3 3 0 1 0-3-3M4 13h15a2.5 2.5 0 1 0-2.5-2.5M7 17h6a2.5 2.5 0 1 1-2.5 2.5',
 nature:'M3 22 17 8M7 18C-1 4 15 6 21 2c-1 6 1 21-14 16ZM9 16h5M12 13V9',
 shadow:'M20 16a9 9 0 0 1-12-12 9 9 0 1 0 12 12ZM17 2l1.5 4L22 7l-3.5 1.5L17 12l-1-3.5L12 7l4-1Z',
 ocean:'M1 11q3 3 6 0t6 0 6 0l3-1M1 16q3 3 6 0t6 0 6 0l3-1M8 6l4-4 4 4',
 left:'M21 12H3m8-8-8 8 8 8', right:'M3 12h18m-8-8 8 8-8 8',up:'M5 13l7-8 7 8M5 20l7-8 7 8',down:'M5 4l7 8 7-8M5 11l7 8 7-8',
 sound:'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8M19 5q7 7 0 14',mute:'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m-6 0 6-6',
 star:'M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6Z',
 home:'M2 11 12 2l10 9M5 9v12h5v-7h4v7h5V9',family:'M6 10c1-4 4-8 6-8s5 4 6 8c3 9-2 12-6 12S3 19 6 10ZM6 13l3 2 3-4 3 4 3-2',
 map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17M15 5v17',menu:'M3 6h18M3 12h18M3 18h18',
 compass:'M12 1l9 21-9-5-9 5ZM12 1v16',close:'M5 5l14 14M19 5 5 19',
 book:'M12 6Q7 2 2 4v15q6-2 10 2 4-4 10-2V4Q17 2 12 6v15',
 player:'M8 8a4 4 1 1 0 8 0 4 4 0 0 0-8 0ZM3 21c1-9 17-9 18 0',
 die:'M12 1 22 7v11l-10 5-10-5V7ZM2 7l10 6 10-6M12 13v10M12 7h.2M7 15h.2M16 17h.2M19 12h.2',
 magic:'M12 4 15 10l6 2-6 2-3 6-3-6-6-2 6-2ZM4 2v5M2 4h4M20 17v5M18 20h4'
};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
