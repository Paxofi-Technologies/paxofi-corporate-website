/**
 * Paxofi illustrations (D-036). Every picture on the public site is drawn here
 * as SVG, in the brand palette, so nothing is downloaded from another host and
 * no licence is needed. Static text only: never pass user input to these functions.
 *
 * - Colours shared between pictures are gradients in ART_DEFS, placed once per page.
 * - Movement is CSS (app/site.css). The Content-Security-Policy blocks style
 *   attributes, so delays are classes (see delay()).
 * - --d (0 night … 1 day) drives the city's colours.
 */

/** Delay in seconds, rounded to 0.2 s, as a class from app/site.css: dm = already running, dp = starts later. */
export function delay(seconds: number): string {
  const step = Math.round(Math.abs(seconds) / .2);
  return step === 0 ? 'd0' : `${seconds < 0 ? 'dm' : 'dp'}${step}`;
}

export type Drawing = { viewBox: string; body: string };
const svg = (viewBox: string, body: string): Drawing => ({ viewBox, body: body.replace(/\n\s*/g, '') });

type Figure = { skin: string; top: string; legs: string; hair: 'afro' | 'short' | 'bun' | 'wrap'; arms?: string[][]; bag?: string; skirt?: boolean };
type Person = { hair: 'afro' | 'fade' | 'braids' | 'hijab'; skin: string; top: string; cover?: string; glasses?: boolean };
type Roof = 'round' | 'plane' | 'arch' | 'step' | 'mast';
type Tower = [x: number, width: number, top: number, roof: Roof];

/** Icons inside the PaxofiCloud picture (Lucide, ISC licence). */
const ROW_ICONS = {
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  monitor: '<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8M12 17v4"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
  'shield-check': '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
};

// A small seeded generator, so the city is the same on every request.
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/* ---------- people ---------- */
// Standing figure seen from behind. x = centre, y = feet, h = height.
function stand(x: number, y: number, h: number, o: Figure): string {
  const a: string[][] = o.arms ?? [['-11 -69', '-16 -44'], ['11 -69', '16 -44']];
  const limb = ([p, q, r]: string[]) => `<path d="M${p}L${q}${r ? 'L' + r : ''}" stroke="${o.top}" stroke-width="7"/><circle cx="${(r || q).split(' ')[0]}" cy="${(r || q).split(' ')[1]}" r="3.6" fill="${o.skin}"/>`;
  return `<g transform="translate(${x} ${y}) scale(${h / 100})" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <ellipse cx="0" cy="0" rx="17" ry="2.6" fill="#041027" opacity=".45"/>
  <path d="M-5 -42L-6 -4M5 -42L7 -4" stroke="${o.legs}" stroke-width="9.5"/>
  <path d="M-8 -1.5h4M5 -1.5h5" stroke="#fff" stroke-width="4"/>
  ${o.skirt ? `<path d="M-11 -46L-15 -20Q0 -15 15 -20L11 -46z" fill="${o.legs}"/>` : ''}
  <rect x="-3.5" y="-83" width="7" height="12" fill="${o.skin}"/>
  <path d="M-14 -68Q-13 -75 -5 -76H5Q13 -75 14 -68L11.5 -38H-11.5z" fill="${o.top}"/>
  <path d="M4 -76H5Q13 -75 14 -68L11.5 -38H4z" fill="#041027" opacity=".16"/>
  ${a.map(limb).join('')}
  <circle cx="0" cy="-88" r="8" fill="${o.skin}"/>${{
    afro: `<circle cx="0" cy="-91" r="12" fill="#120d18"/>`,
    short: `<path d="M-8.4 -86a8.4 8.6 0 1 1 16.8 0q-8.4 5 -16.8 0z" fill="#120d18"/>`,
    bun: `<path d="M-8.6 -85a8.6 9 0 1 1 17.2 0q-8.6 6 -17.2 0z" fill="#1c1220"/><circle cx="0" cy="-100" r="5" fill="#1c1220"/>`,
    wrap: `<path d="M-9 -86a9 9 0 1 1 18 0q-9 6 -18 0z" fill="#8b5cf6"/><path d="M-9 -92Q0 -106 9 -92Q0 -97 -9 -92z" fill="#a98bff"/>`,
  }[o.hair]}
  ${o.bag ? `<rect x="-9" y="-70" width="18" height="24" rx="6" fill="${o.bag}"/><path d="M-5 -58h10" stroke="#fff" stroke-opacity=".6" stroke-width="1.6"/>` : ''}
  </g>`;
}
// Front-facing bust, 160 x 200, origin top-left.
function bust(o: Person): string {
  const hair = {
    afro: [`<circle cx="80" cy="62" r="50" fill="#17111d"/>`, `<path d="M50 62Q56 38 80 38Q104 38 110 62Q100 48 80 48Q60 48 50 62z" fill="#17111d"/>`],
    fade: ['', `<path d="M50 66Q46 30 80 30Q114 30 110 66Q106 50 98 46Q80 52 62 46Q54 50 50 66z" fill="#17111d"/>`],
    braids: [`<path d="M44 70Q40 26 80 26Q120 26 116 70L122 140Q118 150 108 144L104 80H56L52 144Q42 150 38 140z" fill="#221521"/>`, `<path d="M50 66Q52 36 80 36Q108 36 110 66Q100 50 80 44Q60 50 50 66z" fill="#221521"/>`],
    hijab: [`<path d="M38 78Q36 24 80 24Q124 24 122 78Q126 130 138 158Q80 186 22 158Q34 130 38 78z" fill="${o.cover}"/>`, `<path fill-rule="evenodd" d="M44 76Q44 28 80 28Q116 28 116 76Q116 126 80 128Q44 126 44 76zM80 44Q54 44 54 76Q56 108 80 110Q104 108 106 76Q106 44 80 44z" fill="${o.cover}"/>`],
  }[o.hair];
  return `${hair[0]}
  <path d="M8 206Q10 152 52 144H108Q150 152 152 206z" fill="${o.top}"/><path d="M100 144H108Q150 152 152 206H112Q116 170 100 144z" fill="#041027" opacity=".14"/>
  ${o.hair === 'hijab' ? '' : `<path d="M66 104H94V146Q80 162 66 146z" fill="${o.skin}"/><path d="M66 112Q80 126 94 112V124Q80 136 66 122z" fill="#041027" opacity=".18"/>`}
  <path d="M50 66Q50 36 80 36Q110 36 110 66Q110 112 80 116Q50 112 50 66z" fill="${o.skin}"/>
  <g class="blink" fill="#17111d"><circle cx="68" cy="74" r="3.4"/><circle cx="92" cy="74" r="3.4"/></g>
  <path d="M62 64q6 -4 12 -1M86 63q6 -3 12 1" stroke="#17111d" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <path d="M69 92Q80 102 91 92" stroke="#17111d" stroke-width="2.8" fill="none" stroke-linecap="round"/>
  ${hair[1]}
  ${o.glasses ? `<g fill="#fff" fill-opacity=".18" stroke="#17111d" stroke-width="2.6"><rect x="57" y="65" width="20" height="17" rx="7"/><rect x="83" y="65" width="20" height="17" rx="7"/><path d="M77 72h6"/></g>` : ''}`;
}
const TEAM: Person[] = [
  { hair: 'afro', skin: '#8a5636', top: '#0a1f44' },
  { hair: 'fade', skin: '#6b3f28', top: '#8b5cf6', glasses: true },
  { hair: 'hijab', skin: '#a56a43', top: '#e8f0ff', cover: '#8b5cf6' },
  { hair: 'braids', skin: '#7a4a2e', top: '#00b4ff' },
  { hair: 'fade', skin: '#c68a5f', top: '#003a94' },
];

