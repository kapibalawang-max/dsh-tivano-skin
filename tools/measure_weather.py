#!/usr/bin/env python3
"""Measure (and preview) the Tivano weather illustrations.

Background used for the contrast column is the sidebar card the skin paints
behind the window: #171717 in dark, #fdfdfd in light (client.js tokens).

  python3 tools/measure_weather.py stats
  python3 tools/measure_weather.py sheet OUTDIR   # contact sheet, 2x, on card bg
"""
import os
import sys
import glob

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets", "weather")
CARD = {"dark": (23, 23, 23), "light": (253, 253, 253)}


def lum_arr(rgb):
    """Relative luminance for an (...,3) float array in 0..255."""
    c = rgb / 255.0
    f = np.where(c <= 0.03928, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return 0.2126 * f[..., 0] + 0.7152 * f[..., 1] + 0.0722 * f[..., 2]


def stats(path):
    im = Image.open(path).convert("RGBA")
    a = np.asarray(im).astype(np.float32)
    alpha = a[..., 3] / 255.0
    mode = "dark" if "-dark" in path else "light"
    bg = CARD[mode]
    bg_l = float(lum_arr(np.array([bg], dtype=np.float32))[0])

    covered = alpha > 0.01
    ink = alpha > 0.3
    # composite ink over the card, then contrast against the card
    comp = alpha[..., None] * a[..., :3] + (1 - alpha[..., None]) * np.array(bg, dtype=np.float32)
    comp_l = lum_arr(comp)
    if ink.sum():
        c = (np.maximum(comp_l[ink], bg_l) + 0.05) / (np.minimum(comp_l[ink], bg_l) + 0.05)
        cmin, cmax = float(c.min()), float(c.max())
        ys, xs = np.nonzero(ink)
        bbox = "%dx%d@%d,%d" % (xs.max() - xs.min() + 1, ys.max() - ys.min() + 1, xs.min(), ys.min())
    else:
        cmin = cmax = 0.0
        bbox = "-"
    total = alpha.size
    return dict(
        name=os.path.basename(path),
        mode=mode,
        size="%dx%d" % im.size,
        ink_pct=100.0 * ink.sum() / total,
        ink_cov=float(alpha.sum()) / total,
        peak=float(alpha.max()),
        cmin=cmin,
        cmax=cmax,
        bbox=bbox,
        alpha_over_50=100.0 * (alpha > 0.5).sum() / total,
    )


def sheet(outdir, scale=2):
    files = sorted(glob.glob(os.path.join(SRC, "*.webp")))
    os.makedirs(outdir, exist_ok=True)
    for f in files:
        im = Image.open(f).convert("RGBA")
        mode = "dark" if "-dark" in f else "light"
        w, h = im.size
        canvas = Image.new("RGB", (w, h), CARD[mode])
        canvas.paste(im, (0, 0), im)
        canvas = canvas.resize((w * scale, h * scale), Image.NEAREST)
        out = os.path.join(outdir, os.path.basename(f).replace(".webp", ".png"))
        canvas.save(out)
    return len(files)


def main_():
    cmd = sys.argv[1] if len(sys.argv) > 1 else "stats"
    if cmd == "sheet":
        outdir = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, "tools", "preview")
        n = sheet(outdir)
        print("wrote %d previews to %s" % (n, outdir))
        return
    rows = [stats(f) for f in sorted(glob.glob(os.path.join(SRC, "*.webp")))]
    hdr = "%-24s %-5s %-9s %7s %8s %6s %6s %6s  %s" % (
        "file", "mode", "px", "ink%", "inkCov", "peak", "cMin", "cMax", "bbox")
    print(hdr)
    print("-" * len(hdr))
    for r in rows:
        print("%-24s %-5s %-9s %7.2f %8.3f %6.2f %6.2f %6.2f  %s" % (
            r["name"].replace("-dark.webp", "").replace("-light.webp", ""),
            r["mode"], r["size"], r["ink_pct"], r["ink_cov"], r["peak"],
            r["cmin"], r["cmax"], r["bbox"]))


if __name__ == "__main__":
    main_()
