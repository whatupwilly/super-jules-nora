# Satisfying Slime

A game designed by Nora. [Open the mixing bowl](index.html) or choose **Satisfying Slime** under **Nora's World** in the [family arcade](../index.html).

## Your first slime

1. Pick a base and a color. The bowl shows a preview as you choose. Tap **Next** to keep designing or **Play now** to keep this recipe.
2. Tap the mix-ins you want to add or remove. Swirl a finger in the bowl or tap **Stir!** until the bar fills.
3. Choose a face, give your slime a name and tap **Keep slime**.
4. Poke your slime to wake it up. Hold for a deep squish, drag to stretch, or pull in opposite directions with two fingers.
5. Tap **Pour wax**. It dries right away. Press, hold or drag across the shell to break it. Pour again for a fresh coat.
6. Look for the golden sparkle and poke it. Open **Surprises** to see which of the 12 pets, charms and treats you have found.

Choose **Style** to change the current recipe, **Make new** to start another or **My slimes** to open a saved jar. The speaker toggles sound. The controller opens the player switcher and instructions.

For keyboard play, tab to the slime, hold Space or Enter and use the arrow keys. After choosing **Find a surprise**, focus the slime and press Space to reach the golden sparkle.

## Saves and offline play

Recipes, discoveries and sound settings save separately for each arcade player in this browser. A wax shell lasts for the current play session. Clearing browser storage removes local saves. Different devices, browser profiles, URLs and portable copies can have separate saves.

Run `python3 slime/standalone.py "/path/to/Satisfying Slime.html"` from the repository root to make one self-contained HTML file for offline play. The arcade version and portable file both use the shared player picker, Fredoka and Nunito fonts. The [Fredoka](../squishies/art/LICENSE-fredoka.txt) and [Nunito](../squishies/art/LICENSE-nunito.txt) license notices are included in the portable file.

## Development

The moving mesh in `dough.js` drives the WebGL surface, Canvas fallback, decorations and the wax pieces. The face, tools and surprise stickers use original Canvas and SVG artwork. The cover is an in-game screenshot. Sound generated the source for the crunch, pop, stretch and release samples. They play locally through Web Audio.

Run `node slime/tests/physics.cjs` for press, stretch, recovery and wax checks. With Python Playwright and Chromium installed, run `python3 slime/tests/play.py` for the arcade or append the path of a packaged HTML file to test that copy in an isolated browser profile.
