# Developing Hellbound 604

The game is three.js bundled into one HTML file, inside a small Android WebView app.

- [Build it](#build-it)
- [Building and releasing on GitHub](#building-and-releasing-on-github)
- [How it fits together](#how-it-fits-together)
- [How co-op works](#how-co-op-works)
- [Rebuilding the characters](#rebuilding-the-characters)
- [Changing what the bosses say](#changing-what-the-bosses-say)
- [Tests](#tests)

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

The app targets Android 14 and is packed as an APK. Google Play would need a newer target and an app bundle.

## Keeping it fast

`LV` in `src/gfx.js` is what each Graphics setting starts from, and `STEP` is the list the game walks down when a phone cannot hold about
45 frames a second. The step that held is remembered on the phone; the player's setting is never changed. **Settings > Show speed**
prints frames a second, the step, the drawing size, time spent on game logic and drawing, and the graphics chip.

The city is merged into large blocks, placed once and then left out of the per-frame updates. Anything in it that moves must be listed in
`gfx.js` next to `still`, or it will appear frozen; `npm test` checks this, and that no street takes too many pieces to draw.

## Building and releasing on GitHub

Every change to the game on `main` is built, tested and packed by [the build workflow](../.github/workflows/build.yml). The APK is
at the bottom of each run's page under **Artifacts**.

To publish a version:

1. Raise `versionCode` and `versionName` in `android/AndroidManifest.xml`, and add a section to `CHANGELOG.md`.
2. Go to **Actions > Build the APK > Run workflow**, tick **Publish**, and run it.

Publishing needs one repository secret, `SIGNING_KEY`: the keystore as base64 text (`base64 -w0 key.jks`). Add `KEY_PASS` too if the
keystore has its own password. Without the secret, builds are signed with a throwaway key and cannot be published. A copy of the
project with its own key must also change the fingerprint in `.github/pack.sh`.

## How it fits together

| File | Job |
|---|---|
| `src/main.js` | Game loop, player, combat, levels, menus, HUD, sound |
| `src/data.js` | All the numbers: weapons, combo steps, abilities, upgrades, enemies |
| `src/clip.js` | The 10-second clip recorder: rolling video and sound store, MP4 on tap |
| `src/guns.js` | Puts the eight firearms together: moving parts, glass, what glows |
| `tools/armoury.py`, `tools/gunkit.py` | The guns' shapes: real solids cut and bevelled with Blender (`bpy`) and `manifold3d`. `tools/armoury_preview.py <name>` draws one |
| `src/optics.js` | Coated glass for the sights, and what you see when you look through it |
| `src/actors.js` | Blades, the bear, ice, shards, tracers and the blade trail |
| `src/rig.js` | Characters: skinning, poses, the skin and cloth material, zombies, bosses |
| `src/figs.js` | Unpacks the models and their textures |
| `src/world.js` | The city, landmarks, collision, street names and pathfinding |
| `src/gore.js` | Blood, chunks and limbs |
| `src/voice.json` | The bosses' recorded lines, made by `tools/sound.py voice` |
| `src/sfx.json` | Every other recorded sound, made by `tools/sound.py sfx` |
| `src/doll.js` | Falling bodies |
| `src/dead.js` | The dead as opponents: gaits, crowding, blows, lunges and grabs, wounds, falls, champions, horde nights. `TUNE` at the top holds the numbers |
| `src/jobs.js` | Calls for help and the daily challenge |
| `src/story.js` | The story: ten chapters, their people, props and radio lines, and how friends share a step. `CH` holds every chapter as plain data; `K` is how each kind of step plays |
| `src/steam.js` | Manhole steam |
| `src/festive.js` | Holiday hats and lights |
| `src/gfx.js` | Renderer: wet-street reflections, bloom, colour grade, frost, upscaling to the screen's own resolution |
| `src/net.js` | The co-op mesh (WebRTC data channels) |
| `android/` | The app shell: a full-screen WebView, plus `Lan.java`, which finds nearby phones over Wi-Fi |
| `tools/people.py` | Builds the characters into `src/people.json` |
| `src/city.js` | Walls, windows, shopfronts and cars: materials worked out per pixel from sizes in metres |
| `src/arms.js`, `tools/arms.py` | Finished weapons: unwraps the guns from `tools/armoury.py`, paints wear, grime and engraving, and packs the scanned blades into `src/arms.json`. Needs `trimesh embreex xatlas fast-simplification` |
| `src/bear.js`, `tools/bear.py` | The spirit bear: sculpted shape in `src/bear.json`, fur grown in layers when drawn |
| `src/ice.js` | Ice, crystals, splinters and claw marks |
| `src/powers.js` | Spirit powers, and the abilities that open later: Blizzard, Ice spears, Bear leap |
| `src/music.js`, `src/synth.js` | The score and the city's sound, and the instruments, made at start-up |
| `src/gunfx.js` | How guns feel: flash, smoke, cases, kick, impacts, wounds |
| `src/storm.js`, `src/smash.js`, `src/boom.js`, `src/copter.js` | Weather and rare sights, things that break, explosions, the helicopter |
| `src/lux.js` | What Best adds to the light: lamps, corners, lit air, streaks on wet ground |
| `src/gait.js`, `src/hands.js` | Feet that stay planted, and the weight of the weapon in first person |
| `src/skin.js`, `src/wardrobe.js` | Skin, hair and cloth, and who wears what |
| `src/ground.js` | Sand, grass, roads, water and shorelines |
| `src/dress.js`, `src/roofs.js`, `src/marks.js` | What hangs on walls, stands on roofs and marks buildings |
| `src/cold.js`, `src/frost.js`, `src/noise.js` | Light and breath of the special moves, frost, and noise shared by shaders |
| `src/force.js` | The force each sword swing throws: crescents, ring, the finisher's blade and the split street |
| `tools/drape.py` | Hangs each garment on its body as cloth in Blender (`pip install bpy`). `tools/people.py` calls it and bakes the folds; results are kept in `/tmp/drape` |
| `src/moves.js`, `tools/moves.py` | Animation clips retargeted to this game's skeletons into `src/moves.json`, and the player that blends them |
| `src/kit.js`, `tools/kit.py` | Real window sections on nearby brick buildings. Shapes in `src/kit.json`; the materials are `kitMat` in `src/city.js` |
| `tools/city.py`, `tools/city_art.py`, `tools/city.c` | Make the city's pictures into `src/city.json`: brick, concrete, asphalt, signs, graffiti, lit rooms, sky |
| `geo/osm.py`, `geo/cities.py` | Turn OpenStreetMap extracts of the other four cities into `src/cities.json`. `python3 geo/osm.py /tmp/osm *.osm`, then `python3 geo/cities.py /tmp/osm` |
| `src/reload.js` | One description of a reload (hand, magazine, action, how the gun is held) used by the first-person hands, the body, and co-op players. |
| `src/film.js`, `src/film.webm` | The opening film: the player with its subtitles, and the finished video. It was drawn in Blender with the game's own characters. The build copies it to `dist/`, and `apk.sh` packs it next to the page. Add `?dev&intro` to the address to see it while developing. |
| `src/parks.js` | Downtown's own parks and what stands in them. Outlines come from `geo/parks.py` as `src/parks.json` |
| `src/park.js` | Stanley Park and the seawall: granite, path, cliffs, forest, the sights. The land comes from `geo/park.py` as `src/park.json` |
| `src/local.js` | What each of those cities is built of: houses, walk-ups, plazas, warehouses, malls, offices, and how their blocks are paved |
| `src/rail.js` | The SkyTrain in those cities: track, columns, train, platforms and roof swept along the real line, and the street-level halls |
| `src/suburbs.js` | Builds those cities from `src/cities.json`: buildings, parks, parking lots, bridges, landmarks, the North Shore ridge, boss gates |
| `geo/prep.py` | Turns city block outlines into `src/geo.json` |

Each zombie has two models, a detailed one for up close and a light one for further away. Trees and cars work the same way.

The world is drawn at up to 2.4x (Best), 1.85x (Balanced) or 1.25x (Fast) the page size, then upscaled and sharpened to the
screen's real resolution. `pace()` in `src/main.js` lowers that a step when frames are slow and raises it again later; it
never changes the saved setting.

To tune the game, start with `src/data.js`.

## How co-op works

Phones on one network find each other with UDP broadcasts, then link directly with WebRTC data channels. There is no server.

Each place (downtown and the four boss areas) is its own world. The players in one place share it, and one of their phones
runs its zombies. If that phone leaves, another takes over. Everyone keeps their own influence, so a zombie can follow one
player and go for another. Influence does not apply in the boss areas.

Messages from other phones are never trusted: numbers are clamped, unknown messages are dropped, and the number of links is
capped. `test/fuzz.py` checks this. When a message changes shape, raise the `HB6` prefix in `src/net.js` so versions do not mix.

## Rebuilding the characters

`src/people.json` is already built. To change someone, edit `tools/cast.py` and run `npm run people`, or name the ones to rebuild:
`python3 tools/people.py hero fist`. The top of `tools/people.py` lists what it needs, including where to get the MakeHuman models.

| File | Job |
|---|---|
| `tools/cast.py` | Who is who: build, face, clothes, hair, wounds |
| `tools/people.py` | Shapes the body, fits the clothes and the skeleton, bakes the textures, trims the model |
| `tools/paint.py` | Skin, rot, blood, cloth and hair |
| `tools/gear.py` | Hats, vests, belts and the hero's kit |
| `tools/beast.py` | The bosses' heads, outfits and fur |

Skins are stored as KTX2 files packed with Basis Universal (`tools/pack.mjs`, which needs the `ktx2-encoder` package; the top of
`tools/people.py` says where). The game unpacks them into whatever its graphics chip reads directly: ETC2 on phones, BC on desktops,
plain pixels if neither is there. They stay packed in graphics memory, about 45 MB for everyone. See `src/figs.js`.

`src/city.json` works the same way and is already built. `python3 tools/city.py brick signs` remakes just those; the top of the file
lists what it needs. Wall slopes are stored with x in the colour channels and y in alpha, because the packer keeps those two apart.

Edges are smoothed by an FXAA pass in `src/gfx.js`, before the picture is scaled up to the screen.

Only assets on MakeHuman's own CC0 list are allowed; `people.py` refuses anything else.

## Changing what the bosses say

The lines are in `src/data.js`. After changing one, run `tools/sound.py voice` to record it again; the top of that file says what it needs.

## Tests

`npm run test:parts` runs the longer checks of the zombies, the breaking city, the story, the sound and the guns.

The tests drive the real game in headless Chromium. They need Python and `pip install playwright pillow`, then
`playwright install chromium`. Run `npm run build` first.

| Script | Checks |
|---|---|
| `npm test` (`test/regress.py`) | Past bugs: damaged saves, lost upgrades, host handover, leaks, influence rules, police ammo, gore, voices, buttons covered on small phones. Fails loudly |
| `test/rules.py` | Trigger types, ballistics, vests, reloads, districts, influencers, combo, old saves |
| `test/playthrough.py` | A bot plays the whole game, level 1 to Kilo, and prints how long each part takes |
| `test/boss.py` | A bot with a level 50 build fights Kilo |
| `test/areas.py` | A bot clears each area and beats its boss |
| `test/events.py` | Horde nights, party moments, and an area boss with three linked players |
| `test/dead.py` | The dead as opponents: crowds, fair attacks, grabs, falls, crawling, climbing, champions, horde nights |
| `test/seawall.py` | A bot walks all of the seawall, finds every sight, and the walk is remembered |
| `test/locked.py` | The app asks for no storage permission, the page cannot reach the internet, and only the hand-run publish job may write to the repository |
| `test/fuzz.py` | Hostile co-op messages and Wi-Fi noise cannot freeze, corrupt or script the game |
| `test/story.py` | A bot plays all ten story chapters; failing, saving, old saves, replays, radio layout, three linked players, hostile messages. Name parts to run only those: `bot rules coop fuzz` |
| `test/soak.py` | Long sessions: memory and scene size stay level |
| `test/codes.py` | Pairing two phones by pasted codes |
| `test/coop.py` | Three linked players, shared labs and boss, host leaving |
| `test/touch.py` | Touch movement and SkyTrain travel |
| `test/readme.py`, `test/guns.py`, `test/figures.py`, `test/renders.py`, `test/scenes.py`, `test/bosses.py`, `test/gore.py`, `test/influence.py`, `test/specials.py`, `test/market.py`, `test/banner.py` | Pictures of the models and the README images |
