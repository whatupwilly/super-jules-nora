# My Little Squishies

A toy workshop and playroom designed by Nora for the family arcade.

## Play

Open the arcade and choose **My Little Squishies**. For a local preview, run `python3 -m http.server 8794 --bind 127.0.0.1` from the arcade root and open [the playroom](http://127.0.0.1:8794/squishies/).

- **Meet Mochi.** Tap to poke, hold to squeeze or drag to stretch. Two fingers can pinch and spread the toy. Tap the name to rename, restyle or look back at shared memories.
- **Make new.** Pull the edges of dough, pour a mold, draw an outline or start with a dumpling. Try different colors, textures and faces. Pick a preset, mix eyes and mouths, or draw your own face. Name your creation, then choose **Keep** or **Sell**.
- **Give life.** A magic heart wakes up a toy. Keep one asleep if you like. You can give it a heart later.
- **Play.** Choose from hide-and-seek, bounce and catch, snacks, the bath, the playground, dancing and bedtime. For a playdate, wake up another squishy you made, choose **Visit a friend** and pick a playmate. Both friends earn hearts.
- **Powers.** Three pokes unlock flight. Play together to learn snow, flowers, bubbles, rainbows, invisibility and size changes. Try each power in the playroom and follow its prompt.
- **Talk.** Try a story, riddle or joke, ask about a memory or type a message. Squishies use built-in responses. On supported browsers, voice typing asks before starting the microphone and lets you review the words before sending. The browser may use an online speech service. The game saves shared activities without saving conversations or recordings.
- **Crayon.** Say yes to change your squishy into a crayon. Draw on the paper and tap **Save** to add a picture to your album. Closing the studio turns your friend back.
- **Shop.** Add your handmade toys to the shelf. Open the shop and wait for a customer's offer. You decide whether to sell. A confirmed sale removes that squishy. Close the shop for quiet crafting time. Your starter always stays in your collection.
- **Coins.** Tap the coin counter to buy accessories, furniture, colors, playground toys, treats and destinations. Earn coins by playing, selling toys, completing hunts and opening presents under **Gifts**.
- **Explore.** Match candy at Candy Hills, light the stars in the Moon Room, find pearls on Shell Beach and gather flowers in Butterfly Woods. Tap **Hunt** after you arrive. Use the gear to change colors, music, sound or player.

## Saves and offline play

Each arcade player has a separate local save and eight-picture album in the current browser, using `Arcade.key('squishySave')` and `Arcade.key('squishyArt')`. Different devices, browsers and addresses can have separate saves. Keep using the same version and address to continue. Clearing browser storage removes that browser's saves.

For a portable copy, run `python3 squishies/standalone.py "My Little Squishies.html"` from the arcade root. Open the result directly in a browser. The file includes the scripts, fonts, images and license notices. No server is needed. The normal arcade version shares [player profiles](../players.js) and uses the local [Three.js r128](../moon-song/vendor/LICENSE-three.txt). Three.js draws and deforms the 3D toys. A Canvas fallback handles browsers without WebGL. The mini-games use Canvas, SVG and illustrated scenery. Sound and music are synthesized in the browser.

The game includes original generated room and travel backgrounds, logo and item artwork. The cover is a scene using the in-game toys. The [Fredoka](art/LICENSE-fredoka.txt) and [Nunito](art/LICENSE-nunito.txt) fonts are included under the SIL Open Font License.

## Checks

Run with Python Playwright and the selected browser installed. Start the local preview server first for the conversation and full game tests. Set `SQUISHIES_URL` to use a different local URL.

```sh
python3 squishies/tests/toy.py
python3 squishies/tests/play.py
python3 squishies/tests/buddy.py
python3 squishies/tests/story.py
python3 squishies/tests/story.py chromium 844 390
python3 squishies/tests/story.py webkit 390 844
```

The first three tests also accept `webkit`. The story test launches from the arcade, creates toys with all four methods, plays a two-friend game, checks memories, draws, makes a sale, buys furniture, completes a hunt and switches profiles. The voice test simulates dictation. Use a real device to check microphone permission, speech quality and touch performance.
