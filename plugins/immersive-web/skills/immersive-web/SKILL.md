---
name: immersive-web
description: Use when building or upgrading a high-end animated landing page, scroll-driven product story, exploded product view, WebGL/Three.js 3D hero, or cinematic web experience that must feel bespoke rather than templated.
---

# Immersive Web

You start from a finished, tested site and change what it shows. You do not write an engine.
The starter already does studio lighting, refracting glass, bloom, exploded parts, a camera that follows
scroll, colour changes between scenes, a giant word behind the product, smooth scrolling, phone layouts,
reduced motion and automatic quality. Your job is the idea, the product, the scenes and the words.

Paths below are relative to `SKILL_DIR`, the folder that contains this SKILL.md. Replace it with the real absolute path.
"Open an image" means look at it with your own image viewing tool, never guess from its file name.

## Steps

**1. Create the project**
```bash
bash "SKILL_DIR/scripts/new_site.sh" <new-empty-directory>
```
Existing project: copy `starter/src/engine` and `starter/qa.mjs` in, and follow how `starter/src/main.js` wires them.

**2. Look at the bar.** In the new project run `node qa.mjs --demo` and open `qa/desktop.jpg`.
Your result must be as rich as that, with a different product, palette and scene order.

**3. Read `references/direction.md`, then fill in `BRIEF.md` completely.** The parts table and the scenes table are your build plan.

**4. Choose the route**
- **Real-time 3D (default, free):** read `references/engine.md`. Best for objects you can build from turned, boxed and plate shapes.
- **Footage (photoreal, costs money):** read `references/footage.md`. Best for fabric, food, skin, organic shapes, or when the user wants it to look filmed.

**5. Build in this order, one file at a time**
1. `src/product.js`: replace the lens completely. Build every part in your table.
2. `src/story.js`: palette, wordmark, 5 to 7 beats. Every beat has a `mobile` block.
3. `index.html`: one section per beat, real copy, title, description. Update the nav, the part picker names and the specs.
4. `src/style.css`: colours at the top, fonts, then layout changes that suit this product.
Leave `src/engine/` alone unless something is broken.

**6. Run the loop at least three times**
```bash
npm run build && node qa.mjs
```
Fix every `FAIL`. Then **open `qa/desktop.jpg` and `qa/mobile.jpg`** and write down the three weakest
things you see, by scene name. Fix them and run again. The script finds broken pages. Only looking finds dull ones.

## Check it against the request
Reread the user's message and list every person, object and mood word in it. For each, name the scene where it is **visible in the 3D**.
- A character or object that exists only in the copy is missing. Build it. A cloak, a hood and a lantern are enough for a figure.
- A mood word ("dark", "calm") holds for every scene, not just one. Contrast between scenes comes from hue and light, not from leaving the mood.
- If the page tells a story, read the headlines alone, in order. Cause must come before effect.
- If a scene is about one thing, show that thing alone. The same full product in every scene is one scene repeated.

## Judge the pictures
Answer each with the scene name. Any "no" is a fix, not a note.
- Would a stranger name the product from the hero alone?
- Are 8 or more parts clearly separate in the exploded scene, in the right order, none intersecting?
- Does every surface show a bright edge or a reflection, with no flat black or flat grey shapes?
- Is there a scene where light is the subject?
- Do neighbouring scenes look different at thumbnail size?
- Is copy next to the product and not on top of it, on desktop and phone?
- On the phone, does the product fill the width without losing its main part?

## Done means
- `node qa.mjs` prints PASS **after your last edit**. Paste its output. A to-do list for the user is not a finish.
- You opened the final desktop and mobile sheets and can say what is in each scene.
- Tell the user: if the page stands still, their system has animations turned off. Press "Play with motion" or open `/?motion=on`.
- Report the dev command, the weakest remaining scene, and any invented numbers or prices the user must replace.

## Rules
- Never edit `qa.mjs` to make a check pass.
- Never call the image or video generators before the user has agreed to the cost.
- One hero idea. Do not add particles, orbs, a custom cursor, a fake loading counter, or cards that all fade up.
- Do not copy a reference site's name, words, images or palette. Take its method.

## Use something else when
A page needs no motion: `frontend-design`. Flutter UI: `ui-craft`. An existing page is only slow: `performance-optimization`.
