import { z } from 'zod';

import type { LanguageProfile } from './types';

const Form = z.string().min(1);

// German word details on an item (plan §1.4). Every field is optional here;
// which fields a noun, verb or preposition needs is a German content rule
// (PROGRESS.md Phase 4).
const lexSchema = z.strictObject({
  // Nouns: grammatical gender and plural ("die Hunde"), or no plural.
  gender: z.enum(['m', 'f', 'n']).optional(),
  plural: Form.optional(),
  pluralNone: z.literal(true).optional(),
  // Verbs: present tense for the six persons, stem change ("e>i", "a>ä"),
  // auxiliary for the Perfekt, past participle, separable prefix ("auf").
  present: z.strictObject({ ich: Form, du: Form, er: Form, wir: Form, ihr: Form, sie: Form }).optional(),
  stemChange: z.string().regex(/^[a-zäöü]+>[a-zäöü]+$/).optional(),
  aux: z.enum(['haben', 'sein']).optional(),
  partizip2: Form.optional(),
  separablePrefix: Form.optional(),
  // Prepositions: the case they take; "wechsel" = accusative or dative.
  governs: z.enum(['akk', 'dat', 'gen', 'wechsel']).optional(),
});

// German. Lowercasing and word details so far. The German answer rules
// (ae/oe/ue/ss for ä/ö/ü/ß, strict articles and endings, noun capitals) come
// in PROGRESS.md Phase 4.
export const de: LanguageProfile = {
  code: 'de',
  locale: 'de',
  strictWords: new Set(),
  strictSuffixes: [],
  lexSchema,
};
