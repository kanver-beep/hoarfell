# Hoarfell

A minimalist action RPG set in snowy mountains and valleys. The lanterns on the pass have gone out, and the cold has started wearing the people it caught. Climb the pass, relight three lanterns and face the Tollkeeper.

**[Play it in your browser](https://kanver-beep.github.io/hoarfell/)**

![The hero beside a lit lantern on a snowy ridge at dusk](docs/screenshot.jpg)

This is a short demo. It runs in the browser and needs WebGL 2.

## Controls

| Key | Action | Key | Action |
|---|---|---|---|
| A / D | Walk | L | Guard, tap to parry |
| Space | Jump | Shift | Dodge |
| S | Slide, crouch | F | Ridge wave |
| J | Strike, hold to charge | Q | Drink tea to heal |
| K | Heavy blow | E | Talk, light, rest |

Escape pauses. Gamepads and touch screens work too.

## Fighting on a slope

- The ground is one continuous curve, and everything in the game follows it.
- Blows from uphill hit harder and throw enemies further. Blows from below do less.
- Steep snow is fast snow: slide on your shield, strike while sliding, or jump at a lip.
- A white flash means the blow can be parried. A red flash means dodge or jump.
- Wear down an enemy's posture to open them to a finishing blow.

## Running it locally

There is no build step and nothing to install. Open `index.html` in a browser, or serve the folder with any static web server.

## Code

| File | What it holds |
|---|---|
| `js/world.js` | The terrain curve, colour palettes and scenery |
| `js/gl.js` | WebGL 2 renderer, lighting and post-processing |
| `js/rig.js` | Characters, poses, cloth and foot placement |
| `js/hero.js` | The hero, move list and techniques |
| `js/foes.js` | Enemies and the boss |
| `js/fx.js` | Snow, sparks, flames and other effects |
| `js/audio.js` | Music and sound, all synthesised in the browser |
| `js/ui.js` | Keyboard, gamepad and touch input, menus and HUD |
| `js/main.js` | Encounters, story, camera and the frame loop |
| `js/util.js` | Shared maths and colour helpers |
