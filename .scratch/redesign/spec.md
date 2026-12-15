# Spec: the storm-to-sea redesign

**Status:** ready-for-agent

Source of truth: the approved site design canvas and design system (Story Mode, approved Dec 14 to 15 2026), and the build plan of Dec 15 2026. Go-ahead to code, in Shubham's words on Dec 15 2026: "lets go ahead with the code".

## Problem Statement

Hiring managers for AI engineer, full stack and backend roles land on a terminal-themed one-pager that reads like every other developer portfolio. It shows three projects, none of Shubham's own design and code work, and nothing a visitor can try. The approved redesign turns the site into one walk from a storm on a rooftop down to the open sea, with the work placed along the way, a radio that answers questions about the work, and a page for each project.

## Solution

Rebuild the site to match the approved canvas, in eight pull requests that each keep the site working:

- A home page drawn in Three.js through an ASCII pass: storm curtain, rooftop hero, gutters, sluice gates, river, harbour, flags, radio hut, breakwater, pier and open sea.
- Every word on every page is server-rendered HTML. The 3D world draws behind it.
- Six project pages (Days of Poker, Finvault, X-EV, The Washee, REE Studio, Lore of Toons), each walking around its own 3D art, with a production note and proof links.
- A plain view, and a light version shown automatically when WebGL is missing or the frame rate is under 30.
- An interactive 3D radio in the radio hut, mirrored by a hidden HTML radio for keyboards and screen readers, answering from saved answers and later from Claude Haiku 5.5.
- Sound made with Web Audio, off by default, behind one switch shared by every page.
- A "Lost at sea" 404, a "How the radio works" page, a writing list, LinkedIn recommendations, /llms.txt and Markdown copies of each page.

## User Stories

1. As a hiring manager, I want the hero to say "AI Engineer" and what Shubham has shipped, so that I know in one line whether to read on.
2. As a hiring manager, I want a way to skip the walk and read everything as plain HTML, so that I can scan fast.
3. As a visitor on a slow phone or without WebGL, I want the light version with the same words, so that the page stays quick.
4. As a visitor, I want the storm to clear on any scroll, swipe, key or tap, so that the intro never holds me up.
5. As a keyboard user, I want Skip to content, Skip intro and Jump to (⌘K, Ctrl+K or /), so that I can move without a mouse.
6. As a visitor, I want each menu link to land on its section's words, also from another page, so that the menu does what it says.
7. As a hiring manager, I want experience as a changelog with dates, roles and proof, so that I can check the history.
8. As a hiring manager, I want a work table and a page per project with role, dates, team, stack, a production note and proof links, so that I can judge depth.
9. As a visitor, I want to press a preset or type a question on the radio and get an answer from the page's facts, so that I can ask what I care about.
10. As a screen reader user, I want the radio as plain HTML controls that drive the same state, so that I can use it fully.
11. As a visitor, I want sound to start off and play only after I turn it on, with the choice remembered across pages, so that the site never surprises me.
12. As a visitor, I want each project page and each home section to have its own quiet sound when sound is on, so that the walk feels like a place.
13. As a visitor who mistypes a URL, I want a "Lost at sea" page that leads back, so that I am not stranded.
14. As an AI agent or crawler, I want /llms.txt, /index.md and a Markdown copy of each page, so that I can read the site without running scripts.
15. As Shubham, I want every fact written once in a typed content module, so that pages, the plain view, the radio and the AI never disagree.
16. As Shubham, I want the AI answers capped by a $5 workspace limit, per-visitor and site limits, an answer log and a kill switch, so that cost stays small and predictable.
17. As Shubham, I want the canvas and design system kept in step after every merge, so that the design stays the source of truth.

## Implementation Decisions

- **App:** the existing Next.js 16 App Router app on Vercel, React 19, TypeScript strict.
- **Content module:** one typed module holds every fact (profile, contact, stats, impact figures, experience, projects with production notes and proof, recognition, recommendations, writing, skills, education). Pages, the plain view, saved answers, the AI facts block and the Markdown copies are all built from it. REE Studio and Lore of Toons are "design and code" work; no founder or owner wording anywhere.
- **Tokens:** the design system's tokens.json is copied into the repo and turned into CSS custom properties: raw colours, semantic roles, type, spacing, radii, shadows, durations, easings and z-index. Components use semantic tokens only.
- **Fonts:** IBM Plex Sans (400, 600) and JetBrains Mono (400, 500, 700), self-hosted woff2 through `next/font/local`.
- **Logo:** the pixel S mark plus block cursor on an 8 by 5 cell grid, drawn from one cell map. The favicon is the mark on a Night square. The old blue "SA" favicon and nav text are retired.
- **3D:** `three` in one client component, dynamically imported: one scene, an ASCII shader pass, a camera on a scroll path, and a section map tying scroll position to camera shots. Paused off screen. Phones draw at most 1.25x pixel density.
- **Light version switch:** no WebGL, or under 30 frames a second in the first 3 seconds after the storm, shows the light version unless the visitor chose "Walk the city anyway" (remembered).
- **Storm gate:** holds the scroll until the storm clears. First visit covered 0.6s, clear by about 1.8s; return visits 0.2s and about 1s. Any input clears it in 0.4s.
- **Radio:** a small radio state store drives the 3D radio and the hidden HTML radio, so both agree. Answer matcher maps presets and common phrasings to stations; off-topic gets the set line.
- **Sound:** a Web Audio module of filtered noise and tones, no audio files, behind a pure state machine.
- **AI:** `POST /api/radio` with `@anthropic-ai/sdk`, Claude Haiku 5.5, Upstash for the answer log and limits, `RADIO_AI=off` kill switch. Details in the Radio AI answers plan.
- **Motion:** full motion for every visitor, by Shubham's call; no reduced-motion version. The old reduced-motion handling is removed with the old parts in PR B.
- **Old parts removed in PR B:** the newspaper intro, the old console widget, the skill sphere, and the reduced-motion handling.

## Testing Decisions

Tests check behaviour at the seams, not internals.

- **Unit (Vitest):** content module (every engineering project has role, dates, team and stack; no placeholder text; no founder wording; no internal details), tokens (every token in tokens.json reaches the CSS with the same value), logo cell map, radio answer matcher, answer-log key tidying, sound state machine, storm gate, section map, light version switch.
- **Route (Vitest, model and Upstash mocked):** origin and method checks, input length, limits, log hits, injection attempts, model errors and refusals, kill switch.
- **Browser (Playwright, Chromium and WebKit):** every page loads with no console errors; screenshots at 390, 1440 and 1920 wide; keyboard path through the hidden radio; Skip to content, Skip intro and Jump to.
- **CI:** typecheck, unit tests, build and the browser smoke test on every PR.

## Out of Scope

- TenderScope, any founder wording for REE Studio, and a photo of Shubham.
- A reduced-motion version (fix 11 of the comparison).
- Analytics beyond what Vercel already gives.

## Further Notes

- Shubham adds the Anthropic key and Upstash in Vercel himself before PR F. The key is never pasted in chat.
- Hero lede: keep the approved line unless he changes it before PR B.
