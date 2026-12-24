# Rally Rush Tennis

Open [index.html](index.html) or choose **Rally Rush Tennis** in the [family arcade](../index.html). **Play now** uses your last match settings. The first match puts Finn against Pip on Normal with the first to seven winning. **Match setup** lets you change both players, choose a CPU difficulty or play against a friend on the same screen.

## Play

Tap Hit to serve. For a faster serve, hold Hit and release when the indicator reaches the yellow section. Move to the white landing ring. When it turns green, stay there and your player will swing automatically. You can also catch the ball after it bounces by getting within racket reach. Both human players get automatic returns.

For more control, hold a shot to charge and steer it. Your player takes short steps toward the ball while charging. A serve has to bounce once. Other shots can be volleyed. All shots aim inside the court. Win the point by forcing a second bounce or breaking a racket.

**Ball speed** starts at 80% of the original pace. Choose 60%, 80% or 100% in **Match setup** or the pause menu. Changing speed during a match keeps the current rally and score. The choice is saved for future matches. Movement and serve timing stay the same at every speed.

| Action | Player 1 | Player 2 | Standard gamepad |
| --- | --- | --- | --- |
| Move or aim | WASD | Arrows | Left stick or D-pad |
| Serve or topspin | Space | J | Bottom face button |
| Slice | F | K | Right face button |
| Flat | G | L | Left face button |
| Lob | R | U | Top face button |
| Drop | T | I | Left bumper |
| Dash | Q | O | Right bumper |
| Slow time | Left Shift | H | Left trigger |
| Power | E | P | Right trigger |
| Pause or resume | Esc | Esc | Start |

In solo play you can also use the arrows. Hold the mouse on court and drag to aim a topspin shot. On a touchscreen, steer with the stick and hold the shot buttons. Player 2 uses the top controls. Both players aim in screen directions. On a standard gamepad, use the D-pad to cycle through buttons, the bottom face button to choose and the right face button to go back. Controller support depends on the browser and its button mapping.

- **Trick dash** lunges toward the incoming ball. Time it just before contact to build energy. An early dash spends energy.
- **Slow** spends energy to give you time to reach the ball. You can still move at full speed.
- **Power** on a gold star uses one quarter of the energy bar. At full energy you can use your signature shot anywhere on a return. Aim the circle, then tap Hit or let the countdown finish.
- **Block** an incoming power shot by tapping a shot just before impact. An early swing costs racket durability. Three lost bars give your opponent a point and you get a new racket.

Finn's Meteor Drive rockets past a slow return. Pip's Moon Bounce jumps high. Bao's Quake Smash takes two racket bars on a mistimed block. Zuzu's Phantom Curve bends sideways.

Quick and long games go to 7 and 11 points, respectively. Service changes after every two points. Classic is one game with 15, 30, 40, deuce and advantage, with Player 1 serving.

## Offline use and saves

All runtime assets are local. The arcade version uses `Arcade.key('rallyRush')` to save your choices, solo wins and longest completed-match rally per arcade profile in the current browser. Switch profiles in the arcade. The portable version keeps one set of records in the browser, where local file storage is available. Unfinished matches do not survive reloading.

Run `python3 rally/standalone.py "Rally Rush Tennis.html"` from the arcade root to pack one HTML file. This uses only Python's standard library. Open the result in a browser.

## Development

- `node rally/tests/sim.cjs` checks scoring, serves, shot trajectories, timing, powers, defense and CPU matches.
- `python3 rally/tests/play.py` checks keyboard and touch matches in Playwright Chromium with the Canvas fallback. An optional `webkit` argument selects Playwright WebKit if installed.
- `python3 rally/tests/render.py` rebuilds the WebP portraits and sprite sheets from the 3D character rigs in Playwright Chromium.

The game shares the arcade's [Three.js r128](../moon-song/vendor/LICENSE-three.txt) and [Nunito](../squishies/art/LICENSE-nunito.txt). Animation uses the live 3D rigs on WebGL 2 and six pre-rendered poses per facing direction on the Canvas fallback. [Art notes](art/README.md) cover the key art, stadium and logo. The six embedded match effects were generated with Sound.
