Run a full quality check of the project without changing any feature code.

1. Run `npm test`, `npx tsc --noEmit` and `npm run lint` (skip any that do not exist yet and say so).
2. Summarize results: what passed, what failed, and why.
3. Compare the implemented code with docs/SPEC.md and list any gaps or drift.
4. Check that PROGRESS.md matches reality (ticked tasks are really done).
5. Propose fixes as a list, but do not apply them until I approve.
