# Freelingo – Product Spec

The app is called **Freelingo** (renamed 2026-10-18; the owner keeps the
name although other products use it – `phase8-curriculum-research.md` §6).
The Android package is `com.freelingo.app`. The code, repository, Expo slug
and database file keep the name `codeek-lang`.

Status: v1 (2026-10-18). All sections decided; the first course (section 2)
was approved by the owner. Changes are made by updating this file.

## 1. Vision
A free, offline-first language-learning app that keeps the motivating parts of
gamified apps but puts real learning first.

## 2. Target learners and first course
- Language pair (decided 2026-10-18): Turkish speakers learning English.

**Approved by the owner on 2026-10-18** (based on `phase1-research.md`
§2.3, §2.7, §2.8):

| Question | Proposal | Why |
|---|---|---|
| Who is it for? | Turkish-speaking teens (13+) and adults who are complete beginners or know only a few words | Beginners gain most from a guided path; 13+ avoids extra rules for young children's data |
| App language | Turkish interface, Turkish grammar notes | Learners at Pre-A1 cannot read English instructions |
| MVP level range | **Pre-A1 → A1**, about 6 units, ~30 lessons, ~250 words | Matches research recommendation (§2.8); small enough for one author to write and review |
| After MVP | **Up to B2** (owner, 2026-10-18): 9 sections, 80 units, ~4,500 words – `docs/curriculum-a1-b2.md` | Duolingo's English courses reach B2 in 8 sections (`phase8-curriculum-research.md` §1) |
| English variety | US English for audio and the canonical answer; UK spellings accepted as variants | One TTS voice and one canonical spelling keep content simple; accepting both avoids unfair rejections |
| Word list source | CEFR-J Wordlist 1.6 (license confirmed on cefr-j.org on 2026-10-18, see CONTENT_SOURCES.md) | Only free-for-commercial-use A1–B2 list found (§2.6) |
| Focus areas | Articles, SVO word order, /θ/ /ð/ /w/ /v/ sounds | Most frequent Turkish learner difficulties (§2.7) |

## 3. Data model

Decided 2026-10-18. Based on `phase1-research.md` §1.7, §1.8, §2.8 and §3.7.
Field types are TypeScript-style; `?` means optional.

The model has two halves:
- **Content** is read-only. It ships with the app as JSON in `content/`
  (exact schema in §9) and is loaded into memory.
- **Learner state** is read-write. It lives in on-device SQLite
  (`src/data/`). It refers to content only by stable string IDs.

### 3.1 Content entities

```
Course    { id, fromLang: "tr", toLang: "en", title, contentVersion }
Section   { id, courseId, order, cefr: "preA1" | "A1" | "A2" | ..., title }
Unit      { id, sectionId, order, title, canDo: string,   // goal in Turkish
            guidebook: string }                         // Markdown, Turkish
Lesson    { id, unitId, order, kind: "learn" | "unitReview",
            newItemIds: string[], exerciseIds: string[] }
Item      { id, text: string,            // English word or short phrase
            translations: string[],      // Turkish, first one is canonical
            variants?: string[],         // other accepted English spellings
            pos?: string, cefr: string, note?: string }
Exercise  { id, lessonId, type: ExerciseType,
            itemIds: string[],           // every item this exercise uses
            targetItemIds: string[],     // items it is designed to test
            note?: string,               // Turkish grammar hint shown when wrong
            ...typeSpecificFields }      // prompt, choices, answers: §6
```

- **The memory unit is the Item** (a word or fixed phrase, not a sentence).
  This answers open question §1.8 "what is the item?". Duolingo also modelled
  words, not sentences (§1.2).
- `ExerciseType` for MVP: `selectMeaning`, `matchPairs`, `wordBank`,
  `listenTap`, `typeAnswer` (see §6); later `speak`, `fillBlank`,
  `dialogue`, `reading` (§6.9–6.12). Lesson kinds grew to `learn`,
  `unitReview`, `sectionReview` (§8.3).
- **Sheet** *(Phase 12, §8.12, §9.5)*: a reference page ("Kaynak") with
  columns and grouped rows, outside the path. It introduces no items and
  holds no learner state; its practice exercises are generated at runtime.
- **IDs are stable strings** such as `en-tr.u03.l02.e05` and `item.apple`.
  Content updates must never reuse or rename an ID. Learner state that points
  to a removed ID is ignored, not deleted.

### 3.2 Learner state (SQLite tables)

| Table | Key | Fields | Purpose |
|---|---|---|---|
| `profile` | single row | `courseId`, `createdAt`, `dailyGoal` (1–3 sessions), `startingPoint` (`new`/`basics`, §4.3; schema v2), `reminderTime?` (HH:MM local), `reminderEnabled`, `freezesHeld` (0–2), `showStreak` (§7.7), `speechRate` (`normal`/`slow`), `soundEffects` (§8.8), `theme` (`system`/`light`/`dark`, §8.10) | Settings and streak freezes. No account, no personal data |
| `item_memory` | `itemId` | `state` (new/learning/review/relearning), `difficulty`, `stability`, `due`, `lastReview?`, `reps`, `lapses` | FSRS state per item (§1.4) |
| `review_log` | autoincrement | `itemId`, `exerciseId`, `reviewedAt`, `rating` (1–4), `correct`, `usedHint`, `hadTypo`, `durationMs` | History for FSRS tuning later (§1.7) and for debugging. Stays on device |
| `lesson_progress` | `lessonId` | `firstCompletedAt`, `timesCompleted`, `bestAccuracy` | Path unlocking and replay XP |
| `daily_activity` | `date` (local `YYYY-MM-DD`) | `xp`, `lessonsCompleted`, `reviewsCompleted`, `goalMet`, `freezeUsed` | Streak, "total days learned", daily goal |
| `answer_report` | autoincrement | `exerciseId`, `answer`, `reportedAt` | "My answer should be accepted" reports (§2.8) |
| `meta` | `key` | `value` | Schema version, last loaded `contentVersion` |

- **Derived, not stored:** current streak, total days learned, total XP,
  unit/lesson unlock state, today's review queue. They are computed by pure
  functions in `src/core/` from the tables above, so there is one source of
  truth.
- **Times** are stored as UTC ISO strings. `daily_activity.date` uses the
  device's local date when the activity happened. Time-zone edge cases are
  an open question for the gamification task (§3.8 of the research).

### 3.3 How an answer updates memory

One exercise can involve several items. After each answer:

| Result | `targetItemIds` | Other `itemIds` |
|---|---|---|
| Wrong | Again (1) | not updated |
| Right with a hint or a typo | Hard (2) | not updated |
| Right first try | Good (3) | Good (3), only if the item is already past "new" |