/* ---------- the city ---------- */
function tower(x: number, w: number, top: number, base: number, kind: Roof) {
  const r = Math.min(w / 2, 14), cx = x + w / 2;
  const roof = {
    round: `M${x} ${base}V${top + r}Q${x} ${top} ${x + r} ${top}H${x + w - r}Q${x + w} ${top} ${x + w} ${top + r}V${base}z`,
    plane: `M${x} ${base}V${top + w * .55}Q${x} ${top + w * .42} ${x + 12} ${top + w * .36}L${x + w - 14} ${top + 3}Q${x + w} ${top - 2} ${x + w} ${top + 14}V${base}z`,
    arch: `M${x} ${base}V${top + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w} ${top + w / 2}V${base}z`,
    step: `M${x} ${base}V${top + 60}q0 -8 8 -8h${w * .22 - 8}V${top + 8}q0 -8 8 -8h${w * .56 - 16}q8 0 8 8v${44}h${w * .22 - 8}q8 0 8 8V${base}z`,
    mast: `M${x} ${base}V${top + r}Q${x} ${top} ${x + r} ${top}H${cx - 3}V${top - 70}h6V${top}H${x + w - r}Q${x + w} ${top} ${x + w} ${top + r}V${base}z`,
  }[kind];
  const y0 = top + { round: 26, plane: w * .62, arch: w * .5, step: 76, mast: 26 }[kind];
  let dark = '', lit = '';
  const cols = Math.max(2, Math.floor((w - 16) / 17)), gap = (w - 16) / cols;
  for (let y = y0; y < base - 22; y += 21) for (let c = 0; c < cols; c++) {
    const p = `M${(x + 8 + c * gap + (gap - 9) / 2).toFixed(1)} ${y.toFixed(1)}h9v11h-9z`;
    if (rnd() < .42) lit += p; else dark += p;
  }
  return { body: roof, dark, lit, shade: `M${x + w * .66} ${base}V${top + Math.max(r, kind === 'arch' ? w * .3 : kind === 'step' ? 70 : 4)}H${x + w}V${base}z`, edge: `M${x + 1.5} ${base}V${y0 - 6}` };
}
function skyline(list: Tower[], base: number, cls: string): string {
  const t = list.map(a => tower(a[0], a[1], a[2], base, a[3])), j = (k: keyof (typeof t)[number]) => t.map(b => b[k]).join('');
  return `<g class="${cls}"><path class="bd" d="${j('body')}"/><path d="${j('shade')}" fill="#041535" opacity=".2"/><path d="${j('edge')}" stroke="#fff" stroke-opacity=".32" stroke-width="3"/><path class="wd" d="${j('dark')}"/><path class="wl" d="${j('lit')}"/></g>`;
}
function palm(x: number, y: number, s: number): string {
  const leaf = [-165, -140, -105, -75, -40, -15, 15].map((a, i) => `<path d="M0 0Q26 -20 62 4Q30 -6 0 5z" transform="rotate(${a}) scale(${i % 2 ? 1 : 1.15})"/>`).join('');
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="#061631"><path d="M-6 0Q2 -70 -2 -142L4 -142Q10 -70 6 0z"/><g transform="translate(1 -142)"><g class="sway">${leaf}</g></g></g>`;
}
function city(): string {
  seed = 11;
  const far: Tower[] = [], stars: string[] = [];
  for (let x = -20; x < 1620;) { const w = 34 + rnd() * 52; far.push([x, w, 690 - 50 - rnd() * 110 - (x > 1050 ? 60 : 0), (['round', 'plane', 'arch', 'round'] as const)[rnd() * 4 | 0]]); x += w + rnd() * 10; }
  for (let i = 0; i < 90; i++) stars.push(`<circle cx="${rnd() * 1600 | 0}" cy="${rnd() * 470 | 0}" r="${(.7 + rnd() * 1.5).toFixed(1)}" ${i % 6 ? '' : `class="tw ${delay(-rnd() * 4)}"`}/>`);
  const cable: string[] = [];
  for (const px of [930]) for (let i = 1; i < 13; i++) for (const s of [-1, 1]) cable.push(`M${px} ${500 + i * 7}L${px + s * i * 24} 668`);
  const dash: string[] = [];
  for (let i = 0; i < 17; i++) { const w = 190 - i * 7 + rnd() * 70, y = 698 + i * 8; dash.push(`<rect class="rp ${delay(-i * .37)}" x="${1080 - w / 2 + (rnd() - .5) * 50}" y="${y}" width="${w}" height="3" rx="1.5"/>`); }
  const cars = [0, 1, 2, 3].map((i) => `<g class="car car-${i}"><rect x="0" y="${i % 2 ? 660 : 663}" width="15" height="5" rx="2.5" fill="${['#fff', '#00b4ff', '#ffe3a6', '#fff'][i]}"/></g>`).join('');
  const arcs = ['M1215 330Q1330 170 1452 268', 'M1215 330Q1150 230 1074 470', 'M1452 268Q1530 250 1565 390'];
  return `<g>
  <rect class="skyr" y="-150" width="1600" height="1050" fill="url(#pa-skyDay)"/><rect class="night skyr" y="-150" width="1600" height="1050" fill="url(#pa-skyNight)"/>
  <g class="stars" fill="#fff">${stars.join('')}</g>
  <g class="sun"><circle cx="1080" cy="640" r="430" fill="url(#pa-halo)"/><circle cx="1080" cy="640" r="96" fill="url(#pa-sunG)"/></g>
  <g class="cloud a" fill="#fff"><path d="M150 0a26 26 0 0 0-26-26a38 38 0 0 0-72-8a30 30 0 0 0-44 34z" transform="translate(1180 190) scale(1.1)"/><path d="M150 0a26 26 0 0 0-26-26a38 38 0 0 0-72-8a30 30 0 0 0-44 34z" transform="translate(700 130) scale(.6)"/></g>
  <g class="cloud b" fill="#fff"><path d="M150 0a26 26 0 0 0-26-26a38 38 0 0 0-72-8a30 30 0 0 0-44 34z" transform="translate(1390 120) scale(.75)"/><path d="M150 0a26 26 0 0 0-26-26a38 38 0 0 0-72-8a30 30 0 0 0-44 34z" transform="translate(40 470) scale(.7)"/></g>
  <path class="hill" d="M0 690V612Q170 560 330 604T660 600T980 618T1300 580T1600 604V690z"/>
  ${skyline(far, 690, 'far')}
  ${skyline([[-10, 80, 575, 'round'], [84, 62, 618, 'arch'], [160, 88, 596, 'plane'], [262, 60, 632, 'round'], [1010, 66, 520, 'plane'], [1088, 58, 470, 'arch'], [1160, 98, 336, 'step'], [1270, 74, 432, 'plane'], [1352, 64, 494, 'round'], [1424, 92, 340, 'mast'], [1526, 90, 398, 'plane']], 690, 'mid')}
  <g class="net" fill="none"><path d="${arcs.join('')}" stroke="#fff" stroke-opacity=".28" stroke-width="2"/><path class="flow" d="${arcs.join('')}" stroke="url(#pa-sky)" stroke-width="3.5" stroke-linecap="round"/>${[[1215, 330], [1452, 268], [1074, 470], [1565, 390]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="#fff"/><circle class="ping" cx="${p[0]}" cy="${p[1]}" r="6" stroke="#fff" stroke-width="2"/>`).join('')}</g>
  <rect y="690" width="1600" height="210" fill="url(#pa-seaDay)"/><rect class="night" y="690" width="1600" height="210" fill="url(#pa-seaNight)"/>
  <g class="glint" fill="#fff">${dash.join('')}</g>
  <g class="bridge"><path d="${cable.join('')}" stroke="#fff" stroke-opacity=".55" stroke-width="1.6"/><path d="M916 760L926 486Q930 478 934 486L944 760z" fill="#fff"/><path d="M932 482L934 486L944 760H933z" fill="#0a1f44" opacity=".22"/><path d="M-10 668H1610V680H-10z" fill="#fff"/><path d="M-10 676H1610V682H-10z" fill="#0a1f44" opacity=".28"/><path d="${[120, 300, 480, 660, 1200, 1380, 1540].map(x => `M${x} 680h12v52h-12z`).join('')}" fill="#dbe9ff"/>${cars}</g>
  <g class="boat"><path d="M0 0H64Q58 16 46 16H14Q4 14 0 0z" fill="#fff"/><path d="M30 -4V-56Q54 -34 56 -4z" fill="#00b4ff"/><path d="M26 -4V-46Q10 -26 8 -4z" fill="#fff"/></g>
  </g>
  <g class="front"><path d="M0 846Q420 806 800 824T1600 806V900H0z" fill="#0b2450"/><path d="M0 858Q420 818 800 836T1600 818V900H0z" fill="#071a3a"/>
  <path d="M690 832V790M770 834V792M850 832V790M930 830V788M1010 826V784M1090 822V780M1170 820V778M1250 816V774M1330 814V772M1410 812V770M1490 810V768M1570 808V766M670 791Q1100 790 1610 765M670 806Q1100 805 1610 780" stroke="#071a3a" stroke-width="4" fill="none"/>
  ${stand(1000, 850, 118, { skin: '#7a4a2e', top: '#0066ff', legs: '#122c5e', hair: 'afro', arms: [['-11 -69', '-16 -44'], ['11 -69', '24 -82', '36 -98']] })}
  ${stand(1056, 856, 126, { skin: '#6b3f28', top: '#f3f6fa', legs: '#1b3b78', hair: 'short', bag: '#10b981' })}
  ${stand(1112, 850, 112, { skin: '#a56a43', top: '#00b4ff', legs: '#e8f0ff', hair: 'bun', skirt: true, arms: [['-11 -69', '-17 -55', '-6 -52'], ['11 -69', '16 -44']] })}
  ${stand(880, 858, 116, { skin: '#8a5636', top: '#10b981', legs: '#23467f', hair: 'wrap', skirt: true })}
  ${palm(1290, 836, 1.5)}${palm(1352, 846, 1.1)}${palm(640, 856, 1.05)}
  </g>`;
}

/* ---------- small scenes ---------- */
const bar = (x: number, y: number, w: number, f = '#fff', o = 1, h = 10) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${f}" opacity="${o}"/>`;
const ART = {
  people: () => svg('0 0 420 300', `<circle cx="210" cy="210" r="170" fill="#fff" opacity=".12"/><circle class="spin" cx="210" cy="190" r="140" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="2" stroke-dasharray="4 14" stroke-linecap="round"/>
    <g class="bob ${delay(-1)}"><g transform="translate(20 98)">${bust(TEAM[1])}</g></g><g class="bob ${delay(-2.2)}"><g transform="translate(240 98)">${bust(TEAM[2])}</g></g><g class="bob"><g transform="translate(118 66) scale(1.16)">${bust({ ...TEAM[0], top: '#00b4ff' })}</g></g>`),
  idea: () => svg('0 0 420 300', `<circle cx="210" cy="150" r="120" fill="#fff" opacity=".2"/><g class="rays" stroke="#fff" stroke-width="8" stroke-linecap="round">${[...Array(12)].map((_, i) => `<path d="M210 12V34" transform="rotate(${i * 30} 210 142)"/>`).join('')}</g>
    <path d="M210 58c-48 0-82 36-82 80 0 30 16 48 32 64 8 8 12 16 12 26h76c0-10 4-18 12-26 16-16 32-34 32-64 0-44-34-80-82-80z" fill="#fff"/><path d="M210 58c48 0 82 36 82 80 0 30-16 48-32 64-8 8-12 16-12 26h-22c8-50 30-60 30-98 0-34-18-60-46-72z" fill="#00b4ff" opacity=".22"/>
    <path class="fil" d="M194 228L180 164Q176 146 190 146T204 164Q204 146 210 146T216 164Q216 146 230 146T240 164L226 228" fill="none" stroke="#0066ff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><rect x="172" y="234" width="76" height="14" rx="7" fill="#0a1f44"/><rect x="178" y="253" width="64" height="14" rx="7" fill="#0a1f44"/><rect x="194" y="272" width="32" height="12" rx="6" fill="#0a1f44"/>`),
  solve: () => svg('0 0 420 300', `<path d="M30 268H390" stroke="#0a1f44" stroke-width="6" stroke-linecap="round"/>${[[58, 70], [134, 112], [210, 158], [286, 214]].map(([x, h], i) => `<g class="grow ${delay(i * .14)}"><rect x="${x}" y="${262 - h}" width="58" height="${h}" rx="12" fill="${['#0a1f44', '#0a1f44', '#0a1f44', '#fff'][i]}"/><rect x="${x + 38}" y="${262 - h}" width="20" height="${h}" rx="10" fill="#041027" opacity=".12"/></g>`).join('')}
    <path class="draw" pathLength="1" d="M60 160L160 120L236 80L330 22" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path class="head2" d="M300 18L334 18L326 52" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`),
  globe: () => svg('0 0 420 300', `<circle cx="210" cy="152" r="132" fill="#fff" opacity=".12"/><circle cx="210" cy="152" r="98" fill="url(#pa-brand)"/><g clip-path="url(#pa-gclip)" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2.5"><g class="mer">${[-196, -147, -98, -49, 0, 49, 98, 147, 196].map(x => `<ellipse cx="${210 + x}" cy="152" rx="46" ry="98"/>`).join('')}</g><path d="M110 152H310M122 104H298M122 200H298"/></g><path d="M210 54a98 98 0 0 1 0 196a120 120 0 0 0 0-196z" fill="#041535" opacity=".2"/>
    <g transform="rotate(-20 210 152)"><ellipse cx="210" cy="152" rx="168" ry="50" fill="none" stroke="#fff" stroke-width="3" stroke-opacity=".6"/><g class="orbit"><circle r="11" fill="#fff"/><circle r="5" fill="#10b981"/></g><g class="orbit ${delay(-4)}"><circle r="8" fill="#00b4ff"/></g></g>`),

  /* services stage, 640 x 480 */
  software: () => svg('0 0 640 480', `<rect x="112" y="104" width="400" height="280" rx="24" fill="#041535" opacity=".28"/><rect x="92" y="80" width="400" height="280" rx="24" fill="#0a1f44"/><path d="M92 104a24 24 0 0 1 24-24H468a24 24 0 0 1 24 24V120H92z" fill="#16336b"/><g fill="#fff" opacity=".5"><circle cx="118" cy="100" r="6"/><circle cx="138" cy="100" r="6"/><circle cx="158" cy="100" r="6"/></g>
    <g class="type">${([[0, 90, '#8b5cf6', 120], [26, 150, '#00b4ff', 90], [26, 110, '#10b981', 70], [52, 170, '#fff', 60], [52, 96, '#00b4ff', 130], [26, 60, '#8b5cf6', 0], [0, 40, '#fff', 0]] as const).map(([dx, w, c, w2], i) => `<g class="ln ${delay(i * .22)}">${bar(122 + dx, 146 + i * 28, w, c)}${w2 ? bar(132 + dx + w, 146 + i * 28, w2, '#fff', .28) : ''}</g>`).join('')}<rect class="caret" x="168" y="309" width="4" height="20" fill="#fff"/></g>
    <g class="bob"><rect x="392" y="230" width="196" height="172" rx="22" fill="#fff"/><path d="M392 252a22 22 0 0 1 22-22H566a22 22 0 0 1 22 22V318H392z" fill="url(#pa-brand)"/><circle cx="490" cy="274" r="24" fill="#fff"/><path d="M479 274l8 8 15-16" fill="none" stroke="#0066ff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>${bar(416, 338, 104, '#0a1f44', .85)}${bar(416, 358, 146, '#0a1f44', .2)}${bar(416, 376, 120, '#0a1f44', .2)}</g>
    <g class="bob ${delay(-2)}"><rect x="44" y="300" width="130" height="72" rx="20" fill="#10b981"/><path d="M92 320l-16 16 16 16M126 320l16 16-16 16" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>`),
  product: () => svg('0 0 640 480', `<rect x="236" y="48" width="206" height="404" rx="38" fill="#041535" opacity=".25"/><rect x="220" y="30" width="206" height="404" rx="38" fill="#0a1f44"/><rect x="230" y="40" width="186" height="384" rx="30" fill="#f3f6fa"/><path d="M230 70a30 30 0 0 1 30-30H386a30 30 0 0 1 30 30V178H230z" fill="url(#pa-brand)"/><rect x="296" y="50" width="54" height="13" rx="6.5" fill="#0a1f44"/>${bar(250, 92, 84, '#fff')}${bar(250, 114, 126, '#fff', .55)}
    <g class="pop"><rect x="246" y="146" width="154" height="74" rx="18" fill="#fff"/><circle cx="274" cy="183" r="15" fill="#8b5cf6"/>${bar(298, 170, 80, '#0a1f44', .85)}${bar(298, 188, 56, '#0a1f44', .22)}</g><g class="pop ${delay(.18)}"><rect x="246" y="232" width="154" height="74" rx="18" fill="#fff"/><circle cx="274" cy="269" r="15" fill="#10b981"/>${bar(298, 256, 64, '#0a1f44', .85)}${bar(298, 274, 86, '#0a1f44', .22)}</g><g class="pop ${delay(.36)}"><rect x="246" y="330" width="154" height="48" rx="24" fill="#0066ff"/>${bar(290, 349, 66, '#fff')}</g>
    <g class="bob"><rect x="64" y="96" width="184" height="128" rx="24" fill="#fff"/><path d="M88 188C116 188 112 132 144 132S174 170 222 124" fill="none" stroke="#8b5cf6" stroke-width="6" stroke-linecap="round"/><g fill="#fff" stroke="#8b5cf6" stroke-width="4"><rect x="80" y="180" width="16" height="16" rx="4"/><rect x="136" y="124" width="16" height="16" rx="4"/><rect x="214" y="116" width="16" height="16" rx="4"/></g></g>
    <g class="bob ${delay(-2.4)}"><rect x="404" y="252" width="172" height="118" rx="24" fill="#0a1f44"/><g><circle cx="440" cy="290" r="16" fill="#0066ff"/><circle cx="478" cy="290" r="16" fill="#00b4ff"/><circle cx="516" cy="290" r="16" fill="#10b981"/></g>${bar(424, 324, 128, '#fff', .8)}${bar(424, 343, 84, '#fff', .35)}</g>
    <g class="cur"><path d="M0 0L0 34L9 26L15 40L22 37L16 23L28 22z" fill="#0a1f44" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></g>`),
  infra: () => svg('0 0 640 480', `<path d="M470 196a56 56 0 0 0-54-60a86 86 0 0 0-164-18a66 66 0 0 0-82 78z" fill="#041535" opacity=".18" transform="translate(12 16)"/><path d="M470 196a56 56 0 0 0-54-60a86 86 0 0 0-164-18a66 66 0 0 0-82 78z" fill="#fff"/><path d="M470 196a56 56 0 0 0-54-60q20 40-30 60z" fill="#00b4ff" opacity=".25"/>
    <g fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="4"><path d="M240 200V250Q240 272 218 272H168V306"/><path d="M320 200V306"/><path d="M400 200V250Q400 272 422 272H472V306"/></g><g class="flow2" fill="none" stroke="#0a1f44" stroke-width="7" stroke-linecap="round"><path d="M240 200V250Q240 272 218 272H168V306"/><path d="M320 306V200"/><path d="M400 200V250Q400 272 422 272H472V306"/></g>
    ${[108, 260, 412].map((x, i) => `<rect x="${x + 10}" y="318" width="120" height="124" rx="18" fill="#041535" opacity=".2"/><rect x="${x}" y="306" width="120" height="124" rx="18" fill="#0a1f44"/>${[0, 1, 2].map(r => `<rect x="${x + 12}" y="${318 + r * 35}" width="96" height="28" rx="9" fill="#1b3b78"/><circle class="led ${delay(-(i * 3 + r) * .31)}" cx="${x + 28}" cy="${332 + r * 35}" r="5" fill="#10d99a"/>${bar(x + 46, 328 + r * 35, 46, '#fff', .35, 8)}`).join('')}`).join('')}
    <g class="bob"><path d="M524 60l44 16v34c0 32-20 50-44 60c-24-10-44-28-44-60V76z" fill="#10b981"/><path d="M524 60l44 16v34c0 32-20 50-44 60z" fill="#041535" opacity=".12"/><path d="M505 112l14 14 26-28" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g>`),
  growth: () => svg('0 0 640 480', `<rect x="106" y="108" width="452" height="312" rx="28" fill="#041535" opacity=".2"/><rect x="90" y="86" width="452" height="312" rx="28" fill="#fff"/><g stroke="#0a1f44" stroke-opacity=".1" stroke-width="2"><path d="M122 180H510M122 240H510M122 300H510M122 360H510"/></g>${bar(122, 118, 120, '#0a1f44', .85, 12)}${bar(122, 140, 76, '#0a1f44', .22)}
    <path class="area" d="M122 360V326C190 322 200 286 256 288S330 246 372 234S450 170 510 150V360z" fill="url(#pa-fade)"/><path class="draw" pathLength="1" d="M122 326C190 322 200 286 256 288S330 246 372 234S450 170 510 150" fill="none" stroke="#0066ff" stroke-width="8" stroke-linecap="round"/><circle cx="510" cy="150" r="13" fill="#fff" stroke="#0066ff" stroke-width="7"/><circle class="ping" cx="510" cy="150" r="13" fill="none" stroke="#0066ff" stroke-width="3"/>
    <g class="bob"><g transform="translate(40 268)"><path d="M0 46Q0 32 14 32H52L120 0V124L52 92H14Q0 92 0 78z" fill="#8b5cf6"/><path d="M0 64H120V124L52 92H14Q0 92 0 78z" fill="#041535" opacity=".16"/><path d="M26 92L40 140H64L52 92z" fill="#0a1f44"/><rect x="116" y="-8" width="16" height="140" rx="8" fill="#0a1f44"/></g></g>
    <g class="bob ${delay(-2)}"><rect x="394" y="52" width="206" height="62" rx="31" fill="#0a1f44"/><circle cx="428" cy="80" r="11" fill="none" stroke="#fff" stroke-width="5"/><path d="M436 89l9 9" stroke="#fff" stroke-width="5" stroke-linecap="round"/>${bar(460, 78, 104, '#fff', .8)}</g>`),

  mobile: () => svg('0 0 640 480', `<circle cx="330" cy="236" r="206" fill="#fff" opacity=".1"/><circle class="spin" cx="330" cy="236" r="226" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-dasharray="4 14" stroke-linecap="round"/>
    <g class="bob ${delay(-2)}"><g transform="rotate(-8 180 262)"><rect x="104" y="96" width="172" height="340" rx="32" fill="#041535" opacity=".25" transform="translate(12 14)"/><rect x="104" y="96" width="172" height="340" rx="32" fill="#0a1f44"/><rect x="113" y="105" width="154" height="322" rx="24" fill="#f3f6fa"/><circle cx="190" cy="118" r="5" fill="#0a1f44"/>
    ${bar(129, 140, 62, '#0a1f44', .85)}${bar(129, 158, 96, '#0a1f44', .22)}<rect x="127" y="182" width="126" height="88" rx="16" fill="#8b5cf6"/><path class="draw" pathLength="1" d="M140 248L166 226L190 238L238 200" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>${[0, 1].map((r) => [0, 1].map((c) => `<rect x="${127 + c * 66}" y="${282 + r * 60}" width="60" height="52" rx="14" fill="#fff"/><circle cx="${145 + c * 66}" cy="${300 + r * 60}" r="8" fill="${['#0066ff', '#10b981', '#00b4ff', '#8b5cf6'][r * 2 + c]}"/>${bar(137 + c * 66, 316 + r * 60, 36, '#0a1f44', .3, 7)}`).join('')).join('')}</g></g>
    <g class="bob"><rect x="334" y="58" width="190" height="376" rx="38" fill="#041535" opacity=".25"/><rect x="320" y="42" width="190" height="376" rx="38" fill="#0a1f44"/><rect x="329" y="51" width="172" height="358" rx="30" fill="#fff"/><path d="M329 81a30 30 0 0 1 30-30H471a30 30 0 0 1 30 30V186H329z" fill="url(#pa-brand)"/><rect x="390" y="60" width="50" height="12" rx="6" fill="#0a1f44"/>${bar(347, 96, 70, '#fff', .7)}${bar(347, 118, 112, '#fff', 1, 16)}<circle cx="474" cy="108" r="14" fill="#fff" opacity=".9"/>
    ${[['#0066ff', 74], ['#10b981', 58], ['#8b5cf6', 82]].map(([c, w], i) => `<g class="pop ${delay(i * .2)}"><rect x="343" y="${168 + i * 62}" width="144" height="52" rx="16" fill="#f3f6fa"/><circle cx="367" cy="${194 + i * 62}" r="12" fill="${c}"/>${bar(388, 184 + i * 62, w as number, '#0a1f44', .8, 8)}${bar(388, 199 + i * 62, 48, '#0a1f44', .22, 8)}</g>`).join('')}<rect x="343" y="358" width="144" height="36" rx="18" fill="#0066ff"/>${bar(388, 372, 54, '#fff', 1, 8)}<circle class="ping" cx="415" cy="376" r="10" fill="none" stroke="#fff" stroke-width="3"/></g>
    <g class="bob ${delay(-3)}"><rect x="452" y="188" width="164" height="66" rx="22" fill="#fff"/><circle cx="484" cy="221" r="17" fill="#10b981"/><path d="M476 221l6 6 11-12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>${bar(512, 206, 78, '#0a1f44', .85)}${bar(512, 226, 56, '#0a1f44', .22)}</g>
    <g class="bob ${delay(-1.2)}"><rect x="54" y="66" width="84" height="84" rx="24" fill="#10b981"/><path d="M96 86v30M83 104l13 13 13-13M80 130h32" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>`),
  consult: () => svg('0 0 640 480', `<rect x="146" y="50" width="372" height="222" rx="26" fill="#041535" opacity=".22"/><rect x="134" y="36" width="372" height="222" rx="26" fill="#fff"/>${bar(162, 62, 120, '#0a1f44', .85, 12)}${bar(162, 84, 76, '#0a1f44', .22)}
    <path d="M190 178H450" stroke="#0a1f44" stroke-opacity=".14" stroke-width="8" stroke-linecap="round"/><path class="track" pathLength="1" d="M190 178H450" stroke="#0066ff" stroke-width="8" stroke-linecap="round"/>
    ${['#0066ff', '#00b4ff', '#8b5cf6', '#10b981'].map((c, i) => { const x = 190 + i * 86.7; return `<circle cx="${x}" cy="178" r="22" fill="#e8eff9"/><g class="tick ${delay(i * 1.2)}"><circle cx="${x}" cy="178" r="22" fill="${c}"/><path d="M${x - 9} 178l6 7 12-14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>${bar(x - 26, 214, 52, '#0a1f44', .3, 8)}`; }).join('')}
    <g class="bob ${delay(-1)}"><rect x="28" y="136" width="138" height="78" rx="26" fill="#0a1f44"/><path d="M92 208l14 30 14-34z" fill="#0a1f44"/>${bar(52, 162, 88, '#fff', .9)}${bar(52, 182, 56, '#fff', .4)}</g>
    <g class="bob ${delay(-2.6)}"><rect x="482" y="150" width="130" height="78" rx="26" fill="#00b4ff"/><path d="M516 222l10 28 22-30z" fill="#00b4ff"/>${[0, 1, 2].map((i) => `<circle class="tw ${delay(i * .4)}" cx="${522 + i * 25}" cy="189" r="8" fill="#fff"/>`).join('')}</g>
    <g transform="translate(78 236) scale(1.16)">${bust({ ...TEAM[4], top: '#0a1f44' })}</g><g transform="translate(396 236) scale(1.16)">${bust(TEAM[3])}</g>
    <rect x="30" y="432" width="580" height="60" rx="16" fill="#041535"/><rect x="236" y="352" width="168" height="84" rx="12" fill="#dbe9ff"/><rect x="218" y="426" width="204" height="12" rx="6" fill="#fff"/><use href="#pa-p" x="302" y="374" width="36" height="36"/>`),

  /* build, operate, scale: 400 x 320 sharing a ground line at 280 */
  build: () => svg('0 0 400 320', `<path d="M0 280H400" stroke="#0a1f44" stroke-width="5"/><g stroke="#8b5cf6" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M86 278V48M118 278V48M86 48H118M86 88L118 48M86 128L118 88M86 168L118 128M86 208L118 168M86 248L118 208" stroke-width="5"/><path d="M40 48H350M102 16L40 48M102 16L300 48M102 16V48"/></g><rect x="34" y="50" width="34" height="34" rx="7" fill="#0a1f44"/>
    <g class="hoist"><path d="M262 48V108" stroke="#0a1f44" stroke-width="4"/><rect x="206" y="108" width="112" height="50" rx="12" fill="#00b4ff"/><rect x="284" y="108" width="34" height="50" rx="12" fill="#041535" opacity=".15"/></g><rect x="206" y="228" width="112" height="50" rx="12" fill="#0066ff"/><rect x="206" y="174" width="112" height="50" rx="12" fill="#0066ff"/><path d="M284 174h22a12 12 0 0 1 12 12v26a12 12 0 0 1-12 12h-22zM284 228h22a12 12 0 0 1 12 12v26a12 12 0 0 1-12 12h-22z" fill="#041535" opacity=".18"/><g fill="#fff" opacity=".85"><rect x="222" y="190" width="18" height="18" rx="5"/><rect x="252" y="190" width="18" height="18" rx="5"/><rect x="222" y="244" width="18" height="18" rx="5"/><rect x="252" y="244" width="18" height="18" rx="5"/></g>`),
  operate: () => svg('0 0 400 320', `<path d="M0 280H400" stroke="#0a1f44" stroke-width="5"/><rect x="60" y="40" width="280" height="186" rx="22" fill="#0a1f44"/><rect x="74" y="54" width="252" height="158" rx="12" fill="#12305f"/><path d="M176 226H224L232 278H168z" fill="#16336b"/><rect x="136" y="268" width="128" height="12" rx="6" fill="#0a1f44"/><path d="M90 136H142L156 104L178 172L196 120L206 136H310" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="6" stroke-linejoin="round"/><path class="pulse" pathLength="1" d="M90 136H142L156 104L178 172L196 120L206 136H310" fill="none" stroke="#10d99a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>${bar(92, 72, 70, '#fff', .8)}${bar(92, 188, 50, '#00b4ff')}${bar(152, 188, 90, '#fff', .3)}
    <g transform="translate(330 214)"><g class="gear"><path d="${gear(46, 34, 10)}" fill="#0066ff"/><circle r="15" fill="#fff"/></g></g><g transform="translate(66 236)"><g class="gear rev"><path d="${gear(30, 22, 8)}" fill="#8b5cf6"/><circle r="9" fill="#fff"/></g></g>`),
  scale: () => svg('0 0 400 320', `<path d="M0 280H400" stroke="#0a1f44" stroke-width="5"/>${([[24, 62, 66, '#00b4ff'], [96, 66, 118, '#0066ff'], [172, 70, 172, '#0052cc'], [252, 72, 236, '#0a1f44']] as const).map(([x, w, h, c], i) => `<g class="grow ${delay(i * .16)}"><rect x="${x}" y="${278 - h}" width="${w}" height="${h}" rx="14" fill="${c}"/><rect x="${x + w - 20}" y="${278 - h}" width="20" height="${h}" rx="10" fill="#041027" opacity=".16"/><g fill="#fff" opacity=".8">${[...Array(Math.floor((h - 16) / 24))].map((_, r) => `<rect x="${x + 12}" y="${278 - h + 16 + r * 24}" width="11" height="12" rx="3"/><rect x="${x + 30}" y="${278 - h + 16 + r * 24}" width="11" height="12" rx="3"/>`).join('')}</g></g>`).join('')}<g class="bob"><path d="M362 128V40M340 62L362 38L384 62" fill="none" stroke="#10b981" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></g>`),

  /* products */
  pay: () => svg('0 0 620 420', `<path d="M70 210H550" stroke="#fff" stroke-opacity=".35" stroke-width="6" stroke-linecap="round"/><path class="track" pathLength="1" d="M70 210H550" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path class="march" d="M390 176C390 84 230 84 230 170" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="4 12" stroke-linecap="round"/><path d="M218 158l12 16 14-14" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><rect x="232" y="78" width="156" height="42" rx="21" fill="#0a1f44"/><text x="310" y="105" text-anchor="middle" fill="#fff" font-size="17" font-weight="600">Recover safely</text>
    ${([[70, 'Request'], [230, 'Authorise'], [390, 'Confirm'], [550, 'Record']] as const).map(([x, t], i) => `<circle cx="${x}" cy="210" r="32" fill="#fff"/><g class="tick ${delay(i * 1.2)}"><circle cx="${x}" cy="210" r="32" fill="#0a1f44"/><path d="M${x - 12} 210l9 9 16-18" fill="none" stroke="#10d99a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g><text x="${x}" y="272" text-anchor="middle" fill="#fff" font-size="18" font-weight="600">${t}</text>`).join('')}
    <g transform="translate(176 312)"><rect width="268" height="78" rx="20" fill="#fff"/><circle cx="42" cy="39" r="18" fill="#10b981"/><path d="M33 39l7 7 12-13" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>${bar(76, 24, 110, '#0a1f44', .85)}${bar(76, 44, 160, '#0a1f44', .2)}</g>`),
  cloud: () => svg('0 0 620 420', `<rect x="46" y="52" width="540" height="330" rx="28" fill="#041535" opacity=".12"/><rect x="34" y="36" width="540" height="330" rx="28" fill="#fff"/><path d="M34 64a28 28 0 0 1 28-28H164V366H62a28 28 0 0 1-28-28z" fill="#0a1f44"/><circle cx="72" cy="76" r="13" fill="url(#pa-brand)"/>${[0, 1, 2, 3].map(i => bar(60, 122 + i * 34, [78, 62, 70, 54][i], '#fff', i ? .35 : 1)).join('')}
    ${([['globe', 'yourbusiness.com', 'Domain', '#0066ff'], ['monitor', 'Web hosting', 'Site', '#8b5cf6'], ['cloud', 'Cloud server', 'Server', '#00b4ff'], ['shield-check', 'SSL certificate', 'Security', '#10b981']] as const).map(([ic, a, b, c], i) => `<g class="row ${delay(i * .15)}"><rect x="188" y="${62 + i * 72}" width="360" height="60" rx="16" fill="#f3f6fa"/><rect x="200" y="${72 + i * 72}" width="40" height="40" rx="12" fill="${c}"/><g transform="translate(208 ${80 + i * 72})" fill="none" stroke="${i > 1 ? '#0a1f44' : '#fff'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ROW_ICONS[ic]}</g><text x="254" y="${88 + i * 72}" font-size="16" font-weight="600" fill="#0a1f44">${a}</text><text x="254" y="${108 + i * 72}" font-size="13.5" fill="#33415c">${b}</text><g><rect x="488" y="${79 + i * 72}" width="46" height="26" rx="13" fill="#0a7f5a"/><circle cx="521" cy="${92 + i * 72}" r="9" fill="#fff"/></g></g>`).join('')}`),
  core: () => svg('0 0 620 420', ([['#0052cc', '#003a94', 292], ['#0066ff', '#0049b8', 212], ['#00b4ff', '#0085c4', 132]] as const).map(([c, s, y], i) => `<g class="slab s${i}"><path d="M110 ${y}L310 ${y + 90}L510 ${y}V${y + 26}L310 ${y + 116}L110 ${y + 26}z" fill="${s}"/><path d="M310 ${y + 90}L510 ${y}V${y + 26}L310 ${y + 116}z" fill="#041027" opacity=".25"/><path d="M110 ${y}L310 ${y - 90}L510 ${y}L310 ${y + 90}z" fill="${c}"/><path d="M150 ${y}L310 ${y - 72}L470 ${y}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3"/><path d="M510 ${y + 13}H548" stroke="#fff" stroke-opacity=".5" stroke-width="2"/></g>`).join('') + `<g fill="#fff" font-size="17" font-weight="600"><text class="slab s2" x="512" y="122">HTTP</text><text class="slab s1" x="512" y="202">Application</text><text class="slab s0" x="512" y="282">Data</text></g>`),
};
function gear(R: number, r: number, n: number): string {
  let d = '';
  for (let i = 0; i < n; i++) for (const [k, q] of [[-.3, r], [-.2, R], [.2, R], [.3, r]]) { const a = (i + k) / n * 2 * Math.PI; d += `${d ? 'L' : 'M'}${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}`; }
  return d + 'z';
}

/** Five people side by side: careers, about and the fellowship. */
function team(): Drawing {
  const places = [[1, 10, 100, 1.1], [3, 150, 70, 1.25], [4, 560, 100, 1.1], [2, 410, 70, 1.25], [0, 272, 36, 1.42]];
  return svg('0 0 760 330', places.map(([who, x, y, size], i) => `<g class="bob ${delay(-i * 1.1)}"><g transform="translate(${x} ${y}) scale(${size})">${bust(TEAM[who])}<rect x="8" y="200" width="144" height="60" fill="${TEAM[who].top}"/></g></g>`).join(''));
}

export type ArtName = keyof typeof ART | 'team' | 'city';
export const ART_NAMES = [...Object.keys(ART), 'team', 'city'] as ArtName[];
const drawn = new Map<ArtName, Drawing>();

/** One picture; drawn once per server process. */
export function drawing(name: ArtName): Drawing {
  let found = drawn.get(name);
  if (!found) {
    found = name === 'team' ? team() : name === 'city' ? svg('0 -150 1600 1050', city()) : ART[name]();
    drawn.set(name, found);
  }
  return found;
}

/** Gradients and shapes the pictures share. */
export const ART_DEFS = `
<linearGradient id="pa-mark" x1="6" y1="44" x2="42" y2="4" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0047D6"/><stop offset=".55" stop-color="#0066FF"/><stop offset="1" stop-color="#00B4FF"/></linearGradient>
<linearGradient id="pa-brand" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#0066ff"/><stop offset="1" stop-color="#00b4ff"/></linearGradient>
<linearGradient id="pa-sky" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#00b4ff"/><stop offset="1" stop-color="#fff"/></linearGradient>
<linearGradient id="pa-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#00b4ff" stop-opacity=".5"/><stop offset="1" stop-color="#00b4ff" stop-opacity="0"/></linearGradient>
<linearGradient id="pa-skyDay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0052cc"/><stop offset=".34" stop-color="#0066ff"/><stop offset=".58" stop-color="#2fb6ff"/><stop offset=".77" stop-color="#fff0d2"/></linearGradient>
<linearGradient id="pa-skyNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#071633"/><stop offset=".4" stop-color="#0a1f44"/><stop offset=".62" stop-color="#0d3a8c"/><stop offset=".77" stop-color="#0f6fe0"/></linearGradient>
<linearGradient id="pa-seaDay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fdcff"/><stop offset="1" stop-color="#0066ff"/></linearGradient>
<linearGradient id="pa-seaNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f58bb"/><stop offset="1" stop-color="#0a1f44"/></linearGradient>
<radialGradient id="pa-halo"><stop offset="0" stop-color="#fff3d6" stop-opacity=".95"/><stop offset=".35" stop-color="#ffe9bd" stop-opacity=".45"/><stop offset="1" stop-color="#ffe9bd" stop-opacity="0"/></radialGradient>
<linearGradient id="pa-sunG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#ffe3a6"/></linearGradient>
<clipPath id="pa-gclip"><circle cx="210" cy="152" r="98"/></clipPath>
<symbol id="pa-p" viewBox="0 0 48 48"><path fill="url(#pa-mark)" fill-rule="evenodd" d="M14 4h13a15 15 0 0 1 0 30h-6v6a6 6 0 0 1-12 0V9a5 5 0 0 1 5-5Zm7 10v10h6a5 5 0 0 0 0-10h-6Z"/></symbol>`;

/** The city at night as a stand-alone file: public/art/city-night.svg (scripts/city-night.mjs). */
export function cityNightSvg(): string {
  const at = .12;
  const mix = (a: string, b: string) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - at) + parseInt(b.slice(i, i + 2), 16) * at).toString(16).padStart(2, '0')).join('');
  const { body } = svg('', city());
  const [behind, middle] = [mix('#1450ad', '#b6e3ff'), mix('#0b2f72', '#3aa5ff')];
  const still = body
    .replace(/<rect class="(night )?skyr"[^>]*>/g, '')
    .replace(/<g class="sun">.*?<\/g>/, '')
    .replace(/<g class="net".*?<\/g>/, '')
    .replace(/<g class="cloud [ab]".*?<\/g>/g, '')
    .replace('<g class="far"><path class="bd"', `<g class="far"><path fill="${behind}"`)
    .replace('<g class="mid"><path class="bd"', `<g class="mid"><path fill="${middle}"`)
    .replace('class="hill"', `fill="${mix('#11479d', '#a5dcff')}"`)
    .replace('class="night"', 'opacity=".87"')
    .replace('class="glint"', 'opacity=".42"')
    .replace(/class="wd"/g, 'fill="#fff" opacity=".14"')
    .replace(/class="wl"/g, 'fill="#ffe3a6" opacity=".85"')
    .replace(/<g class="car car-(\d)">/g, (_, i) => `<g transform="translate(${180 + Number(i) * 390})">`)
    .replace('<g class="boat">', '<g transform="translate(560 752)">')
    .replace(/ class="[^"]*"/g, '');
  const defs = ART_DEFS.split('\n').filter((line) => /id="pa-sea(Day|Night)"/.test(line)).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 250 1600 600"><defs>${defs}</defs>${still}</svg>\n`;
}
