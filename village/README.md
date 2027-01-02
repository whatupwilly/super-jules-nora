# The Secret Sister Village

[Open the arcade game](https://whatupwilly.github.io/super-jules-nora/village/)

**Play** opens a separate village on this device. Both characters can take turns here. Use **Treehill House → Title screen** to switch. This save stays in the browser. It never overwrites a connected family save.

**Join family** accepts a private invitation to the shared world. Open Jules’s invitation on her iPad and Nora’s on hers. Safari remembers the last successful key on each device. On the next visit, choose **Family village**. Either player can play when her sister is away. The family game requires an internet connection. Wait for **Saved** before leaving the page. The game reconnects automatically after a network interruption.

## Playing together

- Tap the lawn to walk, tap a shop or sign to enter, or use **Map** to reach places outside the view. On a keyboard use the arrow keys or WASD, E to visit a nearby place, J for the journal, B for the bag, M for the map and Escape to close.
- Tap your portrait to change your look and Peaches’ coat. Visit home to paint a picture, change the décor and display your favorite creation. Sister visits are read-only.
- Read the journal for clues. Three stories can start independently. Switches stay down, so one player can press both. Either sister can grow and pick shared crops. A watered crop takes ten seconds to grow. A sun rose next to a watered non-rose can unlock starflowers.
- Take a strawberry, carrot or moonberry to the bakery. Either player can continue the shared tray. The finished treat goes to whoever started it. Both helpers earn practice. A new ingredient is only spent at the beginning.
- **Trade** lets each player offer one item or leave her side empty for a gift. Both sisters confirm the same offer. Changing an item clears both checkmarks. Offered items stay in their owner’s bag until the deal goes through. Cancel a pending trade to use the item again.
- The market buys creations for village coins. The rotating customer request pays extra. Choose **Village projects** to add decorations to the map. Trade or sell a collectible and it stays recorded in the journal.

## Parent setup for two iPads

GitHub Pages hosts the client. The cloud service is a separate deployment, with one private room for this family and two player-specific invitation keys. The public website ships with no family keys. A public visitor can play a separate on-device copy and cannot read the family room.

Use a Supabase project you administer. Check the plan and available capacity first. The installer does not create a project or change billing. A dedicated project keeps administration separate. On a shared project, review the SQL and the three project-level secrets in advance. Project administrators and other trusted server functions in the project have privileged access.

1. Install Node 22 or later and the Supabase CLI with support for `db query --linked`. Sign in via `supabase login`. Get the 20-character project reference from the project dashboard.
2. From the arcade root, run the commands below. Replace PROJECT_REFERENCE with that reference. To use a CLI outside PATH, set SUPABASE_BIN to the full executable path.

```sh
cd village
npm ci
npm run deploy -- PROJECT_REFERENCE
```

3. The installer creates a private schema, one row and two service-only database functions, sets fresh random secrets on first install and deploys the single `sister-village` Edge Function. It retains the keys for subsequent deployments from the same computer. A failed installation can be retried. Keep a secure copy of the parent folder before changing computers.
4. The installer writes **Jules.txt**, **Nora.txt** and **family.env** under `~/.sister-village/PROJECT_REFERENCE/` on the parent’s computer. The first two files each contain one link. Give each iPad only its own link, e.g. by AirDrop. Open it in Safari, or paste the whole link in **Join family**. Keep all three files private. Never commit them, send them to a public channel or put them in the web root.
5. Verify that each device shows the right name and **Saved**. Walk one player to the garden and watch the other screen. Plant together, close one tab, reopen it and check the same plot. If a project is paused, resume it in Supabase before playing.
6. To sign a device out, use **Title screen → Family key → Forget key**. Anyone with a copied link can act as that player. To revoke a lost invitation, replace that player’s value in the private family.env file with 24 new cryptographically random bytes encoded as 48 lowercase hex characters, then rerun the deployment. Deliver the replacement link privately. Existing connections can persist until disconnected. The database save is preserved.

The deploy command uses a temporary CLI work directory. Re-run it when changing shared rules or backend code. For a fork, update the origin allowlist in server/cloud.ts and the invitation base URL in server/deploy.mjs. Serve the arcade root under HTTPS with the existing fonts at squishies/art. Publish the client to GitHub Pages through main after testing.

## How the save works

The browser sends its invitation in the first WebSocket message. An invitation link uses a fragment, cleared immediately from the address bar. The browser stores the key locally so the child can return. Use a trusted device. There is no name lookup, signup, matchmaking, chat or public room list.

The [WebSocket function](https://supabase.com/docs/guides/functions/websockets) handles authentication directly. The deploy flag disabling the gateway JWT check applies only to this function. A socket must present a valid player key before it can subscribe, read a save or send an action. The server binds the player identity. The client cannot choose someone else’s identity in an action. Movement and activity names are short-lived presence, separate from the durable save.

The function uses a private [Supabase Realtime channel](https://supabase.com/docs/guides/realtime/authorization) with an encrypted server-only payload. The browser receives only validated actions’ results. Keep sister_village out of the list of exposed database schemas. Row-level security and revoked grants prevent browser roles accessing the table and RPCs. The service role stays in the worker. The schema is additive and does not modify account settings or create child email accounts.

The entire save includes shared flags, projects, crops, tray, pending trade, and both players’ belongings, art, discoveries and skills. The worker validates a command against the current revision and commits the whole result in one compare-and-swap. If another write wins first, the worker reloads and checks the command again. Plot, oven and trade versions prevent stale actions. The last 64 operation IDs are saved with their effects to recognize retries. Network loss pauses new actions until the authenticated socket reconnects and refreshes its snapshot. The two tabs never exchange changes via local storage.

## Local development and tests

Node dependencies are for development only. The production client imports local browser modules. From village/ run the following with ports 8371 and 8372 free.

```sh
npm ci
npx playwright install chromium webkit
npm test
npm run test:browsers
VILLAGE_BROWSER=webkit npm run test:browsers
```

The browser runner starts isolated loopback HTTP and WebSocket servers, creates new disposable keys and a disk save, launches two independent browser processes with touch enabled, then cleans up. It races concurrent planting and harvesting, cuts a socket before a save receipt arrives, reconnects, trades, reloads, solves the maze, shares cake stages, and verifies all five quests. These tests use the real session and rules with local file storage. They do not test a deployed Supabase service or physical iPads.

For manual local play, run `npm run client` and `npm run server` in separate terminals. Open http://127.0.0.1:8371/village/ and choose Play. To join the loopback server, paste `local.` followed by the appropriate 48-character value from ~/.sister-village/keys.json into **Join family**. Use separate browser profiles. The development server is bound to loopback only.

## Adding content

- **content.js** defines quest steps, skills, map doors, clues, maze tiles, plant gates, orders and prices. The first missing flag is the next hint. Coordinates refer to the village painting at 1536 × 1024. For a new building add its footprint in world.js and its panel in game.js or panels.js.
- **goods.js** holds recipe ingredients, toy shapes, rarity, design options and art. **studio.js** defines baking stages and gestures. **garden.js** contains seed packets and crop sprites. Use stable IDs and append options so earlier designs stay intact.
- **engine.js** contains the shared rules and rewards. Add new actions and validation here, including a matching test. Keep server and browser data definitions in sync. For a breaking save change, migrate existing state before publishing.
- **avatars.js**, **room.js**, **forest.js** and their styles control the individual activities. The [illustration notes](art/PROMPTS.md) contain the original art prompts. Fredoka and Nunito share the licenses in ../squishies/art.