- Only target items take the blame for a wrong answer, so a mistake does not
  spread to words the learner may know. This answers open question §1.8
  "credit assignment".
- An item is reviewed at most once per lesson. If a wrong exercise is
  repeated at the end of the lesson (§1.7), only the first answer updates
  memory.
- Recognition and production update the same Item memory in the MVP.
  Splitting them is a later option.
- Exact rating rules may be refined in the "Exercise grading rules" and
  "Spaced repetition" tasks.

### 3.4 Not in the model (MVP)
- User accounts, emails, sync, devices: there is no server (§10).
- Currency, hearts, energy, leagues: not built (§3.7 of the research).

## 4. Level system

Decided 2026-10-18. Based on `phase1-research.md` §2.1–§2.3 and §2.8.
Depends on the first course in §2. If the MVP range changes, only
§4.2 changes.

### 4.1 Structure
Course → Section → Unit → Lesson → Exercise (entities in §3.1).

| Level | Rule |
|---|---|
| Section | One CEFR band (`preA1`, `A1`, `A2`, …) |
| Unit | One can-do goal written by us in Turkish, e.g. "Kendimi tanıtabilirim" (I can introduce myself). Can-do goals are paraphrased, never copied from Council of Europe text (research §2.6) |
| Lesson | 4–6 **learn** lessons per unit, then 1 **unit review** lesson |
| Learn lesson | 10–15 exercises; introduces 6–10 new items; ordered recognition → production (§6.7) |
| Unit review | 12–15 exercises built from the unit's items; no new items |

### 4.2 MVP course map (Turkish → English)

| Section | CEFR | Units | Lessons | New items |
|---|---|---|---|---|
| 1 | Pre-A1 | 3 | ~15 + 3 reviews | ~120 |
| 2 | A1 (start) | 3 | ~15 + 3 reviews | ~130 |

About 250 items in total, matching §2. **Superseded 2026-10-18 by the
course map to B2 in `docs/curriculum-a1-b2.md`** (Section 1 = the units
below; Sections 2–9 follow). The original MVP unit-by-unit plan (topics,
can-do goals, grammar focus, word lists) is in `docs/phase6-course-plan.md`:
u01 Merhaba!, u02 Sayılar ve renkler, u03 Ailem (Section 1); u04 Evim ve
eşyalarım, u05 Yiyecek ve içecek, u06 Günüm (Section 2).

### 4.3 Unlock rules
- The path is **linear**: lesson N+1 opens when lesson N is completed.
- The unit review opens when all learn lessons of the unit are completed.
  The next unit opens when the unit review is completed.
- **Updates never lock what a learner reached** (2026-10-18): a lesson an
  update adds before the furthest lesson the learner has completed is
  *open* (playable, not blocking). The way forward continues after that
  furthest lesson; once nothing is left ahead, the first open lesson
  behind becomes the current one ("Sonraki ders" offers it).
- A lesson is **completed** when every exercise has been answered. There is
  no pass mark and no failure: wrong exercises come back once at the end of
  the lesson (§5.4), then the lesson ends.
- **Every completed lesson and unit can be replayed at any time**, and the
  global review session (§5) is always available. This keeps learner choice
  that the 2022 Duolingo path removed (research §2.1).
- **Jump ahead** (2026-10-19): a section the learner has not reached shows
  a "Bu bölüme atla" button. It opens a short test (up to 12 words, one
  exercise each, taking turns between recognition and production) on the
  words of every unfinished lesson in the earlier sections. At least **80 %
  right on the first try** marks all those lessons completed (all or
  nothing). Failing changes no lesson; the answers are still saved like a
  review (memories, review log), and the test counts as a review session
  for the daily goal. The words are sampled with a fixed seed, so a retry
  asks the same words.
- Onboarding offers two starting points (§8):
  - "I'm new" → Section 1, Unit 1.
  - "I know some basics" → Section 2, Unit 1. Section 1 is unlocked for
    replay but its items are not added to the learner's memory until a
    Section 1 lesson is played.
- No placement test or "jump ahead" test in the MVP (§10).

### 4.4 How levels are shown
- Each section shows its CEFR label and progress, e.g. "Pre-A1 · 2/3 units".
- Each unit shows its can-do goal and the number of its words the learner
  has learned (items with `state = review`).
- The app never claims a certified CEFR level. Labels describe the content,
  not the learner.

## 5. Spaced repetition

Decided 2026-10-18. Based on `phase1-research.md` §1.4 and §1.7.

### 5.1 Algorithm
- **FSRS** through the MIT-licensed `ts-fsrs` library (research §1.4), with
  its **default weights**. Version pinned in `package.json`.
- The library is wrapped behind our own small interface in
  `src/core/srs/` (`initMemory`, `applyRating`, `isDue`,
  `retrievability`), so the app never imports `ts-fsrs` directly and the
  scheduler can be replaced.
- Running inside React Native/Hermes is **UNVERIFIED** until the
  "Spaced repetition engine" task. Fallback: implement the FSRS-6 formulas
  from the published algorithm (research §1.4) in plain TypeScript.

### 5.2 Parameters

| Parameter (`ts-fsrs` name) | Value | Why |
|---|---|---|
| `request_retention` | 0.90 | Anki's default balance of retention and workload (research §1.4) |
| `maximum_interval` | 365 days | Keeps every word appearing at least yearly in a small course |
| `enable_fuzz` | true | Spreads due dates so reviews don't bunch on one day |
| `enable_short_term` | false | Same-day repeats are handled by the lesson (§5.4), not the scheduler; memory updates at most once per item per session (§3.3) |
| weights `w` | library defaults | No learner data yet; tune later (§5.6) |

Default values of these options were not shown in the library README; set
all of them explicitly.

`ts-fsrs` 5.4.2 applies fuzz after its `maximum_interval` cap, so raw
intervals can reach 366–367 days. `src/core/srs/scheduler.ts` clamps the
due date to 365 days after the review (found by a unit test, 2026-10-18).

### 5.3 When items enter memory
- An item gets an `item_memory` row the first time it appears in a
  **completed** lesson. Its first rating comes from that lesson's answers
  (§3.3).
- Leaving a lesson early discards its ratings; nothing is half-saved.

### 5.4 Inside a lesson
- A wrongly answered exercise is added **once** to the end of the lesson.
  Answering it again does not change memory (§3.3).
