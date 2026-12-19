# Saksham Kakkar · Product & Analytics

The portfolio features four product and engineering case studies, two internships and a Playground with eight football projects and a separate Matchday Arcade with five games. The match, player profiles, fans and transfers are synthetic. The server version is a JavaScript Worker with a D1 database. The separate GitHub Pages export runs entirely in the browser. The local version runs the same handler with a SQLite adapter. PocketKV also has a separate C++17 implementation with a TCP interface.

## Project directory

| Project | Implementation | Portfolio path |
| --- | --- | --- |
| StadiumOS | [Ticket state machine](core/stadium.js) · [Recovery test](tests/stadium.mjs) | /playground/stadiumos/ |
| PitchVision | [Colour tracking and replay](web/vision.js) | /playground/pitchvision/ |
| ScoutIQ Pro | [Regression](web/pro.js) · [Ranking](web/scout.js) | /playground/scoutiq-pro/ |
| SeatLock and LedgerLoop | [Domain rules](core/engine.js) · [Server](core/api.js) | /playground/ |
| PocketKV | [Native C++ cache](cache/pocketkv.cpp) | /playground/pocketkv/ |
| MatchFlow | [Replay UI](web/match.js) · [Fixture](core/engine.js) | /playground/matchflow/ |
| Top Bins and Club Cup | [Free kicks](web/top-bins.js) · [Disc physics](web/cup.js) | /arcade/ |
| Other games | [Penalty Shootout](web/penalty.js) · [Pass Recall and Kit Pairs](web/arcade.js) | /arcade/ |
| Product case studies | [Descriptions](pages/projects.json) · [Illustrative exercises](web/cases.js) | /projects/ |

## Static edition for GitHub Pages

Run `python3 build_pages.py` in this folder. The generated site goes in the sibling `website` folder. Keep its personal PDF and portrait there if you intend to publish them. Existing personal files are preserved. If starting with a fresh folder, add your reviewed files as `portrait.webp` and `Saksham_Off_Product.pdf` there before building. With no PDF the static build uses an email request link.

Use a user-site repository named after your GitHub username with the suffix `.github.io`. The contents of the website folder belong at its root. Publish main from the root in Settings, Pages. The site expects root paths. To preview locally, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory ../website` and visit http://127.0.0.1:8000/.

The static edition runs the same domain rules in the browser. State uses local storage per browser. MatchFlow replays a simulated fixture using a timer. Server performance and concurrency tests apply to the separate server build described below. They do not measure the Pages export.

## Run on macOS or Linux

Install Node.js 24 and Python 3.10 or newer. No dependency installation, accounts or API keys are required. In Terminal, change to the extracted `matchday` folder and run these commands.

```sh
python3 package_kit.py
node local.mjs
```

Visit [the portfolio](http://127.0.0.1:4173). Stop with Ctrl+C. Re-run both commands after editing the source. Every page is built separately. The setup command creates the HTML for the Worker, so start the server before opening the portfolio. Local state is stored in `local.sqlite`. Set `PORT` or `LAB_DB` to override the defaults. The downloadable archive rebuilds from an allowlist. It excludes the portrait, résumé PDF, local databases, compiled executables and hosting credentials.

## Page structure

The build script in `pages/build.py` produces a separate HTML response for each route using `pages/layout.html`. The seven menu destinations are `/`, `/projects/`, `/source/`, `/experience/`, `/about/`, `/playground/` and `/arcade/`. Each product case study and football demo also has a permanent URL. The seven shirts on the homepage link to projects. Captain K shares nine scripted football stories and links to the corresponding demos. The legacy home fragments redirect to their corresponding pages.

## How to try each project

| Project | Walkthrough | What to verify |
| --- | --- | --- |
| StadiumOS | Race eight fans, interrupt checkout and resume the pending order. | One ticket for the selected seat, even after a refresh. |
| PitchVision | Play the 24-second match, select a detected entry and export tracks. | Each team starts with seven tracks. The first replay is near 1.2 seconds. |
| ScoutIQ Pro | Compare candidates, change tactics and export the shortlist. | Model ratings and fees stay fixed as tactical fit changes. |
| Pass Recall | Start a round, watch the numbered players and repeat the sequence. | One new pass per round. The longest run is saved locally. |
| Kit Pairs | Turn over two shirts per turn. | Match all six pairs. The lowest completed turn count is saved locally. |
| Top Bins | Aim at the gold ring, set the speed and shoot. Hold left or right in flight to curve. | Five shots per round. A target hit scores 200 and other goals score 100. Watch demo leaves the round unchanged. |
| Club Cup | Pick a club and move your striker with the keyboard or by dragging. | First to three goals wins each match. Beat two opponents to win the cup. |
| Penalty Shootout | Pick a direction and shoot as the marker reaches green. | Five attempts per round. Restart clears this round. |
| SeatLock | Race six fans. Fail the payment. Confirm for the next fan. Reopen the project. | One winner, a distinct waitlist and one final sale. Reset starts a new sandbox. |
| MatchFlow | Play the match, pause, select a player, move the slider and resume. | Score and shot counts reflect only the prefix of the match being displayed. |
| LedgerLoop | Pay ₹500 with a timeout. Retry twice. Refund the latest charge. | The first successful retry reveals one transaction. The refund restores ₹2,000 and preserves both entries in history. |
| PocketKV | Set a key with an expiry, read it, then fill six keys. | The console retains the five most recently used keys and reports evictions. |
| ScoutIQ | Search for “pressing wingers under €25m” and pick a name in the shortlist. | The position, budget and tactical weights change. The radar and table compare the selected pair. |

### Matchday Arcade

Top Bins is playable at both /arcade/ and /arcade/top-bins/. Its canvas projects a simplified three-dimensional trajectory with gravity and lateral acceleration. The horizontal and height sliders specify the intended crossing point in still air. Slower kicks rise higher to reach the same point. Wind and sustained steering shift the shot. The keeper commits to a dive partway through the flight. Switching conditions starts a new round and retains each personal best.

Club Cup uses a 120 Hz simulation, moving disc collisions and a computer opponent. The semi-finals are Barça against Real Madrid and Arsenal against PSG. The other finalist is selected at random. The computer moves faster and aims more accurately in the final. Drag on the pitch, or use the arrow keys or WASD. Escape pauses play. Open a new cup to choose another club.

All five games share a sound preference. The browser creates short effects from filtered noise after a gesture. Use the sound button to mute them. Three stars per game, high scores and the sound setting are saved in browser storage when available. No audio files, club crests, player likenesses or external services are required.

## Test and reproduce

```sh
# Entire suite with Make and a C++17 compiler
make test

