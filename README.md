<div align="center">

# Immersive Web

**An agent skill that builds cinematic, scroll-driven 3D landing pages.**

Works with OpenCode, Claude Code and Codex.

[![check](https://github.com/mohaaw/immersive-web-skill/actions/workflows/check.yml/badge.svg)](https://github.com/mohaaw/immersive-web-skill/actions/workflows/check.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

<img src="docs/media/flora.gif" width="640" alt="Scrolling through a dark fairy tale page: a hooded figure with a lantern receives three flowers, then a bouquet comes apart">

</div>

Coding agents usually answer "make it high-end" with a gradient and some cards that fade in. This skill gives the agent a
finished, tested Three.js site to start from, and a check that opens the result in a real browser and fails it when something is broken.
The agent spends its effort on your product, your story and your words.

| Flower shop | Keyboard | Camera lens |
|---|---|---|
| ![Hooded figure with a lit lantern beside three lilies](docs/media/flora.jpg) | ![Mechanical key taken apart in front of the word TOCK](docs/media/keyboard.jpg) | ![Camera lens taken apart in front of the word CORVID](docs/media/lens.jpg) |

All three are built in code. No stock models and no generated video.

## Install

Pick your tool. You also need [Node.js](https://nodejs.org) 22 or newer, and Chrome or Chromium for the visual check.

### OpenCode

```bash
git clone https://github.com/mohaaw/immersive-web-skill.git
bash immersive-web-skill/install.sh opencode
```

Restart OpenCode, then start your message with `@immersive-web`.

### Claude Code

```bash
claude plugin marketplace add mohaaw/immersive-web-skill
claude plugin install immersive-web@immersive-web-skill
```

Then run `/immersive-web:immersive-web` followed by your request, or just describe the page you want.

### Codex

```bash
codex plugin marketplace add mohaaw/immersive-web-skill
codex plugin add immersive-web@immersive-web-skill
```

Restart Codex, then type `$` and choose `immersive-web`.

<details>
<summary><b>Other ways to install, update and remove</b></summary>

**Plain skill folder, no plugin.** After cloning, run one of these:

```bash
bash immersive-web-skill/install.sh claude   # ~/.claude/skills
bash immersive-web-skill/install.sh codex    # ~/.agents/skills
bash immersive-web-skill/install.sh all      # all three tools
```

**One project only.** Copy `plugins/immersive-web/skills/immersive-web` into the project's `.opencode/skills/`,
`.claude/skills/` or `.agents/skills/`.

**Windows.** The scripts need Bash, so use WSL or Git Bash. Only Linux has been tested.

**Update**

| Installed with | Command |
|---|---|
| `install.sh` | `git -C immersive-web-skill pull`, then run `install.sh` again |
| Claude Code plugin | `claude plugin marketplace update immersive-web-skill`, then `claude plugin update immersive-web@immersive-web-skill` |
| Codex plugin | `codex plugin marketplace upgrade immersive-web-skill` |

**Remove**

| Installed with | Command |
|---|---|
| `install.sh` | Delete the `immersive-web` folder it printed |
| Claude Code plugin | `claude plugin uninstall immersive-web@immersive-web-skill` |
| Codex plugin | `codex plugin remove immersive-web@immersive-web-skill` |

</details>

## Use

Open your agent in an empty folder and describe the page:

```text
Use the immersive-web skill to build a landing page for [product], sold by [name].
Mood: [dark, playful, calm...]
Must be visible in 3D: [every object and character]
Scenes in order: 1... 2... 3...
Language: [English, Arabic...]
Real prices and contact: [...]
No paid image or video generation.
```

**"Must be visible in 3D" matters most.** Agents like to mention something in the text and never build it.

Then preview the page with `npm run dev`. If it stands still, your system has animations turned off: press **Play with motion**, or
open `/?motion=on`.

## What you get

- **Real 3D:** studio lighting, refracting glass, bloom, products that come apart, and a camera that follows scroll.
- **Scenes as data:** each one is a few readable lines with camera, colour, light and how far the product is taken apart.
- **Phones:** separate framing for small screens, and automatic quality that lowers resolution before it drops frames.
- **Right-to-left pages:** Arabic layout, headline reveals and the giant word behind the product.
- **Reduced motion:** respected by default, with a button to switch motion on.
- **Footage option:** play a filmed, rendered or generated clip with scroll instead of live 3D.

### The visual check

```bash
npm run build && node qa.mjs
```

It scrolls the page on desktop, phone and reduced motion, then fails on unreadable text, cut-off copy, blank scenes, console errors,
sideways scrolling, slow frames and leftover starter content. It also saves contact sheets of every scene to `qa/`, which the agent has
to open and judge.

## What it suits

| Product | Fit |
|---|---|
| Objects with hard parts: gadgets, tools, bottles, watches | Best fit, built in code |
| Flowers, cloth, simple figures | Works, see `examples/flora` |
| Cars, shoes, detailed furniture | Bring a `.glb` model |
| Food, skin, realistic people | Use the footage option |
| Dashboards, docs, ordinary sites | Use something else |

## Good to know

- **Look before you publish.** A pass means nothing is broken, not that the page is beautiful or follows your idea.
- **Check the facts.** Agents invent prices, addresses and specs. Replace them.
- **Stronger models do better.** A small free model built the bouquet by itself in 41 minutes, but left out the main character.
  That character, the scene order and the dark colours were added afterwards with a stronger model.
- **Not tested yet:** `.glb` models, paid video generation, macOS, Windows and a wide range of real phones. The Codex plugin installs
  correctly, but no full page has been built with Codex yet.

## What's inside

```text
plugins/immersive-web/skills/immersive-web/
├── SKILL.md       the workflow the agent follows
├── references/    engine, art direction and footage guides
├── starter/       the Vite and Three.js site, engine and qa.mjs
├── examples/      keyboard, desk setup (Arabic) and flower shop
├── scripts/       new site, frame extraction and frame spacing
└── templates/     the brief the agent fills in first
```

The footage scripts also need `ffmpeg`, and Python 3 with Pillow.

## Contributing

Issues and pull requests are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md). Changes are listed in [CHANGELOG.md](CHANGELOG.md).

## Licence

[MIT](LICENSE). Sites you build are yours. The starter installs Three.js, GSAP, Lenis, Vite, Playwright and Fontsource fonts from npm,
each under its own licence. GSAP is not MIT, so check [its licence](https://gsap.com/licensing/) for your use.
