import { AppRoot } from './src/app/AppRoot';
import { loadBundledCourse } from './src/data/bundledContent';
import { openAppDb } from './src/data/expoDb';

// Device entry point: wires the real database and bundled content into
// AppRoot. Tests render AppRoot directly with an in-memory database.
export default function App() {
  return <AppRoot loadDb={openAppDb} loadCourse={loadBundledCourse} />;
}
