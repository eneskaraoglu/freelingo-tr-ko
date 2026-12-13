import type { Course } from './buildCourse';

// Links shown with each external dataset (docs/CONTENT_SOURCES.md).
const DATASETS: Record<string, { url: string; licenseUrl: string }> = {
  Tatoeba: { url: 'https://tatoeba.org', licenseUrl: 'https://creativecommons.org/licenses/by/2.0/fr/' },
};

export type DatasetCredits = {
  dataset: string;
  license: string;
  url?: string;
  licenseUrl?: string;
  sentences: { ref: string; authors: string[] }[];
};

// Every sentence or item taken from an external dataset, once each, so the
// app can credit its authors (CC BY). Sorted by dataset, then ref.
export function sentenceCredits(course: Course): DatasetCredits[] {
  const sources = [...course.items.values(), ...course.exercises.values()].flatMap((x) => (x.source ? [x.source] : []));
  const byDataset = new Map<string, DatasetCredits>();
  const seen = new Set<string>();
  for (const s of sources) {
    const key = `${s.dataset}\u0000${s.ref ?? ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const group = byDataset.get(s.dataset) ?? { dataset: s.dataset, license: s.license, ...DATASETS[s.dataset], sentences: [] };
    byDataset.set(s.dataset, group);
    group.sentences.push({ ref: s.ref ?? '', authors: s.authors ?? [] });
  }
  const groups = [...byDataset.values()].sort((a, b) => a.dataset.localeCompare(b.dataset));
  for (const g of groups) g.sentences.sort((a, b) => a.ref.localeCompare(b.ref, 'en', { numeric: true }));
  return groups;
}
