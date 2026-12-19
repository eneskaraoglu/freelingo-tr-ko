// Flag drawings for the language-pair badge of the Freelingo icon (the same
// file is in every Freelingo app). Each flag is drawn in a disc of radius 100
// around (0, 0); build.ts places, scales and clips it. Colour drawings follow
// the flags' official proportions, left out where a detail cannot be seen at
// icon size (Spain: the civil flag without the coat of arms; USA: fewer
// stars). Monochrome drawings are for the Android 13+ themed icon: white on
// transparent, with the details cut out so they stay readable when tinted.
// `id` keeps clip and mask IDs unique within one SVG file.

export const FLAG_CODES = ['tr', 'de', 'es', 'gb', 'kr', 'us'] as const;
export type FlagCode = (typeof FLAG_CODES)[number];

type Drawing = (id: string) => string;

const fmt = (n: number) => String(Math.round(n * 100) / 100);

// Five-pointed star as a pentagram path (the nonzero fill rule fills its centre).
export function starPath(cx: number, cy: number, r: number, firstPointDeg: number): string {
  const points = [0, 2, 4, 1, 3].map((k) => {
    const a = ((firstPointDeg + k * 72) * Math.PI) / 180;
    return `${fmt(cx + r * Math.cos(a))} ${fmt(cy + r * Math.sin(a))}`;
  });
  return `M${points.join(' L')} Z`;
}

// Turkey (flag law, G = flag height): outer circle at 1/2 G from the hoist,
// diameter 1/2 G; inner circle 1/16 G further, diameter 0.4 G; the star's
// circle 1/3 G from the inner circle, diameter 1/4 G, one point to the hoist.
const TR_SCALE = 193.5;
const trX = (x: number) => (x - 0.586) * TR_SCALE;
const TR = {
  outer: { cx: trX(0.5), r: 0.25 * TR_SCALE },
  inner: { cx: trX(0.5625), r: 0.2 * TR_SCALE },
  star: starPath(trX(0.8208333), 0, 0.125 * TR_SCALE, 180),
};

// South Korea: taegeuk diameter 24 on a 72 x 48 flag; trigram bars 12 x 2,
// 1 apart, 6 from the circle, on the diagonals.
const KR_DIAGONAL = 56.31;
function trigram(lines: string, from: number): string {
  return [...lines]
    .map((line, i) => {
      const y = from + i * 3 - 1;
      return line === '-'
        ? `<rect x="-6" y="${y}" width="12" height="2"/>`
        : `<rect x="-6" y="${y}" width="5.5" height="2"/><rect x="0.5" y="${y}" width="5.5" height="2"/>`;
    })
    .join('');
}
// Outer line first: geon (top left) ☰, gon (bottom right) ☷, ri (bottom left) ☲, gam (top right) ☵.
const KR_TRIGRAMS =
  `<g transform="rotate(${-KR_DIAGONAL})">${trigram('---', -25)}${trigram('===', 19)}</g>` +
  `<g transform="rotate(${KR_DIAGONAL - 180})">${trigram('-=-', -25)}${trigram('=-=', 19)}</g>`;
const KR_S_CURVE = 'M0 -12 A6 6 0 0 0 0 0 A6 6 0 0 1 0 12';

// Union Jack, 60 x 30, centred.
const GB_CROSSES = 'M0,0 L60,30 M60,0 L0,30';
const GB_CROSS = 'M30,0 v30 M0,15 h60';

// USA: 13 stripes, a canton over the top seven, stars where the disc shows them.
const US_STRIPE = 200 / 13;
const US_STARS: { x: number; y: number }[] = [];
for (let row = 0; row < 5; row++) {
  for (let col = 0; col < 5; col++) {
    const x = -88 + col * 20 + (row % 2 ? 10 : 0);
    const y = -88 + row * 19;
    if (x <= -10 && y <= -2 && Math.hypot(x, y) <= 86) US_STARS.push({ x, y });
  }
}
const usStars = (fill: string) => US_STARS.map(({ x, y }) => `<path fill="${fill}" d="${starPath(x, y, 7, -90)}"/>`).join('');

