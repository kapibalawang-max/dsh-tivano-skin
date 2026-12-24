#!/usr/bin/env python3
"""Rebuild the Tivano weather illustrations with one shared ink.

Both appearance sets are the same drawing rendered twice; the light set drew
thicker strokes, the dark set a flat hairline under a faint wash. This script
rebuilds every image from a single strength map:

  A  = coverage, max(light alpha, dark alpha)   -> one stroke width
  D  = ink darkness of the light set            -> one tonal hierarchy
  S  = curve(A * D**0.6)                        -> wash removed, mid lifted

and then paints S with a single ink per appearance. Light and dark differ only
by that ink colour.

  python3 tools/rebuild_weather.py preview   # write tools/preview-after/
  python3 tools/rebuild_weather.py write     # rewrite assets/weather/*.webp
"""
import os
import sys
import glob
import shutil

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets", "weather")
BACKUP = os.path.join(SRC, "_before-unify")
OUT_PREVIEW = os.path.join(ROOT, "tools", "preview-after")

CARD = {"dark": (23, 23, 23), "light": (253, 253, 253)}
INK = {"dark": (236, 236, 238), "light": (26, 26, 29)}
TOE = 0.08            # ink darkness below this is wash, not line
POWER = 0.55          # lifts a hairline toward its solid ink tone
CLOSE = True          # closes the 1px breaks the lossy source left in long lines


def lum(rgb):
    c = rgb / 255.0
    f = np.where(c <= 0.03928, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return 0.2126 * f[..., 0] + 0.7152 * f[..., 1] + 0.0722 * f[..., 2]


def load(path):
    a = np.asarray(Image.open(path).convert("RGBA")).astype(np.float32)
    return a[..., 3] / 255.0, a[..., :3]


def strength(stem):
    al, cl = load(os.path.join(SRC, stem + "-light.webp"))
    # How dark the light set's strokes are once laid over the page. Reading the
    # composite (not alpha x colour) keeps each stroke one pixel wide: an
    # antialiased edge pixel already carries its own coverage.
    comp = al[..., None] * cl + (1 - al[..., None]) * 255.0
    d = 1.0 - (0.2126 * comp[..., 0] + 0.7152 * comp[..., 1] + 0.0722 * comp[..., 2]) / 255.0
    t = np.clip((d - TOE) / (1.0 - TOE), 0, 1) ** POWER
    if CLOSE:
        p = np.pad(t, ((0, 0), (1, 1)), mode="edge")
        dil = np.maximum(np.maximum(p[:, :-2], p[:, 1:-1]), p[:, 2:])
        p = np.pad(dil, ((0, 0), (1, 1)), mode="edge")
        t = np.minimum(np.minimum(p[:, :-2], p[:, 1:-1]), p[:, 2:])
    return t


def paint(s, mode):
    out = np.zeros(s.shape + (4,), dtype=np.uint8)
    out[..., 0], out[..., 1], out[..., 2] = INK[mode]
    out[..., 3] = np.round(s * 255).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def report(s, mode):
    bg = CARD[mode]
    a = s
    ink = a > 0.3
    comp = a[..., None] * np.array(INK[mode], np.float32) + (1 - a[..., None]) * np.array(bg, np.float32)
    cl = lum(comp)
    bl = float(lum(np.array([bg], np.float32))[0])
    c = (np.maximum(cl[ink], bl) + 0.05) / (np.minimum(cl[ink], bl) + 0.05)
    return dict(ink_pct=100.0 * ink.mean(), ink_cov=float(a.mean()),
                cmin=float(c.min()) if ink.any() else 0, cmax=float(c.max()) if ink.any() else 0)


def stems():
    return sorted({os.path.basename(p).replace("-light.webp", "").replace("-dark.webp", "")
                   for p in glob.glob(os.path.join(SRC, "*.webp"))})


def main_():
    cmd = sys.argv[1] if len(sys.argv) > 1 else "preview"
    rows = []
    for stem in stems():
        s = strength(stem)
        for mode in ("light", "dark"):
            if cmd == "write":
                if not os.path.isdir(BACKUP):
                    os.makedirs(BACKUP)
                    for p in glob.glob(os.path.join(SRC, "*.webp")):
                        shutil.copy2(p, BACKUP)
                paint(s, mode).save(os.path.join(SRC, "%s-%s.webp" % (stem, mode)),
                                    "WEBP", lossless=True, quality=100, method=6)
            rows.append(dict(name="%s-%s" % (stem, mode), mode=mode, **report(s, mode)))

    print("%-22s %-6s %7s %8s %6s %6s" % ("file", "mode", "ink%", "inkCov", "cMin", "cMax"))
    for r in rows:
        print("%-22s %-6s %7.2f %8.3f %6.2f %6.2f" % (r["name"], r["mode"], r["ink_pct"], r["ink_cov"], r["cmin"], r["cmax"]))
    for mode in ("light", "dark"):
        sel = [r for r in rows if r["mode"] == mode]
        print("%s: ink%% %.2f-%.2f  inkCov %.3f-%.3f  cMin %.2f-%.2f" % (
            mode, min(r["ink_pct"] for r in sel), max(r["ink_pct"] for r in sel),
            min(r["ink_cov"] for r in sel), max(r["ink_cov"] for r in sel),
            min(r["cmin"] for r in sel), max(r["cmin"] for r in sel)))

    if cmd == "preview":
        os.makedirs(OUT_PREVIEW, exist_ok=True)
        for stem in ["idle-day", "failed-night", "awaiting-dusk", "done-dawn"]:
            for mode in ("light", "dark"):
                s = strength(stem)
                canvas = Image.new("RGB", (s.shape[1] * 2, s.shape[0] * 2), CARD[mode])
                canvas.paste(paint(s, mode).resize((s.shape[1] * 2, s.shape[0] * 2), Image.LANCZOS), (0, 0),
                             paint(s, mode).resize((s.shape[1] * 2, s.shape[0] * 2), Image.LANCZOS))
                canvas.save(os.path.join(OUT_PREVIEW, "%s-%s.png" % (stem, mode)))
        print("previews ->", OUT_PREVIEW)


if __name__ == "__main__":
    main_()
