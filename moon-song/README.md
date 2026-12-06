# Nori & the Moon Gate

An original browser adventure imagined by Christina. Nori, the younger sister, carries a small flute through four connected regions to bring her older sister Juna home. Juna is physically holding the broken Moon Gate closed; restoring its four harmonies lets the gate support itself so she can leave safely.

## Play locally

From the arcade root, run `python3 -m http.server 8766`, then open <http://localhost:8766/moon-song/>. The arcade home page also features the game. Three.js r128 is bundled locally; there are no external fonts, art downloads, build steps, or runtime network dependencies.

- Move: WASD / arrows, or drag on the left side of a touch screen.
- Camera: drag the right side; View switches between elevated follow and overhead views.
- Interact: E or the context button.
- Flute: F; pictured note buttons or keys 1–4 at shrines.
- Soothe: Q; gently calms ink spirits and frees tangled fireflies.
- Hop: Space. Journal: J / Escape or the journal button.

The four regions have distinct puzzles: ordered lanterns in the market, matching carried stones on Blossom Mountain, rescued fireflies in Spirit Forest, and ordered tidewheels at Tideglass Palace. Each awakened shrine teaches a melody. Four optional keepsake requests reward helping the creatures. The final duet has an ending, after which free exploration continues.

Menus pause movement and spirit encounters. Melodies have visible symbols, replay, hints, no time limit, and no loss of progress for a wrong note. Losing all energy returns Nori to the local trail with inventory and puzzle progress intact. Hop is playful rather than required for precision platforming.

Progress automatically saves every five seconds of active play, after milestones, and when leaving the tab. It uses `Arcade.key("moonSongSave")`, so each arcade player has a separate journey. Journal includes a manual Save button. Saves stay in this browser; they do not sync across devices. A carried stone returns to its original position after reloading.

## Structure

- `world.js`: procedural models, regional scenery, third-person camera, instancing, and rendering.
- `game.js`: story, puzzles, melody UI, touch/keyboard controls, quest progress, saves, and audio.
- `style.css`: desktop, tablet, phone, and landscape layouts.
- `vendor/three.min.js`: pinned Three.js engine, MIT licensed.

The terrain and characters are original procedural art. This is a compact complete adventure, not a reproduction of Zelda's maps, characters, music, or assets. Read-aloud uses browser speech synthesis when available. Performance and multitouch should still be checked on the intended physical iPad.

## Regression check

With Python Playwright and its Chromium browser installed (`python3 -m pip install playwright`, then `python3 -m playwright install chromium`), start the local server above and run:

```sh
python3 moon-song/tests/smoke.py
```

Set `NORI_URL` to test another local server. The test completes all four regional puzzles, verifies wrong answers and gated paths, plays the final duet, returns all four keepsakes, and reloads the saved ending. It drives normal controls in a fresh browser context. Rendering is disabled during simulated frames to make progression testing fast; visual checks should be performed separately.
