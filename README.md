# Battering — version 1

Original city-rescue HTML from `originals/battering.html`, packaged as a small vanilla Three.js Cloudflare Worker. The existing city geometry, palette and street layout are retained. The actor heads are more detailed procedural caricatures; no photographic likeness is claimed. Enemy/ally name tags and named event messages are removed. Flag textures represent the US (13 stripes, 50 stars), Armenia (red/blue/orange) and Israel (white/blue stripes and hexagram). Source-only identifiers are not displayed.

## Play

Free solo and free HVM. Guests create no account achievements and earn no wallet tokens. Solo: three-minute rounds, maximum100 levels, checkpoint every10. HVM: one ten-minute survival match, no paid entry, no milestones or competitive solo records. Both modes use Crown_of_the_Fallen_Titan.mp3 and independently adjustable effects.

Controls: WASD move; J gun; K newspapers; L prayer; M ally; P potion; I FIFO shield; F fall back; Q quick turn; R dash; T jump; G auto-run toggle; Esc pause/resume. Left mouse/held weapon keys repeat fire under original ammunition/cooldown rules. Mobile uses left movement, swipe aiming and right attack controls. Escape/pause offers Resume or Back to Battering main page; quitting logs and closes authenticated sessions.

## Economy

5 tokens for each20 consecutive solo clears in one attempt:20/40/60/80/100, maximum25 per uninterrupted run. Death or quitting ends the streak. A4-clear attempt followed by17 clears earns nothing. A checkpoint restart starts a new streak. Each account can complete one game reaching round100 per day; reset00:05 UTC+3. Failed attempts may restart. This daily limit does not apply to HVM.

Weekly solo competition:168-hour periods anchored12 December2026 00:05 UTC+3. Best single run per account, ordered by consecutive clears, NPC survival fraction, then player kills. Prizes by position:120,116,113,109,105,102,98,94,91,87,83,79,76,72,68,65,61,57,54,50 (total1700). Ties pool occupied prizes and split integer tokens; remainders use stable account-ID order. Current tables show no projected earnings. Awards appear only after successful wallet credit. Cron retries pending grants every five minutes and settles only expired periods.

The SQLite Durable Object validates identity, ownership, round order, minimum elapsed time, plausible statistics, daily completion, loss thresholds and competition cutoffs. The original browser engine still reports kills/survivors: this is not fully authoritative anti-cheat simulation. Competitive abuse would require additional replay/moderation.

## Functional repairs

Dash checks collisions along its path; building collision footprints follow rectangular walls; skyline blocks receive collisions. Shields keep picked-up tiers FIFO and do not downgrade a stronger equipped shield. Death prevents pending next-round callbacks. The displayed death limit matches the loss test. Safe-zone ring geometry follows the same irregular boundary used for damage.

## Development

`pnpm install`, `pnpm run build`, `pnpm test`, `pnpm dev`, `pnpm deploy`.
Build copies Three.js0.170 locally, generates `/play/`, and saves a source hash in `/version.json`. Supplied `battering.svg` supplies the logo and favicon; Desktop/d.png is used only as the Balagan card cover.

Production: battering.balagan.live. Service bindings: balagan accounts and balagan-game-wallet credits. Balagan's shared catalogue places Battering directly after Mosslight Cove and automatically supplies it to Thiskicks.

## Automatic Balagan sign-in

Existing Balagan sessions are restored automatically when opening the menu, ranking or game-entry page. Returning to a menu refreshes account state. An active run never triggers automatic navigation. `/auth/restore` returns anonymous visitors without forcing a sign-in form. Cookies remain host-scoped, Secure, HttpOnly and SameSite=Lax; token and combat rules are unchanged.

## Quick Match
Each live group gets a dedicated room. After two seconds, bots complete the seven-player roster. Each human protects their own civilians. Survivor count, kills and health break ties among finishers. No solo ranking points.

## Match preferences
Multiplayer groups players for up to two seconds and fills open seats with labelled bots. Leaving forfeits the seat. Live results are separate from solo rankings. Graphics resolution preferences and recent results stay on this device.

## Multiplayer settlement

First place can earn 3 tokens for up to 2 wins a day. At least two distinct signed-in players must actively compete. One paid win per pair per game each day. The four games share a 10-token daily limit, resetting at 00:05 UTC+3. The last prize may be smaller. No prize passes down if a guest or bot wins. Each qualifying participant needs 15 seconds of regular reports and at least three distinct progress samples. Only the server sends settlement requests, with a match ID for safe retries. Standings rely on validated client reports, not a fully server-simulated game.
