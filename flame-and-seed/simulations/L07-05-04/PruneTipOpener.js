// hand-tuned (P-105-07): the young plant, the drip from its tip, the pinch and the waking side buds are drawn here
/**
 * PruneTipOpener - lesson 07-05-04 opener (motif: pinch-tip). A young plant stands in a pot on the misty
 * verandah ledge. Small gold drops keep running down its stem from the growing tip, and two side buds sit
 * closed. A finger and thumb pinch off the tip; the drops run out and no new ones come. Then the two side
 * buds swell and open into tiny leaves.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball } from '../shared/OpenerKit.js';

const SY = 480, X = 672, POT = 80, TIP = 196, BASE = SY - POT;
const NODES = [[BASE - 70, -1], [BASE - 140, 1]];
const BUDS = [[BASE - 70, 1], [BASE - 140, -1]];
const DRIPS = [0.3, 0.6, 0.9, 1.2, 1.5, 1.8];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

function leaf(ctx, tones, x, y, ang, len, w) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.fillStyle = tones.leaf; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(len / 2, 0, len / 2, w, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = cl((t - 0.1) / 0.4);
  const cut = t >= 2.0, top = cut ? TIP + 18 : TIP;
  ctx.globalAlpha = A * seen;
  // the pot
  ctx.fillStyle = tones.warm; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(X - 62, BASE); ctx.lineTo(X + 62, BASE); ctx.lineTo(X + 46, SY); ctx.lineTo(X - 46, SY); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillRect(X - 68, BASE - 10, 136, 16); ctx.strokeRect(X - 68, BASE - 10, 136, 16);
  // the stem and its leaves
  ctx.lineCap = 'round'; ctx.strokeStyle = tones.dark; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(X, BASE - 8); ctx.lineTo(X, top); ctx.stroke();
  ctx.strokeStyle = tones.leaf; ctx.lineWidth = 7; ctx.stroke();
  for (const [y, s] of NODES) leaf(ctx, tones, X, y, s < 0 ? Math.PI + 0.45 : -0.45, 92, 20);
  // the drops from the tip, which stop once it is gone
  for (const e of DRIPS) {
    const u = (t - e) / 1.6;
    if (u <= 0 || u >= 1) continue;
    ball(ctx, tones, X, lerp(TIP + 24, BASE - 20, u), 6, 'gold', Math.sin(Math.PI * u));
  }
  // the side buds: closed, then swelling and opening into tiny leaves
  const wake = sm(cl((t - 3.2) / 1.0));
  for (const [y, s] of BUDS) {
    const bx = X + s * 16, by = y - 10;
    if (wake > 0.3) {
      const o = (wake - 0.3) / 0.7;
      leaf(ctx, tones, bx, by, s > 0 ? -0.9 - o * 0.4 : Math.PI + 0.9 + o * 0.4, 20 + 30 * o, 6 + 6 * o);
      leaf(ctx, tones, bx, by, s > 0 ? -0.2 : Math.PI + 0.2, 16 + 26 * o, 5 + 5 * o);
    }
    ball(ctx, tones, bx, by, 8 + 6 * wake * (1 - wake) * 2, 'leaf', 1);
  }
  // the growing tip: a pointed bud, pinched off at 2.0 s
  const fly = sm(cl((t - 2.0) / 0.8));
  if (fly < 1) {
    ctx.save(); ctx.translate(X - 60 * fly, TIP - 70 * fly); ctx.rotate(-1.2 * fly); ctx.globalAlpha = A * seen * (1 - fly);
    ctx.fillStyle = tones.leaf; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-14, 18); ctx.quadraticCurveTo(-14, -6, 0, -26); ctx.quadraticCurveTo(14, -6, 14, 18); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  // the finger and thumb
  const pinch = sm(cl((t - 1.3) / 0.6)) * (1 - sm(cl((t - 2.3) / 0.5)));
  if (pinch > 0.01) {
    ctx.globalAlpha = A * cl(pinch * 3); ctx.fillStyle = tones.warm; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.roundRect(X + s * lerp(90, 16, pinch) - (s < 0 ? 120 : 0), TIP + 8, 120, 40, 20); ctx.fill(); ctx.stroke();
    }
  }
  ctx.globalAlpha = A;
} };

export class PruneTipOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A young plant stands in a pot on the misty verandah ledge. Small gold '
    + 'drops keep running down its stem from the growing tip, and two side buds sit closed. A finger and '
    + 'thumb pinch off the tip. The drops run out and no new ones come. Then the two side buds swell and '
    + 'open into tiny leaves. Ajji points. The question appears: What wakes the sleeping side buds?';
  static OPEN = opener({
    backdrop: '../../media/L03-04-02/open-bg.jpg',
    question: 'What wakes the sleeping side buds?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 358, 1.25], [6.5, 672, 363, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([X, BASE - 105], { t0: 5.8, r: 150, tone: 'leaf' }),
      ...cast('ajji-point-explain', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
