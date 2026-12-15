# 06: Storm curtain

**Status:** ready-for-agent

**Pull request:** PR B

**What to build:** Covers the screen from the first frame and holds the scroll. First visit covered 0.6s and clear by about 1.8s; return visits 0.2s and about 1s. Any scroll, swipe, key or tap, or Skip intro, clears it in 0.4s. The words under it are real HTML.

**Blocked by:** Tickets 05.

- [ ] The storm gate is a pure, unit-tested module
- [ ] Nothing behind the storm shows before it clears
- [ ] The page never scrolls under the storm
- [ ] A failsafe opens the page if the scene never starts
