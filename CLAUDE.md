@AGENTS.md

## Agent skills

### Issue tracker
Specs and tickets live as local markdown in `.scratch/`. See `docs/agents/issue-tracker.md`.

### Domain docs
Single-context: `CONTEXT.md` at the root, ADRs in `docs/adr/` when there are any. See `docs/agents/domain.md`.

### Working rules
- The approved site design canvas and design system are the source of truth. Code matches them and never redefines them.
- One draft PR per build-plan step. Shubham merges every PR; never merge without his word.
- Commits: Conventional Commits (`type(scope): subject`, imperative, lowercase, header 72 or under), with no Co-Authored-By or "Generated with" trailers. PR bodies carry no "Generated with" line either.
- Test first at the seams the spec names. Run `npm run typecheck` and `npm test` before every commit.
