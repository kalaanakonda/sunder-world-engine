# SUNDER

[Play The Last World Engine](https://kalaanakonda.github.io/sunder-world-engine/)

![Vesper hangs over Manhattan and the Meridian launch tower](cover.jpg)

Vesper has risen over Manhattan. The last world engine is on the pad. Get through the evacuation crowd, find Vale at Mission Control and fly the cargo to the salt basin. If the drill holds, you can put the two worlds on separate paths.

SUNDER is a short, single-player first-person mission. A successful flight takes about three minutes. A desktop browser with WebGL 2, a keyboard, a mouse and headphones gives the best experience. On a touch screen, play in landscape for more cockpit visibility.

## Flight manual

| Stage | Controls |
| --- | --- |
| Manhattan | Walk with WASD or the arrows. Hold Shift to sprint. Follow the diamond to the gate. |
| Boarding | Press E near Vale, listen to the briefing, then press E again when the flight deck is ready. |
| Flight | Steer the orange diamond into the moving ring with WASD. The ring turns green on course. Greater accuracy reduces drift on arrival. |
| Landing | Steer toward the center and watch the altitude. Hold Space below 35 m to brake. Touch down within 5.6 m of the beacon at 5.2 m/s or slower. A missed landing restarts the approach. |
| Salt basin | Walk to the cargo pedestal. Hold E to anchor the engine. |
| Magnetic capture | A and D trim Earth. W and S trim Vesper. Put both indicators in the green arcs, then hold Space to fire. |

Move the mouse to look around. Click the viewport to capture the mouse, or drag if capture is unavailable. Press **R** to center the view, hold **Z** to zoom on foot, or press **H** to hide the instruments and captions. **P** pauses or resumes, **M** toggles sound and **F** toggles fullscreen. The pause screen has a guide for your current stage.

On touch devices, steer with the left stick, drag elsewhere to look and use the right button for the current action. Hold the right button to brake, drill or fire. Use the title or pause menu to choose Auto, Ultra or Low graphics. Auto adjusts the rendering resolution based on frame time.

## Run locally

Serve the repository root with any static HTTP server. For example, run `python3 -m http.server 8722 --bind 127.0.0.1` and open [the local game](http://127.0.0.1:8722/). All game dependencies and assets are local. The source edition uses native JavaScript modules and needs HTTP. For an offline HTML file, install esbuild with `npm install --no-save esbuild` and run `node tools/standalone.cjs`.

## Rendering

Three.js provides the WebGL 2 renderer and geometry primitives. The city uses material batching, instanced traffic, distance-based character meshes and altitude-dependent detail. Custom GLSL renders the planets, cloud volumes, atmosphere, light shafts, bloom, heat shimmer, film grain and chromatic effects. The lighting volumes store three-bounce diffuse illumination for the two ground environments. Direct lighting and local shadows update in the browser.

The ascent and transfer follow guided paths. The landing uses continuous steering, braking and wind drift. The magnetic capture and two-sun sequence are cinematic game mechanics.

## Development tools

The committed light fields are ready to use. To rebuild after geometry changes, serve the game on port 8722 and install Playwright with `npm install --no-save playwright`. The capture tools use a local Chrome installation.

```sh
cd tools
node export.cjs
clang++ -O3 -std=c++17 -pthread bounce.cpp -o bake
for name in meridian vesper
do
  ./bake "$name.tris" "$name.rgb"
  gzip -cn -6 "$name.rgb" > "../light/$name.vol"
done
```

With the same local server running, `node tools/checkpoints.cjs` exercises walking, pausing, restarting, landing failures and replay. The debugging interface is restricted to the loopback test URL.

## Credits

- Original mission, vehicles, procedural architecture, costumes, Vesper terrain and shader work for SUNDER.
- Character geometry incorporates [CC0 MakeHuman assets](people/CREDITS.txt).
- Earth uses [NASA Earth Observatory Blue Marble imagery](sky/CREDITS.txt). The fictional Meridian program is independent of NASA.
- Dialogue, effects, ambience and instrumental score were generated for this game with Sound. Vale and Mara are fictional crew members.
- [Three.js](vendor/THREE-LICENSE.txt) and the bundled [Barlow Condensed](vendor/barlow-condensed-LICENSE.txt), [Manrope](vendor/manrope-LICENSE.txt) and [IBM Plex Mono](vendor/ibm-plex-mono-LICENSE.txt) fonts retain their respective licenses.