# Or run individual suites after building
node --test tests/api.mjs tests/scout.mjs tests/pages.mjs tests/season.mjs
node tests/stadium.mjs
(cd starter && python3 -B -m unittest -v)
c++ -std=c++17 -pthread -O2 cache/pocketkv.cpp -o cache/pocketkv
python3 tests/cache_test.py
```

The HTTP tests start a temporary service on loopback port 4781. Set `TEST_PORT` to use another port. The Python examples run in temporary directories. The cache test starts and stops a primary and replica using temporary files. The benchmarks overwrite `results/seat.json` and `results/cache.json`. Rebuild to show the latest cache measurement on the site.

The sample seat run submits 100 concurrent calls with six repeating fan IDs against an in-memory database in one Node process. The cache benchmark uses one connection, 100 warm-up reads, then 5,000 sequential one-byte GETs over loopback. It includes client overhead. These measurements describe the local test machine only. The architecture notes on each project explain the trade-offs.

## System design

### StadiumOS

Each sale has 24 seats, with four concurrent checkout slots and a queue of up to 150 fans. The first eligible request gets a 45-second hold. Later requests can advance if an earlier fan is waiting on an unavailable seat. A read or write processes expired holds. Each transition checks the SQL row revision before committing. Authorisation persists a pending order, and settlement exchanges that order for one receipt. An authorised order reserves its slot until settlement. Retrying settlement with the token returns the same sale. All payments are simulated.

Run `node tests/stadium.mjs` after building to start two local Node processes on ports 4871 and 4872 sharing one temporary SQLite file. The test sends 100 concurrent requests for the same seat, stops the authorising process and retries settlement 20 times on the survivor. See `results/stadium.json`. This tests process recovery with one shared database. It does not test a database failure or performance across hosts.

### PitchVision

The tracker reads 320 × 180 frames in the browser. Choose a stable, wide shot with distinct kits and set the home, away and ball colours. The tracker finds connected regions in each colour mask and matches detections to velocity projections, retaining unmatched tracks for three frames. A pan, occlusion or a similar background colour can cause an ID switch. Team width is the vertical spread as a fraction of frame height. A highlight marks a ball entering an end zone. Goals require separate review. CSV coordinates are image pixels. Supported browsers can record silent highlights in WebM or MP4. Selected files stay local.

### ScoutIQ Pro

The 11 features combine five ratings, two age terms and four role indicators. The browser trains ridge regressions for log fee and next-season rating on 480 synthetic examples. The remaining 120 give the displayed mean absolute errors. The overall ranking combines profile similarity (40%), tactical fit (35%) and predicted rating (25%). These estimates illustrate a modelling approach using fictional data. The CSV import uses the ScoutIQ schema below.

### SeatLock

Each sandbox stores a single seat and queue in a revisioned database row. A request reads that row, applies a transition and writes only if the revision still matches. A competing update triggers a fresh read and bounded retry. The hold lasts 30 seconds. A read or write promotes the next fan after expiry. The ticket ID changes on each promotion. Confirming with a stale ticket fails. A successful booking clears the queue. The browser acts for all six test identities.

### LedgerLoop

The ledger starts with 200,000 paise in one wallet and zero in the club account. The request ID and both sides of a transfer commit together. A replay cannot change the original amount. Refunds append compensating entries. The risk rules reject payments above ₹1,000 and a fourth payment within ten seconds. The journal is limited to 100 postings. The timeout control intentionally hides a successful response. No money moves.

### MatchFlow

The fixture endpoint and event stream use the same deterministic array of 30 shots. Each stream event has a sequence ID. A reconnect can supply the last ID. The browser can reconstruct an earlier score from that same fixture. Map positions represent shots, not continuous tracking. xG uses a hand-set distance and angle formula for demonstration. There is no external sports feed.

### PocketKV

The browser demo implements a five-key cache over HTTP in JavaScript. To run the independent TCP service locally, compile it using the command above. Use separate terminals for the two long-running commands.

```sh
./cache/pocketkv 6380 1000 primary.snapshot
./cache/pocketkv 6381 1000 replica.snapshot 6380
```

Use an existing RESP2 client such as `redis-cli -2 -p 6380`, or run the supplied Python integration test. Try `PING`, `SET result 2-1 EX 60`, `GET result`, `DEL result`, `TTL result`, `KEYS *` and `SAVE`. Only an explicit SAVE produces a restart snapshot. The read-only replica polls DUMPALL about twice a second. Expect lag and no automatic failover. The implementation accepts RESP2 arrays of bulk strings with a 4 KB limit per argument. It binds to loopback, uses one thread per connection, and serializes operations behind a mutex. Keep it local.

### ScoutIQ

The default 36 players have fictional 0–100 ratings. Ranking uses weighted nearest neighbours. Similarity equals 100 minus a weighted root mean square distance. Tactical fit averages the ratings with style-specific weights. Value divides fit by price in millions of euros. This is a transparent comparison heuristic. The query parser recognises common position, budget and tactic phrases. It does not use a generative model or external service.

Use `web/players.csv` as the template. Use simple CSV without embedded commas, 2–500 rows, a role from Forward, Winger, Midfielder or Defender, age 16–60, price in €m and five ratings. Data stays in the browser. Reset restores the sample.

## HTTP contracts

Each POST accepts JSON containing a random `session` UUID and an `action`. A read is `{"session":"<your UUID>","action":"read"}`. A successful write returns the state, revision, server time and a message. Rejected operations return a JSON error. Keep the session ID stable for a test.

| Route | Method | Inputs |
| --- | --- | --- |
| /api/stadium | POST | read, join with fan (e.g. F12) and integer seat 1–24, authorize or cancel with hold token, settle with the same token |
| /api/seat | POST | hold with fan A through F, confirm/release/fail with fan and current ticket |
| /api/ledger | POST | pay with id and amount in paise, refund with a new id, original amount and ref |
| /api/cache | POST | exec with command |
| /api/match | GET | Full fictional fixture |
| /api/stream | GET | Optional from query parameter or Last-Event-ID header |

## Edit the site

- `pages/home.html` and `pages/about.html` contain the bio and contact links. The site and its source archive include the email and LinkedIn address supplied for the portfolio. The portrait and original PDF are excluded from this repository. If the local PDF is absent, its route redirects to LinkedIn. To use a local copy, place portrait.webp and Saksham_Off_Product.pdf in web before building.
- `web/board.js` draws the team sheet. `web/captain.js` handles the football stories. `web/site.js` contains the gallery and terminal commands. `web/portfolio.js` contains navigation, search and themes. `pages/projects.json` contains the case studies. `web/cases.js` powers four simplified, illustrative exercises using sample inputs. The original résumé projects and their datasets are separate from this portfolio. `web/labs.js`, `web/match.js` and `web/scout.js` define project interfaces.
- `core/engine.js` contains domain logic. `core/api.js` handles HTTP and database concurrency. `local.mjs` adapts SQLite to the same query interface.
- `starter` preserves the earlier standalone Python examples. They use a separate data model and a 15-second hold. They are independent of the web API.
- `package_kit.py` creates the source ZIP and the embedded Worker. `npm run build` and `npm run validate` additionally prepare and validate the ESM deployment. A new hosted deployment needs a D1 binding named DB and the schema in `drizzle/0000_labs.sql`. The archive omits the private site identifier.
- Keep the OFL licences with the bundled DM and Space Grotesk fonts.

## Optional container

```sh
docker build -t matchday .
docker run --rm -p 127.0.0.1:4173:4173 matchday
```

This container runs the HTTP application with temporary SQLite storage. The native TCP cache runs separately. The container recipe has not been tested in Docker here.

## Scope

These are portfolio sandboxes. The server application was designed for private use and has a browser-generated identifier per project. Reset changes the active sandbox ID and leaves the old database row in place. No customer authentication, real payment gateway, live ticket inventory or external player feed is connected. Before any public multi-user launch, add authenticated ownership checks, quotas, a retention policy and operational monitoring. Use synthetic data for demonstrations.
