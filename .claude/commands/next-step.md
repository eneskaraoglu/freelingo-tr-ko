Find the first unchecked task in PROGRESS.md and complete it.

1. Read CLAUDE.md, PROGRESS.md and docs/SPEC.md (plus the phase doc the task points to).
2. State which task you picked and present a short plan. Wait for my approval.
3. Research/documentation tasks:
   - Use public sources only, cite a link for every claim.
   - Mark anything uncertain as "UNVERIFIED".
   - Write the result into the phase document named in PROGRESS.md.
4. Code tasks:
   - Write or update tests first.
   - Implement the code.
   - Run `npm test` and `npx tsc --noEmit`. Fix failures until everything passes.
   - Never mark a task done while any check fails.
5. Tick the task in PROGRESS.md, add a line under "Log", update "Current phase" if the phase changed.
6. Commit with a clear message (e.g. `feat(srs): add review scheduling`).
7. Finish by telling me what was done and what the next task is.

$ARGUMENTS
