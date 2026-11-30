// hand-tuned (P-105-05 part 2): the three beams and the leaf glow are drawn here; the plant is the kit seedling
/**
 * LeafColourOpener - lesson 05-09-02 opener (motif: torch-colours). A potted plant stands on the
 * balcony table. Three beams reach its leaf in turn from the upper left: red, then green, then blue.
 * The red and blue beams stop in the leaf and it glows; the green beam bounces off, up to the right.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, seedling } from '../shared/OpenerKit.js';

const SY = 584, PX = 700, H = 230;
const LEAF = [PX + 34, SY - H * 0.36 - H - 20];        // the right leaf, near the tip
const cl = (v) => Math.max(0, Math.min(1, v));
// beams: tone, arrival time, source (upper left), bounce (green only)
const BEAMS = [
  ['flame', 1.0, [LEAF[0] - 420, LEAF[1] - 200], null],
  ['leaf', 2.4, [LEAF[0] - 440, LEAF[1] - 120], [LEAF[0] + 330, LEAF[1] - 230]],
  ['water', 3.8, [LEAF[0] - 400, LEAF[1] - 280], null],
];

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  ctx.lineCap = 'round';
  let glow = 0;
  for (const [tone, t1, src, out] of BEAMS) {
    const u = cl((t - t1 + 0.5) / 0.5);           // the beam travels to the leaf in 0.5 s
    if (u <= 0) continue;
    const ex = src[0] + (LEAF[0] - src[0]) * u, ey = src[1] + (LEAF[1] - src[1]) * u;
    const hold = 1 - 0.45 * cl((t - t1 - 1.0) / 0.8);
    ctx.strokeStyle = tones[tone];
    ctx.globalAlpha = A * 0.3 * hold; ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(src[0], src[1]); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.globalAlpha = A * 0.95 * hold; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(src[0], src[1]); ctx.lineTo(ex, ey); ctx.stroke();
    if (out) {
      const v = cl((t - t1) / 0.5);
      if (v > 0) {
        const bx = LEAF[0] + (out[0] - LEAF[0]) * v, by = LEAF[1] + (out[1] - LEAF[1]) * v;
        ctx.globalAlpha = A * 0.3 * hold; ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(LEAF[0], LEAF[1]); ctx.lineTo(bx, by); ctx.stroke();
        ctx.globalAlpha = A * 0.95 * hold; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(LEAF[0], LEAF[1]); ctx.lineTo(bx, by); ctx.stroke();
      }
    } else if (t > t1) glow = Math.max(glow, Math.exp(-(t - t1) / 1.2), 0.35);
  }
  // the leaf glows warm where a beam was caught
  if (glow > 0) {
    ctx.globalAlpha = A * 0.55 * glow; ctx.fillStyle = tones.gold;
    ctx.beginPath(); ctx.arc(LEAF[0], LEAF[1], 46, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = A;
} };

export class LeafColourOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A potted plant stands on the balcony table. Three beams of light '
    + 'reach its leaf in turn from the upper left. The red beam stops in the leaf and the leaf glows. '
    + 'The green beam bounces off, up to the right. The blue beam stops in the leaf too. Ajji holds '
    + 'up a torch. The question appears: Which colours of light does a leaf keep?';
  static OPEN = opener({
    backdrop: '../../media/L02-04-04/open-bg.jpg',
    question: 'Which colours of light does a leaf keep?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 420, 1.25], [6.5, 700, 424, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...seedling([PX, SY], { h: H, droop: 0 }),
      film,
      ...ring(LEAF, { t0: 5.8, r: 110, tone: 'leaf' }),
      ...cast('ajji-hold-up', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
