# Tea Dragon Soul City

A 3D tea shop adventure designed by Jules. [Open the game](index.html) or find it in **Jules’s Adventures** in the [family arcade](../index.html).

## Your first cup

1. Choose **Play**. Pick your dragon, one of six owners and a home. You start as the dragon. A gold ring marks the character you control.
2. Drag the stick or drag anywhere on the ground to walk. Let go to stop. Explore as long as you like. The gold arrow points toward Pip. Walk close and tap **Talk** to take the order.
3. As your dragon, plant, water and harvest the tea in the garden. Walk to the shop or switch to your owner at the counter. Either of you can brew and serve tea.
4. Add the ingredients, pour hot water, choose a flavor and stir. Tap **Carry the cup**, walk back to Pip and tap **Serve tea**.
5. Choose **Taste tea** to play in the park. Raspberry gives you three buttons every time. Pick Tiny Wings to fly through hoops, Bouncing Berries to bounce along a trail or Make Copies to do tricks with two twins.

The next guest has a wish. Read the clues and match a tea to the wish. The third guest wants a surprise, so you can invent a blend. You can keep playing as long as you like.

## Controls

| Action | Tap or click | Keyboard |
| --- | --- | --- |
| Walk | Drag the stick or the ground | Arrow keys or WASD |
| Interact nearby or use a power | Gold button or task at the top | E or F |
| Change roles | Portrait at the top left | Q |
| Jump | Up arrow button | Space |
| Visit the Dragon book | Book at the top right | B |
| Pause | Menu at the top right | Esc |

You decide where each character walks. When you switch, the other character waits where you left them. Tap **Menu → Change owner** to choose another keeper. Your saved teas and stars stay with you.

Between orders, choose a friend in the **Dragon book** to change dragons. A star marks a saved recipe. Tap **Taste again** to use it as either the keeper or a dragon. Each visit to the magic park lasts 40 seconds of play. You can end it early and come back for free. Check marks track all 53 powers. Rewind traces your recent steps, and Power Nap gives you a burst of speed. Moving wakes you up or interrupts a rewind.

Tap the star counter for home. Change your keeper, move to any of five homes, read your latest 32 memories or spend stars on lanterns, a butterfly garden and a fountain. A wish earns 15 stars and other orders earn 10. Magic challenges can earn extra stars.

## Saves and offline play

Open in a modern browser with WebGL enabled. The arcade game keeps one save per arcade player in this browser. To change players, use the arcade home page or choose **Switch player** in the pause menu if you have several profiles. Orders, brewing steps and collections save automatically. A new session starts in the square. Park activities restart when you taste the tea again.

The portable HTML contains all the artwork, scripts, sounds, font and license notices. Open the file itself in your browser. It has its own single save, separate from arcade profiles. Keep using the same browser and file location to continue. Clearing site data or using a browser that blocks storage may erase progress.

## Project notes

- [Jules’s design and the full power list](DESIGN.md)
- Dragon designs draw on the supplied photos of K. O’Neill’s Tea Dragon books. `characters.js` builds the animated characters. [Illustration credits and prompts](art/README.md) include the title art and home paintings. Sound generated the four effects under `sound/`.
- The arcade version uses the shared [Three.js library](../moon-song/vendor/LICENSE-three.txt) and [Nunito font](../squishies/art/LICENSE-nunito.txt).
- Run `node tea-dragons/tests/magic.cjs` for 53 scripted power checks in each role. Run `python3 tea-dragons/tests/play.py` with Playwright and Chromium installed for a full three-guest playthrough. The optional argument is the path to a packaged game.
- Run `python3 tea-dragons/tests/controls.py` for touch controls, separate character positions, owner selection and older saves. An optional URL tests a deployed copy in an isolated browser.
- From the repository root, run `python3 tea-dragons/standalone.py "/path/to/Tea Dragon Soul City.html"` to create the portable version.
