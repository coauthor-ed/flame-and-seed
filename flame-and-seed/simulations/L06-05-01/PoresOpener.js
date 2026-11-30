// hand-tuned (P-105-06): the wall with holes, the small beads, the coiled message and its tag are drawn here
/**
 * PoresOpener - lesson 06-05-01 opener (motif: gate-holes). A wall of round stones stands in the
 * garden with three round holes in it. Small blue beads pass straight through. A coiled letter tape,
 * too big for a hole, rolls up to the lowest hole and stops. A gold tag clips onto it, the hole opens
 * wider, and the coil slips through.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball, LETTER } from '../shared/OpenerKit.js';

const SY = 600, WX = 700, TOP = 330, HOLES = [400, 470, 545], HR = 20;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;
const SMALL = [[1.0, 0], [1.3, 1], [1.6, 2], [2.0, 0], [4.6, 1]];   // [time, hole]
const COIL = 'AUGCCGAUGGCA';

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  const open = sm(cl((t - 3.6) / 0.4)) * (1 - sm(cl((t - 4.6) / 0.5)));
  const hr = (k) => HR + (k === 2 ? open * 22 : 0);
  // the wall: stones with three holes cut through (drawn first; what passes is drawn over it)
  ctx.globalAlpha = A * cl((t - 0.1) / 0.4);
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 2; c++) {
      const y = TOP + 18 + r * 40, x = WX - 22 + c * 44 - (r % 2) * 10;
      ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.ellipse(x, y, 26, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = tones.lite; ctx.beginPath(); ctx.ellipse(x, y - 2, 23, 19, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.fillStyle = tones.dark; ctx.fillRect(WX - 50, SY - 10, 100, 10);
  HOLES.forEach((y, k) => {
    ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.arc(WX, y, hr(k) + 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = tones.glass; ctx.beginPath(); ctx.arc(WX, y, hr(k), 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalAlpha = A;
  // the small beads: from the left, straight through a hole, away to the right
  for (const [s, k] of SMALL) {
    const u = (t - s) / 1.4;
    if (u < -0.15 || u > 1.1) continue;
    const x = lerp(WX - 260, WX + 260, u), y = HOLES[k] + Math.sin(u * 7) * 3;
    ball(ctx, tones, x, y, 10, 'water', cl((u + 0.15) / 0.15) * (1 - cl((u - 0.95) / 0.15)));
  }
  // the coil: rolls in to the low hole by 2.4, waits, then slips through at 3.8
  const inn = sm(cl((t - 1.0) / 1.4)), thru = sm(cl((t - 3.8) / 0.9));
  const cx = lerp(lerp(WX - 330, WX - 44, inn), WX + 190, thru), cy = HOLES[2];
  const squash = 1 - 0.3 * Math.sin(Math.PI * cl((t - 3.8) / 0.6));
  const ca = cl((t - 0.8) / 0.4);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(squash, 1); ctx.globalAlpha = A * ca;
  const n = COIL.length, R = 30, roll = -(cx - WX) / R;
  for (let i = 0; i < n; i++) {
    const a0 = roll + i * Math.PI * 2 / n, a1 = a0 + Math.PI * 2 / n - 0.08;
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(0, 0, R, a0, a1); ctx.stroke();
    ctx.strokeStyle = tones[LETTER[COIL[i]]]; ctx.lineWidth = 11; ctx.beginPath(); ctx.arc(0, 0, R, a0, a1); ctx.stroke();
  }
  // the tag: a gold disc with a strap that clips on at 3.2
  const tg = sm(cl((t - 2.8) / 0.4));
  const tx = lerp(-160, 0, tg), ty = lerp(-180, -R - 8, tg);
  ctx.globalAlpha = A * cl((t - 2.6) / 0.3);
  ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.arc(tx, ty, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.arc(tx, ty, 11, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.globalAlpha = A;
} };

export class PoresOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. In the garden stands a wall of round stones with three round holes in '
    + 'it. Small blue beads pass straight through the holes. A coiled letter tape, too big for a hole, '
    + 'rolls up to the lowest hole and stops. A gold tag clips onto it, the hole opens wider, and the coil '
    + 'slips through. Ajji points. The question appears: How does a message get out through a wall?';
  static OPEN = opener({
    backdrop: '../../media/L03-03-01/open-bg.jpg',
    question: 'How does a message get out through a wall?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 720, 440, 1.25], [6.5, 720, 444, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([WX, HOLES[1]], { t0: 5.8, r: 190, tone: 'gold' }),
      ...cast('ajji-point-explain', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
