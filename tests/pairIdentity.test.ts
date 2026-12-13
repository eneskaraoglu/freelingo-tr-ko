import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { loadAll } from 'js-yaml';

import langPair from '../langpair.json';
import { DATABASE_NAME } from '../src/data/expoDb';

// Pair-specific values outside app.config.ts also come from langpair.json,
// so two Freelingo apps never share a database file or a test target.
describe('pair identity outside the Expo config', () => {
  it('names the on-device database after the pair', () => {
    expect(DATABASE_NAME).toBe(langPair.dbName);
  });

  it('runs the release smoke test against this app', () => {
    const text = readFileSync(join(__dirname, '..', 'release-tests', 'phone-smoke.yaml'), 'utf8');
    const [header] = loadAll(text) as { appId?: string }[];
    expect(header?.appId).toBe(langPair.packageName);
  });
});
