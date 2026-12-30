# Squishy Swap

Nora’s trading game for the Super Young Sisters arcade. Open [the game](index.html) directly in a browser or select Squishy Swap in Nora’s World.

## How to play

- Pick **Computer** to trade with Bubbles, or **A friend** to take turns on the same screen.
- Tap a toy or drag it to your side. Tap it again or drag it back to take it out. Use the toy tabs and arrows to browse the collection.
- Offer up to four toys per side. **Trade** accepts the deal, **Ask for more** invites your partner to add a toy, and **No thanks** returns everything.
- With a friend, the first player uses **Send offer**. Pass the screen whenever the next player’s name appears. Both players must accept the same deal. Any change cancels the earlier agreement.
- Bubbles uses stars to decide. Match the stars on Bubbles’ side to trade. Friends decide for themselves.
- Both toy boxes start with one of each of the 18 toys. Swaps carry over to the next round, including doubles. Going back to the title or reloading starts fresh. There are no purchases, timers or network requests.

## Offline copy and checks

From the arcade root, create a single file that includes all the game code, graphics and fonts.

```sh
python3 swap/standalone.py "Squishy Swap.html"
```

Run the rules tests with Node and the touch and drag tests with Python Playwright and Chromium installed.

```sh
node --test swap/tests/engine.cjs
python3 swap/tests/play.py
python3 swap/tests/play.py chromium 844 390
```

Set `SWAP_URL` to a full URL to test another copy, and `SWAP_SHOTS` to save test screenshots in a folder.

The [artwork notes](art/PROMPTS.md) include the prompts for the original toy sprites, logo and background. The game shares the arcade’s [Fredoka](../squishies/art/LICENSE-fredoka.txt) and [Nunito](../squishies/art/LICENSE-nunito.txt) fonts. Button and trade sound effects use Web Audio.
