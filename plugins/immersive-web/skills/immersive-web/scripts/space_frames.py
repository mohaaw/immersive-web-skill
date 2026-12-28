#!/usr/bin/env python3
"""Re-space an image sequence along motion, not time.

Generated turntables/clips often pause or vary speed. This script measures
frame-to-frame visual change (downscaled grayscale diff), builds a cumulative
motion path, and samples frames evenly along that path. Holds and pauses vanish.

Usage:
  python3 scripts/space_frames.py <in_dir> <out_dir> [--count N] [--diff-min 0.004]

Without --count, keeps only frames whose change from the previous kept frame is
at least --diff-min, plus the final frame. With --count, picks N frames evenly
spaced along the cumulative motion path (or by index if there is no motion).

Requires: Pillow (PIL). Output names are zero-padded 3 digits: 001.webp, ...
"""
from __future__ import annotations

import argparse
import shutil
from pathlib import Path

from PIL import Image, ImageChops, ImageStat

EXTS = {".webp", ".png", ".jpg", ".jpeg"}


def load_small(path: Path) -> Image.Image:
    with Image.open(path) as im:
        return im.convert("L").resize((64, 64), Image.Resampling.BILINEAR)


def frame_diff(a: Image.Image, b: Image.Image) -> float:
    diff = ImageChops.difference(a, b)
    mean = ImageStat.Stat(diff).mean[0] / 255.0
    return float(mean)


def pick_even(cum: list[float], count: int) -> list[int]:
    total = cum[-1]
    if count <= 1:
        return [0]
    if total <= 0:
        step = (len(cum) - 1) / (count - 1)
        return sorted({round(i * step) for i in range(count)})
    out: list[int] = []
    j = 0
    for k in range(count):
        target = total * k / (count - 1)
        while j < len(cum) - 2 and cum[j + 1] < target:
            j += 1
        # choose nearest of j, j+1 (except last frame always for k == count-1)
        if k == count - 1:
            idx = len(cum) - 1
        else:
            idx = j if (target - cum[j]) <= (cum[j + 1] - target) else j + 1
        if not out or idx != out[-1]:
            out.append(idx)
    return out


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("in_dir", type=Path)
    ap.add_argument("out_dir", type=Path)
    ap.add_argument("--count", type=int, default=0, help="target frame count; 0 = change-threshold mode")
    ap.add_argument("--diff-min", type=float, default=0.004, help="minimum mean diff (0-1) when --count is 0")
    args = ap.parse_args()

    files = sorted(p for p in args.in_dir.iterdir() if p.suffix.lower() in EXTS and p.is_file())
    if not files:
        print("error: no image frames found in", args.in_dir)
        return 1

    smalls = [load_small(p) for p in files]
    cum = [0.0]
    for i in range(1, len(smalls)):
        cum.append(cum[-1] + frame_diff(smalls[i - 1], smalls[i]))
    total = cum[-1]

    if args.count and args.count > 0:
        idxs = pick_even(cum, args.count)
        mode = f"even-motion count={args.count}"
    else:
        idxs = [0]
        last = 0.0
        for i in range(1, len(smalls)):
            if cum[i] - last >= args.diff_min:
                idxs.append(i)
                last = cum[i]
        if idxs[-1] != len(smalls) - 1:
            if len(idxs) > 1 and cum[-1] - cum[idxs[-1]] < args.diff_min:
                idxs[-1] = len(smalls) - 1
            else:
                idxs.append(len(smalls) - 1)
        mode = f"threshold diff_min={args.diff_min}"

    if args.out_dir.exists():
        for old in args.out_dir.iterdir():
            if old.is_file() and old.suffix.lower() in EXTS:
                old.unlink()
    args.out_dir.mkdir(parents=True, exist_ok=True)

    for n, i in enumerate(idxs, 1):
        src = files[i]
        dst = args.out_dir / f"{n:03d}{src.suffix.lower()}"
        shutil.copy2(src, dst)

    print(f"input frames: {len(files)}  total motion: {total:.3f}  mode: {mode}")
    print(f"selected: {len(idxs)}  ->  {args.out_dir}")
    if len(idxs) < 4:
        print("warning: very few unique frames — the source may be static or mostly pauses", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
