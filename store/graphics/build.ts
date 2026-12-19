import { z } from 'zod';

import { FLAG_CODES, FLAGS, type FlagCode } from './flags';

// Sources of the Freelingo icon, splash and store graphics, built from
// store/brand.json (the same file is in every Freelingo app). The mark is
// the same everywhere: a speech bubble with the F and a spark. The badge at
// its bottom right shows the pair: the source language's flag, small and
// behind, and the target language's flag, large and in front.
// store/render-graphics.ts writes these sources to store/graphics/ and
// renders the PNGs; store/__tests__/graphics.test.ts checks them.

export const BRAND_COLOR = '#1A6FD8';
const GRADIENT_FROM = '#2A82EA';
const GRADIENT_TO = '#1450A8';

// The flags a language may be shown with. English has two because the
// tr -> en app shows the UK flag and the es -> en app the US flag.
export const LANGUAGE_FLAGS: Record<string, readonly FlagCode[]> = {
  de: ['de'],
  en: ['gb', 'us'],
  es: ['es'],
  ko: ['kr'],
  tr: ['tr'],
};

// The mark is drawn on a 1024 grid around (MARK_CENTRE, MARK_CENTRE). On the
// Android adaptive icon (foreground, monochrome, splash) it is scaled so all
// of it stays inside the 66/108 safe zone that launcher masks never cut.
export const MARK_CENTRE = 530;
export const FOREGROUND_SCALE = 0.73;
export const SAFE_RADIUS = (1024 * 33) / 108;

const BUBBLE = 'M300 250 H724 A110 110 0 0 1 834 360 V600 A110 110 0 0 1 724 710 H470 L330 830 L360 710 H300 A110 110 0 0 1 190 600 V360 A110 110 0 0 1 300 250 Z';
const F = 'M418 352 H624 V422 H500 V462 H604 V530 H500 V620 H418 Z';
const SPARK = 'M752 168 L772 222 L826 242 L772 262 L752 316 L732 262 L678 242 L732 222 Z';

type Side = 'source' | 'target';
// r: the flag; ring: the white ring around it (and the gap in the monochrome icon).
const BADGE: Record<Side, { cx: number; cy: number; r: number; ring: number }> = {
  source: { cx: 528, cy: 800, r: 88, ring: 16 },
  target: { cx: 724, cy: 690, r: 138, ring: 20 },
};

// Circles (r = 0: points) that together reach every edge of the mark.
export function markExtremes(): { x: number; y: number; r: number }[] {
  const corners = [
    [300, 360],
    [724, 360],
    [724, 600],
    [300, 600],
  ].map(([x = 0, y = 0]) => ({ x, y, r: 110 }));
  const points = [
    [330, 830], // bubble tail
    [752, 168], // spark tips
    [826, 242],
    [752, 316],
    [678, 242],
  ].map(([x = 0, y = 0]) => ({ x, y, r: 0 }));
  const badges = Object.values(BADGE).map(({ cx, cy, r, ring }) => ({ x: cx, y: cy, r: r + ring }));
  return [...corners, ...points, ...badges];
}

const SideSchema = z.strictObject({ lang: z.string(), flag: z.enum(FLAG_CODES) });
const BrandSchema = z
  .strictObject({
    source: SideSchema,
    target: SideSchema,
    // Language of the feature graphic's text.
    htmlLang: z.string().regex(/^[a-z]{2,3}$/, 'expected an ISO 639 language code such as "tr"'),
    tagline: z.string().min(1),
    facts: z.array(z.string().min(1)).length(3),
  })
  .superRefine((brand, ctx) => {
    for (const side of ['source', 'target'] as const) {
      const { lang, flag } = brand[side];
      const flags = LANGUAGE_FLAGS[lang];
      if (!flags) {
        ctx.addIssue({ code: 'custom', path: [side, 'lang'], message: `no flag is set for "${lang}" (LANGUAGE_FLAGS)` });
      } else if (!flags.includes(flag)) {
        ctx.addIssue({ code: 'custom', path: [side, 'flag'], message: `"${flag}" is not a flag of "${lang}" (${flags.join(', ')})` });
      }
    }
  });

export type Brand = z.infer<typeof BrandSchema>;

export function parseBrand(value: unknown): Brand {
  const result = BrandSchema.safeParse(value);
  if (!result.success) throw new Error(`store/brand.json is invalid:\n${z.prettifyError(result.error)}`);
  return result.data;
}

const fmt = (n: number) => String(Math.round(n * 1000) / 1000);
const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function placedFlag(side: Side, drawing: string): string {
  const { cx, cy, r } = BADGE[side];
  return (
    `<clipPath id="${side}-clip"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>` +
    `<g clip-path="url(#${side}-clip)"><g transform="translate(${cx} ${cy}) scale(${fmt(r / 100)})">${drawing}</g></g>`
  );
}

function colourBadge(side: Side, flag: FlagCode): string {
  const { cx, cy, r, ring } = BADGE[side];
  return (
    `\n  <g id="${side}-flag" data-flag="${flag}">` +
    `<circle cx="${cx}" cy="${cy}" r="${r + ring}" fill="#FFFFFF"/>` +
    placedFlag(side, FLAGS[flag].colour(side)) +
    // A faint edge, so flags with a white field stand out from the bubble.
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${GRADIENT_TO}" stroke-opacity="0.35" stroke-width="4"/></g>`
  );
}