- Learn lessons include up to **3 due review items** from earlier lessons,
  mixed among the new material (about 1 review per 3 new items, research
  §1.7). Exactly: `min(3, floor(newItems / 3))` items, most at risk first,
  never words the lesson itself uses, spread evenly and never as the first
  exercise; exercises chosen as in §5.5 (`src/core/review/mixReviews.ts`).
- Success rate per lesson is recorded (`lesson_progress.bestAccuracy`).
  Target is 70–85% (research §1.3). The MVP **does not adapt** to it yet; it
  is measured so a later version can.

### 5.5 Review session and practice

Revised 2026-10-30 (Phase 12, `docs/phase12-practice-and-sheets.md`): the
daily cap is gone, the button opens a hub, and practice modes were added.
Items marked *(Phase 12)* name the task that built them; all of them
shipped in 1.0.6 (2026-10-31).

- **Due items:** `due` ≤ end of the learner's current local day.
- **Order:** lowest current retrievability first (most at risk of being
  forgotten).
- **Size:** one session = up to 12 items, about 15 exercises. The learner can
  start another session right away.
- **No daily cap** (owner, 2026-10-30; §10 "any practice limit – Never").
  After a long break the most at-risk words come first, 12 per session, for
  as many sessions as the learner wants. The 60-a-day cap of 1.0.0–1.0.5
  was removed in Phase 12 R1; the queue no longer reads the day's history.
- **Exercise choice per item:**
  - stability < 7 days → recognition (`selectMeaning`, `listenTap`,
    generated `matchPairs`);
  - stability ≥ 7 days → production (`typeAnswer`, `wordBank`).
  - Review exercises are generated from the item's own data (text and
    translations) when the content has no suitable exercise (§6.8).
- **Authored before generated:** an authored exercise is used when it targets
  the item, has the right kind (recognition: `selectMeaning`, `listenTap`,
  `dialogue`; production: `typeAnswer`, `wordBank`, `fillBlank`) and uses
  only words the learner has already learned. Authored `matchPairs` is not
  used, because it would also rate words that are not due. Otherwise one is
  generated (§6.8); a generated `selectMeaning` needs 2 other words for
  choices, else a generated `typeAnswer` is used.
- **Generated variety** *(Phase 12 R6)*, only in review and practice
  sessions, never in the jump test: four or more recognition words without
  an authored exercise form one generated `matchPairs` whose pairs are only
  queue words (so only due words are rated; a wrong pair rates both words
  Again, §6.2); a generated `listenTap` is used on every other repetition
  when listening is not paused; `selectMeaning` runs tr→en for words with
  lapses. Everything is deterministic (`seededShuffle` with item ids).
- **Review hub** *(Phase 12 R4)*: the "Tekrar et" button on the path (its
  label carries the due count) opens a hub, not a session. The hub shows a
  due card ("N kelime tekrar bekliyor" → "Başla") and practice cards:
  - **Zayıf kelimeler** – learned words (state ≠ `new`) that are not due,
    lowest retrievability first, then most lapses;
  - **Son hatalarım** – words answered wrong in the last 14 days
    (`review_log.correct = 0`), most recent first, each once;
  - **Ünite seç** *(R5)* – a unit or a whole section; its learned words,
    lowest retrievability first;
  - **Kaynaklar** – the cheatsheets (§8.12).
  Empty states say what is true: nothing due, no learned words yet, or no
  exercise could be built. The hub reloads when it regains focus.
- **Practice updates memory like a review.** FSRS handles an early review:
  a word due tomorrow and practised today gets a small stability gain when
  its retrievability is still high; a wrong answer is a real lapse. A
  practice session counts as a session for the goal and streak (§7.3) and
  earns review XP (§7.2). Session kinds are `lesson`, `review`, `practice`;
  `practice` only changes the results wording.
- The review button is never locked and never costs anything.
- Implementation: `src/core/srs/reviewQueue.ts`,
  `src/core/review/reviewExercises.ts`, `src/core/review/practiceQueue.ts`
  *(Phase 12)*, `src/features/review/` (hub and practice screens); lessons,
  reviews and practice share `src/features/lesson/SessionPlayer.tsx` and
  `src/data/completeSession.ts`.

### 5.6 Later (not MVP)
- Opt-in, anonymous export of `review_log` to fit FSRS weights to our
  exercises.
- Adapting lesson difficulty to the 70–85% target.

## 6. Exercise types (MVP)

Decided 2026-10-18. Based on `phase1-research.md` §2.4, §2.7 and §2.8.
All grading is done by pure functions in `src/core/grading/`.

### 6.1 Result of grading
Every answer is graded to one of:
- `correct`
- `correctWithTypo` (with the fixed answer to show)
- `wrong`

It also records `usedHint` (the learner tapped a word to see its
translation). §3.3 turns this into an FSRS rating per item.

### 6.2 The five MVP types

| Type | Shows | Learner does | Fields (besides §3.1) | Correct when |
|---|---|---|---|---|
| `selectMeaning` | A word or short phrase, EN or TR | Picks 1 of 3–4 choices | `direction`, `prompt`, `choices[]`, `answerIndex` | The chosen index equals `answerIndex` |
| `matchPairs` | 4–5 EN words and their TR meanings | Taps matching pairs | `pairs[]` of `{itemId, en, tr}` | Graded **per item**: an item with any mismatch is `wrong` for that item, the others `correct`. A wrong pair counts against **both** items in it. The exercise as a whole is `wrong` (and repeats once) if any pair was mismatched |
| `wordBank` | A sentence in one language | Builds the translation from tiles | `direction`, `prompt`, `answer` (canonical), `distractors[]` (2–4 tiles) | The tile sequence equals the canonical answer's tiles |
| `listenTap` | A play button (on-device TTS reads `answer`, EN) | Builds what they heard from tiles | `answer`, `distractors[]`, `slowAudio: true` | Same as `wordBank` |
| `typeAnswer` | A word or sentence, EN or TR | Types the translation | `direction`, `prompt`, `answers[]` (first is canonical) | Matches any accepted answer after §6.3, or within §6.4 typo rules |

- Tiles always build exactly one answer (the canonical one), so tile
  exercises need no variant lists (research §2.4).
- Distractor choices and tiles come from items of the same or earlier units,
  preferably the same part of speech.

### 6.3 Normalization (typed answers)
Before comparing, both the learner's answer and every accepted answer are
normalized:
1. Unicode NFC; curly quotes and apostrophes → straight (`’` → `'`).
2. Lowercase with the **answer language's** rules
   (`toLocaleLowerCase('tr')` for Turkish, so `I` → `ı` and `İ` → `i`).
