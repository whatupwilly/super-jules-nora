# Squishy Dumpling Surprise

A game designed by Nora for the Super Young Sisters arcade. Open [the game](index.html) in a browser or choose it under **Nora’s World** in [the arcade](../index.html).

## At the table

1. Pick the kid who will sit next to you. Tap their name to change it, or keep the name you see. Tap **You** at the table to pick the kid behind your basket.
2. Pull the shiny tab to the left. Then lift the lid. You can also tap the basket or use the pink button for each step. Your friend opens a second basket alongside yours.
3. Squish the toy. Press and hold, drag to stretch, or pinch with two fingers. Your friend joins in.
4. Choose **Open another**, **Play outside**, or **Phone**. You can change friends at the table by tapping their name at the top.

The book shows the toys you have found. Tap one to squish it again. Once you’ve chosen a friend, you can also take any saved toy outside. The speaker turns off the voice and effects. The controller opens the player menu and instructions.

## In the garden

- **Squish** the same dumpling together. Hold it or pull it sideways.
- **Hide** the toy among the flowers. Watch for a peek and tap the flowers to find it.
- **Slide** by tapping or pulling the toy down the chute.
- **Swing** by tapping for a push or pulling the seat back and letting go.
- **Toss** the toy by tapping it. Your friend catches it and throws it back. Try **Bounce!** for a high jump.

**Back** returns to the table without opening a new basket. To use the keyboard, move with Tab and activate controls with Space or Enter. Use Esc to close a dialog.

## The dumpling’s phone

After the first squeeze, tap **Phone** at the table or in the garden. You can also open the book, choose a toy and use its phone.

- **My family** brings your toy home to two parents and a baby. Tap their names to give them new ones. Try a group hug, share cookies or put everyone down for a nap.
- **Fly together** starts with your friend’s dumpling. Tap **Change** to bring a different toy from your collection or a friend you met on a trip.
- Tap a destination to board the plane. **Make up a place** lets you give it a name and choose from four scenes. Tap to catch stars, then tap **Land** when you’re ready.
- Stay as long as you like. Squish all three friends, try the local activity and collect three treasures to decorate your postcard. Tap the reward to play again.
- **Postcards** shows who went on your most recent visit to each place. Tap a card to fly there again with the current pair of travelers.

## Saves and portable play

Each arcade profile saves your character, friend names, collection, family names, new travel friends, postcards and sound setting in this browser. Reloading returns you to the seat picker. Devices, browsers and portable files may have separate saves. Clearing site data removes saves.

Run this command from the arcade root to bundle the game into one self-contained file. No server or internet connection is needed to play.

```sh
python3 dumplings/standalone.py "Squishy Dumpling Surprise.html"
```

## Tests

Use Node and Python Playwright with Chromium installed. The browser checks use temporary player profiles. Set `DUMPLINGS_URL` to a full file URL to test a portable build.

```sh
node --test dumplings/tests/draw.cjs
python3 dumplings/tests/play.py
python3 dumplings/tests/play.py chromium 390 844
python3 dumplings/tests/garden.py 1024x768 390x844 844x390
python3 dumplings/tests/travel.py chromium 390 844
python3 squishies/tests/toy.py
```

## Credits

The basket, wrapper, flowers and rides use layered SVG artwork. The [artwork notes](art/PROMPTS.md) include the ImageGen prompts for the backgrounds, friends and title. The voice line uses Sound. The game shares the arcade’s [toy renderer](../squishies/toy.js), [slime sound effects](../slime/sound.js), [player picker](../players.js), [Three.js](../moon-song/vendor/LICENSE-three.txt), [Fredoka](../squishies/art/LICENSE-fredoka.txt) and [Nunito](../squishies/art/LICENSE-nunito.txt). The portable file includes the library and font notices.
