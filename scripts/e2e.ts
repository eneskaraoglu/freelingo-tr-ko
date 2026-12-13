import { execFileSync, spawnSync } from 'node:child_process';
import { join } from 'node:path';

// Runs the Maestro flows in e2e/ on an Android emulator (see e2e/README.md).
// Expo Go's data is wiped first; Maestro's own clearState drops the emulator
// connection on API 36. Only emulators are used, never a real phone.
const EXPO_GO = 'host.exp.exponent';
const exe = process.platform === 'win32' ? '.exe' : '';
const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT;
const adb = sdk ? join(sdk, 'platform-tools', `adb${exe}`) : 'adb';
const maestro = process.env.MAESTRO_BIN ?? (process.platform === 'win32' ? 'maestro.bat' : 'maestro');

const emulator = execFileSync(adb, ['devices'], { encoding: 'utf8' })
  .split('\n')
  .map((line) => line.trim().split(/\s+/))
  .find(([serial, state]) => serial?.startsWith('emulator-') && state === 'device')?.[0];

if (!emulator) {
  console.error('No running Android emulator found. Start one first (see e2e/README.md).');
  process.exit(1);
}

const shell = (...args: string[]) => execFileSync(adb, ['-s', emulator, 'shell', ...args], { stdio: 'inherit' });
shell('pm', 'clear', EXPO_GO);
// The emulator's keyboard otherwise opens a stylus tutorial over text fields.
shell('settings', 'put', 'secure', 'stylus_handwriting_enabled', '0');
const run = spawnSync(maestro, ['--device', emulator, 'test', 'e2e', ...process.argv.slice(2)], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
process.exit(run.status ?? 1);
