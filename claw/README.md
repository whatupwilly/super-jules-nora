# Clawberry Arcade

[Play Christina’s game](https://whatupwilly.github.io/super-jules-nora/claw/)

How many plush toys can you take home in one visit? Choose a free card with 6, 12 or 24 credits. Tap a cabinet to walk over and play, or use the arrows or WASD to walk and press **Play**.

Tap or drag inside the glass to aim. You can also use the left and right arrows. **Drop** or the space bar sends the claw down and spends the credits shown. A catch depends on how close the claw is to the toy when the jaws close. Aim just ahead of a moving prize.

| Machines | Prize size | Difficulty | Credits per drop |
|---|---|---|---|
| Berry Buddies and Honey Hug | Mini | Easy | 1 |
| Splash Pals and Lily Leap | Big | Medium | 2 |
| Moon Cats and Puppy Parade | Jumbo | Hard | 3 |

Open the **bag** to see your current haul or flip to your collection of 24 plushies. Tap a machine name in the collection to walk there. **Leave** ends the visit and shows your best haul for that card size. Unspent credits stay behind. Each arcade player keeps their own visit, collection and records on this device.

## Local testing

Serve the arcade root for the shared profiles and the Fredoka and Nunito fonts in `squishies/art`.

```sh
python3 -m http.server 8818 --bind 127.0.0.1
```

Run the following in a second terminal with Playwright and Chromium installed. Set `CHROMIUM_PATH` to use an existing browser binary. Both tests use temporary browser profiles. The first also accepts an optional screenshot directory after the URL.

```sh
node claw/tests/visit.cjs http://127.0.0.1:8818/claw/
node claw/tests/floor.cjs http://127.0.0.1:8818/claw/
```

Christina came up with the arcade, card budget and prize hunt. The cabinet illustrations, room, logo, cover and plushies were made with ImageGen. The bunny and working claw are animated with Canvas. The original music loop and game sounds were made with Sound.
