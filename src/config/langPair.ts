import { z } from 'zod';

import raw from '../../langpair.json';

// The language pair this app is built for. langpair.json in the repo root is
// the only place with pair-specific values (README "Language-pair
// architecture"); app code reads them from here, validated and typed.
// app.config.ts and the Gradle signing plugin read the same file.

const LangCode = z.string().regex(/^[a-z]{2,3}$/, 'expected an ISO 639 language code such as "de"');

const LangPairSchema = z
  .strictObject({
    sourceLang: LangCode,
    targetLang: LangCode,
    pairId: z.string(),
    packageName: z
      .string()
      .regex(/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/, 'expected an Android application ID such as "com.freelingo.tr.de"'),
    ttsLocale: z.string().regex(/^[a-z]{2,3}-[A-Z]{2}$/, 'expected a locale such as "de-DE"'),
    appName: z.string().min(1),
    // Google Play allows at most 30 characters in the app name.
    storeTitle: z.string().min(1).max(30),
    slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'expected lowercase words joined by "-"'),
    dbName: z.string().regex(/^[a-z0-9-]+\.db$/, 'expected a file name ending in ".db"'),
    brandColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'expected a color such as "#0F7B6C"'),
    privacyPolicyUrl: z.url({ protocol: /^https$/ }),
    signingPropertyPrefix: z.string().regex(/^[A-Z][A-Z0-9_]*$/, 'expected an upper-case Gradle property name'),
  })
  .superRefine((pair, ctx) => {
    if (pair.sourceLang === pair.targetLang) {
      ctx.addIssue({ code: 'custom', path: ['targetLang'], message: 'sourceLang and targetLang must be different' });
    }
    if (pair.pairId !== `${pair.sourceLang}-${pair.targetLang}`) {
      ctx.addIssue({ code: 'custom', path: ['pairId'], message: `expected "${pair.sourceLang}-${pair.targetLang}" (source-target)` });
    }
    if (!pair.ttsLocale.startsWith(`${pair.targetLang}-`)) {
      ctx.addIssue({ code: 'custom', path: ['ttsLocale'], message: `expected a locale of the target language "${pair.targetLang}"` });
    }
  });

export type LangPair = z.infer<typeof LangPairSchema>;

// Throws with every problem and the field it is in.
export function parseLangPair(value: unknown): LangPair {
  const result = LangPairSchema.safeParse(value);
  if (!result.success) {
    throw new Error(`langpair.json is invalid:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

export const langPair: LangPair = parseLangPair(raw);
