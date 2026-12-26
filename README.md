# SUNDER

[Play Incursion](https://kalaanakonda.github.io/sunder-world-engine/)

![Vesper hangs over Manhattan and the Meridian launch tower](cover.jpg)

A second Earth called Vesper hangs over Manhattan. Both worlds have opened fire. Run through the evacuation, collect the reactor key from Vale and board Meridian One. Mara will guide you through the barrage and down a breach in Vesper’s surface.

SUNDER is a short, single-player first-person mission. A successful flight takes about three minutes. A desktop browser with WebGL 2, a keyboard, a mouse and headphones gives the best experience. On a touch screen, play in landscape for more cockpit visibility.

## Flight manual

| Stage | Controls |
| --- | --- |
| Manhattan | Walk with WASD or the arrows. Hold Shift to sprint. Hold Q to look at Vesper. Release it to restore your view. Follow the diamond to the gate. |
| Boarding | Press E near Vale, listen to the briefing, then press E again when the flight deck is ready. |
| Flight | Steer the orange diamond into the moving ring with WASD. The ring turns green on course. Flying off course exposes the shield to missile strikes and extra heat on entry. |
| Breach | Follow the ring with WASD as you cross the crust, mantle and outer core. |
| Inner core | Press E to release the reactor. Watch for the core to turn blue. |
| Escape | Press Space to engage the light drive. Watch the mantle explode outward and collapse as you reach orbit. |

Move the mouse to look around. Click the viewport to capture the mouse, or drag if capture is unavailable. Press **R** to center the view, hold **Z** to zoom on foot, or press **H** to hide the instruments and captions. **P** pauses or resumes, **M** toggles sound and **F** toggles fullscreen. The pause screen has a guide for your current stage.

On touch devices, steer with the left stick, drag elsewhere to look and use the right button for the current action. Tap DROP to release the reactor and JUMP after contact. Use the title or pause menu to choose Auto, Ultra or Low graphics. Auto adjusts the rendering resolution based on frame time.

The second graphics button cycles anti-aliasing. Desktop defaults to TAA, touch devices to FXAA.

| Mode | What it does |
| --- | --- |
| FXAA | Smooths edges within a single frame. A good choice on slower GPUs. |
| TAA | Combines jittered frames using camera reprojection, depth rejection and local color limits. |
| TAAU | Renders the scene at 72% width and height and reconstructs the display resolution over time. |
| MSAA | Multisamples geometric edges, up to 4 samples per pixel. Appears on devices supporting multisampled HDR targets. |

Ultra adds crowd reflections. Auto and Low draw a smaller selection of reflected objects to keep frame times down.

## Run locally

Serve the repository root with any static HTTP server. For example, run `python3 -m http.server 8722 --bind 127.0.0.1` and open [the local game](http://127.0.0.1:8722/). All game dependencies and assets are local. The source edition uses native JavaScript modules and needs HTTP. For an offline HTML file, install esbuild with `npm install --no-save esbuild` and run `node tools/standalone.cjs`.

## Rendering

Three.js provides the WebGL 2 renderer and geometry primitives. The city uses material batching, instanced traffic, distance-based character meshes and altitude-dependent detail. Custom GLSL renders the planets, cloud volumes, atmosphere, light shafts, bloom, heat shimmer, film grain and chromatic effects. A C++ light baker computes three-bounce diffuse illumination for Manhattan. Direct lighting and local shadows update in the browser.

Flight follows a guided route. Steering changes your alignment, shield response and guidance score. The descent uses a continuous 3D shaft with compressed distances. Four close missiles follow authored approach paths. Swept contact with avenue facades opens damaged rooms and releases rigid debris that can tumble, collide, hit the player and settle. The central evacuation route stays passable. Destruction is localized to the avenue. The distant volleys and planetary breakup are visual effects. Evacuees follow animated routes.

The wet street samples a reflected camera view. Normal, roughness and bump maps shade the building surfaces, while granite and asphalt use parallax occlusion mapping at close range. The cockpit frames a volumetric explosion with a reversing gas flow and spinning fragments. The HDR pipeline applies exposure, lens distortion, bloom, chromatic aberration and film grain.

## Development tools

The committed light probes are ready to use. To rebuild after geometry changes, serve the game on port 8722 and install Playwright with `npm install --no-save playwright`. The capture tools use a local Chrome installation.

```sh
cd tools
node export.cjs
clang++ -O3 -std=c++17 -pthread bounce.cpp -o bake
./bake meridian.tris meridian.rgb
gzip -cn -6 meridian.rgb > ../light/meridian.vol
```

With the same local server running, `node tools/checkpoints.cjs` exercises AA modes, walking, pausing, restarting, four facade impacts, damage reset, sky tracking, the three layers, reactor release, jump input and replay. The debugging interface is restricted to the loopback test URL.

## Credits

- Original mission, vehicles, procedural architecture, costumes, Vesper terrain and shader work for SUNDER.
- Character geometry incorporates [CC0 MakeHuman assets](people/CREDITS.txt).
- Earth uses [NASA Earth Observatory Blue Marble imagery](sky/CREDITS.txt). The fictional Meridian program is independent of NASA.
- Dialogue, effects, ambience and instrumental score were generated for this game with Sound. Vale and Mara are fictional crew members.
- [Three.js](vendor/THREE-LICENSE.txt) and the bundled [Barlow Condensed](vendor/barlow-condensed-LICENSE.txt), [Manrope](vendor/manrope-LICENSE.txt) and [IBM Plex Mono](vendor/ibm-plex-mono-LICENSE.txt) fonts retain their respective licenses.

