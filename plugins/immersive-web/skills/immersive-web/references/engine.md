# Engine reference

## story.js: beats
One beat per `<section data-beat="id">`, in page order. The scene holds while the section is centred
and moves between sections. **A beat inherits every value it does not set**, so reset what you changed
(`glow: 0`, `word: 0`). Unknown keys throw an error.

| Key | Meaning | Useful range |
|---|---|---|
| `cam`, `look` | camera position, point it looks at `[x,y,z]` | hero distance 12-18, close-up 5-9 |
| `fov`, `fit` | lens angle; narrowest aspect ratio before the camera backs off | 24-35; 1.5, phones 0.6-0.9 |
| `explode` | 0 assembled, 1 apart, staggered automatically | |
| `turn`, `tilt`, `roll` | product rotation in radians | three-quarter view: turn 0.4-0.8, tilt 0.1-0.25 |
| `shift` | product offset `[x,y,z]` | |
| `bg`, `ink` | page and text colour, 6-digit hex | |
| `env` | studio brightness | 1 day, 0.35-0.5 dark scene |
| `glow`, `lightColor`, `lightPos` | coloured light plus bloom | glow 0.3-1, on 1 or 2 beats only |
| `word`, `wordY`, `wordDepth` | wordmark visibility, height, distance behind the product | |
| `wordInk` | wordmark colour for this beat, when the page colour would swallow it | |
| `soft` | lens softness at top and bottom | 0.3-0.8 |
| `frame`, `zoom` | footage route: position in the clip 0-1, scale | |
| `mobile: {}` | overrides under 760 px. Every beat needs one | |

**Placing the product beside the copy.** The camera looks at `look`, so the product moves the other way:
`look: [1.7,0,0]` puts it on the left (copy uses class `right`), `look: [-1.5,0,0]` on the right (class `left`),
`look: [0,-1,0]` puts it high (class `low-left`, and all phone layouts).

`extra` holds your own animatable numbers (lid angle, liquid level, blade opening). Read them in `product.js` `update(state, time)`.

## product.js
Return `{ group, parts, update, liftAxis }`. Each part is `{ name, object, away: [x,y,z], roll }`.
The object sits at its assembled position. `away` is the offset when apart. `roll` spins it on the way.
`liftAxis` is the direction a part travels when picked in the part picker.

| Helper (`engine/geometry.js`) | Use for |
|---|---|
| `lathe([[r,y],...])` | anything turned: bottles, knobs, cups, housings, threads |
| `ring(outer, inner, h, chamfer)`, `disc(r, h, chamfer)` | bezels, spacers, caps, plates |
| `lensElement(r, edge, top, bottom)` | glass, domes, crystals |
| `roundedBox(w,h,d,r)`, `plate(outline, depth, bevel)` | cases, boards, keys, brackets, blades |
| `tube(points, r)` | cables, handles, frames, springs |
| `radial(geo, mat, n, r, {y})` | knurling, teeth, vents, screws: many objects, one draw call |
| `screw(r, len)` | visible fasteners |

Turned helpers build around the Y axis. For rows or grids use `THREE.InstancedMesh` directly.

Materials: metals `anodised steel chrome brass copper gold`; solids `plastic ceramic rubber leather paint`;
transparent `glass frosted tinted`; light source `glow`. Recolour with `.clone()` then `.color.set()`.
`printTexture(draw, [w,h])` paints engraving, scales and labels.

**What separates a product from a toy**
1. 8 to 14 parts, and neighbours never share a material.
2. A chamfer on every edge. A sharp 90 degree edge catches no light.
3. One fine repeated detail per main part: knurling, vents, screws, contacts, threads, stitching.
4. Real printed text somewhere: scale, serial, port label.
5. One part in the accent colour, small.
6. Dark parts against a light or saturated page, light parts against a dark one.
7. Exploded gaps of roughly half a part's thickness, more between groups than inside them. No overlaps.
8. At most 5 `transmission` materials on screen.

9. Large flat metal faces turn black. Give them a satin finish: clone the metal, `roughness = 0.6`, `roughnessMap = null`, `envMapIntensity = 1.8`.

`starter/src/product.js` shows a round product lying on its side. `examples/keyboard-product.js` and `keyboard-story.js` show a
boxy, stacked product. Read the one closer to yours for technique, then build your own parts.

**From a .glb file** (Blender export, client CAD), at the top of `product.js`:
```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const gltf = await new GLTFLoader().loadAsync('/product.glb');
```
Then use `gltf.scene.getObjectByName('Lid')` as each part's `object`, and scale the group to about 2-3 units.

## DOM motion attributes
`data-lines` headline rises by line. `data-scrub-words` paragraph lights up with scroll. `data-wipe` section opens
from a rounded window. `data-drift="60"` parallax. `data-count` number counts up. `data-magnetic` button leans.
`data-cover` marks an opaque section: the 3D sleeps behind it and the bar takes its colours.
Use `data-lines` on headlines, and each of the others once or twice per page.

## Right-to-left pages (Arabic, Hebrew)
Set `<html lang="ar" dir="rtl">`. The wordmark, line reveals, grids and the motion button follow. Use a typeface that has the
script (Alexandria, Cairo, Readex Pro) and load it with real letters: `document.fonts.load('800 40px "Alexandria Variable"', wordmark.text)`.
`.copy left` and `.copy right` stay physical sides, so they match `look`. Never split Arabic by character.

## Several products in one scene
Full working example: `examples/desk-setup-product.js` and `desk-setup-story.js` (six products, Arabic, a table that assembles).
Make each product one entry in `parts`, with `away` as its floating place and its home as its place in the assembled set.
Give each a focus number in `extra` (0-1). In `update`, move the focused one to the centre and push the rest out of frame.

## Flowers, cloth and figures
`examples/flora/` is a full dark-fairy-tale set: petals, leaves, ribbon and wrap as curved sheets with vertex colours, and `flora/guest.js`,
a hooded figure made of draped cloth with a lantern. `product.js` there shows one flower alone while the rest fold away (`all`, `rose`, `lily`).

## Traps
- Copy fades with its own scene. Keep `.copy` inside a `.tall` section.
- Glass only refracts opaque objects. Anything that should be seen through glass must not be `transparent: true`.
- Changing fonts: install `@fontsource-variable/<name>`, import it in `main.js`, then update `wordmark.font`,
  both `document.fonts.load` calls and the CSS variables. All four.
- `glow` over a pale background looks like fog. Pair it with a dark `bg`.