export const FLAGS: Record<FlagCode, { colour: Drawing; mono: Drawing }> = {
  tr: {
    colour: () =>
      `<rect x="-100" y="-100" width="200" height="200" fill="#E30A17"/>` +
      `<circle cx="${fmt(TR.outer.cx)}" cy="0" r="${fmt(TR.outer.r)}" fill="#FFFFFF"/>` +
      `<circle cx="${fmt(TR.inner.cx)}" cy="0" r="${fmt(TR.inner.r)}" fill="#E30A17"/>` +
      `<path fill="#FFFFFF" d="${TR.star}"/>`,
    mono: (id) =>
      `<mask id="${id}-tr"><circle r="100" fill="#FFFFFF"/>` +
      `<circle cx="${fmt(TR.outer.cx)}" cy="0" r="${fmt(TR.outer.r)}" fill="#000000"/>` +
      `<circle cx="${fmt(TR.inner.cx)}" cy="0" r="${fmt(TR.inner.r)}" fill="#FFFFFF"/>` +
      `<path fill="#000000" d="${TR.star}"/></mask>` +
      `<circle r="100" fill="#FFFFFF" mask="url(#${id}-tr)"/>`,
  },
  de: {
    colour: () =>
      `<rect x="-100" y="-100" width="200" height="67" fill="#1B1B1B"/>` +
      `<rect x="-100" y="-34" width="200" height="68" fill="#DD0000"/>` +
      `<rect x="-100" y="33" width="200" height="67" fill="#FFCE00"/>`,
    mono: () =>
      `<path fill="#FFFFFF" d="M-100 -100 H100 V-40 H-100 Z M-100 -26 H100 V26 H-100 Z M-100 40 H100 V100 H-100 Z"/>`,
  },
  es: {
    colour: () =>
      `<rect x="-100" y="-100" width="200" height="51" fill="#AA151B"/>` +
      `<rect x="-100" y="-50" width="200" height="100" fill="#F1BF00"/>` +
      `<rect x="-100" y="49" width="200" height="51" fill="#AA151B"/>`,
    mono: () =>
      `<path fill="#FFFFFF" d="M-100 -100 H100 V-57 H-100 Z M-100 -43 H100 V43 H-100 Z M-100 57 H100 V100 H-100 Z"/>`,
  },
  gb: {
    colour: (id) =>
      `<clipPath id="${id}-gb"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z"/></clipPath>` +
      `<g transform="scale(6.67) translate(-30 -15)">` +
      `<path d="M0,0 v30 h60 v-30 z" fill="#012169"/>` +
      `<path d="${GB_CROSSES}" stroke="#FFFFFF" stroke-width="6"/>` +
      `<path d="${GB_CROSSES}" clip-path="url(#${id}-gb)" stroke="#C8102E" stroke-width="4"/>` +
      `<path d="${GB_CROSS}" stroke="#FFFFFF" stroke-width="10"/>` +
      `<path d="${GB_CROSS}" stroke="#C8102E" stroke-width="6"/></g>`,
    // A ring holding the cross and the saltire.
    mono: (id) =>
      `<mask id="${id}-gb"><rect x="-100" y="-100" width="200" height="200" fill="#FFFFFF"/>` +
      `<circle r="85" fill="#000000"/>` +
      `<g transform="scale(6.67) translate(-30 -15)" stroke="#FFFFFF">` +
      `<path d="${GB_CROSSES}" stroke-width="5"/><path d="${GB_CROSS}" stroke-width="8"/></g></mask>` +
      `<circle r="100" fill="#FFFFFF" mask="url(#${id}-gb)"/>`,
  },
  kr: {
    colour: () =>
      `<rect x="-100" y="-100" width="200" height="200" fill="#FFFFFF"/>` +
      `<g transform="scale(3.7)"><g fill="#000000">${KR_TRIGRAMS}</g>` +
      `<g transform="rotate(${-KR_DIAGONAL})"><circle r="12" fill="#CD2E3A"/>` +
      `<path fill="#0047A0" d="${KR_S_CURVE} A12 12 0 0 1 0 -12 Z"/></g></g>`,
    // A ring, the trigrams, and the taegeuk as a disc split by its S curve.
    mono: (id) =>
      `<mask id="${id}-kr"><rect x="-100" y="-100" width="200" height="200" fill="#FFFFFF"/>` +
      `<circle r="86" fill="#000000"/>` +
      `<g transform="scale(3.2)" fill="#FFFFFF">${KR_TRIGRAMS}` +
      `<g transform="rotate(${-KR_DIAGONAL})"><circle r="12"/>` +
      `<path d="${KR_S_CURVE}" fill="none" stroke="#000000" stroke-width="1.8"/></g></g></mask>` +
      `<circle r="100" fill="#FFFFFF" mask="url(#${id}-kr)"/>`,
  },
  us: {
    colour: () => {
      let out = '';
      for (let i = 0; i < 13; i++) {
        out += `<rect x="-100" y="${fmt(-100 + i * US_STRIPE)}" width="200" height="${fmt(US_STRIPE + 0.5)}" fill="${i % 2 ? '#FFFFFF' : '#B22234'}"/>`;
      }
      return `${out}<rect x="-100" y="-100" width="100" height="${fmt(7 * US_STRIPE)}" fill="#3C3B6E"/>${usStars('#FFFFFF')}`;
    },
    // The red stripes, and the canton with its stars cut out.
    mono: (id) => {
      let stripes = '';
      for (let i = 0; i < 13; i += 2) {
        const x = i < 7 ? 6 : -100;
        stripes += `<rect x="${x}" y="${fmt(-100 + i * US_STRIPE)}" width="${100 - x}" height="${fmt(US_STRIPE)}"/>`;
      }
      return (
        `<mask id="${id}-us"><rect x="-100" y="-100" width="100" height="${fmt(7 * US_STRIPE)}" fill="#FFFFFF"/>${usStars('#000000')}</mask>` +
        `<g fill="#FFFFFF">${stripes}<rect x="-100" y="-100" width="100" height="${fmt(7 * US_STRIPE)}" mask="url(#${id}-us)"/></g>`
      );
    },
  },
};
