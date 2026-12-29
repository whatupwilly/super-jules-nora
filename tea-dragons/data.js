// Stable indices shared by the creature atlas, 3D rigs, saves and magic.
const teas = [
  {"name":"Raspberry","color":"#fe673e","note":"A tiny show-off with a big audience. Watch for a flutter of cream wings.","plant":"raspberries","wish":"I want to see the rooftops on tiny wings!","powers":["Tiny Wings","Bouncing Berries","Make Copies"],"desc":"Fly on tiny wings, jump on a trail of bouncy berries, or make sparkling copies of yourself that do tricks."},
  {"name":"Yarrow","color":"#88a35a","note":"A singer with a very long neck and a surprisingly loud purr.","plant":"yarrow flowers","wish":"I wish I could understand my kitten.","powers":["Animal Talk"],"desc":"Understand what animals are saying."},
  {"name":"Licorice","color":"#575bab","note":"Sometimes the only way to tell this dragon is asleep is the snoring.","plant":"licorice blossoms","wish":"I’d love to walk inside a dream.","powers":["Dream Door"],"desc":"Step inside a dream."},
  {"name":"Lemon Verbena","color":"#ecc847","note":"Always on garden patrol, with a buzzing band of bees.","plant":"verbena leaves","wish":"Could bees lead me to buried treasure?","powers":["Bee Guides","Bubble Shield","Flower Maze"],"desc":"Follow bees to treasure, protect yourself and your friends in a bubble, or grow a maze of flowers around you."},
  {"name":"Cinnamon","color":"#d88043","note":"Dresses up in gold and brings back trinkets for the keeper.","plant":"cinnamon curls","wish":"Could I turn this little stone into a jewel?","powers":["Pebble Jewels"],"desc":"Turn pebbles into sparkling jewels."},
  {"name":"Lavender","color":"#9872da","note":"A daydreamer who loves a sunny spot and a good brushing.","plant":"lavender buds","wish":"How could I draw a picture with stars?","powers":["Cloud Ride","Calm","Star Drawing"],"desc":"Ride a fluffy purple cloud, help a scared creature feel safe enough to come close, or turn the sky to night and draw constellations."},
  {"name":"Lemongrass","color":"#efb83b","note":"Happiest outdoors with a little job to do.","plant":"lemongrass","wish":"I need a vine tall enough to climb!","powers":["Giant Vines","Helping Tools","Grass Sprint"],"desc":"Grow vines to climb, bring garden tools to life to help with chores, or run super fast through grass."},
  {"name":"Dandelion","color":"#f3af26","note":"This fluffy explorer gets extra cuddly at bedtime.","plant":"dandelion curls","wish":"I wish I were as small as a ladybug.","powers":["Tiny Me","Seed Ride","Soft Landing"],"desc":"Shrink to the size of a ladybug, float like a seed in the wind, or land on a soft bounce after every jump."},
  {"name":"Marshmallow","color":"#ab6151","note":"The first to spot a snowflake and the last to come inside.","plant":"mallow leaves","wish":"I want to skate on ice in the sunshine.","powers":["Snowfall","Snow Friend","Ice Path"],"desc":"Make it snow in any season, bring your own snow creature to life, or leave a path of ice to skate on."},
  {"name":"Echinacea","color":"#3cae9d","note":"Stays with a friend who feels poorly and leaves a flower as a gift.","plant":"coneflowers","wish":"My dragon hurt a paw. Could petals help it heal?","powers":["Healing Petals"],"desc":"Heal a hurt dragon with a shower of petals."},
  {"name":"Mountain Chamomile","color":"#d89741","note":"A sleepy ball of wool with a grumpy face and a soft heart.","plant":"mountain daisies","wish":"I want to roll downhill as a ball of fluff!","powers":["Wool Boots","Cozy Nest","Fluffball"],"desc":"Make giant jumps in springy wool boots, conjure a nest where everyone can rest, or roll down hills as a ball of fluff."},
  {"name":"Fennel","color":"#bd8336","note":"If there’s a stack of cups, keep an eye on this curious little rascal.","plant":"fennel leaves","wish":"Can I peek through a wall to find a secret room?","powers":["Move Things","See Through Walls","Tidy Snap"],"desc":"Move objects with your mind, peek through walls to find secret rooms, or snap everything you knocked over back into place."},
  {"name":"Earl Grey","color":"#77959f","note":"Always on time. Strikes a silly pose when nobody is watching.","plant":"bergamot leaves","wish":"I wish I could stop time for a moment.","powers":["Freeze Time","Rewind","Magic Clock"],"desc":"Stop time while you keep moving, rewind a few seconds for another try, or set a magic clock to sunrise or sunset."},
  {"name":"Hibiscus","color":"#f9938d","note":"Loves a warm day, a new friend and a picnic to share.","plant":"hibiscus petals","wish":"I’d love to grow all sorts of fruit on one tree.","powers":["Picnic","Fruit Tree","Share a Snack"],"desc":"Conjure a picnic, grow a tree with different fruit on every branch, or split one snack into enough for everyone."},
  {"name":"Peppermint","color":"#43bbaf","note":"A patient friend who never wants to be left behind.","plant":"mint leaves","wish":"Can you help me send a message in a bubble?","powers":["Call a Friend","Path Home","Bubble Mail"],"desc":"Call a dragon friend to your side, light a path home, or send a message inside a floating mint bubble."},
  {"name":"Ginger","color":"#ef884b","note":"Shy at first. Loves a quiet cuddle once you’ve earned its trust.","plant":"ginger shavings","wish":"My shy dragon needs a warm place to hide.","powers":["Warm Hideaway"],"desc":"Make a warm little hideaway for a shy dragon."},
  {"name":"Chamomile","color":"#f2b755","note":"A champion napper who sometimes sleeps through lunch.","plant":"chamomile flowers","wish":"I need a hammock for my afternoon nap.","powers":["Sleepy Bubbles","Power Nap","Hammock"],"desc":"Blow bubbles that put creatures to sleep, take a quick nap to refill your energy, or string a hammock between any two trees."},
  {"name":"Jasmine","color":"#479e80","note":"Graceful and clever. Knows your daily routine as well as you do.","plant":"jasmine leaves","wish":"I found a leaf with a secret message. How can I read it?","powers":["Leaf Letters","Footprints","Learn a Trick"],"desc":"Read secret writing on leaves, see the glowing tracks of whoever just passed by, or learn a trick by watching a dragon do it."},
  {"name":"Rooibos","color":"#e26444","note":"A gentle headbutt means it’s time to play.","plant":"rooibos shoots","wish":"I want to play tag with some dragons!","powers":["Obstacle Course","Rolling Ball","Dragon Tag"],"desc":"Turn the garden into an obstacle course, roll around inside a giant ball, or play tag with nearby dragons."},
  {"name":"Ginseng","color":"#a75769","note":"A super sniffer who loves to bring you your favorite food.","plant":"ginseng berries","wish":"I wish I could follow a scent to a lost dragon.","powers":["Scent Trail","Dig for Treasure","Favorite Food"],"desc":"Follow a ribbon of scent to a lost dragon, sniff out buried treasure and dig it up, or find a customer’s favorite food by smell."},
  {"name":"Rose Hip","color":"#de8782","note":"Loves things just so. Be careful of the little thorns among the roses.","plant":"rose hips","wish":"Can I save a special moment inside a rose?","powers":["Visit a Memory","Memory Rose","Petal Story"],"desc":"Step into a dragon’s favorite memory, keep a special moment inside a rose, or show a friend one of your memories in a swirl of petals."}
];
const homes = ['Secret cottage','Treehouse village','Tea shop loft','Cloud castle','Lake houseboat'];
const guests = ['Pip','Juniper','Nell','Tansy','Milo','Clover','Fern','Honey','Wren','Cedar','Kiko','Hazel'];
const flavors = ['Honey','Lemon','Berries'];

