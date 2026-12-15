import { MARK_COLS, MARK_ROWS, markCells } from "@/lib/mark";

type Props = {
  /** Cell size in px: 2 is the 16px minimum, 4 the header lockup. */
  cell?: number;
  /** Adds the lowercase name beside the mark (the lockup). */
  lockup?: boolean;
  className?: string;
};

/** The pixel S mark. Still, square-edged, coloured from the design tokens. */
export default function Mark({ cell = 4, lockup = false, className }: Props) {
  const svg = (
    <svg
      className="mark__cells"
      viewBox={`0 0 ${MARK_COLS} ${MARK_ROWS}`}
      width={MARK_COLS * cell}
      height={MARK_ROWS * cell}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {markCells().map((c) => (
        <rect
          key={`${c.col}-${c.row}`}
          x={c.col}
          y={c.row}
          width={1}
          height={1}
          fill={c.part === "s" ? "var(--primary)" : "var(--cursor)"}
        />
      ))}
    </svg>
  );
  return (
    <span
      className={["mark", lockup ? "mark--lockup" : "", className ?? ""].filter(Boolean).join(" ")}
      style={{ ["--mark-cell" as string]: `${cell}px` }}
    >
      {svg}
      {lockup ? <span className="mark__word">shubham aggarwal</span> : null}
    </span>
  );
}
