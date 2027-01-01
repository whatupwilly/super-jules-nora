// Each lesson is rebuilt from the horse and riding style, so a saved day can
// restart at the beginning of the current activity without replaying the ride.
window.schoolDay = function schoolDay(horse, style) {
  const western = style === 'western';
  const strap = western ? 'cinch' : 'girth';
  const name = horse.name;
  const tasks = [];
  let chapter = 'Morning care';
  let gear = [], water = false, dirty = true, hay = false, bridling = false;
  function add(task, change = {}) {
    const before = { gear, water, dirty, hay, bridling };
    if (change.gear) gear = change.gear;
    if (change.add) gear = [...gear,change.add];
    if (change.remove) gear = gear.filter(g => !change.remove.includes(g));
    water = change.water ?? water;
    dirty = change.dirty ?? dirty;
    hay = change.hay ?? hay;
    bridling = change.bridling ?? bridling;
    tasks.push({ chapter, ...task, before, after:{gear,water,dirty,hay,bridling} });
  }
  function quiz(title, line, answers, why, mood) {
    add({title, line, answers, why, mood});
  }
  function doJob(title, line, tool, spots, change, extra) {
    add({title, line, tool, spots:spots.split(' '), ...extra},change);
  }
  function place(title,line, tool, spot, challenge, choices, change, more={}) {
    doJob(title,line,tool,spot,change || {add:tool},{challenge, choices:choices.split(' '), ...more});
  }

  quiz('Speak horse', `I’m Coach Maya! See how relaxed ${name} looks? What if those ears pin back and the whole body gets tense?`,
    ['Give space and ask you to check','Start brushing right away','Run over with a treat'],
    'Pinned ears and a tense body can mean discomfort. We pause and check before getting closer.', 'worry');
  doJob('A quiet hello', `${name} looks relaxed now. With me, speak softly and come where your horse can see you. Say hello by the shoulder.`,
    'heart','shoulder');
  place('Fit the halter','Slip the nose gently through the noseband with me. Leave the nostrils clear.',
    'halter','nose','Which piece goes around the head for leading and grooming?', 'halter reins saddle',
    null,{fit:{spot:'poll',line:'Bring the top strap behind the ears. Tap to fasten it, then I’ll check the fit.'}});
  place('Clip the lead','Clip the lead rope to the ring under the chin. I’ll hold it. Keep the loose rope clear of your hands and feet.',
    'lead','chin','What clips under the chin so I can hold your horse safely?', 'lead girth bridle');
  doJob('Fresh water','Tap the bucket to top it up with clean water. Horses need fresh water all day, even when they’re resting.',
    'water','bucket',{water:true});
  doJob('Brush away the mud','Brush all three muddy patches in the direction the hair grows. Check for sore spots under the saddle and belly strap.',
    'brush','rump back shoulder',{}, {mud:true});
  doJob('Mane and tail','Work gently from the ends of the hair up. Stay beside your horse and out of the space directly behind.',
    'comb','mane tail');
  doJob('Hoof patrol','I’ll safely lift each foot. Check all four hooves with me for stones or sore spots. We leave the soft V in the middle alone.',
    'hooves','front farFront hind farHind');
  quiz('Horse detective','Where are the withers? Your saddle needs to leave space here.',
    ['Where the neck meets the back','Between the ears','Just above the hoof'],
    'The withers are the raised area at the base of the neck.');
  chapter = western ? 'Western tack' : 'English tack';
  quiz('Check your tack','Tack means riding gear. We found a cracked strap in the tack room. What’s our next move?',
    ['Tell Maya and get a sound strap','Tighten it extra hard','Hide the crack under the pad'],
    'A damaged strap could break. I’ll replace it and check all the stitching and buckles.');
  place('Smooth the pad',`Lay the ${western ? 'thick Western' : 'English saddle'} pad evenly over the back. Smooth out every wrinkle so it won’t rub.`,
    'pad','back','What cushions the back and goes on before the saddle?', 'pad girth reins',
    null,{fit:{spot:'crease',line:'Look at that fold! Tap the wrinkle to smooth it flat before we put the saddle on.'}});
  place(western?'Western saddle':'English saddle',western
    ? 'See the horn at the front? Lower this broad saddle gently onto the pad, just behind the shoulders.'
    : 'Our English saddle is light and has no horn. Lower it gently onto the pad, just behind the shoulders.',
    'saddle','seat','Now find the seat for the rider. Rest it gently on top of the pad.', 'saddle pad bridle');
  doJob('Make room','Lift the front of the pad into the space under the saddle. I’ll check that nothing presses on the withers.',
    'check','withers');
  place(western?'Fasten the cinch':'Fasten the girth',`Lay the ${strap} flat under the belly, behind the front legs. I’ll help you fasten it loosely first, then snug it up in stages.`,
    'girth','belly','Which strap goes under the belly to keep this saddle in place?', 'girth lead bridle',
    null,{fit:{spot:'fastener',line:`Check that the ${strap} lies flat. Tap the buckle to fasten it gently with me. We’ll check again after a few steps.`}});
  doJob('A few steps',`We’ve walked a few steps together. Now check that the ${strap} lies flat. I’ll adjust it so it’s secure and doesn’t pinch.`,
    'check','belly');
  place('Set the stirrups',`These support your boots. I’ll adjust both ${western?'fenders':'stirrup leathers'} to the right length for you.`,
    'stirrups','flank','Where will your boots rest? Set the supports to hang on both sides.', 'stirrups girth reins');
  place('Over the neck','Our reins are attached to the bridle. With me holding your horse, pass the reins gently over the head onto the neck. Never tie a horse by the reins.',
    'reins','neck','Which long straps go over the neck to help you talk to your horse while riding?', 'reins lead halter');
  place('The bridle','I’ll switch the halter for the bridle. We offer the clean bit gently and wait for an open mouth. We never force it or bump the teeth.',
    'bridle','mouth','Which piece fits on the head for riding? I’ll help with the bit.', 'bridle halter stirrups',
    {gear:['pad','saddle','girth','stirrups','reins','bridle'],bridling:true});
  doJob('Behind the ears','Help me settle the headpiece behind the ears without bending them. Free any trapped hairs. I’ll check the bit for comfort.',
    'check','poll',{bridling:false});
  doJob('Bridle straps','Follow each strap with me. The browband crosses the forehead. The noseband leaves room to chew. The throatlatch fits loosely under the jaw.',
    'check','brow noseband throat');
  quiz('A comfortable fit',`What if ${name} flattens both ears and pulls away while we check the ${strap}?`,
    ['Pause and ask Maya to check for pain','Tighten it quickly','Get on and ride anyway'],
    'We stop and listen. Your teacher checks for sore skin, trapped hairs and twisted straps. We only ride if our horse is comfortable.');
  chapter = 'Teacher check';
  quiz('Dress for the ride','Before you mount, which riding outfit should I check for you?',
    ['Buckled riding helmet and riding boots','Baseball cap and sneakers','Sun hat and sandals'],
    'You need a properly fitted riding helmet, fastened snugly, and boots with a heel.');
  doJob('Coach Maya’s check',`Tap each check with me. The bridle fits comfortably, the pad is smooth, and the ${strap} is secure. Your stirrups and helmet fit too!`,
    'check','nose withers belly');
  add({ ride:true, title:'Ready to ride!',line:`I’ll help you mount, then check the ${strap} again after a few steps. Follow your friends and look for five woodland animals.` });
  chapter = 'Back at the barn';
  doJob('A gentle finish',`We finished at a walk and I helped you dismount. Let’s ${western?'secure the far stirrup over the horn':'slide the stirrups up their straps'} so the stirrups won’t swing.`,
    'stirrups','flank',{remove:['stirrups']});
  doJob('Off with the bridle','I’ll undo the straps and ease the headpiece over the ears. Let the bit slip out gently. We switch back to the halter and lead.',
    'bridle','poll',{gear:['halter','lead','pad','saddle','girth']});
  doJob(`Undo the ${strap}`,`I’ll hold the saddle. Loosen and unfasten the ${strap} slowly. Keep it clear of your horse’s legs.`,
    'girth','belly',{remove:['girth']});
  doJob('Lift the saddle','With the straps secure, lift the saddle up and off with me. Place it on the saddle rack.',
    'saddle','seat',{remove:['saddle']});
  doJob('Air out the pad','Lift off the pad and hang it up to dry. Check the back for sore spots before we start sponging.',
    'pad','back',{remove:['pad']});
  doJob('Sponge time','It’s warm today! Sponge the sweaty patches with water, especially where the saddle and belly strap rested. I’ll check the hooves again.',
    'clean','back belly neck',{water:false});
  doJob('A drink after riding','Top up the drinking bucket with fresh, clean water. I’ll make sure your horse has cooled down comfortably.',
    'water','bucket',{water:true});
  doJob('Tidy the stall','I’ll keep your horse safely clear. Scoop out the dirty bedding and replace it with fresh, dry bedding.',
    'rake','straw',{dirty:false});
  doJob('Time for hay',`I measured out hay for ${name}’s own feeding plan. Fill the feeder. Hay is dried grass that horses can munch slowly.`,
    'hay','feeder',{hay:true});
  add({title:'Clean the gear',line:'Rinse the bit with clean water. Wipe off sweat, check the leather for wear and brush loose hair off the pad. Tap each job to finish.',
    jobs:[['bridle','Rinse bit'],['saddle','Wipe tack'],['pad','Brush pad']]});
  return tasks;
};
