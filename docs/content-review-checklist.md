# Native-speaker content review – checklist

Every unit is a draft until a native Turkish speaker with good English has
reviewed it (CONTENT_SOURCES.md "Original content" status). The reviewer
should not be its author. A teacher of English is ideal.

## How to review a unit

1. `npm run review:export -- u01` writes `.generated/review/u01.md`: the
   unit's words with every accepted translation, every sentence a learner
   sees with the answers the app accepts, and the guidebook.
2. Go through the sheet with the checklist below. Mark each line ✓ or write
   the correction next to it.
3. Play the unit once in the app (Expo Go or a test build): type a few
   natural alternatives and check they are accepted.
4. Give the sheet back. The author fixes the content, the reviewer checks
   the fixes, and the unit's status in `docs/CONTENT_SOURCES.md` becomes
   "Reviewed by <name>, <date>".

Fixing a released word: its English text cannot change (released-content
gate, `docs/RELEASE.md` §5). Add a new item and stop using the old one in
new exercises; translations, notes and sentences can be corrected freely.

## Checklist

### Turkish
- [ ] Every Turkish sentence sounds natural to a native speaker (not a word-by-word translation).
- [ ] Spelling and Turkish letters (ç ğ ı İ ö ş ü) are correct; punctuation follows Turkish rules.
- [ ] Translations of a word list every common meaning a learner might type (e.g. *ev*, *yuva*); none is wrong or rare.
- [ ] Words that are ambiguous in Turkish have a hint where needed (*o (erkek)* / *o (kadın)*).
- [ ] Grammar notes and the guidebook explain the point correctly and simply, with correct examples.
- [ ] The tone is friendly and neutral; nothing childish, rude or culturally insensitive.

### English
- [ ] Every English word and sentence is correct US English; UK spellings are listed as accepted variants (`variants`).
- [ ] Sentences sound natural and are at the unit's level (CEFR-J level of the words, grammar of the unit).
- [ ] Typed answers accept every reasonable correct answer (word order variants, contractions, *mom/mother*), and nothing wrong.
- [ ] Word-bank and listening tiles: no wrong tile could also form a correct answer.
- [ ] Spoken sentences ("Sesli söyle") are sensible to say aloud.

### Learning
- [ ] Each lesson only uses words taught in it or earlier (the validator checks IDs; the reviewer checks meaning).
- [ ] New words are not too many in one lesson; sentences repeat earlier words.
- [ ] Wrong choices in multiple choice are clearly wrong for a learner who knows the word.
- [ ] The guidebook covers what the lessons practise, including the Turkish-speaker difficulty of the unit.

### Rights and safety
- [ ] All text is original or comes from a dataset listed in CONTENT_SOURCES.md with its `source` (Tatoeba ID).
- [ ] No names of real people, brands or other apps; nothing unsuitable for ages 13+.

## Status

The status of each unit lives in `docs/CONTENT_SOURCES.md` ("Original
content" table). Units u01–u04 are drafts pending this review
(PROGRESS.md Phase 9).
