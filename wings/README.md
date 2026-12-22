# Wings of the Elements

A 3D dragon adventure created by Jules for the Super Young Sisters arcade.

## Start a game

Open `wings/index.html` in a browser with WebGL, or run `python3 -m http.server 8784 --bind 127.0.0.1` from the arcade root and visit [Wings of the Elements](http://127.0.0.1:8784/wings/). It uses the local copy of Three.js r128 and its [MIT license](../moon-song/vendor/LICENSE-three.txt). All art, game code, and synthesized sounds work without a network connection. Keep the game in its arcade folder alongside `players.js` and `moon-song/vendor/`.

Try **Begin adventure**. Pick a dragon, an age and a name. Use a prepared design, roll **Surprise me** or select **Create my own**. Drag the dragon to look around. Pick any kingdom. Tap your dragon's portrait in flight to restyle it or change element without losing progress.

## Flight school

| What to do | Touch | Keyboard and mouse |
| --- | --- | --- |
| Fly, turn, back up | Drag the round pad | WASD or arrow keys |
| Steer and adjust the camera | Drag the sky | Drag the sky |
| Rise or land | Hold Rise or Dive | Space or F |
| Follow the current marker | Guide me or tap the diamond | G |
| Cast repeatedly | Hold the power button | Hold Q |
| Select a different spell | Powers | P |
| Find a secret nest or dragon | Map, then a destination | M |
| Talk or collect an egg | Use the prompt nearby | E |
| See your quest | Tap the objective | J |
| Enter your home | Go inside | H |
| Call or dismiss companions | Family | Click Family |
| Battle rival dragons | Arena | Click Arena |
| Pause or see help | Menu | Escape |

Fly through three golden gates in each kingdom. Then get close to the guardian and hold an attack power. Once the guardian is defeated, the villain can be challenged. Everyone earns a treasure, rare egg and a new power for defeating a villain. Forgiving the villain and accepting the protector's crown are separate choices. A forgiven villain can heal you at the castle.

Each kingdom has its own terrain, story, gate relic, lookout, secret nest, monster and villain. The main quests share a flight and battle sequence. Finish any kingdom, keep exploring or change worlds. The flight map can also take you to another kingdom whenever you want. Each new world loads separately.

## Dragon Arena

Pick **Dragon Arena** on the title screen or **Arena** while flying. Choose a dragon for the match. **Quick battle** lasts three rounds and ends with the Sunbreaker. In **Endless**, fight waves of computer-controlled rivals for a high score. Pause and choose **Leave arena** to go back. Your adventure keeps its health, quest progress and companions.

* Hold **Attack** (Q) to keep firing at the marked rival. Tap a rival’s name or press Tab to switch targets.
* Move with the stick or WASD. Use Space to rise and F to dive. When a rival’s name flashes red, move away or tap **Dodge** (E).
* Five hits fill the star. Tap **Unleash!** (R) for a special attack that hits every rival.

## Friends and family

* Meet the lookout dragon in each world to chat, become best friends, invite them home, start a family or fly together.
* In **Family**, tap **Call whole family** to bring your partner and all your hatched dragons. Use **Pick dragons** to choose any mix of friends and family, then tap **Fly together**. Uncheck someone to send them back, or choose **Send all home** to fly solo. Your selection follows you between kingdoms.
* Visit **Family → Nursery**. Warm, sing to and cuddle the egg, then wait for a crack. Choose its element before hatching. Feed, play with and train your hatchling as it grows. Young and adult companions can protect you in battle.
* Tap **Go inside** to enter your home. If you have yet to choose one, you’ll see a preview of Crystal Cave. **All homes** opens the gallery of six rotatable previews. Build Your Own uses modular choices. In Decorate, select a furnishing category, choose a variant and drag it into place. Add a secret passage, go Inside and enter it to search for three stars.

## Saves

The shared player picker appears on the title screen and in the arcade. Each player has one adventure under `Arcade.key('wingsSave')` and separate arena best scores under `Arcade.key('wingsArena')` in browser local storage. Saving happens at milestones, during flight and on leaving. Continuing uses the current browser profile and origin. A file URL, another port or a different device can have a separate save. For another adventure without replacing the first, add another player. Sound preference is shared in this browser.

## Tests

With Python Playwright and its Chromium browser installed, start the local server as above and run from the arcade root.

```sh
python3 wings/tests/flight.py
python3 wings/tests/family.py
python3 wings/tests/arena.py
python3 wings/tests/touch.py
```

The touch test checks rapid taps, simultaneous steering and action buttons, and page zoom in a phone layout. With Playwright WebKit installed, run `python3 wings/tests/touch.py webkit` to check the taps and gesture handling in WebKit too. Only the Chromium test injects two simultaneous touches.

The tests use fresh browser profiles, simulated animation frames and the normal controls. They skip the expensive WebGL draw call. The first completes all six kingdoms, including a reload during rewards. The second exercises touch controls, a customized hatchling, friendship, home entry and decoration, a secret nest, egg care, family flight and travel. The third checks arena victory, defeat, pause, retry and preservation of the adventure. Override `WINGS_URL` for a different server. For visual checks, open the game normally. Physical iPad performance and multitouch need testing on hardware.

## Art and code

* `dragon.js` builds and animates the dragon skeleton, articulated wings, head, jaw, claws, horns and tail.
* `realm.js`, `landmarks.js`, and `magic.js` draw landscapes, quest items, architecture and spells.
* `flight.js` handles the preview studio, navigation, combat and camera. `game.js` runs menus, audio, rewards and saves. `lore.js` contains the kingdom and spell definitions.
* `home.js` and `nursery.js` provide decorating, family portraits, training and play. `flock.js` animates companions and manages flying formations.
* `arena.js` runs the matches and `arena-world.js` builds the sky colosseum.
* The [title scene](art/title.jpg) and [kingdom picker](art/kingdoms.jpg) are original stills from the built-in image generation tool. The actual flying worlds and characters are rendered in real time. See [art prompts](art/prompts.md).
