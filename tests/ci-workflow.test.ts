import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { load } from 'js-yaml';

type Step = { uses?: string; run?: string; with?: Record<string, unknown> };
type Workflow = {
  on: { push?: { branches?: string[] }; pull_request?: unknown };
  jobs: Record<string, { steps: Step[] }>;
};

const root = join(__dirname, '..');
const workflow = load(
  readFileSync(join(root, '.github/workflows/ci.yml'), 'utf8'),
) as Workflow;
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as {
  scripts: Record<string, string>;
  engines: { node: string };
};
const steps = Object.values(workflow.jobs).flatMap((job) => job.steps);
const commands = steps.map((step) => step.run).filter(Boolean);

describe('CI workflow', () => {
  it('runs on pushes to main and on pull requests', () => {
    expect(workflow.on.push?.branches).toContain('main');
    expect(workflow.on).toHaveProperty('pull_request');
  });

  it('installs from the lockfile', () => {
    expect(commands).toContain('npm ci');
  });

  it.each(['typecheck', 'lint', 'test'])('runs the "%s" npm script', (script) => {
    expect(pkg.scripts[script]).toBeDefined();
    expect(commands.some((cmd) => cmd?.startsWith(`npm ${script === 'test' ? 'test' : `run ${script}`}`))).toBe(true);
  });

  it('uses a Node major version allowed by package.json engines', () => {
    const setupNode = steps.find((step) => step.uses?.startsWith('actions/setup-node'));
    const major = Number(setupNode?.with?.['node-version']);
    const requiredMajor = Number(/\d+/.exec(pkg.engines.node)?.[0]);
    expect(major).toBeGreaterThanOrEqual(requiredMajor);
  });
});
