<h1><img src="docs/logo.png" alt="Papershow" width="420" /></h1>

An e-ink slideshow for an 800×480 black-and-white panel (Waveshare 7.5″). You draw pictures, add photos and set up apps (clocks, AI text, news, prices) in the browser, arrange them into a show, and the panel fetches whatever is on air from `/live`.

All the work happens on the server. The panel never renders anything: it downloads a finished 1-bit frame and redraws only when that frame changes, because e-ink refreshes are slow and flash.

## Install on a Raspberry Pi

On your Raspberry Pi 5 (64-bit Raspberry Pi OS, panel attached), `ssh` in and paste this one line:

```sh
curl -fsSL https://raw.githubusercontent.com/Diogomartf/papershow/main/deploy/pi/install.sh | bash
```

It installs everything, offers to set up Tailscale, and starts the panel. To update, run `paper:update` on the Pi, or the line again. It works on a fresh Pi and on one you already use for other things: see [What the install changes on your Pi](#what-the-install-changes-on-your-pi) for what it changes and what it leaves alone. The step-by-step is in [On a Raspberry Pi](#on-a-raspberry-pi).

## Where it runs

- **For real, on a Raspberry Pi 5** with the panel attached. The Pi runs the server and drives the panel, and starts both on boot. You open Papershow from your Mac or phone. See [On a Raspberry Pi](#on-a-raspberry-pi).
- **For development, on your Mac.** See [Develop on your Mac](#develop-on-your-mac). There's no panel there: `/live` in a browser tab shows what it would show.

## Open Papershow

| Where it runs | From | Address |
|---|---|---|
| Raspberry Pi | Any device on your home Wi-Fi | `http://paper.local` (also `http://<hostname>.local:5194`) |
| Raspberry Pi | Anywhere, through [Tailscale](#4-reach-it-from-anywhere) | `https://<hostname>.<your-tailnet>.ts.net` |
| Your Mac (`bun dev`) | The Mac | http://localhost:5193 |
| Your Mac (`bun dev`) | A phone on the same Wi-Fi | `http://<your-mac's-ip>:5193` |

On a phone, use the Tailscale address even at home: it's HTTPS, which Draw needs on phones, and it's the same address everywhere. Add it to the home screen and it opens like an app. The device needs the Tailscale app, signed in to the same account. Some Android phones can't resolve `.local` names, `paper.local` included; use the Pi's IP (`hostname -I` on the Pi) or the Tailscale address.

## Dependencies

**On the Pi**, the install script sets all of this up. You only need the hardware and the OS.

| What | For | How it's installed |
|---|---|---|
| Raspberry Pi 5, 64-bit Raspberry Pi OS (Bookworm or later) | Everything | You, with Raspberry Pi Imager |
| Waveshare 7.5″ e-Paper V2 HAT (800×480, black and white) | The panel | You, on the GPIO header |
| `git` | Getting the code | apt, by the install, if it's missing |
| Node 24 | The server (needs `node:sqlite`, 22.13 or later) | NodeSource apt repo, only if the Pi's Node is older |
| bun | Installing and building | through `npx`, nothing installed globally |
| `python3-pil`, `python3-spidev`, `python3-gpiozero`, `python3-lgpio` | The panel client and its SPI and GPIO on a Pi 5 | apt |
| SPI | Talking to the panel | `raspi-config` |
| Waveshare's `epd7in5_V2` driver | Drawing on the panel | In the repo (`apps/panel/waveshare_epd`) |
| Tailscale (optional) | Opening Papershow from anywhere, over HTTPS | Its install script, if you say yes |

**On your Mac**, for development: Node 22.5 or later and [bun](https://bun.sh).

**Libraries**, installed by bun from `bun.lock`:

| Package | Used for |
|---|---|
| [Hono](https://hono.dev) | The server's HTTP routes |
| [satori](https://github.com/vercel/satori), [resvg-js](https://github.com/yisibl/resvg-js) | Rendering apps: JSX to SVG to pixels |
| [fast-png](https://github.com/image-js/fast-png) | Encoding the 1-bit PNGs |
| tsx | Running the server's TypeScript directly, with no build step |
| Inter, Source Serif 4, UnifrakturMaguntia (`@expo-google-fonts`) | Fonts on the panel |
| React 19, Vite | The web app |
| [drawesome](https://www.npmjs.com/package/drawesome) | Draw's pens, eraser and undo |
| [ruido](https://ruido.ana.sh) | Plays the web app's sounds, synthesized with Web Audio (no audio files). The sounds are our own, in `apps/web/src/paper.ts` |
| oxlint, TypeScript | Checking the code |

The panel client uses only Python's standard library and Pillow.

## Develop on your Mac

Needs Node 22.5 or later (the server uses the built-in `node:sqlite`) and [bun](https://bun.sh), which installs packages and runs the scripts. The server itself runs on Node.

```sh
bun install
cp .env.example .env     # optional: API keys for the AI apps, Stocks and stock logos
bun dev                  # web on :5193, server on :5194
```

Open http://localhost:5193. The dev server listens on your network too, so phones (and the panel) on the same Wi-Fi can reach it.

Production is one Node process that serves both the API and the built web app:

```sh
bun run build            # builds apps/web into apps/web/dist
bun start                # NODE_ENV=production; serves the web app and the API on :5194
```

## On a Raspberry Pi

Papershow runs on a Raspberry Pi 5 you already have: it installs next to whatever else the Pi runs, with the panel on its GPIO header. The Pi runs the server and drives the panel, and you open Papershow from your Mac or phone, at home or away, over Tailscale.

In short: `ssh` into your Pi and paste one line. Each step says where it runs: **on your Mac**, **on the Pi** (in the `ssh` session), or **in the browser**.

### You need

- A Raspberry Pi 5 running **64-bit Raspberry Pi OS** (Bookworm or later), that you can `ssh` into. No Pi set up yet? Start with [Starting from a blank card](#starting-from-a-blank-card).
- A Waveshare 7.5″ e-Paper V2 (800×480, black and white) with its HAT, seated on the GPIO header. Turn the Pi off before seating the HAT.
- Optional: a [Tailscale](https://tailscale.com) account, to reach Papershow from outside your home.

### 1. On your Mac: log in to your Pi

```sh
ssh <user>@<hostname>.local     # for example: ssh diogo@raspberrypi.local
uname -m                        # should print aarch64 (64-bit)
```

Every "On the Pi" step runs in this session.

### 2. On the Pi: install

Paste this one line. It clones the repo to `~/papershow` at the latest release, installs, and offers to set up Tailscale:

```sh
curl -fsSL https://raw.githubusercontent.com/Diogomartf/papershow/main/deploy/pi/install.sh | bash
```

The script builds the web app, turns on SPI, installs the panel's Python libraries, and sets up three services that start on boot, a nightly update and a health check:

| Service | What it runs |
|---|---|
| `papershow` | The server: web app, API and `/live` on :5194, and on :80 when it's free. Data in `/var/lib/papershow/papershow.db`. |
| `papershow-panel` | The panel client: shows the logo, then follows `/live` and draws it. |
| `papershow-name` | Publishes `paper.local` for the Pi on your network (`deploy/pi/name.sh`, through avahi). |
| `papershow-update` | Run by `papershow-update.timer` every night around 4: if there's a new release, it runs `paper:update`. |
| `papershow-health` | Run by `papershow-health.timer` every 15 minutes, and on the hour while the panel is asleep: logs one line with the temperature, throttling, Wi-Fi signal, load and free memory (`deploy/pi/health.sh`). Lines at 75 °C or more, or when the Pi has throttled, are warnings. |

The panel shows the logo, then the current frame. The script ends with "Papershow installed! Ready to use." and Papershow's address, `http://paper.local`, and it all starts again on its own after a reboot or power cut. [What the install changes on your Pi](#what-the-install-changes-on-your-pi) lists what it touches and what it leaves alone. From then on, [`paper:status`, `paper:logs` and `paper:update`](#commands-on-the-pi) check on it and update it; `paper:help` lists them.

### 3. On the Pi: stop anything else that draws on the panel

Only one thing may drive the panel. Near the end, the install lists anything else that might, such as old e-ink scripts on cron. Remove the ones that draw, keeping a backup of your crontab:

```sh
crontab -l > ~/crontab.backup
crontab -e                                    # delete the e-ink lines
# or, if they came from pi-e-ink:  crontab -l | grep -v pi-e-ink | crontab -
```

To go back to them later: `crontab ~/crontab.backup`.

### 4. Reach it from anywhere

The install asks whether to set up Tailscale. Say yes, open the link it prints to log in, and it prints the address, `https://<hostname>.<tailnet>.ts.net`. Open it on any device signed in to your tailnet. On a phone, add the page to the home screen. To change the name in that address, rename the machine in the Tailscale admin console.

`tailscale serve` needs MagicDNS and HTTPS certificates turned on in the Tailscale admin console (DNS page). If you said no, run the install line again later.

### 5. On your Mac: add your API keys (optional)

Without keys, the AI apps and Stocks show stand-in content. To use yours, run this in the repo on your Mac. It copies your `.env` to the Pi, makes it readable only by you, and restarts the server so it reads the keys:

```sh
scp .env <user>@<hostname>.local:~/papershow/.env && ssh <user>@<hostname>.local 'chmod 600 ~/papershow/.env && sudo systemctl restart papershow'
```

Run it again whenever you change a key. To check, open an AI app or Stocks on the Apps page: it shows real text and prices, not stand-in content. See [Configuration](#configuration) for the keys.

### 6. On your Mac: bring your drawings and shows (optional)

Stop the dev server, then copy the database across:

```sh
scp apps/server/data/imagegen.db <user>@<hostname>.local:/tmp/
ssh <user>@<hostname>.local 'sudo systemctl stop papershow &&
  sudo cp /tmp/imagegen.db /var/lib/papershow/papershow.db &&
  sudo chown $USER: /var/lib/papershow/papershow.db &&
  sudo systemctl start papershow'
```

### 7. In the browser: set up the house and the show

Open Papershow. You're the first one there, so it asks your name, a face and a 4-digit PIN: you become the house's admin, and every drawing, app and playlist already on the Pi becomes yours. Then let others in (see [People](#people)). On the Dashboard, under **Device**, set the night hours (for example 01:00–10:00) and what the panel shows while asleep; the panel deep-cleans itself as night begins. Then add apps and drawings to the show.

### What the install changes on your Pi

It's safe to run again, and it leaves the rest of your Pi alone:

- **Port**: it uses 5194, and stops if something else is already on it. Pick another with `PAPERSHOW_PORT=8080 deploy/pi/install.sh`.
- **Address**: your Pi keeps its hostname, and gets a second name, `paper.local`, published over mDNS by avahi (installed from apt). If another device already answers to `paper.local`, the install keeps `<hostname>.local` and says so; pick another name with `PAPERSHOW_NAME=paper2 deploy/pi/install.sh`. The server also listens on port 80, so the address needs no port, but only if nothing else uses 80; otherwise it's `http://paper.local:5194`. The script ends by waiting for the server to answer, then prints "Papershow installed! Ready to use." (or "updated!") with the version, the addresses and whether it updates itself.
- **Code**: the one line puts the checkout in `~/papershow` (`PAPERSHOW_DIR` to change it), at the latest [release](https://github.com/Diogomartf/papershow/releases). To follow a branch instead, every commit as it lands, run `paper:channel main` (or the line with `PAPERSHOW_BRANCH=main` before `bash`); `paper:channel releases`, or the line without it, goes back to releases. Or clone it yourself anywhere and run `deploy/pi/install.sh`: a checkout on a branch follows that branch.
- **Node**: it installs Node 24 only if the Pi's Node is older than 22.13, and that upgrade is system-wide. A newer Node is left alone.
- **bun**: it runs the version pinned in `package.json` through `npx`, so a bun the Pi already has stays as it is.
- **SPI** gets turned on. Python libraries come from apt and don't replace anything.
- **A sudo rule** in `/etc/sudoers.d/papershow` (`deploy/pi/sudoers`) lets the server, which runs as you, run two commands as root: `systemctl restart papershow-panel` and `systemctl reboot`, for the Pi page's Restart buttons. Nothing else.
- **Wi-Fi power saving** goes off, as NetworkManager's default (`/etc/NetworkManager/conf.d/papershow-wifi.conf`): with it on, the Pi drops off the network after a while until it's restarted. A Wi-Fi network you set power saving on yourself keeps that setting.
- **Tailscale**: if the Pi already serves something through `tailscale serve`, that setup is left alone, and the script prints the command to add Papershow on port 8443.
- **The panel**: it lists anything else that might draw on it (e-ink lines in your or root's crontab or `/etc/cron.d`, systemd units and timers, programs holding the SPI device) and removes none of them. If you used [pi-e-ink](https://github.com/Diogomartf/pi-e-ink), that's its `clean.py`, `tokens.py`, `stocks.py` and `ai_clock.py` lines. The deep clean, the 180° rotation and the night pause now live in Papershow.
- **Data** goes in `/var/lib/papershow`, outside your checkout.
- **Updates**: a systemd timer checks for a new release every night around 4 (or a new commit, on a branch) and, if there is one, gets it and reinstalls, restarting the services (the panel redraws). It runs as you, so it needs sudo without a password, as the Pi's first user has; otherwise the install says so and leaves it off. Turn it off with `sudo systemctl disable --now papershow-update.timer`, and later updates keep it off; `PAPERSHOW_AUTO_UPDATE=1 deploy/pi/install.sh` turns it back on (`=0` installs without it). It uses a timer, not cron, so your crontab stays as it is.
- **Release keys**: releases are signed, and the keys they're signed with go in `/etc/papershow/allowed_signers` on the first install. `paper:update`, `paper:channel releases` and the one line install only a release signed with one of them, so a tag pushed by anyone else is refused and the Pi stays where it is. A new list of keys is taken only from a release the current list verifies. A Pi that follows a branch takes its commits unchecked: that's for trying unreleased code.
- **Commands**: `paper:update`, `paper:channel`, `paper:status`, `paper:logs` and `paper:help` go in `/usr/local/bin`, as links to `deploy/pi/paper.sh`. A command of the same name that isn't Papershow's is left alone.

### Starting from a blank card

If you don't have a Pi running yet: in [Raspberry Pi Imager](https://www.raspberrypi.com/software/), pick **Raspberry Pi OS Lite (64-bit)**. Under *Edit settings*, set a hostname (for example `papershow`), create your user, add your Wi-Fi, and turn on SSH. Put the card in the Pi, seat the panel's HAT, and power it on. A minute later, continue from [step 1](#1-on-your-mac-log-in-to-your-pi).

### Commands on the Pi

The install adds these commands:

| Command | What it does |
|---|---|
| `paper:update` | Gets the latest release and reinstalls, or the newest commit when the Pi follows a branch. If there's nothing new, it stops, so the panel isn't restarted for the same picture. A local edit to a tracked file is dropped only when there is something to update to; `.env` stays. A release that isn't signed with a [release key](#what-the-install-changes-on-your-pi) is refused. Running the [one line](#2-on-the-pi-install) again does the same. The Pi also does it on its own every night (see [Updates](#what-the-install-changes-on-your-pi)). |
| `paper:channel` | What updates follow. `paper:channel main` puts the Pi in dev mode: every commit merged to `main` reaches it that night. `paper:channel releases` goes back to releases, and a branch's name follows that branch, to try a PR on the real panel; commits on a branch aren't checked like releases. It switches right away and reinstalls if the code changed; alone, it says which one the Pi follows. `paper:status` shows it too, on the Updates line. |
| `paper:status` | Whether the server and panel are running, the version (`v0.2.0` on a release, `v0.2.0+3` three commits after one) and whether a newer one is out, where to open Papershow, whether it updates itself and when it last checked, which keys are set, what the panel last drew, and the last health check. |
| `paper:logs` | Follows the server's and the panel's logs, coloured by service, with problems in red, warnings in yellow and drawn frames in green. `paper:logs server`, `paper:logs panel`, `paper:logs update` (the nightly updates) or `paper:logs health` (the temperature every 15 minutes) for one. Add a day to see it whole and stop (`today`, `yesterday`, `2026-11-11`, or `2026-11-01..2026-11-11`), and `--search` (`-s`) to look for words in any case, like `paper:logs panel yesterday -s "timed out"`. journalctl options go after, like `paper:logs panel -n 200`. |
| `paper:help` | Lists these commands and how to use each, with examples. `paper:<command> --help` shows the same. |

Installed before these commands existed? Update once the long way, which adds them:

```sh
cd ~/papershow && git pull && deploy/pi/install.sh
```

### Uninstalling

On the Pi:

```sh
~/papershow/deploy/pi/uninstall.sh            # keeps your drawings and shows
~/papershow/deploy/pi/uninstall.sh --purge    # deletes them too
```

It stops and removes the three services, the nightly update, the health check, and any `systemctl edit` settings, removes the `paper:` commands, the release keys and the sudo rule for the Restart buttons, puts Wi-Fi power saving back to the default, blanks the panel, and removes the Tailscale address if it serves only Papershow. Your data in `/var/lib/papershow` stays unless you pass `--purge`. Node, the Python libraries, avahi, SPI and Tailscale stay installed, because other things on the Pi may use them. The code stays in `~/papershow`; delete it yourself when you're done. The install line puts everything back.

To go back to pi-e-ink after uninstalling, restore its cron jobs: `crontab ~/code/pi-e-ink/e_ink_cron_jobs`.

### Panel settings

Change these with `sudo systemctl edit papershow-panel`, which keeps them across reinstalls:

```ini
[Service]
Environment=PANEL_PARTIAL=0
```

| Variable | Default on the Pi | What it does |
|---|---|---|
| `PAPERSHOW_URL` | `http://localhost:5194` | The server to follow. |
| `PANEL_ROTATE` | `180` | Degrees to turn the frame. The frame holds the panel upside down. |
| `PANEL_PARTIAL` | `10` | Quick partial refreshes in a row before a full one. `0` makes every refresh full, if partials leave ghosts. |
| `PANEL_CLEAN_HOUR` | `3` | Hour of the daily deep clean when night mode is off. Skipped while away. |

### When something's off

- `paper:status` for a summary, `paper:logs` for the logs (or `journalctl -u papershow -u papershow-panel -f`).
- Or, from any browser: **The Pi** in your face menu (`/pi`) shows the same readings, the temperature through the day and the logs, for any day the journal still has.
- The Dashboard's **Device** card shows when the panel last fetched `/live`.
- Panel blank or stuck: check that SPI is on (`ls /dev/spidev0.0`) and that the HAT is seated, then `sudo systemctl restart papershow-panel`.
- Try the client without a panel, on any machine: `PANEL_OUT=/tmp/panel.png python3 apps/panel/panel.py`.

### How the panel client works

- It long-polls `/live.bin`, so it redraws as soon as the show changes and never in between. When the same app changes a little (a clock ticking), it uses a quick partial refresh. A new picture (something else on air, or a quarter or more of the frame changing, like a Photos app's next photo) flashes black, then gets a full refresh, so no trace of the old one stays. Every `PANEL_PARTIAL`-th tick gets a full refresh too, to clear ghosting. Between frames the panel sleeps.
- Once a day, as night begins, it deep-cleans the panel against ghosting: white, black, white, then the picture again. While asleep or away it skips the daily clean: the panel was cleaned as it went to sleep.
- On every start, and whenever it wakes from Off or the night, it shows the logo and then the frame. That's `apps/panel/splash.png`, drawn by `apps/server/src/splash.tsx` (run `bunx tsx src/splash.tsx` in `apps/server` after changing the logo).
- If the server can't be reached, it keeps the current picture and retries every 30 s.
- `apps/panel/waveshare_epd` is a copy of Waveshare's driver (MIT) that's known to work on this panel. Upstream has since changed the panel voltages, so update it only after testing.

## Architecture

```
 Browser (apps/web)                         Server (apps/server)                       Panel
 ─────────────────                          ────────────────────                       ─────
 Draw ── renders the drawing itself ──PUT──▶ images table (scene + png/mono/bin)
 Apps ── settings ───────────────────PATCH─▶ apps table ── data() ─▶ JSX ─▶ satori ─▶ resvg ─▶ 1-bit
 Show / Playlists ── order, times ───PUT───▶ show, playlists, slides tables
                                              │
 Dashboard ◀── /api/state/wait (long-poll) ───┤  schedule.ts: (show, now) → what's on air
                                              ▼
                                            /live ── 1-bit PNG / raw 1bpp ── long-poll ──▶ draws when the ETag changes
```

### Repository

| Path | What it is |
|---|---|
| `apps/web` | Vite + React front end: Dashboard, Show, Playlists, Apps, Photos, Draw. |
| `apps/server` | Hono on Node: API, SQLite store, scheduler, app renderer, `/live`. |
| `apps/server/src/apps` | One file per app (clock, AI, news, crypto, stocks…). See [AGENTS.md](AGENTS.md) for how to write one. |
| `apps/panel` | The Pi client: follows `/live.bin` and draws it on the Waveshare panel. Python, not part of the bun workspace. |
| `packages/scene` | Shared by web and server: the drawing's `Scene` type, `dither`, `enhance` and `pack1bpp`. |
| `deploy/pi` | Install and uninstall scripts and systemd units for running everything on a Raspberry Pi 5. |
| `.env.example` | API keys; copy to `.env` at the repo root. |

The panel client only knows a server URL, so it can follow a server on the same Pi, on your tailnet, or anywhere else. Anything that can fetch `/live.bin` and write 48,000 bytes to a display works (see [The panel's contract](#the-panels-contract)).

### Two ways a frame gets made

**Drawings and photos are rendered in the browser.** Draw is a canvas editor (the [drawesome](https://www.npmjs.com/package/drawesome) pens plus a text layer). On save, the browser renders three files from the scene: a colour picture (PNG, or JPEG over a photo), a 1-bit PNG and the panel's raw 1bpp frame. It uploads them with the scene JSON to `PUT /api/images/:id`. The server stores them as they are. A photo from Photos is the same thing with nothing drawn on it: a scene that's only a photo and where it sits, saved with `kind: photo`, so it plays, pins and goes in playlists like any drawing.

**Apps are rendered on the server, on demand.** Each app is a TypeScript module with a `data()` function (fetch prices, ask a model…) and a `view()` that returns JSX. The pipeline:

```
data(config, now) → view(...) JSX → satori (layout, text to paths) → SVG
  → resvg (rasterise 800×480) → dither or threshold to 1 bit → mono PNG + packed 1bpp
```

A frame is rendered at most once per *period* (a clock every minute, news every 15 minutes, an AI app as its settings say), aligned to the wall clock, and cached. Every request in that period gets the same frame, and the dashboard can render "how it will look at 14:00" ahead of time with the same alignment.

Photos and logos are prepared for e-ink one by one before layout (`ditheredImage` in `apps/server/src/render.ts`): levels stretched, contrast curved, edges sharpened (`enhance`), then Atkinson-dithered at their exact size. The rest of the frame then uses a plain threshold, so text stays crisp next to a dithered photo.

### What's on air

`apps/server/src/schedule.ts` is a pure function: given the program, the time and any pin, it says what's on `/live` and when that changes. It doesn't need a timer, so every client asking at the same moment gets the same answer.

- **The program** is a TV-style week: one plan for weekdays (Monday to Friday) and, if you make the weekend different, one for Saturday and Sunday. Otherwise every day plays the weekday plan.
- **Blocks**: each plan is a list of times of day. A block plays from its time until the next block's, carrying past midnight into the next day if it's the last one.
- **Inside a block**, its entries play top to bottom from the block's start, then start over from the top until the block ends. Each entry is either a **playlist** (its clips in order) or a **single drawing or app** with its own length. A block with one picture holds it for the whole block; an empty block leaves the last picture up.
- **The time check**: at the top of every hour a clock cuts in for a minute, whatever block is on, like a radio station's time signal. It isn't in any block: it uses the clock you pick on the Show page, or the first clock app there is, and is on until you switch it off. The block carries on underneath, so the clip it cut into just loses that minute. Night, Off and Show now beat it.
- **Playlists** hold clips. Each clip has a duration, and can be skipped for now. When a playlist plays is up to the program's blocks, not its clips.
- **Show now**: puts one drawing or app on `/live` once: for its turn (a clip's own length, Draw's pick, else 15 minutes), then the show carries on by itself. While it's up, the Show page and the Dashboard mark it **Outside the program**, with who sent it and whether it came from Draw. **Resume now** ends it early. The panel flashes black before drawing it, so it goes up clean, and pressing it again on what's already up redraws it.
- **Party**: the panel is the party's for an evening. It starts from a copy of a playlist (or from nothing), and everyone adds drawings and photos as it goes, each joining the back of the queue (🔁 Again is what plays something next). It runs until 22:00, midnight, 1:00, 3:00 (the one picked to start with) or the morning, or any other time on the slider under them (in quarter hours), and never past the next morning (the night's wake-up time, else 8:00); then the program carries on where it would have been, as if it never stopped. It keeps the panel up through the night hours and has no time check. Show now still works on top of it, and hands back to the party. Off beats it. What's made at a party stays with it, out of the house's library, and when it ends its story goes in the log: everything that played, who added what and when.
- **Night**: sleep hours during which the panel shows a moon and the wake-up time, goes blank, or keeps its last picture.
- **Off** (`away` in the API): beats the night and the program. The panel is deep-cleaned once, left white (how e-ink keeps best) and not touched again: no daily clean, no redraws, and the panel's power is cut, as it is between all frames. Only the Pi stays on, so you can turn it back on from anywhere. It shows the logo, then the current clip; between clips it keeps the one that just played, rather than sitting on the white frame.

The rotation runs on wall-clock time: the position in a block comes from `(now - block start) % one time round`. A restart doesn't change what's on air.

Anything that edits the show, images, apps or the pin wakes the long-polls, so the dashboard and the panel update at once.

### People

Papershow is the house's panel, so everyone in the house can use it. Signing in is made for kids and thumbs: tap your face on **Who's there?** (profiles the way Netflix shows them), then tap your 4-digit PIN on a big phone-style number pad (a keyboard works too). The device stays signed in for a year. Each address (`paper.local`, the Tailscale one) keeps its own sign-in.

- **The first person** to open Papershow sets up the house and becomes its admin.
- **Four kinds of people.** **Admins** run the house: they invite people, set the night and Off, and change anyone's role. **Household** (stored as `member`) make things, run the show, and let in whoever knocks, as household or as a guest. **Guests** draw, see and make apps, and see the Dashboard, but ask before anything goes on the panel; they don't get the Show page, playlists or the log. The server enforces this: a guest may only change their own profile, drawings and apps, and ask.
- **Someone new** taps **I'm new**, picks a name, a face, a colour and a PIN, and knocks. Anyone in the household (admins too) gets a **Let in / As a guest / Not now** card on the Dashboard and a badge on their face in the corner; the knocking screen opens by itself when they're let in.
- **Invite**: on the People page an admin taps **Invite someone**: a QR code and a six-letter code that work for 10 minutes, with **Household** or **Guest** at the top for who it lets in as (switching keeps the same code). Scanning it (or typing the code under **I'm new**) skips the knock, and the newcomer joins as what the invite says. Without anyone to say yes: the newcomer is in at once. **Show on the panel** puts the same code and QR on the e-ink for 2 minutes (or until someone joins), to scan it there; **Take it down** ends it sooner, and closing the invite leaves it up for its 2 minutes. It beats the night, but not Off.
- **Asking to show.** A guest's **Show now** is **Ask to show** (in Draw, its Gallery, Apps and the Dashboard's sequence). The household and admins get a **Can I show this?** card on the Dashboard with the picture, and a badge on their face; **Show it** puts it on the panel for as long as the guest picked, marked with who said yes, and **Not now** drops it. A guest has one ask at a time (a new one replaces it), can take it back, and an ask nobody answers lapses after 30 minutes. If a guest changes a drawing or app that's waiting on an ask, on the panel by one, or in a playlist or the show, the ask goes and it comes off the panel and out of the show: the yes was for how it looked.
- **Going easy on the panel.** Everyone but admins has an hourly allowance, so one person can't flood the feed: Show now and asks (household 12, guests 4), making things: new drawings, apps and playlists, and adding to the show or a playlist (household 40, guests 10), new photos, which come an album at a time (household 300, guests 60), and app previews as settings are typed (household 2,000, guests 600). Past it, the action says how many minutes to wait. Kept in memory: a restart forgives.
- **The library is shared.** Everyone sees and can use every drawing, photo, app and playlist (Show now, add to the show, duplicate), each with its maker's face. Only the maker or an admin changes or deletes one. Saving someone else's drawing in Draw saves your own copy.
- **Party guests** (stored as `party`) are at the party and nowhere else: they see only the Party page, and draw and add photos straight into it, without asking. They can take out what they added. Invite them with **Party** on the invite (the QR on the panel says "join the party"), or let someone knocking in **To the party** while one is on. When the party's over, they go too: removed and signed out (the log says how many), still named in its story, and can be let back in for the next one.
- **The show** is the household's to edit. Night hours and Off are admins' only.
- **Admins** manage people on **Manage people** (`/people/manage`): set anyone's role, and remove people: they're signed out everywhere, and the things they made stay. There's always at least one admin. Someone removed can be let back in, or deleted with **Delete everything**: them, their drawings, apps and playlists (and so their places in the show and in others' playlists), and every log line by or about them. It takes a second press and can't be undone; the log keeps only how much went.
- **The log** records who did what, for 90 days: drawings, photos, apps, playlists, the show, Show now, parties and guests' asks, night and Off, and people coming in. Edits in a row to the same thing count once. Lines about a drawing or app show it small; tap it to open it. The Log page filters by person and by topic (on the panel, program, drawings and apps, night and off, people and invites).
- Wrong PINs: five tries, then a minute's wait, doubling after each further miss up to an hour, so 10,000 PINs can't be tried one by one. The wait is per device, so someone guessing your PIN can't lock you out of yours.
- Knocking needs no one signed in, so it's limited: five knocks an hour from one device, and at most 20 people knocking at once.

Pages paint once, complete: who's signed in, the house's state and the library are fetched together as the page starts, so nothing jumps into place. App frames are rendered once when the server starts, so the first pages after an update don't wait on them.

`/live` needs no one signed in, so the panel works as before. Everything under `/api` does, except `/api/hello…`, the sign-in screen's own calls. Changes (anything but GET) are taken only from Papershow's own pages: the browser's `Sec-Fetch-Site` (or, without it, `Origin`) must say so. A drawing is sent as its colour picture and its 1-bit PNG; the server makes the panel's `bin` from that PNG, so what the panel draws is always what everyone sees.

### Storage

SQLite at `apps/server/data/imagegen.db` (set `DB=/path` to move it). Tables: `images` (scene JSON plus the three rendered files; `kind` is `drawing` or `photo`), `apps` (kind, name, settings JSON), `playlists`, `slides` (playlist clips), `show` (entries, durations, repeats, times), `settings` (pin and night), `people` (name, face, colour, hashed PIN, role, status), `sessions` (one per signed-in device, token hashed), `invites` (with the role they let in as), `asks` (guests' asks to show, waiting for a yes), `parties` (with its `theme`), `party_clips` (each party's loop, who added what and when) and `party_plays` (what went on air, as it happened), `log`. Drawings and photos made at a party are `images` of kind `party`: out of the library, kept for the party's story. Images, apps and playlists have a `made_by`. The draft you're drawing stays in the browser's IndexedDB until you save.

## Sections

The nav runs Dashboard, Show, Apps, Photos, Draw (guests get no Show). Your face sits in the top-right corner: its menu lists who's knocking and guests' asks, switches to someone else in the house (straight to their PIN, for a tablet that changes hands), opens The house and the Log (not for guests), switches **Sound** on or off and sets its volume for this device, and signs out. Every page has the light switch (the page dims after sunset on its own; the switch holds until the next sunrise or sunset) and a live thumbnail of the panel, linking to `/live`.

### Dashboard (`/`)

What's on the panel now: the frame, its name, which playlist it's from, and a progress bar for the current clip. When the panel changes picture, the frame plays a full e-ink refresh (old picture inverted, black, white, black, new picture inverted, then settled) instead of cutting. Below it:
- **Can I show this?**: a guest's ask, with **Show it** and **Not now**, for the household. A guest sees their own, with **Take it back**. Guests don't get the Lately card or the sequence's Remove.
- **Up next**: the next clip and how it will look when it airs. It's rendered ahead, so a clock shows the right time.
- **Device**: a power button that turns the panel off for a holiday or a weekend out. Off takes a press and hold; the card goes dark, the panel preview plays the deep clean, and the rest of the Dashboard dims. It stays off until you press it again, or until an optional **Back on** date (at the night's wake-up time). Also the night hours and what the panel shows while asleep, and when a display last fetched `/live`.
- **Sequence**: the next hour or so of the loop, with what plays when. The big round arrow folds it away to the bare desk (the browser remembers); tap the desk to open it again.

### Show (`/show`)

The week's program, made to be easy on a phone. Across the top: what played **Before**, what's **Live** (with a countdown, and **Back to the program** after a Show now), and the next two, each with **Make it live**. Below, the day as a bar from 6:00 to 6:00 (each block, every turn inside it, hour lines, the time check as a dark notch at each hour, and the night's sleep with a moon). Under it, **Time check on the hour** switches the hourly clock on or off and picks which clock it shows. Switch it to **2 hours** or **1 hour** to see the turns up close, with their names, and tap one to change it. Then one card per block (morning, afternoon, evening, night), each with its start time (tap to change it), until when it runs, and big tiles for what plays in it, in order, before it starts over. Tap **＋ Add** on a card to add a playlist, drawing or app; drag tiles to change the order (on a phone, press and hold first); tap a tile for its colour on the day bar, **Make it live**, how long it stays on, **Earlier** and **Later**, skipping it, or removing it. **＋ Add more content** adds a block, from a time you pick. Between what's on and the week, **Start a party** picks what it starts with (a playlist, or nothing) and until when; while it's on, the card turns pink with **Open the party** and **↩ End the party**, and the Dashboard says **Party** with **End the party** too. **Make the weekend different** gives Saturday and Sunday their own plan, starting as a copy of the weekdays; **Same as weekdays** goes back.

### Party (`/party`, `/parties/:id`)

While a party's on, **🎉 Party** sits next to the Dashboard. A party has a **look**, picked when it starts and changed from its ⚙️: **Fun** (confetti and colour), **Classy** (black tie, cream and gold, serif), **Man cave** (dark wood, amber neon, a beer filling up as the progress bar), **Severance** (pale teal, fluorescent, mono, progress counted in blocks) or **Girls' night** (pink, glitter, script, a heart racing along). It dresses the whole page, its confetti and its story. It shows what's on the panel and who added it, how long the party has left, and for the household a ⚙️ next to **The party's on** that opens the party's settings: when it started, a slider for when it ends (saved on letting go), and **↩ End the party**, and three big ways in: **✏️ Draw something** (Draw, in party mode: a fresh canvas, photos from your device only, and **Add to the party** instead of Save and Show now), **📷 Add photos** (as many as you pick, each straight into the party), and, for the household, **🏠 From the house** (any drawing, photo or app). Below, **Coming up**: one time round the party's loop from now, with who added each and when it plays; the household drags the rows to change what plays next (what's on stays on) and has **▶ Show now** on each (on hover, or a small play button on phones): it goes on the panel at once, and what it interrupted plays right after, and whoever added something, or the household, can take it out. Under it, **Earlier**: what's been on so far, newest first, each with **🔁 Again** to play it again next (anyone at the party can); several picked in a row play in the order they were picked. Tap any picture, here or in a party's story, to see it big, in E-ink or in its own colours (Ink) for a drawing or photo, and **⬇︎ Save** it: a phone offers its share sheet (Save Image), a computer downloads it. When no party's on, it lists the past parties, each card in the look the party ended in (its colours, type and name, the cover pinned up as a snapshot) and opening its story: when it ran, who came, **How it went** (every turn on air, in order, as it happened, whether or not anything was looking at the panel), and everything that was in it, with who added what.

### Playlists (`/playlist/:id`)

One playlist as a timeline, with the live picture on top. Drag drawings and apps from the strip into it (on phones: tap to add, tap to reorder). Select a clip and two things open: a small menu above it (**Show now**, **Earlier**, **Later**, **Remove**) and its settings below the timeline (duration in minutes, and skipping it for now). Clicking anywhere else, or Esc, lets go of it. Tabs across the top switch between playlists. Double-click a tab to rename it. Zoom with the buttons, pinch, or ⌘/Ctrl + wheel. While dragging, a glowing gap shows where the clip will land.

### Apps (`/apps`)

Your app instances on the left, with live thumbnails, and **New app** grouped by category. The middle shows a preview that updates as you type. Switch it between **E-ink** (exactly what the panel shows) and **Original** (the full-colour render at 2×, before it's reduced to 1 bit). On the right are the app's settings, with **Show now**, **Add to the show**, **Duplicate** and **Delete**. Each app's settings name where its data comes from, and show a **Mock data** chip while it's running on stand-in content.

Some apps take a few seconds the first time, because they fetch before they can draw: Stocks asks Massive for movers, closes and company names and logo.dev for logos; Crypto asks CoinGecko and Trust Wallet. While a preview renders, the panel shows an e-ink loader with "Loading Stocks…" (or a small "Updating…" pill over the current picture when you change a setting). The loader only appears after a moment, so fast renders don't flicker. If a render fails, the panel says so instead of staying blank. Everything that doesn't change is cached after the first render.

Every app has **Fill**. It sets the main text as large as it can be while it still sits on the panel, and puts a small label in the top-right corner (close enough to read up close, out of the way of the big type). The size steps down a little when that pulls a short last word up onto the line above, and anything that still will not fit is cut, so type never runs off the panel.

| App | Category | Data from | Key | New frame |
|---|---|---|---|---|
| Clock (Small / Medium / Large / XL / Fill, 12/24-hour, date; doodles: pick any number of your drawings, and a few at random are scattered around the time, a new draw every minute, hour or day) | Clocks | This device's clock, your drawings | — | every minute |
| AI Clock (a poem about the time; editable prompt with `{time}`, `{timezone}` and `{date}`; Standard, Large or Fill) | Clocks | Groq | `GROQ_API_KEY` | every minute by default; any number of minutes (from a minute of the hour, like :59) or hours (from a time of day, like 08:30) |
| Word of the day (Standard, Clean or Fill) | AI | Groq | `GROQ_API_KEY` | daily (adjustable) |
| Fun fact (opens on Fill, with "Did you know" in the corner) | AI | Groq | `GROQ_API_KEY` | hourly (adjustable) |
| Haiku (knows the season and time of day; Standard, Clean or Fill) | AI | Groq | `GROQ_API_KEY` | hourly (adjustable) |
| Quote of the day (Standard, Clean or Fill; Fill puts the author in the corner) | AI | Groq | `GROQ_API_KEY` | daily (adjustable) |
| Custom AI (any prompt, any layout; Standard, Clean or Fill. Clean and Fill set the reply as big as it fits; Fill keeps the title in the corner) | AI | Groq | `GROQ_API_KEY` | hourly (adjustable) |
| New York Times (lead story and photo, 7 sections; Poster, Clean, Classic, Title or Fill) | News | NYT RSS feeds | — | 15 min |
| Wall Street Journal (latest story and photo, 7 sections; Poster, Clean, Classic, Title or Fill) | News | WSJ RSS feeds (Dow Jones) | — | 15 min |
| Techmeme (top story, or the top 3; Poster, Clean, Classic, Title or Fill) | News | techmeme.com "Top News" column | — | 15 min |
| Custom news (any news site from its address: its latest story, or the one leading its front page; Poster, Clean, Classic, Title or Fill) | News | the site's feed or front page | — | 15 min |
| Crypto (up to 4 of 10 tokens, USD/EUR; Standard or Fill) | Stocks & tokens | CoinGecko prices, Trust Wallet logos | — | 5 min |
| Stocks (top gainers or losers; Standard or Fill) | Stocks & tokens | Massive, logos from logo.dev | `MASSIVE_API_KEY`, `LOGO_DEV_TOKEN` (logos) | 15 min |
| Photos (your photos one at a time, as framed on the Photos page: the ones you pick, in the order picked, or all of them; in order, shuffled so each comes up once a round, or On this day: the ones taken on today's date in any year, and all of them on a day with none; optionally the name, the date taken, both, or, once a photo says where it was taken, the place or the place and month ("Braga – Jan 2025") in the corner. Places come from the photo's GPS: the server asks OpenStreetMap's Nominatim for the town, once per spot, and keeps it) | Photos | Your photos, and OpenStreetMap for places | — | every minute, 5 or 15 minutes, hourly or daily (15 min by default) |

Details per source:
- **Groq**: `openai/gpt-oss-20b` by default (`GROQ_MODEL` to change it). Each AI app has a model picker filled from Groq's live model list. The same prompt in the same period is asked once. A key Groq rejects counts as missing until the server restarts.
- **NYT**: `rss.nytimes.com/services/xml/rss/nyt/<Section>.xml`. The first item of `HomePage` is the story leading the front page.
- **WSJ**: `feeds.content.dowjones.io/public/rss/<Feed>`. There's no front-page feed, so it shows the newest item in the section.
- **Techmeme**: parses the homepage's "Top News" column, because the RSS feed is newest-first rather than ranked.
- **Custom news**: paste a site's address (or a feed's). For **Latest** it finds the site's feed, from the page's `<link rel="alternate">` or the usual places (`/feed`, `/rss`, `/rss.xml`…), and shows its first item. For **Top of the page** it takes the first link on the front page that reads like a headline. Each falls back on the other. The summary, photo and site name come from the story's own page (`og:` tags) when the feed doesn't have them. Only the public internet: addresses at home (the Pi, the router, the tailnet) are refused, after DNS and on every redirect, and pages over 5 MB are cut off. Title is every news app's headline-only style. Fill is the headline alone, as large as the panel allows, with the paper's name in the corner.
- **CoinGecko**: the free `simple/price` endpoint, one call for all tokens and both currencies, shared for a minute. Logos come from `assets-cdn.trustwallet.com/blockchains/<chain>/info/logo.png` for a chain's own coin, or `/<chain>/assets/<address>/logo.png` for a token on it.
- **logo.dev**: company logos by ticker (`img.logo.dev/ticker/<SYMBOL>`), fetched once each and dithered into the badge's rounded square. Without `LOGO_DEV_TOKEN`, or for a ticker logo.dev doesn't know, Stocks shows the drawn ticker badge.
- **Massive**: live top movers on the Starter plan and above. On the free plan, it works out the previous session's movers from daily closes (stocks over $5 that traded over a million shares).

Every source keeps its last good result if a fetch fails. The news apps read unofficial public feeds and pages, and only ever use the headline, summary, byline and photo.

### Photos (`/photos`)

The house's photos, ready to use. **Add photos** (or drop them anywhere on the page) adds as many as you pick, each kept at up to twice the panel's width on its short side so there's detail to crop into. Each remembers when it was taken, from the camera's EXIF (or else the file's date), shown under its name. HEIC photos open in Safari, and iPhones send JPEGs; other browsers can't open HEIC, and say so. Tap one to frame it on the panel, as in Draw's **Move**: drag to move it, pinch, scroll or pull a corner to crop in or show more, drag just outside a corner to turn it; near the middle it snaps to the centre, with a line showing which way. **Fill** covers the panel edge to edge, **Whole** shows all of it with paper around, and **Turn** (↻) turns it a quarter (staying whole if it was). **Save as version** keeps the framing as a photo of its own (Beach 2, Beach 3…), to frame the same picture another way: a close crop and the whole thing. **Photo / E-ink** switches between the picture and what the panel will show. The framing saves as you go, and is what everything else uses: **Show now** (or **Ask to show**), **Add to show**, playlists, and the **Photos** app. **Draw on it** starts a drawing with the photo under it. Only the person who added a photo, or an admin, frames or deletes it. **Delete** asks first: the photo also comes out of every playlist and the show.

### Draw (`/draw`)

A drawing board the size of the panel. Pens, eraser, undo and swatches come from drawesome. **Text** (or `T`) switches to typing: click to add text, drag to move it with centre guides, pull a corner to scale it. **Ink / E-ink** previews the drawing as the panel will show it, with the swatches cut down to black and white. **Save** (⌘S) stores it on the server. **Photo** puts one of the house's photos (framed as it is in Photos) or a picture from your phone or computer under the drawing, filling the panel and dithered for e-ink; draw or type on it, or send it as it is. The photo's card in the bar has **Move**, which works as in Figma: drag the photo to move it, drag a corner to resize it, drag just outside a corner to turn it to any angle (Shift for 15° steps), or pinch and twist with two fingers; near the middle it snaps to the centre, with guide lines. **Whole** fits all of it on the panel, and ↻ turns it a quarter. **Remove** takes it off. **Open** saves and opens its page in a new tab, which has **Open in Draw** to come back to it, and a big **Back** button. **Show now** saves and puts it on the panel ahead of the program, for as long as the list beside it says (1 minute to 3 hours, 5 minutes unless you pick otherwise; it remembers your pick), then the program carries on. **Gallery** reopens or deletes saved drawings, or puts one on the panel for that long. The draft autosaves in the browser. Coming back to Draw starts a new canvas, unless the last drawing has changes you haven't saved.

### People (`/people`)

Who's knocking (for the household and admins, with **Let in**, **As a guest** and **Not now**), you (**New look**, **New PIN**, **Sign out**), everyone else with a green dot if they're around now, and what's happened lately (not for guests). Admins also get **Invite someone** and **Manage people**.

### Manage people (`/people/manage`)

Admins only. Everyone in the house with their role (**Admin**, **Household**, **Guest**) and **Remove**; below, who was removed, with **Let back in** and **Delete everything**. Signing in, knocking and joining (`/join/<code>`) happen on the front door before any of this.

### Log (`/log`)

Everything people did, newest first, with a filter per person. The Dashboard's **Lately** card shows the last few.

### The Pi (`/pi`)

How the Pi is doing, from the face menu: the temperature now and its average for the day, Wi-Fi, free memory and disk, how long it's been up, whether the panel client runs, and the version. A card that needs a look turns amber, one where something's wrong red (throttled or 75 °C and up, weak Wi-Fi, little memory or disk, the panel stopped, a failed update), and a line above them says "All good" or names them. Admins can restart the panel client or the whole Pi from there; each asks first, and the page waits for the Pi to come back. The chart shows a day, or **7 days**, **30 days** or **1 year** with each day's (a year: each week's) low-to-high and its average; click a bar to open it. Below, the day's temperature from the health check (every 15 minutes), against the 80 °C where the Pi slows itself down, and the server's, panel's and nightly update's log lines, newest first, with a filter per service and **Problems only**. Pick any earlier day the journal still has. Search the logs, on that day or over a range of days (**7 days**, **Everything**, or any two dates); what you searched for is marked in each line. If the Pi keeps its journal in memory only (no `/var/log/journal`), the page says so: a restart then forgets the days before. Not for guests. Off a Pi, as in `bun dev`, it shows sample readings.

### Image page (`/i/:id`)

A saved drawing on its own, to look at, drag out or download.

### `/live`

What the panel shows right now, as a 1-bit PNG. Open it in a tab to watch it.

## The interface, e-ink first

The web app looks like the device it drives: the panel sits in a wooden frame on a shelf, and the page dims after sunset. A few pieces carry the e-ink feel and are shared:

| Piece | Where | What it does |
|---|---|---|
| `EinkImage` | Dashboard, Playlist | Swaps the live picture with a full e-ink refresh, in hard steps. The new picture is decoded first, so the flash never lands on a blank frame. Reduced motion: a plain swap. |
| `Blocks` | Apps preview | The loader: a 3×3 grid of rounded "pixels" flipping out of step between paper, ink and a dithered ghost, in hard steps. |
| `LiveLink` | Every page | A live thumbnail of the panel with "Open /live" under it. All live views in a tab share one long-poll. |
| `FloatingMenu`, `MenuItem` | Playlist clips, Dashboard sequence | Small action menus on the theme's surface, with icons and a separate, red **Remove**. |
| `LightSwitch` | Every page | Light and dark follow the sun; a flip holds until the next sunrise or sunset. |
| Sound (`sound.ts`, `paper.ts`) | Every page | It sounds like what it's made of: paper, pencils and a wooden frame. Every press, switch, tab, menu, link and keystroke makes a small sound, each option in a row has its own note, and so do outcomes: saved, on the panel (it refreshes, then a chord), didn't work, someone at the door (they knock). **Sound** in your face's menu turns it off or down on this device. |
| E-ink / Original | Apps preview, Draw (Ink / E-ink) | See exactly what the panel will show, or the full-colour version. |

## The panel's contract

| Request | Returns |
|---|---|
| `GET /live` or `/live.png` | 1-bit PNG, 800×480 |
| `GET /live.bin` | 48,000 bytes: 1 bit per pixel, MSB first, 1 = white, rows top to bottom |

Response headers:
- `ETag`: changes only when the pixels do.
- `X-Next-Change`: seconds until the frame changes by itself, if it will.
- `X-Sleep-Until`: while asleep or away, when the panel wakes (ms since epoch); `0` while away with no date set.
- `X-Source`: what's on air, as `app:<id>`, `image:<id>`, or `invite` while an invite is up (not its code: `/live` is open to the whole network); a new one is a new picture. The client also treats a frame as a new picture when a quarter or more of its pixels change (a Photos app's next photo), and flashes black before drawing a new picture with a full refresh, so nothing of the old one stays; smaller changes, like a clock's minute, get partial refreshes.
- `X-Source-Name`: its name, URI-encoded (names can have accents), for logs.
- `X-Show-Now`: while a Show now or an invite holds `/live`, when it ends (ms since epoch). A new value means someone just sent this picture: the panel client flashes black, then draws it with a full refresh, even when it's already up.

Long-poll: send `?wait=1` with `If-None-Match: <etag>`. The server holds the request for up to 55 s and answers as soon as the frame changes, or with `304` if it didn't. A `204` means keep the last picture (asleep with "keep last picture"). Requests without `?e=` count as a display checking in, which the dashboard shows. The web app's own previews add `?e=`.

## API

| Method and path | What it does |
|---|---|
| `GET /api/hello` | The sign-in screen: whether the house is set up, who's in (faces), the PIN pad's keys, the faces and colours to pick from, and who this device is signed in as. `?wait=1` long-polls (the knocking screen). |
| `POST /api/hello/setup`, `POST /api/hello/knock` | Set up the house as its first admin, or knock (`{ name, face, color, secret, invite? }`; a working `invite` lets you straight in). Both sign this device in. |
| `POST /api/hello/in`, `POST /api/hello/out` | Sign in (`{ id, secret }`; a miss answers `401` with `triesLeft` and `lockedUntil`) or out. |
| `GET /api/hello/invite/:code` | Whether an invite still works, who sent it, and the `role` it lets in as. |
| `PATCH /api/me` | Your name, face, colour or PIN (`secret`, four digits as strings). |
| `DELETE /api/people/:id/everything` | Admins: delete someone removed, with their drawings, apps, playlists and log lines. Answers with what went (`deleted`). |
| `PATCH /api/people/:id`, `DELETE /api/people/:id` | Let someone knocking in (`{ status: "in", role?: "member" \| "guest" }`; household and admins), or, admins only, remove (`{ status: "out" }`) and change roles (`{ role: "admin" \| "member" \| "guest" }`); delete is Not now, for someone knocking. |
| `POST /api/invites`, `PATCH /api/invites/:code`, `PUT`/`DELETE /api/invites/:code/panel`, `GET /api/invites/:code/qr.svg` | Admins: a 10-minute invite (`{ origin, role?: "member" \| "guest" }`), changing its `role`, putting it on the panel for 2 minutes or taking it off, its QR code. |
| `POST /api/asks`, `POST /api/asks/:id/yes`, `DELETE /api/asks/:id` | A guest's Show now: ask (`{ source, forS?, from? }`); the household says yes (it goes live for `forS`) or Not now (delete), and the guest can take it back (delete). |
| `GET /api/log?before=&person=&limit=` | The log, newest first. Not for guests. |
| `POST /api/pi/restart` | Admins: `{ what: "panel" }` restarts the panel client, `{ what: "pi" }` the Pi (it answers first). Needs the install's sudo rule; a Pi installed before it is asked to `paper:update`. |
| `GET /api/pi?day=&span=&from=&to=&q=&service=&problems=1&before=&limit=` | The Pi's readings now, `day`'s health checks, and its services' log lines from `from` to `to` (both `day` by default), newest first; `q` looks for words in any case. For the next page, pass the answer's `cursor` as `before`: it's where the read stopped, so a page with no lines (everything filtered out) can still say `more`. `span=week`, `month` or `year` adds `days`, a summary a day (average, low, high, checks, hot ones) for the 7, 30 or 364 days up to `day`; days that are over are read from the journal once and kept. Days are `YYYY-MM-DD` in the Pi's time zone, today by default, and `tz`, `dayStart` and `dayEnd` give that time zone and the day's bounds. Not for guests. |
| `GET /api/state`, `GET /api/state/wait` | Everything the app shows: on air, show, playlists, clips, sequence, night, you, people, guests' asks, the last few log entries (none for guests). `wait` long-polls up to 25 s. |
| `GET /api/images`, `GET /api/images/:id` | Saved drawings and photos (`kind`: `drawing` or `photo`); one with its scene. |
| `GET /api/images/:id/:kind` | `png`, `mono` or `bin` file. |
| `PUT /api/images/:id`, `DELETE /api/images/:id` | Save (multipart: `scene`, `png`, `mono`, `bin`, and `kind: photo` for a new photo; a saved image keeps its kind) or delete. |
| `GET /api/apps/catalog` | App kinds: name, category, source, settings fields, defaults, mock. |
| `GET /api/apps`, `POST /api/apps` | Your app instances; create one (`{ kind, name?, config? }`). |
| `GET`, `PATCH`, `DELETE /api/apps/:id` | One instance. |
| `GET /api/apps/:id/:kind` | Its current frame: `png`, `mono` or `bin`. |
| `POST /api/apps/preview` | Render unsaved settings (`{ kind, config, original? }`); `original` returns the colour render at 2×. |
| `GET /api/frame/:kind/:id?at=` | A drawing or app as it will look at a given time (the dashboard's sequence). |
| `POST`, `PATCH`, `DELETE /api/slides…`, `PUT /api/slides/order` | Playlist clips. |
| `POST`, `PATCH`, `DELETE /api/playlists…`, `PUT /api/playlists/order` | Playlists. |
| `POST`, `PATCH`, `DELETE /api/show…`, `PUT /api/show/order` | Show entries, durations, on/off, repeats. |
| `PUT /api/live` | Show a source now (`{ mode: "pin", source, forS }`, for `forS` seconds, 15 minutes if left out) or go back to the loop (`{ mode: "rotate" }`). |
| `PUT /api/party`, `DELETE /api/party` | Start a party (`{ playlistId, until }`: the playlist it starts from, or `null`, and when it ends, in ms since epoch, kept to the next morning), or while one is on, change its end; or end it now. Household and admins. |
| `POST /api/party/clips`, `DELETE /api/party/clips/:id`, `POST /api/party/clips/:id/next` | Add something of the house's to the party, to play next (household); take something out (whoever added it, or the household); play something again, next (anyone at the party). |
| `PUT /api/party/order` | Sort what's coming up (`{ ids }`: the clips after the one on air, in order); household. |
| `POST /api/party/clips/:id/now` | Put something from the party on the panel now; what it interrupts plays right after. Household. |
| `PUT /api/party/images/:id` | A drawing or photo made at the party (multipart, as `PUT /api/images/:id`, plus `photo: 1` for a photo): kept with the party, not in the library, and played next the first time. |
| `GET /api/parties`, `GET /api/parties/:id` | Parties that are over, newest first; one party's story. |
| `PUT /api/sleep` | Night and away: `{ enabled, start, end, screen: "moon" \| "blank" \| "off", away, back: "YYYY-MM-DD" \| null }`. Any subset. |

Edits answer with the whole new state, so the UI never drifts from the server. Without a session, `/api` answers `401`; changing something that isn't yours, an admin's setting, or anything outside a guest's list as a guest, `403`; past the hour's allowance, `429` with `retryAt`.

## Configuration

`.env` at the repo root (see `.env.example`):

| Variable | For |
|---|---|
| `GROQ_API_KEY` | AI apps and AI Clock. Without it they show stand-in text. |
| `GROQ_MODEL` | Default model for AI apps (`openai/gpt-oss-20b`). |
| `MASSIVE_API_KEY` | Stocks. Without it the app shows stand-in movers. |
| `LOGO_DEV_TOKEN` | logo.dev publishable key (`pk_…`) for company logos in Stocks. Without it, ticker badges. |
| `PORT` | Server port (5194). |
| `WEB_PORT` | A second port to serve on, if free; the Pi's install sets 80. |
| `DB` | SQLite file (`apps/server/data/imagegen.db`). |

The server reads `.env` when it starts, so restart it after changing keys.

## License

[MIT](LICENSE). The Waveshare driver in `apps/panel/waveshare_epd` keeps its own MIT notice.
