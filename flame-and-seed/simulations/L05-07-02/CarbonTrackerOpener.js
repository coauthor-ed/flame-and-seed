// hand-tuned (P-105-05 part 2): the wheel, the marked bead and the grey puffs are drawn here
/**
 * CarbonTrackerOpener - lesson 05-07-02 opener (motif: follow-bead). A wheel of eight stations stands
 * on the shop counter. A two-bead piece rolls in and joins it; one of its beads is gold. The gold
 * bead rides round the wheel. Grey puffs leave at two stations on every turn, but the gold bead
 * goes round again. On the last turn it leaves too, as a puff of breath.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball, rod } from '../shared/OpenerKit.js';

const SY = 412, CX = 680, R = 110, CY = SY - 70 - R;
const cl = (v) => Math.max(0, Math.min(1, v));
const IN0 = 0.6, IN = 0.8, RIDE0 = IN0 + IN, LAP = 1.7, LAPS = 2;   // the gold bead rides from RIDE0
const OUT = RIDE0 + LAP * (LAPS + 3 / 8);                          // it leaves at station 3 of lap 3
const st = (k) => [CX + R * Math.cos(-Math.PI / 2 + k * Math.PI / 4), CY + R * Math.sin(-Math.PI / 2 + k * Math.PI / 4)];
// a grey puff leaves at stations 3 and 6 on every lap
const PUFFS = [];
for (let l = 0; l < LAPS; l++) for (const k of [3, 6]) PUFFS.push([RIDE0 + LAP * (l + k / 8), k]);

function puff(ctx, tones, x, y, a, tone, r = 12) {
  const A = ctx.globalAlpha;
  ctx.globalAlpha = A * a; ctx.fillStyle = tones[tone]; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2.5;
  for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.arc(x + (j - 1) * r * 0.8, y - (j === 1 ? r * 0.4 : 0), r, 0, Math.PI * 2); ctx.stroke(); }
  for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.arc(x + (j - 1) * r * 0.8, y - (j === 1 ? r * 0.4 : 0), r, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha = A;
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the stand and the wheel
  rod(ctx, tones, CX, CY, CX, SY - 6, 10, 'glass');
  ctx.fillStyle = tones.glass; ctx.beginPath(); ctx.ellipse(CX, SY - 4, 60, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 5; ctx.globalAlpha = A * 0.55;
  ctx.beginPath(); ctx.arc(CX, CY, R, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = A;
  for (let k = 0; k < 8; k++) { const [x, y] = st(k); ball(ctx, tones, x, y, 17, 'lite'); }
  // the two-bead piece rolls in from the left and joins at the top station
  const u = cl((t - IN0) / IN), [tx, ty] = st(0);
  if (t < RIDE0) {
    const x = tx - 300 * (1 - u), y = ty - 40 * Math.sin(Math.PI * u);
    rod(ctx, tones, x - 34, y, x, y, 6, 'lite', cl((t - 0.3) / 0.3));
    ball(ctx, tones, x - 34, y, 11, 'smoke', cl((t - 0.3) / 0.3));
    ball(ctx, tones, x, y, 11, 'gold', cl((t - 0.3) / 0.3));
  }
  // the grey puffs: a small bead drops off the station and rises away as a puff
  for (const [t0, k] of PUFFS) {
    const v = cl((t - t0) / 1.4);
    if (t < t0 || v >= 1) continue;
    const [x, y] = st(k), dir = x > CX ? 1 : -1;
    puff(ctx, tones, x + dir * (30 + 60 * v), y - 10 - 110 * v, 0.9 * (1 - v), 'lite', 11 + 7 * v);
  }
  // the gold bead rides round; at OUT it leaves as a gold-edged puff of breath, up and away
  if (t >= RIDE0) {
    if (t < OUT) {
      const a = -Math.PI / 2 + ((t - RIDE0) / LAP) * Math.PI * 2;
      const x = CX + R * Math.cos(a), y = CY + R * Math.sin(a);
      ctx.globalAlpha = A * 0.35; ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = A;
      ball(ctx, tones, x, y, 11, 'gold');
    } else {
      const v = cl((t - OUT) / 2.2), [x, y] = st(3);
      const px = x + 40 + 150 * v, py = y - 20 - 50 * v + Math.sin(t * 2) * 4 * v;
      puff(ctx, tones, px, py, 0.95, 'lite', 14 + 8 * v);
      ball(ctx, tones, px, py - 4, 10, 'gold');
    }
  }
  ctx.globalAlpha = A;
} };

export class CarbonTrackerOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A wheel of eight white stations stands on the shop counter. A '
    + 'two-bead piece rolls in and joins it at the top; one of its beads is gold. The gold bead rides '
    + 'round the wheel. On each turn grey puffs leave at two stations, but the gold bead goes round '
    + 'again. On the third turn it leaves too, inside a puff of breath that floats away. Ajji '
    + 'watches. The question appears: Where does this one carbon atom come out?';
  static OPEN = opener({
    backdrop: '../../media/L04-05-02/open-bg.jpg',
    question: 'Where does this one carbon atom come out?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 330, 1.2], [6.5, 700, 330, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([st(3)[0] + 190, st(3)[1] - 74], { t0: 6.6, r: 70, tone: 'gold' }),
      ...cast('ajji-stand-watch', 'right', { t: 4.6, h: 0.43 }),
    ],
  });
}
