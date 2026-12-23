# Hellbound 604

An open-world zombie shooter set in downtown Vancouver, for Android. You are a lone operator with a runic sword, a
spectral polar bear and whatever guns you have earned so far. The dead are folded over on every corner, and the ape who
made them that way is waiting at the docks. He only comes out for a level 10 player.

It is an experiment, not a finished product. It runs offline, and up to a few friends can play together phone to phone
with no server.

![The hero](docs/hero.jpg)

## What is in it

- **Downtown Vancouver**, built from the city's real block outlines: Gastown and the steam clock, Canada Place, the
  Lions Gate Bridge, the North Shore mountains and more. SkyTrain stations work as fast travel.
- **First or third person**, switched with one button.
- **A four-hit sword combo**: slash, backhand, rising cut, then a spinning finisher that hits all around you and freezes
  whatever it touches.
- **Five guns that unlock as you level.**
- **The bear.** When your meter is full he freezes everything in sight, then claws through it until it shatters.
- **Ten levels with upgrades**, five labs to destroy, supply caches and a boss fight against Kilo.
- **Offline co-op** over a phone-to-phone mesh. If the host leaves, another phone takes over.
- **Customization**: blade, blade edge, gun, gun mod, ability, bear move, coat, hair and aura colour.

![The four-hit combo](docs/combo.jpg)

### Guns

| Gun | Unlocks | Trigger | Good for |
|---|---|---|---|
| Service pistol, 9 mm | Level 1 | One shot per tap | Quick reloads |
| Pump shotgun, 12 gauge | Level 2 | One shot per tap, then pump | Doorways and crowds up close |
| Submachine gun, 9 mm | Level 4 | One shot per tap, as fast as you can tap | Running fights |
| Sniper rifle, .338 | Level 6 | Bolt action, zoom scope | Shooting through a whole line |
| Service rifle, 5.56 | Level 8 | Fully automatic, 3.4x style optic | Everything else |

Each gun keeps its own ammo.

![The five guns](docs/guns.jpg)
![Guns in first person](docs/firstperson.jpg)

## Controls

| Action | Touch | Keyboard and mouse (for testing in a browser) |
|---|---|---|
| Move | Left thumb | WASD |
| Look | Drag on the right | Mouse |
| Attack | Big red button. Tap or hold for the combo, drag from it to aim | Left click |
| Heavy swing, or aim down sights | Sight button | Right click |
| Swap blade and gun | Gun button | Q |
| Next gun | Tap the gun's name, top right | G |

## Build it

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm ci
npm run build     # writes dist/index.html, the whole game in one file
```

Open `dist/index.html` in a desktop browser to try it.

For the Android app (Ubuntu or Debian):

```bash
sudo apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java default-jdk-headless
npm run apk       # writes Hellbound604.apk
```

The first run creates a test signing key at `android/key.jks`. It is ignored by git. **Keep that file**: Android only
installs an update over an existing copy if both were signed with the same key. To use your own key, set `KEYSTORE` and
`KEY_PASS`; its key alias does not matter if the keystore holds one key.

The app needs Android 8.0 or newer.

## How it fits together

| File | Job |
|---|---|
| `src/main.js` | Game loop, player, combat, levels, menus, HUD, sound |
| `src/data.js` | All the numbers: weapons, combo steps, abilities, upgrades, enemies |
| `src/guns.js` | The five firearms and their moving parts |
| `src/actors.js` | Blades, the bear, ice, shards, tracers and the blade trail |
| `src/rig.js` | Characters: skinning, poses, the hero's face, zombies, Kilo |
| `src/world.js` | The city, landmarks, collision, street names and pathfinding |
| `src/gfx.js` | Renderer: wet-street reflections, bloom, colour grade, frost |
| `src/net.js` | The co-op mesh (WebRTC data channels) |
| `android/` | The app shell: a full-screen WebView, plus `Lan.java`, which finds nearby phones over Wi-Fi |
| `tools/sculpt.mjs` | Sculpts the characters into `src/figs.json` |
| `geo/prep.py` | Turns city block outlines into `src/geo.json` |

To tune the game, start with `src/data.js`.

### Co-op

One phone runs the zombies and shares them with the others. Phones on the same Wi-Fi or hotspot find each other in the
Co-op tab; if they do not, pair them with a code or QR. No internet or account is involved.

### Rebuilding the characters

`src/figs.json` is already built. If you change `tools/sculpt.mjs`, run `npm run figures`, or name the ones to rebuild:
`node tools/sculpt.mjs hero,fist`. The head comes from `tools/head.json`, which `tools/head/head.py` makes from the
[MakeHuman](https://github.com/makehumancommunity/makehuman) base mesh and targets.

## Tests

The tests drive the real game in headless Chromium. They need Python and `pip install playwright pillow`, then
`playwright install chromium`. Run `npm run build` first.

| Script | Checks |
|---|---|
| `test/rules.py` | Trigger types, gun unlocks, combo order and timing, old saves |
| `test/playthrough.py` | A bot plays from level 1 |
| `test/boss.py` | A bot with a level 10 build fights Kilo |
| `test/coop.py` | Three linked players, shared labs and boss, host leaving |
| `test/touch.py` | Touch movement and SkyTrain travel |
| `test/guns.py`, `test/figures.py`, `test/renders.py` | Pictures of the models and the README images |

## Known limits

- It has been tested in a desktop browser engine, not on a range of real phones, so frame rate and load time will vary.
  Lower the quality in Settings if it stutters.
- Co-op was tested with three simulated players, not with real phones on real Wi-Fi.

## Credits

See [CREDITS.md](CREDITS.md). No licence has been chosen for this project's own code yet, so by default all rights are
reserved by its owner.
