# Arbab’s World — The Atlas

An interactive 3D developer portfolio for Arbab Shaikh. Explore a stylized coastal island by car, visit five buildings and inspect projects, experience, skills, education and contact details.

[Live portfolio](https://arbab-world-atlas.solvevare-de-4286.chatgpt.site)

## Controls

- W / A / S / D or arrow keys: drive or walk
- E: enter a building or inspect an exhibit
- Mouse drag: look around inside
- Destination buttons: guided travel
- Graphics: switch High / Eco
- Touch controls are available on smaller screens.

## Run locally

No npm package installation or build is required. Serve the static directory:

```bash
python3 -m http.server 8080 --directory dist
```

Open http://localhost:8080 in a WebGL2 capable browser.

## Implementation

- Three.js, WebGL and Rapier physics
- Twelve original Blender-authored GLB model assets
- Custom static GLB parser, material/geometry batching and optimized models
- Five explorable scenes, animated entrances, interactive exhibits
- All runtime dependencies and assets are bundled in `dist/`

`tools/model-atlas.py` and `tools/optimize-atlas.py` generate and optimize the model assets using Blender 4.x:

```bash
blender -b --python tools/model-atlas.py
blender -b --python tools/optimize-atlas.py
```

The modelled island is an original stylized implementation. The project and career information is drawn from Arbab's CV and portfolio information. Third-party library notices are in `dist/vendor/`.