// Each guest tries a sip before the player chooses a power for their own cup.
// Keep each response in step with the wish for that dragon.
const reactions = [
  'My wings are so tiny! I flew right up to the chimney and waved at a sparrow.',
  'My kitten says she’d like her own chair at the table. And a saucer of milk!',
  'I walked into a dream where the moon was a peach. I can still taste it!',
  'The bees showed me a little gold box under the roses. Look what was inside!',
  'That pebble in my pocket just turned into a ruby. It’s still warm!',
  'Look up! I drew a dragon in the stars. Can you see its tail?',
  'A vine grew right up to my window. Now I can climb home!',
  'I fit on a daisy! A ladybug just asked me to dance.',
  'I skated all the way around the fountain on a sunny day!',
  'Petals fell all over my dragon’s paw. Look at her hop!',
  'I rolled all the way down the hill. Feel how fluffy I am!',
  'I can see through the wall. There’s a secret room behind my bookshelf!',
  'I stopped time just as my biscuit fell. Caught it!',
  'My tree grew pears, apples and grapes on the same branch. Want one?',
  'That bubble carried my letter across the lake. Here comes a reply!',
  'My shy dragon curled right up in that warm little tent.',
  'A hammock between the apple trees! Wake me when the pie is ready.',
  'I can read the writing on this leaf! It says, “The robins have hatched.”',
  'Three dragons just tagged me. I’m it!',
  'I followed a trail that smelled like toast and found my lost dragon!',
  'I tucked this moment into a rose. When I smell it, I’ll be back here with you.'
];