3. Remove punctuation `. , ! ? ; : " ( )` and the dash; keep apostrophes
   inside words (`don't`, `Ali'nin`).
4. Collapse runs of whitespace; trim.
5. English only: expand contractions on both sides with a fixed table
   (`don't` → `do not`, `I'm` → `i am`, `it's` → `it is`, `can't` →
   `cannot`, …). `can not` and `cannot` are equal.

### 6.4 Typo tolerance (typed answers)
Compare word by word with the closest accepted answer that has the same
number of words.
- A word of **5 or more letters** may differ by **one edit** (insert,
  delete, replace or swap two neighbours: Damerau–Levenshtein distance 1).
- At most **2 typo words** per answer; otherwise `wrong`.
- A typo is **never** accepted when:
  - the typed word is itself a different valid word in the course
    (`form`/`from`, `then`/`than`), or
  - the difference is an article (`a`, `an`, `the`), a pronoun
    (`he`/`she`/`it`), or a final `-s` / `-es` on English words.

  These are the learning targets for Turkish speakers (research §2.7), so
  they are always graded strictly.
- Word order is always strict.
- **Turkish characters:** typing `i s g c o u` instead of `ı ş ğ ç ö ü` is
  graded `correct` (not a typo), with a short notice showing the correct
  spelling. This is a keyboard problem, not a memory problem.
- English variety: UK spellings (`colour`, `travelled`) are accepted as
  variants of US spellings via the accepted-answer list (§2). An item's
  `variants` (e.g. `colour` for `color`, `2` for `two`) are added to the
  accepted answers of the typed exercises the draft generator writes.
- Implementation: `src/core/grading/typeAnswer.ts`. "A different valid word
  in the course" means any word of any item's `text` (English) or
  `translations` (Turkish). The Turkish-letter fallback and one typo can
  apply together (`teşekkürler` typed as `tesekurler` → correct with typo).

### 6.5 Feedback
- After **Check**, show whether the answer is right, and always show the
  canonical answer.
- For `correctWithTypo`, highlight the corrected letters.
- For `wrong`, show the canonical answer and, if one exists, a one-line
  Turkish note (`Exercise.note?`) on the grammar point.
