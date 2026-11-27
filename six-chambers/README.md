# Six Chambers

3D first-person Russian-roulette game for 2-4 players (vs House, pass & play, or online rooms).
No dependencies. One small Node server serves the page and relays online-room messages over WebSocket.

## Run locally
    node server.js            # http://localhost:3000   (Node 18+)
Open it in two browser tabs to try online: Host in one, join with the 4-letter code in the other.

## Publish (easiest: Render, free tier)
1. Push this folder to a GitHub repo.
2. render.com -> New -> Web Service -> pick the repo.
   Runtime: Node. Build command: (empty). Start command: `node server.js`.
3. Deploy. You get https://your-app.onrender.com (HTTPS + WebSockets work automatically).
4. Custom domain: Render -> Settings -> Custom Domains, then add the CNAME at your registrar.
Free instances sleep when idle; the first visit after a pause takes ~30s to wake.

Other hosts: Railway / Fly.io (use the Dockerfile) or any VPS (`node server.js` behind Caddy/nginx
with WebSocket proxying on /ws, and set TRUST_PROXY=1).

## Accounts, coins, store, crates, chat
- **Accounts**: username + password (hashed with scrypt, never stored in plain text; no email collected). Players can also play as guests.
- **Coins**: +5 for every match win (vs House or online). Caps per UTC day: 10 rewarded wins vs House, 40 online wins.
- **Store**: hats and accessories are bought directly. **Gun skins** come only from crates (Standard 25 coins, Premium 100 coins). Odds are shown in the store. A duplicate skin is turned into coins.
- **Locker**: equip a hat, accessory and gun skin. Everyone in an online game sees them. The gun takes on the skin of whoever is holding it.
- **Chat**: in online lobbies and matches (T to type, Enter to send). Signed-in names are shown as accounts; guests are marked "(guest)".
- Owner tools (admin panel, Ctrl+Alt+Shift+A): give or take coins, reset a player's password (there is no self-service reset).

### IMPORTANT: where accounts are saved
Free hosts (Render free tier included) wipe the disk on every deploy and restart, so a plain file store would lose everyone's coins. Pick one:
1. **Upstash Redis (free, easiest)**: create a Redis database at upstash.com, copy the *REST URL* and *REST TOKEN*, and set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` as environment variables on your host.
2. **A persistent disk**: on Render add a Disk (paid) mounted at `/app/data`. Files then survive deploys. (Default `DATA_DIR` in the Docker image is `/app/data`.)
After deploying, open `/healthz`. It should say `storage=ok`. The startup log also says where accounts are stored. If it says `storage=FAILED`, accounts are not being saved.
Back up by exporting your Upstash database or copying the `data/users` folder.

### How coins are protected (and what is not)
The game rules run in the host's browser, so the server cannot see who really won. It limits cheating instead: a match must last 15+ seconds, each match pays once, online wins need another signed-in account in the room, and there are daily caps. Items, prices, crate rolls (cryptographic RNG) and balances are all decided on the server. A determined cheater could still farm up to the daily cap per account. If you ever need real protection, the rules must move to the server.
Coins have no real-money value and there is no way to buy them. If you ever add paid coins or paid crates, loot-box laws in some countries (age checks, odds disclosure) would apply.

## Admin menu (secret)
Set an `ADMIN_TOKEN` environment variable (a long random string; Render -> Environment). Without it, admin tools are off.
In the game press **Ctrl+Alt+Shift+A**, enter the token, and you get:
- Rig next pull (secret): force the next pull Safe or Live, for anyone or a chosen seat. Peek shows the next chamber (offline or when you host).
- Bullets 1-5: reloads the gun now (players see the new count).
- Add bot: seats a bot while a match is running (up to 4 seats).
- Shotgun: pick a seat and blast them (you appear as the shooter when you're seated).
- Rooms: list live rooms and target any of them, even one you're not in.
- Broadcast: pops a banner on everyone connected to the site.
- Accounts: give or take coins, reset a password.
- **Item**: type a username, pick an item, press **Give item** (or **Take**). The "Admin only" group at the top of the list holds items that can never be bought or won in crates:
  hats Jumbo Shrimp, Halo, Devil Horns, Traffic Cone, Rubber Duck, Propeller Cap, Crown of Flame; accessories Laser Eyes, Clown Nose, Angel Wings, Royal Cape, Shrimp Necklace;
  gun skins Shrimp Gun (a shrimp curled over the barrel, bubbles, pink muzzle flash), Inferno (flames), Midas Touch (gold coins), Glitch (flickers and jitters), Void (purple smoke), Plasma Rifle (electric arcs), Rainbow Blaster.
  The player sees a banner, finds the item in their Locker, and everyone in an online room sees it. Taking an equipped item unequips it. You can also hand out any normal store item the same way.
  To add your own admin item, add a line with `admin: true, rarity: 'admin'` to `public/catalog.js`, give it a look in `buildHatMesh` / `buildAccMesh` (game.src.html), run `python3 build.py`.
The server checks the token (rate-limited, 5 wrong tries = 10 min lockout per IP); players cannot fake these messages.
Broadcast reaches everyone connected to this one server instance, so run a single instance.

## Environment variables
- ADMIN_TOKEN  enables the admin menu
- UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN  save accounts in a hosted Redis (recommended on free hosts)
- DATA_DIR  where account files are saved if not using Upstash (default ./data, /app/data in Docker)
- PORT (default 3000)
- ALLOWED_ORIGINS  comma-separated origins allowed to open /ws, e.g. https://sixchambers.com
  (set this once you have a domain)
- TRUST_PROXY=1    when behind a proxy/load balancer, so per-IP limits use the real client IP

## Editing the game
public/index.html is built from game.src.html by `python3 build.py`
(adds the WebSocket adapter public/socket-room.js). Edit game.src.html, rebuild, redeploy.
The game server keeps nothing on disk; rooms live in memory and vanish on restart.
