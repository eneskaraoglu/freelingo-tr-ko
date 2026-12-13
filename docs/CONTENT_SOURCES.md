# Content sources

Every external dataset used in `content/` must be listed in the table
below with its license (CLAUDE.md). The content validator (rule 8, SPEC §9.4)
rejects any `source.dataset` that is not in this table.

## Datasets

| Dataset | License | Link | Used for | Added |
|---|---|---|---|---|
| CEFR-J | CEFR-J Wordlist Version 1.6, © Tono Laboratory, Tokyo University of Foreign Studies. Free "for both research and commercial purposes with a proper acknowledgement of the source"; making a modified list is allowed with citation (Japanese terms). Redistribution of the file itself is not addressed, so it is not committed. | https://www.cefr-j.org/download.html | CEFR levels of English words; planning which words the course teaches | 2026-10-18 |

| Tatoeba | CC BY 2.0 FR (part also CC0 1.0); audio has per-file licenses and is not used | https://tatoeba.org/en/downloads | Candidate English–Turkish example sentences for units and reading practice | 2026-10-19 |

### Tatoeba

Licence terms are on the downloads page: "These files are released under
CC BY 2.0 FR"; audio is licensed per file by its contributor and is not
used. CC BY requires crediting the authors.

- `npm run tatoeba -- <folder> [A1|A2|B1|B2]` reads the unpacked
  per-language exports (`eng_sentences_detailed.tsv`,
  `tur_sentences_detailed.tsv`, `eng-tur_links.tsv` from
  https://downloads.tatoeba.org/exports/per_language/) and writes the pairs
  whose English uses only words the course already teaches at or below that
  CEFR-J level (A1 by default; at most 8 / 10 / 12 / 15 words for A1 / A2 /
  B1 / B2) to `.generated/tatoeba-en-tr-<level>.json` (not committed), each
  with sentence IDs and authors. On 2026-10-21: A1 117,746 pairs, A2 190,361,
  B1 226,292 (2026-10-19, before the taught-words filter: A1 ≈ 139,000).
- The filter checks words, not grammar ("Can I get back to you on that?"
  passes): authors still choose sentences per unit.
- A Tatoeba sentence used in an exercise must carry
  `"source": { "dataset": "Tatoeba", "ref": "<English ID>/<Turkish ID>", "license": "CC BY 2.0 FR", "authors": ["<English author>", "<Turkish author>"] }`
  (validator rule 8 requires the ref and at least one author). Turkish translations are community-written and go
  through the native-speaker review like our own text.
- Settings → "Örnek cümle kaynakları" (shown only when the course uses
  sourced sentences) lists each dataset with links to its site and licence,
  and every sentence as "#<ref>: <authors>" (`src/core/content/credits.ts`,
  2026-10-19).

### CEFR-J Wordlist

Required acknowledgement (shown in the app's About text once CEFR-J levels
ship): *The CEFR-J Wordlist Version 1.6. Compiled by Yukio Tono, Tokyo
University of Foreign Studies. Retrieved from
https://www.cefr-j.org/download.html on 18 October 2026.*

To regenerate the planning list: download `CEFRJ_wordlist_ver1.6.zip` from
the link above, unzip it, then run
`npm run wordlist -- "<path>/CEFR-J Wordlist Ver1.6.xlsx" [A1|A2|B1|B2]`.
It writes that level's entries (A1 by default: 1,200; A2: 1,443), each
marked with whether the en-tr course already teaches it, to
`.generated/cefrj-<level>.json` (not committed).

## Original content

Review process: `docs/content-review-checklist.md`.

All text in `content/en-tr/` is written by the project and is released with
the app. Status per file:

| File | Status |
|---|---|
| `content/en-tr/course.json` | Draft – development sample |
| `content/en-tr/items.json` | Draft – development sample, pending native-speaker review (Phase 6) |
| `content/en-tr/units/u01.json` | Draft – 4 lessons + review (25 words), pending native-speaker review (Phase 6) |
| `content/en-tr/units/u02.json` | Draft – 5 lessons + review (37 words), pending native-speaker review (Phase 6) |
| `content/en-tr/units/u03.json` | Draft – 5 lessons + review (37 words), pending native-speaker review (Phase 6) |
| `content/en-tr/units/u04.json` | Draft – 6 lessons + review (40 words), Section 2, pending native-speaker review (Phase 6) |
| `content/en-tr/units/u05.json` | Draft – 6 lessons + review (42 words), Section 2; first unit using fill-in-the-blank, dialogue and reading; original sentences; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u06.json` | Draft – 6 lessons + review (43 words), Section 2; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u07.json` | Draft – 6 lessons + review (42 words), Section 2; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u08.json` | Draft – 6 lessons + review (42 words), Section 2; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u09.json` | Draft – 6 lessons + review (42 words), Section 2; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u10.json` | Draft – 6 lessons + review (42 words), Section 2; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u11.json` | Draft – 6 lessons + review (42 words), Section 3 (opens Temel 2); original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u12.json` | Draft – 6 lessons + review (42 words), Section 3; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u13.json` | Draft – 6 lessons + review (42 words), Section 3; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u14.json` | Draft – 6 lessons + review (42 words), Section 3; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u15.json` | Draft – 6 lessons + review (42 words), Section 3; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u16.json` | Draft – 6 lessons + review (42 words), Section 3; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u17.json` | Draft – 6 lessons + review (42 words), Section 3; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u18.json` | Draft – 6 lessons + review (42 words), Section 4 (opens Günlük hayat 1, A2); original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u19.json` | Draft – 6 lessons + review (42 words), Section 4; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u20.json` | Draft – 6 lessons + review (42 words), Section 4; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u21.json` | Draft – 6 lessons + review (42 words), Section 4; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u22.json` | Draft – 6 lessons + review (42 words), Section 4; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u23.json` | Draft – 6 lessons + review (42 words), Section 4; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u24.json` | Draft – 6 lessons + review (42 words), Section 4; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u25.json` | Draft – 6 lessons + review (42 words), Section 4; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u26.json` | Draft – 6 lessons + review (42 words), Section 5 (opens Günlük hayat 2, A2); original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u27.json` | Draft – 6 lessons + review (42 words), Section 5; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u28.json` | Draft – 6 lessons + review (42 words), Section 5; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u29.json` | Draft – 6 lessons + review (42 words), Section 5; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u30.json` | Draft – 6 lessons + review (42 words), Section 5; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u31.json` | Draft – 6 lessons + review (42 words), Section 5; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u32.json` | Draft – 6 lessons + review (42 words), Section 5; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u33.json` | Draft – 6 lessons + review (42 words), Section 5; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u34.json` | Draft – 6 lessons + review (42 words), Section 6 (opens Bağımsız 1, B1); original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u35.json` | Draft – 6 lessons + review (42 words), Section 6; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u36.json` | Draft – 6 lessons + review (42 words), Section 6; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u37.json` | Draft – 6 lessons + review (42 words), Section 6; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u38.json` | Draft – 6 lessons + review (42 words), Section 6; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u39.json` | Draft – 6 lessons + review (42 words), Section 6; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u40.json` | Draft – 6 lessons + review (42 words), Section 6; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u41.json` | Draft – 6 lessons + review (42 words), Section 6; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u42.json` | Draft – 6 lessons + review (42 words), Section 6; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u43.json` | Draft – 6 lessons + review (42 words), Section 6; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u44.json` | Draft – 6 lessons + review (42 words), Section 6; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u45.json` | Draft – 6 lessons + review (42 words), Section 6; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u46.json` | Draft – 6 lessons + review (42 words), Section 7 (opens Bağımsız 2, B1); original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u47.json` | Draft – 6 lessons + review (42 words), Section 7; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u48.json` | Draft – 6 lessons + review (42 words), Section 7; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u49.json` | Draft – 6 lessons + review (42 words), Section 7; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u50.json` | Draft – 6 lessons + review (42 words), Section 7; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u51.json` | Draft – 6 lessons + review (42 words), Section 7; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u52.json` | Draft – 6 lessons + review (42 words), Section 7; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u53.json` | Draft – 6 lessons + review (42 words), Section 7; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u54.json` | Draft – 6 lessons + review (42 words), Section 7; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u55.json` | Draft – 6 lessons + review (42 words), Section 7; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u56.json` | Draft – 6 lessons + review (42 words), Section 7; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u57.json` | Draft – 6 lessons + review (42 words), Section 7; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u58.json` | Draft – 6 lessons + review (42 words), Section 8; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u59.json` | Draft – 6 lessons + review (42 words), Section 8; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u60.json` | Draft – 6 lessons + review (42 words), Section 8; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u61.json` | Draft – 6 lessons + review (42 words), Section 8; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u62.json` | Draft – 6 lessons + review (42 words), Section 8; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u63.json` | Draft – 6 lessons + review (42 words), Section 8; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u64.json` | Draft – 6 lessons + review (42 words), Section 8; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u65.json` | Draft – 6 lessons + review (42 words), Section 8; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u66.json` | Draft – 6 lessons + review (42 words), Section 8; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u67.json` | Draft – 6 lessons + review (42 words), Section 8; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u68.json` | Draft – 6 lessons + review (42 words), Section 8; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u69.json` | Draft – 6 lessons + review (42 words), Section 8; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u70.json` | Draft – 6 lessons + review (42 words), Section 9; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u71.json` | Draft – 6 lessons + review (42 words), Section 9; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u72.json` | Draft – 6 lessons + review (42 words), Section 9; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u73.json` | Draft – 6 lessons + review (42 words), Section 9; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u74.json` | Draft – 6 lessons + review (42 words), Section 9; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u75.json` | Draft – 6 lessons + review (42 words), Section 9; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u76.json` | Draft – 6 lessons + review (42 words), Section 9; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u77.json` | Draft – 6 lessons + review (42 words), Section 9; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u78.json` | Draft – 6 lessons + review (42 words), Section 9; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u79.json` | Draft – 6 lessons + review (42 words), Section 9; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u80.json` | Draft – 6 lessons + review (42 words), Section 9; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u81.json` | Draft – 6 lessons + review (42 words), Section 2; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u82.json` | Draft – 6 lessons + review (42 words), Section 3; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u83.json` | Draft – 6 lessons + review (42 words), Section 4; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u84.json` | Draft – 6 lessons + review (42 words), Section 4; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u85.json` | Draft – 6 lessons + review (42 words), Section 4; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u86.json` | Draft – 6 lessons + review (42 words), Section 4; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u87.json` | Draft – 6 lessons + review (42 words), Section 5; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u88.json` | Draft – 6 lessons + review (42 words), Section 5; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u89.json` | Draft – 6 lessons + review (42 words), Section 5; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u90.json` | Draft – 6 lessons + review (42 words), Section 5; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u91.json` | Draft – 6 lessons + review (42 words), Section 6; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u92.json` | Draft – 6 lessons + review (42 words), Section 6; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u93.json` | Draft – 6 lessons + review (42 words), Section 6; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u94.json` | Draft – 6 lessons + review (42 words), Section 6; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u95.json` | Draft – 6 lessons + review (42 words), Section 6; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u96.json` | Draft – 6 lessons + review (42 words), Section 6; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u97.json` | Draft – 6 lessons + review (42 words), Section 6; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u98.json` | Draft – 6 lessons + review (42 words), Section 7; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u99.json` | Draft – 6 lessons + review (42 words), Section 7; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u100.json` | Draft – 6 lessons + review (42 words), Section 7; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u101.json` | Draft – 6 lessons + review (42 words), Section 7; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u102.json` | Draft – 6 lessons + review (42 words), Section 7; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u103.json` | Draft – 6 lessons + review (42 words), Section 7; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u104.json` | Draft – 6 lessons + review (42 words), Section 7; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u105.json` | Draft – 6 lessons + review (42 words), Section 8; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u106.json` | Draft – 6 lessons + review (42 words), Section 8; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u107.json` | Draft – 6 lessons + review (42 words), Section 8; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u108.json` | Draft – 6 lessons + review (42 words), Section 8; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u109.json` | Draft – 6 lessons + review (42 words), Section 8; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u110.json` | Draft – 6 lessons + review (42 words), Section 8; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u111.json` | Draft – 6 lessons + review (42 words), Section 8; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u112.json` | Draft – 6 lessons + review (42 words), Section 8; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u113.json` | Draft – 6 lessons + review (42 words), Section 9; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u114.json` | Draft – 6 lessons + review (42 words), Section 9; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u115.json` | Draft – 6 lessons + review (42 words), Section 9; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u116.json` | Draft – 6 lessons + review (42 words), Section 9; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u117.json` | Draft – 6 lessons + review (42 words), Section 9; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u118.json` | Draft – 6 lessons + review (42 words), Section 9; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u119.json` | Draft – 6 lessons + review (42 words), Section 9; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/units/u120.json` | Draft – 6 lessons + review (42 words), Section 9; original sentences and reading text; pending native-speaker review (Phase 6) |
| `content/en-tr/sheets/irregular-verbs.json` | Reference sheet (Phase 12 K5), 100 verbs in four pattern groups. Verb forms are facts and not copyrightable; the Turkish intro, notes and meanings were written for this app. No external dataset. |
| `content/en-tr/sheets/tenses.json` | Reference sheet (Phase 12 K6), the 12 tenses in three groups: structure, signal words, one original example with its Turkish; sentence drill. No external dataset. |
| `content/en-tr/sheets/prepositions.json` | Reference sheet (Phase 12 K7), 41 prepositions and verb + preposition patterns in four groups with original example sentences; blank and meaning drills. No external dataset. |
| `content/en-tr/sheets/phrasal-verbs.json` | Reference sheet (Phase 12 K8), 35 phrasal verbs grouped by base verb with original example sentences; meaning and blank drills. No external dataset. |
| `content/en-tr/sheets/linking-words.json` | Reference sheet (Phase 12 K9), 34 linking words in five groups with original example sentences; meaning and blank drills. No external dataset. |
