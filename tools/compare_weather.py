#!/usr/bin/env python3
"""Before/after sheets for the rebuilt weather illustrations.

  python3 tools/compare_weather.py idle-day failed-night

Writes /tmp/tv-ba-<scene>.png (before | after, light row then dark row) and
/tmp/tv-zoom.png (a 4x crop of the ground band, light mode).
"""
import os
import subprocess
import sys
from io import BytesIO

from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rebuild_weather import CARD, paint, strength  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = 2
GAP = 10


def before_image(stem, mode):
    """The artwork as committed, straight out of git."""
    raw = subprocess.check_output(
        ["git", "-C", ROOT, "show", "HEAD:assets/weather/%s-%s.webp" % (stem, mode)])
    return Image.open(BytesIO(raw)).convert("RGBA")


def over(img, mode):
    bg = Image.new("RGB", img.size, CARD[mode])
    bg.paste(img, (0, 0), img)
    return bg


def sheet(stem):
    rows = []
    for mode in ("light", "dark"):
        before = over(before_image(stem, mode), mode)
        after = over(paint(strength(stem), mode), mode)
        rows.append((before.resize((before.width * S, before.height * S), Image.LANCZOS),
                     after.resize((after.width * S, after.height * S), Image.LANCZOS)))
    w, h = rows[0][0].size
    out = Image.new("RGB", (w * 2 + GAP * 3, h * 2 + GAP * 3), (70, 70, 70))
    for i, (before, after) in enumerate(rows):
        y = GAP + i * (h + GAP)
        out.paste(before, (GAP, y))
        out.paste(after, (GAP * 2 + w, y))
    path = "/tmp/tv-ba-%s.png" % stem
    out.save(path)
    print(path)


def zoom(stem, box):
    before = over(before_image(stem, "light"), "light")
    after = over(paint(strength(stem), "light"), "light")
    size = ((box[2] - box[0]) * 4, (box[3] - box[1]) * 4)
    a = before.crop(box).resize(size, Image.NEAREST)
    b = after.crop(box).resize(size, Image.NEAREST)
    out = Image.new("RGB", (a.width, a.height * 2 + 8), (70, 70, 70))
    out.paste(a, (0, 0))
    out.paste(b, (0, a.height + 8))
    out.save("/tmp/tv-zoom.png")
    print("/tmp/tv-zoom.png")


if __name__ == "__main__":
    scenes = sys.argv[1:] or ["idle-day"]
    for s in scenes:
        sheet(s)
    zoom(scenes[0], (60, 78, 300, 116))
