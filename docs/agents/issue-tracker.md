# Issue tracker: Local Markdown

Issues and specs live as markdown files in `.scratch/`.

- One feature per directory: `.scratch/<feature-slug>/`
- The spec is `.scratch/<feature-slug>/spec.md`
- Tickets are one file each at `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from 01, never one combined file
- A `Status:` line near the top records state: ready-for-agent, in-progress, done
- Comments append under a `## Comments` heading at the bottom

Publish = create the file (make the directory if needed). Fetch = read the file at the given path.