function colourMark(brand: Brand): string {
  return (
    `\n  <path fill="#FFFFFF" d="${BUBBLE}"/>` +
    `\n  <path fill="${BRAND_COLOR}" d="${F}"/>` +
    `\n  <path fill="#FFB020" d="${SPARK}"/>` +
    colourBadge('source', brand.source.flag) +
    colourBadge('target', brand.target.flag)
  );
}

// One colour: the F and a gap around each flag are cut out of the bubble,
// and a gap around the target flag out of the source flag.
function monochromeMark(brand: Brand): string {
  const cut = (side: Side) => {
    const { cx, cy, r, ring } = BADGE[side];
    return `<circle cx="${cx}" cy="${cy}" r="${r + ring}" fill="#000000"/>`;
  };
  const badge = (side: Side, flag: FlagCode, mask: string) =>
    `\n  <g id="${side}-flag" data-flag="${flag}"${mask}>${placedFlag(side, FLAGS[flag].mono(side))}</g>`;
  return (
    `\n  <mask id="bubble-cut"><rect width="1024" height="1024" fill="#FFFFFF"/><path fill="#000000" d="${F}"/>${cut('source')}${cut('target')}</mask>` +
    `\n  <mask id="source-cut"><rect width="1024" height="1024" fill="#FFFFFF"/>${cut('target')}</mask>` +
    `\n  <path fill="#FFFFFF" mask="url(#bubble-cut)" d="${BUBBLE}"/>` +
    `\n  <path fill="#FFFFFF" d="${SPARK}"/>` +
    badge('source', brand.source.flag, ' mask="url(#source-cut)"') +
    badge('target', brand.target.flag, '')
  );
}

const GENERATED = 'Generated by store/render-graphics.ts from store/brand.json (store/graphics/build.ts): do not edit.';
const svg = (comment: string, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">\n  <!-- ${comment}\n       ${GENERATED} -->${body}\n</svg>\n`;
const gradient = `\n  <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${GRADIENT_FROM}"/><stop offset="1" stop-color="${GRADIENT_TO}"/></linearGradient></defs>\n  <rect width="1024" height="1024" fill="url(#bg)"/>`;
const adaptive = (body: string) =>
  `\n  <g transform="translate(512 512) scale(${FOREGROUND_SCALE}) translate(${-MARK_CENTRE} ${-MARK_CENTRE})">${body}\n  </g>`;

export interface GraphicsSources {
  'icon.svg': string;
  'icon-foreground.svg': string;
  'icon-background.svg': string;
  'icon-monochrome.svg': string;
  'feature-graphic.html': string;
}

export function graphicsSources(brand: Brand): GraphicsSources {
  const pair = `${brand.source.lang} -> ${brand.target.lang}`;
  const half = 380;
  return {
    'icon.svg': svg(
      `Freelingo app icon (${pair}). Full-bleed square: stores and Android apply their own rounded mask.`,
      `${gradient}\n  <g transform="translate(${512 - MARK_CENTRE} ${512 - MARK_CENTRE})">${colourMark(brand)}\n  </g>`,
    ),
    'icon-foreground.svg': svg(
      'Android adaptive icon foreground and splash image: the mark on a transparent background, inside the safe zone.',
      adaptive(colourMark(brand)),
    ),
    'icon-background.svg': svg('Android adaptive icon background: the gradient of icon.svg.', gradient),
    'icon-monochrome.svg': svg('Android 13+ themed icon: one colour, details cut out so they stay readable when tinted.', adaptive(monochromeMark(brand))),
    'feature-graphic.html': `<!doctype html>
<html lang="${brand.htmlLang}">
<head>
<meta charset="utf-8">
<!-- Google Play feature graphic, 1024×500 (${pair}). ${GENERATED} -->
<style>
  html, body { margin: 0; width: 1024px; height: 500px; overflow: hidden; }
  body {
    background: linear-gradient(135deg, ${GRADIENT_FROM} 0%, ${GRADIENT_TO} 100%);
    font-family: "Segoe UI", Roboto, Arial, sans-serif;
    color: #FFFFFF;
    display: flex;
    align-items: center;
    gap: 56px;
    padding: 0 72px;
    box-sizing: border-box;
  }
  .mark { width: 300px; height: 300px; flex: none; }
  h1 { font-size: 92px; line-height: 1; margin: 0 0 18px; font-weight: 800; letter-spacing: -1px; }
  .tagline { font-size: 40px; margin: 0 0 26px; font-weight: 600; }
  .facts { display: flex; gap: 10px; flex-wrap: wrap; }
  .facts span {
    font-size: 22px; font-weight: 600;
    padding: 8px 16px; border-radius: 999px;
    background: rgba(255, 255, 255, 0.16); border: 2px solid rgba(255, 255, 255, 0.45);
  }
</style>
</head>
<body>
  <svg class="mark" viewBox="${MARK_CENTRE - half} ${MARK_CENTRE - half} ${2 * half} ${2 * half}" aria-hidden="true">${colourMark(brand)}
  </svg>
  <div>
    <h1>Freelingo</h1>
    <p class="tagline">${escapeHtml(brand.tagline)}</p>
    <div class="facts">${brand.facts.map((fact) => `<span>${escapeHtml(fact)}</span>`).join('')}</div>
  </div>
</body>
</html>
`,
  };
}
