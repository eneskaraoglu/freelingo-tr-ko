// Generates the app's sound effects as small WAV files (SPEC §8.8). The
// tones are synthesised here, so they are original work with no licence to
// track, and anyone can regenerate them: `npm run sounds`.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const RATE = 22050;

type Note = { hz: number; ms: number; gain?: number };

// A short sine note with a soft attack and a longer release, so nothing
// clicks. `overtone` adds a quiet third harmonic for a slightly rougher tone.
function note({ hz, ms, gain = 1 }: Note, overtone = 0): Float32Array {
  const n = Math.round((RATE * ms) / 1000);
  const out = new Float32Array(n);
  const attack = Math.min(n, Math.round(RATE * 0.004));
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    const env = Math.min(1, i / attack) * Math.pow(1 - i / n, 1.6);
    out[i] = gain * env * (Math.sin(2 * Math.PI * hz * t) + overtone * Math.sin(2 * Math.PI * hz * 3 * t));
  }
  return out;
}

// Notes one after another, each overlapping the previous one's tail a little.
function sequence(notes: Note[], overtone = 0, overlapMs = 15): Float32Array {
  const parts = notes.map((x) => note(x, overtone));
  const overlap = Math.round((RATE * overlapMs) / 1000);
  const total = parts.reduce((sum, p) => sum + p.length, 0) - overlap * (parts.length - 1);
  const out = new Float32Array(total);
  let at = 0;
  for (const p of parts) {
    for (let i = 0; i < p.length; i++) out[at + i] = (out[at + i] ?? 0) + p[i]!;
    at += p.length - overlap;
  }
  return out;
}

function wav(samples: Float32Array, volume: number): Buffer {
  const data = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]! * volume));
    data.writeInt16LE(Math.round(v * 32767), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE * 2, 28); // byte rate
  header.writeUInt16LE(2, 32); // block align
  header.writeUInt16LE(16, 34); // bits per sample
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

export const SOUNDS: Record<string, () => Buffer> = {
  // A light tick when a choice or tile is tapped.
  tap: () => wav(note({ hz: 1400, ms: 28 }), 0.22),
  // Two rising notes: right on the first try.
  correct: () => wav(sequence([{ hz: 659, ms: 80 }, { hz: 988, ms: 160 }]), 0.4),
  // One soft note: right, with a typo or after a hint.
  correctSoft: () => wav(note({ hz: 659, ms: 140 }), 0.3),
  // A low falling tone, never harsh.
  wrong: () => wav(sequence([{ hz: 262, ms: 110 }, { hz: 220, ms: 170 }], 0.25), 0.3),
  // A short rising arpeggio when a session is finished.
  finish: () => wav(sequence([{ hz: 523, ms: 90 }, { hz: 659, ms: 90 }, { hz: 784, ms: 90 }, { hz: 1047, ms: 260 }]), 0.4),
};

if (require.main === module) {
  const dir = join(__dirname, '..', '..', 'assets', 'sounds');
  mkdirSync(dir, { recursive: true });
  for (const [name, make] of Object.entries(SOUNDS)) {
    const file = join(dir, `${name}.wav`);
    writeFileSync(file, make());
    console.log(`${name}.wav`);
  }
}
