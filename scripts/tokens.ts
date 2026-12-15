// Turns design/tokens.json (exported from the design system) into
// app/tokens.css. Run `npm run tokens` after changing the JSON; a test
// fails if the two drift apart.
import { writeFileSync, readFileSync } from "node:fs";

type Token = { name: string; value: string | number };
type Style = {
  name: string;
  fontSize: string;
  lineHeight: string;
  fontWeight: number;
  letterSpacing?: string;
};
type Tokens = {
  color: { tokens: Token[] };
  type: {
    families: { mono: string; sans: string };
    groups: { family: string; styles: Style[] }[];
  };
  spacing: { tokens: Token[] };
  radius: { tokens: Token[] };
  shadow: { tokens: Token[] };
  duration: { tokens: Token[] };
  easing: { tokens: Token[] };
  zIndex: { tokens: Token[] };
};

const ref = (value: string | number) =>
  String(value).replace(/^\{([a-z0-9-]+)\}$/, "var(--$1)");

const block = (title: string, lines: string[]) =>
  [`  /* ${title} */`, ...lines.map((l) => `  ${l}`)].join("\n");

const vars = (tokens: Token[]) => tokens.map((t) => `--${t.name}: ${ref(t.value)};`);

export function tokensToCss(t: Tokens): string {
  const type = t.type.groups.flatMap((g) =>
    g.styles.flatMap((s) => [
      `--${s.name}-family: var(--font-${g.family}-stack);`,
      `--${s.name}-size: ${s.fontSize};`,
      `--${s.name}-leading: ${s.lineHeight};`,
      `--${s.name}-weight: ${s.fontWeight};`,
      ...(s.letterSpacing ? [`--${s.name}-tracking: ${s.letterSpacing};`] : []),
    ]),
  );
  const sections = [
    block("Colour: raw values, then semantic roles", vars(t.color.tokens)),
    block("Type families: the self-hosted face, then the stack", [
      `--font-mono-stack: var(--font-mono), ${t.type.families.mono};`,
      `--font-sans-stack: var(--font-sans), ${t.type.families.sans};`,
    ]),
    block("Type styles", type),
    block("Spacing", vars(t.spacing.tokens)),
    block("Radius", vars(t.radius.tokens)),
    block("Shadow", vars(t.shadow.tokens)),
    block("Duration", vars(t.duration.tokens)),
    block("Easing", vars(t.easing.tokens)),
    block("Layers", vars(t.zIndex.tokens)),
  ];
  return [
    "/* Generated from design/tokens.json by `npm run tokens`. Do not edit by hand. */",
    "",
    ":root {",
    sections.join("\n\n"),
    "}",
    "",
  ].join("\n");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const json = JSON.parse(readFileSync(new URL("../design/tokens.json", import.meta.url), "utf8"));
  writeFileSync(new URL("../app/tokens.css", import.meta.url), tokensToCss(json));
}
