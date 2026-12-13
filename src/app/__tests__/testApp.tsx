import { render } from '@testing-library/react-native';

import type { Course } from '../../core/content/buildCourse';
import { buildCourse } from '../../core/content/buildCourse';
import type { Profile } from '../../core/types';
import type { ThemeChoice } from '../../features/ui/theme';
import { validCourse } from '../../core/content/__tests__/fixtures';
import { createTestDb } from '../../data/__tests__/testDb';
import type { Db } from '../../data/db';
import { migrate } from '../../data/migrations';
import { saveProfile } from '../../data/profileRepo';
import { AppRoot } from '../AppRoot';

export const TEST_NOW = new Date('2026-10-18T09:00:00.000Z');

type Insets = { top: number; bottom: number; left: number; right: number };

export async function renderApp(
  options: { profile?: Profile; course?: Course; prepare?: (db: Db) => Promise<void>; insets?: Insets; scheme?: ThemeChoice } = {},
) {
  const db: Db = await createTestDb();
  await migrate(db);
  if (options.profile) await saveProfile(db, options.profile);
  if (options.prepare) await options.prepare(db);
  const course = options.course ?? buildCourse(validCourse());
  const safeAreaMetrics = {
    insets: options.insets ?? { top: 0, bottom: 0, left: 0, right: 0 },
    frame: { x: 0, y: 0, width: 400, height: 800 },
  };
  const utils = render(
    <AppRoot loadDb={async () => db} loadCourse={() => course} now={() => TEST_NOW} safeAreaMetrics={safeAreaMetrics} colorScheme={options.scheme} />,
  );
  return { ...utils, db, course };
}
