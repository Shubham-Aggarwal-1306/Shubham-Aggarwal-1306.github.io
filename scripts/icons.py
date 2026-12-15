"""Draws the site icons from the pixel S mark's cell map (lib/mark.ts).

Run `npm run icons` after the mark changes. A test checks that
public/favicon.svg matches markSvg() in lib/mark.ts, so the two stay in step.
"""
from pathlib import Path

from PIL import Image

ROWS = [
    ".###.ccc",
    "#....ccc",
    ".##..ccc",
    "...#.ccc",
    "###..ccc",
]
NIGHT = "#0a0a0a"
COLOURS = {"#": "#4ade80", "c": "#86efac"}
PUBLIC = Path(__file__).resolve().parent.parent / "public"


def cells():
    for row, line in enumerate(ROWS):
        for col, ch in enumerate(line):
            if ch in COLOURS:
                yield col, row, COLOURS[ch]


def svg(cell: int) -> str:
    w = len(ROWS[0]) * cell
    oy = (w - len(ROWS) * cell) // 2
    rects = "".join(
        f'<rect x="{c * cell}" y="{oy + r * cell}" width="{cell}" height="{cell}" fill="{fill}"/>'
        for c, r, fill in cells()
    )
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {w}" width="{w}" height="{w}" '
        f'shape-rendering="crispEdges"><rect width="{w}" height="{w}" fill="{NIGHT}"/>{rects}</svg>'
    )


def png(cell: int, pad: int, name: str) -> None:
    w = (len(ROWS[0]) + pad * 2) * cell
    img = Image.new("RGB", (w, w), NIGHT)
    oy = (w - len(ROWS) * cell) // 2
    for c, r, fill in cells():
        x, y = (pad + c) * cell, oy + r * cell
        img.paste(fill, (x, y, x + cell, y + cell))
    img.save(PUBLIC / name, optimize=True)


if __name__ == "__main__":
    (PUBLIC / "favicon.svg").write_text(svg(2) + "\n")
    png(4, 0, "favicon-32.png")       # 32 px, the browser tab
    png(18, 1, "apple-touch-icon.png")  # 180 px, one cell of clear space
