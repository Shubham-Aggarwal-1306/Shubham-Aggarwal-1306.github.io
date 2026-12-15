// The pixel S mark: the S from his name sign and one block cursor, on an
// 8 by 5 cell grid (design system, Logo card). Drawn in cells, never typed
// in a font, never rounded, never animated.

export const MARK_COLS = 8;
export const MARK_ROWS = 5;

// '#' is the S, 'c' the cursor, '.' empty.
const ROWS = [
  ".###.ccc",
  "#....ccc",
  ".##..ccc",
  "...#.ccc",
  "###..ccc",
] as const;

export type MarkCell = { col: number; row: number; part: "s" | "cursor" };

export function markCells(): MarkCell[] {
  return ROWS.flatMap((line, row) =>
    [...line].flatMap((ch, col): MarkCell[] =>
      ch === "#" ? [{ col, row, part: "s" }] : ch === "c" ? [{ col, row, part: "cursor" }] : [],
    ),
  );
}

export const MARK_COLOURS = { s: "#4ade80", cursor: "#86efac" } as const;

type SvgOptions = {
  /** Cell size in px. 2 at 16px wide; the lockup needs at least 4. */
  cell: number;
  /** A square or rectangle filled behind the mark, as on the favicon. */
  ground?: string;
  /** Cells of space around the mark, on the ground. */
  pad?: number;
  /** Make the whole viewBox square (for icons), centring the mark. */
  square?: boolean;
};

/** The mark as a standalone SVG string, for icons and image files. */
export function markSvg({ cell, ground, pad = 0, square = false }: SvgOptions): string {
  const w = (MARK_COLS + pad * 2) * cell;
  const h = square ? w : (MARK_ROWS + pad * 2) * cell;
  const ox = pad * cell;
  const oy = (h - MARK_ROWS * cell) / 2;
  const rects = markCells()
    .map(
      (c) =>
        `<rect x="${ox + c.col * cell}" y="${oy + c.row * cell}" width="${cell}" height="${cell}" fill="${MARK_COLOURS[c.part]}"/>`,
    )
    .join("");
  const bg = ground ? `<rect width="${w}" height="${h}" fill="${ground}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" shape-rendering="crispEdges">${bg}${rects}</svg>`;
}
