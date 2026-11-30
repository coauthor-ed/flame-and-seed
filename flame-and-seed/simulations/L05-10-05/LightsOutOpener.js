// hand-tuned (P-105-05 part 2): the lamp, the food store and the candle light are drawn here; the plant is the kit seedling
/**
 * LightsOutOpener - lesson 05-10-05 opener (motif: lights-out). A plant stands on the table under a
 * bright hanging lamp, a little stack of gold beads (its food store) beside it. The lamp goes out
 * and the room goes dark but for the candle. The store runs down bead by bead, and the plant droops.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, seedling, ball } from '../shared/OpenerKit.js';

const SY = 690, PX = 680, LAMPY = 330, OFF = 3.0, STORE = [800, SY];
const cl = (v) => Math.max(0, Math.min(1, v));
const N = 8, EAT0 = 3.8, EVERY = 0.55;            // one bead of the store goes at each step after dark

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the lamp: cord, shade and bulb, lit until OFF
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(PX, LAMPY - 260); ctx.lineTo(PX, LAMPY - 34); ctx.stroke();
  ctx.fillStyle = tones.smoke; ctx.beginPath(); ctx.moveTo(PX - 56, LAMPY); ctx.lineTo(PX - 24, LAMPY - 34); ctx.lineTo(PX + 24, LAMPY - 34); ctx.lineTo(PX + 56, LAMPY); ctx.closePath(); ctx.fill(); ctx.stroke();
  const on = 1 - cl((t - OFF) / 0.15);
  ctx.fillStyle = tones.lite; ctx.beginPath(); ctx.arc(PX, LAMPY + 4, 15, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A * on; ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.arc(PX, LAMPY + 4, 15, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A;
  // the food store: a little pyramid of gold beads; after dark they go one by one, from the top
  for (let i = 0; i < N; i++) {
    const row = i < 4 ? 0 : i < 7 ? 1 : 2, k = i < 4 ? i : i < 7 ? i - 4 : 0;
    const x = STORE[0] + (k - (row === 0 ? 1.5 : row === 1 ? 1 : 0)) * 26, y = STORE[1] - 13 - row * 22;
    const gone = cl((t - EAT0 - (N - 1 - i) * EVERY) / 0.4);
    if (gone >= 1) continue;
    ball(ctx, tones, x, y - gone * 30, 12 * (1 - gone * 0.5), 'gold', 1 - gone);
  }
} };

export class LightsOutOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A plant stands on the table under a bright hanging lamp, with a '
    + 'small stack of gold beads, its food store, beside it. The lamp goes out, and the room goes dark '
    + 'but for a candle. The store runs down bead by bead, and the plant droops. Kabir looks glum. '
    + 'The question appears: How long does Earth last without photosynthesis?';
  static OPEN = opener({
    backdrop: '../../media/L01-04-01/open-bg.jpg',
    question: 'How long does Earth last without photosynthesis?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 461, 1.25], [6.5, 700, 461, 1.25], [8, 672, 384, 1]],
    night: [[0, 0.1], [OFF, 0.1], [OFF + 0.6, 0.55]],
    layers: [
      ...seedling([PX, SY], { h: 190, droop: [[3.4, 0], [8.0, 1]] }),
      film,
      { id: 'lamp-light', kind: 'glow', front: true, at: [PX, LAMPY + 4], r: 110, tone: 'gold', alpha: [[0.2, 1], [OFF, 1], [OFF + 0.15, 0]], light: 460, lightAt: 0, h: 1 },
      { id: 'candle-light', kind: 'glow', at: [255, 640], r: 10, tone: 'warm', alpha: 0.7, light: 260, lightAt: 0, h: 1 },
      ...ring([STORE[0], SY - 40], { t0: 6.2, r: 80, tone: 'gold' }),
      ...cast('kabir-glum', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
