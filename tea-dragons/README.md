# Tea Dragon Soul City

A 3D adventure and tea shop game designed by Jules. [Open the game](index.html) or find it in **Jules’s Adventures** in the [family arcade](../index.html).

## Advanced Adventure

Pick a starting dragon and walk up to a rival in Bloom Meadow. Tap **Meet**, choose one tea power and press **Battle**. Your dragon has a teal ring. Your rival has a pink ring. Both can move and attack at the same time.

| Arena action | Touch | Keyboard |
| --- | --- | --- |
| Move | Drag the stick or anywhere on the floor | WASD or arrows |
| Shoot toward your rival | Hold Fire | Hold J |
| Jump | Jump | Space |
| Dash | Dash | Shift |
| Cast your equipped tea power | Magic | K |
| Call your chosen friend | Helper | L |
| Pause or leave the match | Pause at the top | Esc |

Move while firing for double damage. Run out of pink circles before they erupt. Sidestep the pink lines or jump over the incoming shots. Jump over gold waves and charging dragons. A perfectly timed dodge takes two seconds off your magic timer and shortens the wait for another dash. With the stick centered, Dash sidesteps for you.

Your starter brings its tea powers. Win battles to collect all 21 wild dragons, including one of your starter’s kind. Choose a friend as your new lead or summon one as a helper. You can also equip powers from teas you’ve brewed. Switching your lead equips its first power, which you can change before the next battle.

Every new friend raises the arena level. Rivals gain health, move faster and give less warning. Later battles add more blast circles and wider volleys. Losing, leaving and winning a rematch keep the same level. After all 21 friendships, rematches play at level 22. The two Adventure modes save separate teams and island progress.

## Adventure · The seven bells

1. Choose **Adventure**, pick a hero and explore Bloom Meadow. Walk up to Raspberry, Yarrow or Chamomile, then tap **Meet → Battle**. You can start without ever brewing a cup.
2. Check the dragon’s next move. **Star Tap** deals 7 damage. **Guard** blocks the whole hit and deals 3 damage. Save it for a big attack. When a dragon starts a turn at half health or less, its attacks deal 2 extra damage. Look for **Powered up!** The hit shown includes the bonus. There’s no timer.
3. Win to add the dragon to your team and learn its powers. Your first dragon automatically becomes your helper. For example, Raspberry can launch **Berry Volley** while you save your **Bouncing Berries** for the next turn.
4. Open **My team** with the book or heart counter. You can choose any friend as your helper or play as that dragon yourself. Choose a different helper before the battle. Each helper rests for two turns after helping. Tea powers share a one-turn rest.
5. Win all three island battles in any order to ring a bell. Tap the island name to travel. Collect all 21 dragons and celebrate at the festival in Rosekeep.

Powers from teas you’ve brewed also work in battle. Only battle victories add dragons to your adventure team. If you lose, retry at full health. You keep all your friends. Revisit an island for rematches whenever you like.

## Your first cup

1. Choose **Tea shop**. Pick your dragon, one of six owners and a home. You start as the dragon. A gold ring marks the character you control.
2. Drag the stick or drag anywhere on the ground to walk. Let go to stop. Explore as long as you like. The gold arrow points toward Pip. Walk close and tap **Talk** to take the order.
3. As your dragon, plant, water and harvest the tea in the garden. Walk to the shop or switch to your owner at the counter. Either of you can brew and serve tea.
4. Add the ingredients, pour hot water, choose a flavor and stir. Tap **Carry the cup**, walk back to Pip and tap **Serve tea**.
5. Choose **Taste tea** to play in the park. Raspberry gives you three buttons every time. Pick Tiny Wings to fly through hoops, Bouncing Berries to bounce along a trail or Make Copies to do tricks with two twins.

The next guest has a wish. Read the clues and match a tea to the wish. The third guest wants a surprise, so you can invent a blend. You can keep playing as long as you like.

## Controls

