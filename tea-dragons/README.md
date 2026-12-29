# Tea Dragon Soul City

A 3D tea shop adventure designed by Jules. [Open the game](index.html) or find it in **Jules’s Adventures** in the [family arcade](../index.html).

## Your first cup

1. Choose **Play**, meet the 21 Tea Dragons and choose one. Pick a home for you and your dragon.
2. Tap **Talk** to walk to Pip. Take the order. The gold button always takes you to the next job.
3. As your dragon, plant, water and harvest the tea in the garden. Switch to the keeper to brew it. The game offers to switch when you arrive.
4. Add the ingredients, pour hot water, choose a flavor and stir. Bring the cup to Pip.
5. Choose **Taste tea** to play in the park. Raspberry gives you three buttons every time. Pick Tiny Wings to fly through hoops, Bouncing Berries to bounce along a trail or Make Copies to do tricks with two twins.

The next guest has a wish. Read the clues and match a tea to the wish. The third guest wants a surprise, so you can invent a blend. You can keep playing as long as you like.

## Controls

| Action | Tap or click | Keyboard |
| --- | --- | --- |
| Walk | Tap the ground or drag the stick | Arrow keys or WASD |
| Go to the next job or use a power | Gold button or task at the top | E or F |
| Change roles | Portrait at the top left | Q |
| Jump | Up arrow button | Space |
| Visit the Dragon book | Book at the top right | B |
| Pause | Menu at the top right | Esc |

Between orders, choose a friend in the **Dragon book** to change dragons. A star marks a saved recipe. Tap **Taste again** to use it as either the keeper or a dragon. Each visit to the magic park lasts 40 seconds of play. You can end it early and come back for free. Check marks track all 53 powers. Rewind traces your recent steps, and Power Nap gives you a burst of speed.

Tap the star counter for home. Change your keeper, move to any of five homes, read your latest 32 memories or spend stars on lanterns, a butterfly garden and a fountain. A wish earns 15 stars and other orders earn 10. Magic challenges can earn extra stars.

## Saves and offline play

Open in a modern browser with WebGL enabled. The arcade game keeps one save per arcade player in this browser. To change players, use the arcade home page or choose **Switch player** in the pause menu if you have several profiles. Orders, brewing steps and collections save automatically. A new session starts in the square. Park activities restart when you taste the tea again.

The portable HTML contains all the artwork, scripts, sounds, font and license notices. Open the file itself in your browser. It has its own single save, separate from arcade profiles. Keep using the same browser and file location to continue. Clearing site data or using a browser that blocks storage may erase progress.

## Project notes

- [Jules’s design and the full power list](DESIGN.md)
- Dragon designs draw on the supplied photos of K. O’Neill’s Tea Dragon books. `characters.js` builds the animated characters. [Illustration credits and prompts](art/README.md) include the title art and home paintings. Sound generated the four effects under `sound/`.
- The arcade version uses the shared [Three.js library](../moon-song/vendor/LICENSE-three.txt) and [Nunito font](../squishies/art/LICENSE-nunito.txt).
- Run `node tea-dragons/tests/magic.cjs` for 53 scripted power checks in each role. Run `python3 tea-dragons/tests/play.py` with Playwright and Chromium installed for a full three-guest playthrough. The optional argument is the path to a packaged game.
- From the repository root, run `python3 tea-dragons/standalone.py "/path/to/Tea Dragon Soul City.html"` to create the portable version.
