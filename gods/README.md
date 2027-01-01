# Athena and Triton: War of the Gods

[Play Nora’s game](https://whatupwilly.github.io/super-jules-nora/gods/)

Choose Athena to lead the land army or Triton to command the sea. You start at your own temple. Choose **Dress up** to try new looks. Tap **Wear it** to keep the outfit at home and at war. You can drag the character to see the back.

## Exploring

- Steer with the round pad, arrow keys or WASD. Drag the view or use Q and E to turn.
- Tap **Fly** or press F. Open **Map** with M and tap a place to fly there. **Home** takes you to your own temple.
- In **Quests**, choose someone to help. Follow the gold diamond or tap **Guide me**. Land and tap the quest again to help. Each completed story earns a blessing.

## Athena’s family

Pick Athena and tap the heart marked **Family**. Welcome up to three babies, choose their looks and give them names. Athena can also have a husband. Tap a family portrait to rename someone, change their look, or talk to them.

Tap **Close up** at home to see Athena and her family. Use the arrows to see each person, then tap **Family** to see everyone together again.

Serve food at the table, find matching tiles, chat and read a bedtime story. Each activity gives every growing child a heart. When a child has three hearts, tap their portrait to celebrate a birthday whenever you’re ready. Babies grow into children, teens and finally grown gods.

Choose **Adventures** for each person’s **Explore** and **Battle** switches. Tap **Fly** to leave together. Babies sleep at home until their first birthday. On the war invitation, tap a portrait to change who comes to battle. Family members who join Athena use magic to heal her army and repair the temple.

## The two temples

Use **Battle** or wait for “A war is here!” You can keep exploring, watch from the sky or join the fight. Soldiers keep fighting on their own. **Join war** puts you in command. Use **Powers** to read about your abilities or go back to watching.

Walk across the three paths to aim. Staying near your people boosts their strength. Use **Bless** to heal soldiers and repair the temple or towers. First break through the enemy towers (thin bar), then empty the temple’s thick bar.

| Key | Athena | Triton |
| --- | --- | --- |
| 1 | Foresight blocks the next wave and sends guards down your path. | Redirect turns the current against the other team. |
| 2 | Aegis protects your army and temple. | Water Wall shields your army and temple. |
| 3 | Owl Spear flies through the enemy line. | Huge Wave sweeps across the arena. |

Each arcade profile keeps its own family, outfits, quest progress, blessings and victory counts on this device. The menu, family home, wardrobe and pop-up choices pause the arena. Switching gods or leaving the game ends the current battle.

## Testing

Serve the arcade root to include the shared player profiles, Nunito and the local Three.js build. The browser test uses Playwright with Chromium in a temporary profile. Set `CHROMIUM_PATH` if using an existing browser binary. The optional second argument is a screenshot directory.

```sh
python3 -m http.server 8277 --bind 127.0.0.1
node gods/tests/play.cjs http://127.0.0.1:8277/gods/
node gods/tests/family.cjs http://127.0.0.1:8277/gods/
```

Nora designed the two sides, the arena, Athena’s family and the choices about going to war. The key art, family portraits, sky and dressing room background were made with ImageGen. Original instrumental music was made with Sound. The game renders the characters, wardrobe, buildings, waves and battles in WebGL. The Cinzel font is provided under the [SIL Open Font License](art/OFL.txt).
