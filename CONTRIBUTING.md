# Contributing

Thanks for helping. Small, focused pull requests are easiest to review.

## Set up

```bash
git clone https://github.com/mohaaw/immersive-web-skill.git
cd immersive-web-skill
bash plugins/immersive-web/skills/immersive-web/scripts/new_site.sh /tmp/immersive-test
cd /tmp/immersive-test && npm run dev
```

This makes a copy of the starter. When a change works there, bring it back to `plugins/immersive-web/skills/immersive-web/starter`.

## Before you open a pull request

1. Run `npm run build && node qa.mjs --demo` in a fresh copy of the starter. It must print `PASS`.
2. Open `qa/desktop.jpg` and `qa/mobile.jpg`, and attach them if anything visual changed.
3. If you changed how a scene or helper works, update `references/engine.md`.

GitHub Actions only checks that the skill installs and builds. The visual check needs a real graphics card, so run it on your computer.

## Rules for the skill text

- Write instructions an agent can follow and check, not general advice.
- Do not loosen `qa.mjs` to make a page pass.
- Use fictional brands in examples, and only work you have the right to share.