- Every typed exercise has a "**Cevabım doğru olmalı**" ("My answer should
  be accepted") button that saves to `answer_report` (§3.2). No network.
- **On the choice itself** *(Phase 12 S2)*: in choice and tile exercises
  the chosen answer is marked right or wrong where it stands (icon, text
  and colour, plus `accessibilityState`), and the correct choice is
  revealed. Short animations: a press scale on cards, tiles and buttons, a
  pulse on a correct choice, a horizontal shake on a wrong one, a slide-up
  for the feedback panel and the XP popping in on results. React Native's
  built-in `Animated` only; with the system reduce-motion setting on,
  nothing moves (§8.9).
- **Sounds** *(Phase 12 S1)*: tap, correct, correct-soft (typo or hint),
  wrong and finish, following the "Ses efektleri" switch (§8.8).

### 6.6 Hints
Tapping a word in the prompt shows its translation from the item list. It
is free and unlimited, and it sets `usedHint` → rating Hard (§3.3).

### 6.7 Order inside a learn lesson
New items appear first in recognition types (`selectMeaning`,
`matchPairs`), then in guided production (`wordBank`, `listenTap`), then
in free production (`typeAnswer`). This follows the easy-to-hard order in
research §2.5.

### 6.8 Generated review exercises
For review and practice sessions (§5.5), `selectMeaning`, `matchPairs`,
`listenTap` *(Phase 12)* and single-word `typeAnswer` exercises can be
generated from `Item.text` and `Item.translations` alone. Sentence
exercises always come from authored content.

- A target language with its own keyboard (`needsOwnKeyboard` in its profile,
  Korean) gets "choose the word" instead of generated typing.
- Wrong choices and pairs never share the text or a meaning with the asked
  word (아빠 / 아버지 are both *baba*).
- Single letters (`pos: "letter"`) are never asked by ear.

Sheet drills (§8.12) are the other generated kind: `fillBlank`,
`selectMeaning` and `wordBank` built from a sheet's rows, with empty
`itemIds` and `targetItemIds`, so they never rate word memory.

### 6.9 Speaking: "Sesli söyle" (self-check)

Decided 2026-10-18 (owner): speaking practice now, automatic checking later.

- The learner sees an English sentence (and its Turkish meaning when the
  sentence came from a word-bank exercise), says it aloud, taps
  "Doğrusunu dinle" to hear the on-device voice, then rates themselves:
  "Doğru söyledim" or "Tekrar denemeliyim". No microphone is used; nothing
  is recorded or sent anywhere.
- Answering grades it at once (no "Kontrol et"). Feedback is kind for both
  ratings ("Harika!" / "Sorun değil…"), never "Yanlış".
- **Practice only:** a self-rating is not a memory rating (§5), does not
  count for accuracy or the first-try XP bonus (§7.2) and is never
  repeated at the end of the lesson.
- "Şimdi konuşamıyorum" skips speaking exercises for 15 minutes, like
  "Şimdi dinleyemiyorum" (§8.9).
- Content: one per learn lesson, drafted by `npm run draft-lessons` from a
  hand-written listening (preferred) or word-bank sentence. Not used in
  unit or review sessions.
- Later: automatic checking with on-device speech recognition, if the spike
  in PROGRESS.md shows it works offline (§10).

### 6.10 Fill in the blank (`fillBlank`)

Added 2026-10-19 for grammar contrasts from Section 3 on (*a / an*,
*is / are*, *he / she*).

- An English `sentence` with exactly one `___`, an optional Turkish
  `translation`, `answers` (accepted words for the blank, first canonical)
  and optional `choices` (3–4, including the answer). Validator: rule 6
  (`blank`, `choices`, `answers`).
- With choices the learner picks a word; it is shown in the sentence.
  Without choices they type it, graded like a typed English answer (§6.3,
  §6.4: case, spacing, one typo in longer words).
- Feedback shows the whole sentence ("Doğru cevap: Yes, please.").
- Review sessions use it as a production exercise (§6.8). Written by hand;
  the draft generator does not make them.

### 6.11 Dialogue (`dialogue`)

Added 2026-10-19 for Section 4 on.

- `lines`: a short English conversation between speakers `a` (left) and
  `b` (right), each with an optional Turkish `translation`. Tapping a line
  reads it aloud (on-device voice).
- The learner chooses the next line from `choices` (3–4, `answerIndex`),
  graded like multiple choice; feedback shows the right reply. Validator:
  rule 6 (`dialogue`, `choices`).
- Review sessions use it as a recognition exercise (§6.8). Written by hand.

### 6.12 Reading (`reading`)

Added 2026-10-19 for Section 6 on (input grows with level,
`curriculum-a1-b2.md` §2).

- A `title`, `paragraphs` of English text (each with an optional Turkish
  `translation`, shown on request with "Türkçesini göster") and 1–4
  `questions` (3–4 choices each). "Metni dinle" reads the whole text aloud.
- Check is enabled once every question has an answer. Right only when every
  question is right; feedback shows the score ("Doğru cevaplanan sorular:
  1/2") and the right answer to each missed question. Validator: rule 6
  (`reading`, `choices`).
- Not used in review sessions (too long for a quick review). Texts use at
  least 98 % known words (research §4); Tatoeba sentences may be used with
  their `source`.

## 7. Gamification

Decided 2026-10-18. Based on `phase1-research.md` §3.5–§3.8. All rules are
pure functions in `src/core/` (`xp.ts`, `streak.ts`), computed from the
tables in §3.2.

### 7.1 Principles
- Never punish mistakes. No hearts, energy, lives or practice limits.
- No currency, shop, ads, wagers, boosts or rankings.
- Nothing is paywalled; there is nothing to pay for.

### 7.2 XP

| Activity | XP |
|---|---|
| Complete a learn lesson or a unit review | 10 |
| Complete a review session (§5.5) | 10 |
| Complete a practice session (§5.5) or a sheet drill (§8.12) *(Phase 12)* | 10 |
| Bonus: +1 per exercise right on the first try | up to +5 |
| Replay an already completed lesson | 50% of the above, rounded down |

- No speed bonus, timer or multiplier.
- XP is personal progress only: a daily total and a lifetime total.
- First-try accuracy stays in XP but is capped at +5, so trying hard items
  is never costly (answers research §3.8, question 5).

### 7.3 Daily goal
- The learner picks **1, 2 or 3 sessions per day** (default 1). A learn
  lesson, unit review, review session, practice session or sheet drill
  *(Phase 12)* each count as one.
- `daily_activity.goalMet` is true once the goal is reached that day.
- **The goal is a minimum, never a limit** (owner, 2026-10-18). After the
  goal is met the learner can keep starting new lessons and replays; no
  screen says "done for today" or blocks more learning.

### 7.4 Day and streak
- **A day counts** when at least one session is completed. It is filed
  under the device's **local date at the time of completion**.
- If the device date moves backwards (travel, clock change), new activity
  is filed under the latest date already recorded, so a day is never
  counted twice. No other time-zone handling in the MVP (answers research
  §3.8, question 1).
- **Current streak:** consecutive counted days, where a day covered by a
  freeze also counts, ending today, or yesterday if today has no activity
  yet.
- **Total days learned:** number of counted days ever. It never resets and
  is shown next to the streak.

### 7.5 Streak freezes (free)
- The learner starts with **1** freeze and can hold at most **2**.
- One freeze is **earned** each time the streak reaches a multiple of 7 days.
- When the app opens after missed days, freezes are applied automatically,
  one per missed day, oldest day first, if enough are held. If not enough
  are held, the streak resets to 0 and the held freezes are kept.
- The app shows a calm note: "1 dondurma kullanıldı, serin korunuyor" ("1
  freeze used, your streak is safe"). It never shows guilt messages.
- When the streak resets, no note is shown at all; the header simply shows
  the new streak (and total days learned keeps counting).
- Implementation: rules in `src/core/streak.ts` and `src/core/xp.ts`;
  `src/data/openDay.ts` applies freezes on app open;
  `src/data/completeSession.ts` updates the day, XP, goal and freezes.

### 7.6 Milestones
Short celebration screens at streaks of 3, 7, 14, 30, 100 and 365 days, and
at 50, 100 and 250 learned words. No rewards beyond the celebration.

### 7.7 Showing or hiding the streak
A setting "Seriyi göster" (show streak), on by default. When it is off, the
path shows total days learned only (answers research §3.8, question 3).

### 7.8 Reminders
- Local notifications only; no server.
- Asked **after the first completed lesson**, not at install. Off unless
  the learner says yes.
- The learner picks the time (default 19:00). At most **one per day**, and
  none if today's goal is already met.
- Text rotates through 6–10 neutral or encouraging Turkish messages and
  never repeats the last 3 (research §3.2). No guilt, threats or sad
  mascots.
- After 3 days in a row without activity following a reminder, the app
  shows one in-app question: change the time, or pause reminders. It does
  not keep sending them.
- One-tap off in Settings.
- Implementation: one-off local notifications are planned for the next 7
  days (`src/core/reminders.ts`), so today can be skipped once the goal is
  met and texts can rotate. The plan is rebuilt when the app opens, after
  every session and on any reminder or goal change
  (`src/features/notifications/reminderService.ts`). The time is set in
  30-minute steps. The back-off question is shown on the path; "Pause" turns
  reminders off.
- Turkish message texts are reviewed in the "Content review checklist" task
  (Phase 6).

## 8. Screen flows

Decided 2026-10-18. All interface text is Turkish (§2). Screens live in
`src/features/<name>/`.

### 8.1 Map

```mermaid
flowchart TD
  Start([App opens]) --> Check{Profile exists?}
  Check -- no --> W[Welcome]
  W --> SP[Starting point]
  SP --> DG[Daily goal]
  DG --> Path
  Check -- yes --> FZ{Missed days?}
  FZ -- yes --> FN[Freeze / streak note]
  FN --> Path
  FZ -- no --> Path[Path - home]
  Path --> L[Lesson player]
  Path --> RH[Review hub]
  RH --> R[Review or practice session]
  RH --> K
  Path --> K[Kaynaklar - sheets]
  K --> SH[Sheet page]
  SH --> D[Sheet drill]
  Path --> GB[Unit guidebook]
  Path --> P[Progress]
  Path --> S[Settings]
  L --> Res[Results]
  R --> Res
  D --> Res
  Res --> MS{Milestone?}
  MS -- yes --> Cel[Celebration]
  Cel --> NA
  MS -- no --> NA{First lesson ever?}
  NA -- yes --> Ask[Reminder question]
  Ask --> Path
  NA -- no --> Path
```

### 8.2 Onboarding (first launch only)
1. **Welcome:** app name, one sentence on what it teaches. Button "Başla"
   (Start).
2. **Starting point:** "Yeni başlıyorum" (I'm new) or "Biraz biliyorum" (I
   know some basics) – see §4.3.
3. **Daily goal:** 1, 2 or 3 sessions per day (§7.3), with an estimate of
   minutes. Default 1.
4. → Path. No account, no sign-in, no notification question yet.

### 8.3 Path (home)
- **Header:** current streak (or total days learned if hidden, §7.7), today's
  XP against the goal, number of due reviews.
- **Body:** sections with CEFR label and progress (§4.4); units with their
  can-do goal and a guidebook button; lesson nodes in order, each shown as
  completed, current or locked.
- **Folding** (2026-10-19): only the section with the current lesson (or
  the last one when all is done) is open; others show title and progress
  and open or close with a tap. Keeps ~600 lessons fast.
- **Section review** ("Bölüm tekrarı", lesson kind `sectionReview`): the
  last lesson of each section's last unit (validator rule 11); its drafts
  sample 25 words from the whole section.
- **Actions:**
  - Tap the current or a completed lesson → Lesson player.
  - Tap a locked lesson → short note on what unlocks it.
  - **Review** button ("Tekrar et", with the due count) → Review hub
    (§5.5) *(Phase 12 R4)*.
  - Header links: İlerlemem (§8.11), Kaynaklar (§8.12, *Phase 12 K2*),
    Ayarlar.
- **Finding the current lesson** *(Phase 12 R0)*: a "Devam et" card under
  the review card names the current unit and lesson ("Kaldığın yer: Ailem ·
  Ders 3") and opens it in one tap (hidden when the course is finished);
  finished units fold to one row inside the open section (tap to expand);
  and the path scrolls to the current lesson when it opens and when it
  regains focus (no animation with reduce motion on).

### 8.4 Lesson player (also used by review sessions)
- **Top:** progress bar and close (X) button.
- **Middle:** the exercise (§6.2). Prompt words can be tapped for hints
  (§6.6). Listening exercises have play and slow-play buttons.
- **Hearing the target language everywhere** *(Phase 10 A1)*: a
  target-language prompt (`selectMeaning`, `wordBank`, `typeAnswer` with
  `toSource`) has a 🔊 button; a target-language word is spoken when tapped
  (`selectMeaning` choices, the target column of `matchPairs`, target
  `wordBank` tiles as they are placed, `fillBlank` choices). The source
  language is never spoken. All of it uses the Settings speed (§8.8).
- **Bottom:** "Kontrol et" (Check) button, enabled once an answer is given.
- **Feedback panel** slides up after Check: right / right with typo / wrong,
  the canonical answer, an optional note, the report button for typed
  answers (§6.5), and "Devam" (Continue). A target-language answer has a
  🔊 button next to it (a `fillBlank` reads the whole sentence); source
  answers and `matchPairs` have none.
- Wrong exercises come back once at the end (§5.4).
- **Close (X):** confirmation in the page "Dersten çıkılsın mı? İlerleme
  kaydedilmez" (Leave the lesson? Progress is not saved), with Stay and
  Leave.
  Android's back button opens the same question (and closes it again);
  iOS swipe-back is off during lessons and reviews.
- The on-screen keyboard never covers "Kontrol et" (typed answers).
- No timers, no hearts, no failure screen.

### 8.5 Results
- XP earned with the breakdown (§7.2), accuracy, new words learned, today's
  goal progress, and the streak update.
- *(Phase 12 R2)* The words answered wrong in this session (English –
  Turkish), for every session kind, from the session's own ratings.
- "Devam" → Milestone celebration (if any, §7.6) → Reminder question (only
  after the very first completed lesson, §7.8) → Path.
- After a lesson, when the path has a next lesson (the "current" one once
  this lesson is saved), the main button is **"Sonraki ders"** and the
  outlined one "Derslere dön". Both go through the same milestones and
  reminder question, then open the next lesson or the path. With nothing
  left to do, or after a review, practice or drill session, only "Devam" is
  shown; it returns to where the session started (path or review hub).

### 8.6 Reminder question
"Her gün hatırlatma ister misin?" (Would you like a daily reminder?), with a
time picker (default 19:00), "Evet" and "Şimdi değil" (Not now). "Not now"
can be changed later in Settings. The system permission prompt appears only
after "Evet".

### 8.7 Unit guidebook
The unit's can-do goal, its Turkish grammar notes (`Unit.guidebook`), and
its word list with audio buttons. Read-only, works offline.

### 8.8 Settings
- Daily goal (1–3)
- Reminders on/off and time
- Show streak (§7.7)
- Audio: speech speed (normal / slow), sound effects on/off. The sound
  effects (tap, correct, correct-soft, wrong, finish; §6.5) are short
  original tones generated by `scripts/sounds/` into `assets/sounds/`,
  played with `expo-audio`, preloaded once, never cutting speech. *(Phase 12 S1; before it the switch
  existed but played nothing.)*
- About: version, content sources and licenses (from
  `docs/CONTENT_SOURCES.md`), open-source licenses
- Reset progress, with confirmation in the page, not a system dialog. It
  deletes all learner data including the profile, so the app returns to
  onboarding.
- Every change is saved immediately; there is no Save button.

### 8.9 Accessibility (applies to all screens)
- Every control has a screen-reader label in Turkish.
- Text follows the system font size.
- Colour is never the only signal for right or wrong: an icon and text are
  always shown too.
- Listening exercises have a "can't listen now" option that skips them for
  15 minutes without penalty.
- **Reduce motion** *(Phase 12 S2)*: with the system setting on, the
  animations of §6.5 and the path's auto-scroll (§8.3) do not move anything;
  colour, icon and text changes stay.

Implementation notes (2026-10-18):
- An automated audit (`src/features/ui/__tests__/a11yAudit.ts`) walks
  onboarding, path, guidebook, settings, every exercise type, its feedback and
  the results screen, and fails if any tappable element lacks a role or label.
- The right/wrong result is announced to screen readers after Check
  ("Yanlış. Doğru cevap: merhaba"), besides the live region on Android.
- Checked on an Android 9 phone at 1.3× system font size: path, lesson,
  feedback panel and quit dialog fit without clipping.
- Daily reminders are off inside Expo Go (it lacks expo-notifications' native
  code on Android); they work in real builds.

### 8.10 Appearance: light and dark theme
- Settings → **Görünüm** offers three choices: **Sistem** (default, follows
  the phone's light/dark setting and changes live when it changes), **Açık**
  and **Koyu**. Saved immediately in `profile.theme`
  (`system`/`light`/`dark`; added in the next schema version, existing
  profiles get `system`).
- All colours come from one place, `src/features/ui/theme.ts`, as two
  palettes with the same keys (background, surface, text, muted, primary,
  primaryText, border, selected, correct, wrong). Screens read the active
  palette through a `useTheme()` hook and never hard-code a colour.
- Both palettes keep text contrast at WCAG AA (4.5:1 for normal text, 3:1
  for large text and icons). Right/wrong keeps its icon and text in both
  themes (§8.9).
- The status bar and navigation bar follow the theme. There is no flash of
  the wrong theme on start: the saved choice is read before the first screen.

Implementation notes (2026-10-20):
- `contrast.ts` computes the WCAG ratio; tests check 12 colour pairs in both
  palettes. The light primary blue was darkened slightly (#1A6FD8 → #1868CC)
  because it measured 4.27:1 on the selected background.
- The accessibility walk (§8.9) runs in the dark theme and also fails on any
  text or text input without a theme colour (placeholders included).
- The saved choice is applied as soon as the profile is read; the short
  loading screen before that (and onboarding, before a profile exists)
  follows the phone's setting. The status bar is drawn by AppRoot with light
  icons on the dark theme and dark icons on the light theme.

### 8.11 Progress screen ("İlerlemem")
Opens from a button in the path header; back returns to the path. Everything
is computed by pure functions in `src/core/stats.ts` from the tables in §3.2
(nothing new is stored). It shows:

- **Summary cards:** total XP, current streak (hidden if `showStreak` is
  off, §7.7), longest streak, total days learned.
- **Words:** learned (`item_memory.state = review`), in progress
  (`learning` or `relearning`) and not started (items in the course with no
  memory row), plus learned words per CEFR level (preA1, A1, A2, B1, B2) from
  each item's `cefr` tag.
- **Last 7 days:** a bar chart of daily XP (from `daily_activity`), with a
  marker on days the goal was met; a 30-day total under it. Each bar has a
  screen-reader label ("Pazartesi: 25 XP, hedef tamam").
- **Course:** per section, completed units / all units and a progress bar;
  overall percent of learn lessons completed in the whole course.
- **Tekrar** *(Phase 12 R7)*: answers in the last 7 days, 30-day accuracy
  (labelled "cevap", because `review_log` also holds lesson answers), words
  at risk (learned and retrievability < 0.85) and the five most-lapsed
  words, all from `review_log` and `item_memory`. Hidden while the log is
  empty.
- Calm wording, no comparisons with other people and no guilt messages
  (§7.1). With no activity yet it shows a short friendly empty state.

### 8.12 Kaynaklar: reference sheets *(Phase 12)*
Decided 2026-10-30 (`docs/phase12-practice-and-sheets.md` §3.2). The
popular "English cheatsheet" topics as pages inside the app, each with a
practice button. Content format in §9.5.

- **List** ("Kaynaklar"): opened from the path header and from the review
  hub; sheets in their `order` with title and a one-line intro.
- **Sheet page**: title, intro (the guidebook's limited Markdown), groups of
  rows rendered as cards, not a real table, so they fit a phone at 1.3× font
  in both themes: first cell bold with an audio button (same as the
  guidebook word list), remaining cells with their column label. Links to
  the related units' guidebooks. Read-only, offline.
- **"Pratik yap"**: shown when the sheet declares a drill. A session of 12
  generated exercises (§6.8): `fillBlank` from a pattern ("go – ___ – gone")
  or the row's example sentence, `selectMeaning` en→tr from a meaning
  column, `wordBank` tr→en from example sentences. Rows rotate with the
  seed `<sheet id>.<local date>.<sessions today>` so repeated sessions cover
  the whole sheet; distractors follow the lesson draft generator (same group
  first, never equal to another cell of the row, no duplicates, typing when
  fewer than two candidates exist). Ids `sheet.<slug>.r<row>.<kind>`.
- **Drills do not rate word memory** (v1): their exercises have empty
  `itemIds` and `targetItemIds`. They are scored, earn XP (§7.2) and count
  as a session (§7.3). Linking rows to items is a later decision.
- **Licensing**: verb forms and grammar facts are not copyrightable; every
  Turkish explanation and example sentence is original. Each sheet has a
  row in `docs/CONTENT_SOURCES.md`.
- First sheets: irregular verbs, tenses overview, prepositions, phrasal
  verbs, linking words.
- Implementation: `src/core/sheets/sheetDrills.ts`,
  `src/features/sheets/`, shared Markdown renderer in
  `src/features/ui/Markdown.tsx`.

## 9. Content format

Decided 2026-10-18. Implements the content entities in §3.1.

### 9.1 Folder layout

```
content/
  en-tr/                  # course folder: <toLang>-<fromLang>
    course.json           # course, sections, list of unit files
    items.json            # every word / phrase of the course
    units/
      u01.json            # one unit with its lessons and exercises
      u02.json
      ...
    sheets/               # Phase 12: reference sheets (§8.12, §9.5)
      irregular-verbs.json
      ...
```

- Lessons and exercises are written **inside** their unit file, so one unit
  can be authored and reviewed as one file. The loader flattens them into
  the §3.1 entities and fills in `unitId` and `lessonId`.
- Files are bundled with the app (no download in the MVP).

### 9.2 Schema
- The schema is written once with **zod** in `src/core/content/schema.ts`.
  It is the single source of truth: TypeScript types are inferred from it,
  and the loader and a `npm run validate:content` script both use it.
- Exercises are a union on `type` (§6.2).

Example `units/u01.json` (shortened):

```json
{
  "id": "en-tr.u01",
  "sectionId": "en-tr.s1",
  "order": 1,
  "title": "Merhaba!",
  "canDo": "Selam verip kendimi tanıtabilirim.",
  "guidebook": "## Selamlaşma\nİngilizcede ...",
  "lessons": [
    {
      "id": "en-tr.u01.l01",
      "order": 1,
      "kind": "learn",
      "newItemIds": ["item.hello", "item.i", "item.am"],
      "exercises": [
        {
          "id": "en-tr.u01.l01.e01",
          "type": "selectMeaning",
          "itemIds": ["item.hello"],
          "targetItemIds": ["item.hello"],
          "direction": "en-tr",
          "prompt": "hello",
          "choices": ["merhaba", "teşekkürler", "evet"],
          "answerIndex": 0
        },
        {
          "id": "en-tr.u01.l01.e07",
          "type": "typeAnswer",
          "itemIds": ["item.i", "item.am"],
          "targetItemIds": ["item.am"],
          "direction": "tr-en",
          "prompt": "Ben Ali'yim.",
          "answers": ["I am Ali.", "I'm Ali."],
          "note": "İngilizcede 'am' fiili gerekir: I am ..."
        }
      ]
    }
  ]
}
```

Example `items.json` entry:

```json
{ "id": "item.hello", "text": "hello", "translations": ["merhaba", "selam"],
  "pos": "interjection", "cefr": "preA1",
  "source": { "dataset": "CEFR-J", "license": "see CONTENT_SOURCES.md" } }
```

### 9.3 Fields not shown in §3.1
- `source?: { dataset, ref?, license }` on items and exercises. It is
  **required** for anything taken from an external dataset (e.g. a Tatoeba
  sentence ID). Every dataset must also be listed in
  `docs/CONTENT_SOURCES.md` (CLAUDE.md).
- `contentVersion` in `course.json`: an integer, raised on every content
  change, so the app can detect updates (§3.2 `meta`).

### 9.4 Validation rules
The validator fails with a clear message (file, ID, rule) if any of these
break:
1. Every file matches the zod schema.
2. All IDs are unique across the course and start with the course prefix
   (`en-tr.`) or `item.`.
3. Every referenced ID exists: `sectionId`, unit files listed in
   `course.json`, `newItemIds`, `itemIds`, `targetItemIds`.
4. `targetItemIds` ⊆ `itemIds`, and `targetItemIds` is not empty.
5. Each item is introduced (`newItemIds`) in exactly one lesson of the
   course; an exercise may only use items introduced in the same or an
   earlier lesson.
6. `selectMeaning`: 3–4 choices, no duplicates, valid `answerIndex`.
   `matchPairs`: 4–5 pairs. `wordBank`/`listenTap`: 2–4 distractors that
   are not words of the answer. `typeAnswer`: at least one answer, no
   duplicates after normalization (§6.3).
7. Lesson sizes follow §4.1 (10–15 exercises; learn lessons 6–10 new
   items) – reported as **warnings**, not errors, so drafts can be saved.
8. Every exercise or item with external text has a `source` (§9.3), and
   its `source.dataset` appears in the "Datasets" table of
   `docs/CONTENT_SOURCES.md`. (Whether text is external cannot be detected
   automatically; authors must add `source`.)
9. `order` values are unique and consecutive within their parent.
10. Guidebooks use only the Markdown the app shows (`## ` headings,
    `- ` bullets, paragraphs, bold, italic): no tables, no other heading
    levels. Sheet intros (§9.5) follow the same rule; a sheet's table is
    structured data, not Markdown.
11. The last lesson of a section's last unit is its `sectionReview` (§8.3).
12. **Sheets** *(Phase 12 K1)*: every row has exactly `columns.length`
    cells; drill column indices are in range; `relatedUnitIds` and row
    `itemId`s exist; ids are unique and prefixed (rule 2); `order` values
    are consecutive (rule 9); a sheet with a `drill` must yield at least 4
    exercises, so "Pratik yap" is never an empty promise.

### 9.5 Sheet schema *(Phase 12)*
`content/en-tr/sheets/<slug>.json`, listed in `course.json` as
`"sheetFiles": ["irregular-verbs.json", …]` (optional, so courses and test
fixtures without sheets stay valid).

```
Sheet {
  id: "en-tr.sheet.<slug>", order, title,
  intro: string,                       // Markdown, rule 10
  columns: string[],                   // >= 2 Turkish labels
  groups: [{ title, note?,
             rows: [{ cells: string[], // == columns.length; "a / b" = alternatives
                      itemId?, example?: { en, tr } }] }],
  drill?: { kinds: ( { type: "blank", pattern: string,      // "{0} – {1} – {2}"
                       answerColumns: number[], translationColumn?: number }
                   | { type: "meaning", promptColumn: number, answerColumn: number }
                   | { type: "sentence" } )[] },            // needs rows with example
  relatedUnitIds?: string[]
}
```

Example (trimmed):

```json
{ "id": "en-tr.sheet.irregular-verbs", "order": 1, "title": "Düzensiz fiiller",
  "intro": "## Neden düzensiz?\n\nBazı fiiller geçmiş zamanda -ed almaz. ...",
  "columns": ["Fiil", "Geçmiş (V2)", "3. hali (V3)", "Anlam"],
  "groups": [{ "title": "Hiç değişmeyenler",
               "rows": [{ "cells": ["cut", "cut", "cut", "kesmek"], "itemId": "item.cut" }] }],
  "drill": { "kinds": [{ "type": "blank", "pattern": "{0} – {1} – {2}",
                         "answerColumns": [1, 2], "translationColumn": 3 }] },
  "relatedUnitIds": ["en-tr.u18", "en-tr.u26"] }
```

The loader adds `sheets` to the course object; sheets introduce no items
(rule 5 does not apply) and the released-content guard ignores them because
no learner state points at a sheet.

## 10. Out of scope for MVP

Decided 2026-10-18. "Later" items may come after the MVP; "Never" items go
against the project's principles.

| Feature | Status | Reason |
|---|---|---|
| Accounts, sign-in, cloud sync, multiple devices | Later | Local-first (CLAUDE.md); needs a backend |
| Leagues, leaderboards, friends, sharing | Later (cooperative only) | Needs a server; mixed evidence (research §3.5) |
| Placement test, "jump ahead" tests | Later | Two starting points are enough for Pre-A1→A1 (§4.3) |
| Stories and dialogues | Later | High value but high content cost (research §2.5) |
| Automatic speaking checks, pronunciation scoring | Later | Offline options evaluated in docs/spikes/speech-recognition.md; on-device only, optional, voice test pending; self-check speaking is in (§6.9) |
| Adaptive difficulty in lessons | Later | Needs data; MVP only measures accuracy (§5.4) |
| FSRS weight tuning from learner data | Later | Needs opt-in data export (§5.6) |
| Content downloads / updates over the network | Later | MVP content is bundled (§9.1) |
| Other courses and interface languages | Later | First course only (§2) |
| Legendary / hard mode, timed challenges | Later | Not core to learning |
| Web or desktop version | Later | Mobile first |
| Tablet-specific layouts | Later | Phone layout must still work on tablets |
| Analytics or crash reporting that sends data | Later, opt-in only | No data leaves the device in the MVP |
| AI tutor, AI explanations, AI-generated content | Out | No paid APIs (CLAUDE.md); content is human-written and reviewed |
| Hearts, energy, lives, any practice limit | Never | Punishes learning (research §3.1) |
| Gems, shop, in-app purchases, subscriptions, ads | Never | Free app, nothing paywalled (§7.1) |
| Streak wagers, XP boosts | Never | Gambling-like, rewards volume (research §3.1) |
| Guilt-based or repeated notifications | Never | §7.8 |
