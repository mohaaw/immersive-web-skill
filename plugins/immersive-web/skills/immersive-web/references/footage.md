# Footage route

The photoreal route: AI or filmed clips, played by scroll.

**Where clips come from.** OpenCode: Code Mode tools `tools.generate_image` and `tools.generate_video`, called inside `execute`.
Claude Code, Codex and others: an image or video MCP server if one is connected. With no generator, ask the user for a clip or use Blender (below).

**They cost money. Before the first call, list the exact images and clips you plan, say that they are billed by the
provider, and wait for the user's yes.** A cost shown as 0 in the model list means "not listed", not "free".
Pass `model` only when the user names one.

## 1. Stills
Ask for one hero still first and get it approved, because every clip inherits it.

> Studio product photograph of <product>, fully taken apart, every part floating in order along one horizontal axis:
> <part list with materials>. Flat seamless light grey backdrop, exact colour #c9ccd0, no gradient, no floor, no shadow
> on the backdrop. Large softbox from above, strip light on each side. 85 mm lens, everything sharp, wide margins, 16:9.
> No text, no logo, no hands.

Backdrop: neutral grey for shiny or dark products. Never green, it reflects in metal and glass. For grey or silver products use a
flat pale blue. The backdrop is removed later, so it only has to be flat and different from the product.

Then make the assembled still, passing the first image in `images` so it stays the same object.

## 2. Clips
Pass the stills as `start` and `end`. That is what makes clips join up.

| Clip | start | end |
|---|---|---|
| Assemble | exploded still | assembled still |
| Push in | exploded still | close-up still |
| Full turn | assembled still | assembled still |

> One continuous shot, locked camera, no cuts, no zoom. The parts slide together along the axis in order and lock into
> place. Even speed from first to last frame. Backdrop stays flat #c9ccd0. No new parts, no morphing, no text.

Set `sound: false`.

## 3. Check every take before using it
```bash
ffmpeg -v error -y -i clip.mp4 -vf "fps=3,scale=320:-2,tile=6x5" -frames:v 1 sheet.png
```
Open `sheet.png`. Reject the take if parts change count or shape, the camera moves, the backdrop shifts, or a turn never shows the back.
Report the reason, then ask before paying for another.

## 4. Frames
```bash
S="SKILL_DIR/scripts"   # the folder that contains SKILL.md
bash $S/extract_frames.sh clip.mp4 raw 24 1600 82 auto      # auto = make the backdrop transparent
python3 $S/space_frames.py raw public/film --count 120      # even motion, pauses removed
```
Open two frames and look at the edges. A halo means the backdrop was too close to the product colour.
Several clips: extract each one, renumber them into a single sequence, and check that the joins match.
Keep `public/film` under about 12 MB. If it is larger, use 1280 px or `--count 90`.

## 5. Connect
In `main.js` swap to the two `createFilmStage` lines and set `count`. In `story.js` give every beat a `frame` from 0 to 1.
Camera, explode and light keys do nothing on this route. `bg`, `ink`, `word`, `wordY`, `shift`, `zoom` still work.
Remove the part picker unless you build a version that works on stills.

## Free alternative
Blender is scriptable (`blender -b --python file.py`). Render PNG with a transparent film, then convert to WebP:
`ffmpeg -i fr/%04d.png -c:v libwebp -quality 82 public/film/%03d.webp`.
