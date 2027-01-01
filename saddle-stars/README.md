# Saddle Stars Riding Academy

[Play Jules’s game](https://whatupwilly.github.io/super-jules-nora/saddle-stars/)

Jules chose a riding school, two ways to learn and a forest full of animals. You can ride Honey, Maple or Midnight, or make and name a horse of your own.

## Playing

Use **My Rider** to name your character and pick a hairstyle, colors and riding outfit. Choose **Pick a Horse** and tap a face or name in the big picture, or use **Create My Own** to customize a horse or pony. Try **3D view** and drag to spin your horse around.

1. Choose English or Western gear and pick **Teach me** or **Try it myself**. Coach Maya checks both kinds of lesson.
2. Tap glowing circles to care for your horse. In practice, choose the right gear and tap where it goes, or drag it there. Watch for a second tap to fasten the halter, smooth the pad or buckle the girth or cinch. Use **Hint** if you get stuck. The speaker beside Maya reads the current instructions using the device’s speech feature when available.
3. Follow Mia and Ivy through Blossom Woods. Steer with the left and right arrows or A and D. Change speed with up and down, W and S, or **Halt**, **Walk** and **Trot**. Tap a nearby animal or press Space to spot it.
4. Come back to untack, cool down, tidy the stall and clean your gear. Open **My Journal** to see your finds, ribbons and horse facts.

Your rider, saved horses and activities belong to the selected arcade player in this browser. Leaving in the middle of a trail ride brings you back to its start. Finishing a ride saves your finds before the last barn activities.

## For grown-ups

The barn activities simplify handling, fit checks and riding into short games. For real horse care or riding, work with a qualified instructor. The academy uses one example of each saddle style and a school bridle with a bit. Individual horses need different equipment.

The saddling and untacking sequence follows [Rutgers Equine Science Center](https://esc.rutgers.edu/fact_sheet/saddling-and-bridling-horses-safely/). The approach and equipment lessons draw on [Mississippi State 4-H horse safety](https://4h.extension.msstate.edu/resources/publications/basic-horse-safety). Horse comfort and body language are informed by the British Horse Society’s guides to [tack fit](https://www.bhs.org.uk/go-riding-and-learn/stable-mates/tack-fit/) and [stress](https://www.bhs.org.uk/horse-care-and-welfare/behaviour/equine-stress/).

## Local testing

Serve the arcade root so the game can use the shared player profiles, fonts from `squishies/art` and the local Three.js build in `moon-song/vendor`.

```sh
python3 -m http.server 8537 --bind 127.0.0.1
```

Run the browser test in a second terminal with Playwright and Chromium available.

```sh
node saddle-stars/tests/play.cjs http://127.0.0.1:8537/saddle-stars/
```

The test creates its own temporary browser profile. To use an existing Chromium binary set `CHROMIUM_PATH`. An optional second argument supplies an existing folder for screenshots.