| Action | Tap or click | Keyboard |
| --- | --- | --- |
| Walk | Drag the stick or the ground | Arrow keys or WASD |
| Interact nearby or use a park power | Gold button | E or F |
| Island map | Island name at the top | M |
| Battle moves | Star Tap, Guard, Powers or helper | 1, 2, 3 or 4 |
| Change roles | Portrait at the top left | Q |
| Jump | Up arrow button | Space |
| Dragon book or team | Book at the top right | B |
| Pause | Menu at the top right | Esc |

You decide where each character walks. When you switch, the other character waits where you left them. Tap **Menu → Change owner** to choose another keeper. Your saved teas and stars stay with you.

Between orders, choose a friend in the **Dragon book** to change dragons. A star marks a saved recipe. Tap **Taste again** to use it as either the keeper or a dragon. Each visit to the magic park lasts 40 seconds of play. You can end it early and come back for free. Check marks track all 53 powers. Rewind traces your recent steps, and Power Nap gives you a burst of speed. Moving wakes you up or interrupts a rewind.

Tap the star counter for home. Change your keeper, move to any of five homes, read your latest 32 memories or spend stars on lanterns, a butterfly garden and a fountain. A wish earns 15 stars and other orders earn 10. Magic challenges can earn extra stars.

## Start the tea shop over

In **Tea shop**, open **Menu → Reset tea shop**. Check the player name and choose **Yes, reset shop** to pick a new dragon, owner and home. This permanently clears that player’s shop orders, recipes, magic park progress, stars, decorations and journal. Both Adventure modes keep their existing teams, islands and battle powers, including powers learned from tea. Other players’ saves are untouched.

Choose **Cancel**, tap **×** or press **Esc** to go back without changing anything.

## Saves and offline play

Open in a modern browser with WebGL enabled. The arcade game keeps one save per arcade player in this browser. To change players, use the arcade home page or choose **Switch player** in the tea shop pause menu if you have several profiles. Orders, brewing steps, your team, helper, hero and current island save automatically. Reopening the game places you at the start of your island or in the town square. Battles and park activities start fresh.

The portable HTML contains all the artwork, scripts, sounds, font and license notices. Open the file itself in your browser. It has its own single save, separate from arcade profiles. Keep using the same browser and file location to continue. Clearing site data or using a browser that blocks storage may erase progress.

## Project notes

- [Jules’s design and the full power list](DESIGN.md)
- Run `node tea-dragons/tests/arena.cjs` to check movement, attacks, powers and all 22 arena levels. The Playwright test `python3 tea-dragons/tests/advanced.py` checks both campaigns and shop saves using simulated battles. Run `python3 tea-dragons/tests/ring.py` for a WebGL battle with multi-touch and keyboard input, followed by a second fight with an earned helper. Both Python tests accept a local HTML file or live URL.
- Dragon designs draw on the supplied photos of K. O’Neill’s Tea Dragon books. `characters.js` builds the animated characters. [Illustration credits and prompts](art/README.md) include the title art, home paintings and island map. Sound generated the five effects under `sound/`.
- Run `node tea-dragons/tests/duel.cjs` for battle rules and balancing. With Chromium and Playwright, `python3 tea-dragons/tests/adventure.py` plays through all seven islands with simulated rendering. `python3 tea-dragons/tests/trail.py` uses WebGL for two battles and checks a saved team in portrait mode. Both accept a portable HTML path. The latter also accepts a live URL.
- The arcade version uses the shared [Three.js library](../moon-song/vendor/LICENSE-three.txt) and [Nunito font](../squishies/art/LICENSE-nunito.txt).
- Run `node tea-dragons/tests/magic.cjs` for 53 scripted power checks in each role. Run `python3 tea-dragons/tests/play.py` with Playwright and Chromium installed for a full three-guest playthrough. The optional argument is the path to a packaged game.
- Run `python3 tea-dragons/tests/controls.py` for touch controls, separate character positions, owner selection and older saves. An optional URL tests a deployed copy in an isolated browser.
- Run `python3 tea-dragons/tests/reset.py` to check reset confirmation, cancellation, player isolation and retained Adventure powers. It also accepts a URL or portable HTML path.
- From the repository root, run `python3 tea-dragons/standalone.py "/path/to/Tea Dragon Soul City.html"` to create the portable version.
