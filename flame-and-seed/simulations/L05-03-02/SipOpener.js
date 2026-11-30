// hand-tuned (P-105-05): the cell skin inside the lens and its two sips are drawn here
/**
 * SipOpener - lesson 05-03-02 opener (motif: bubble-pinch). Rain taps a bowl of water on the
 * ledge. A lens opens over the water's skin: a dent pinches off into a bubble of plain water.
 * Then gold dots stick to a few marked spots, and only that patch dents and pinches off with them.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, bowl, drops, lens, ball, kv } from '../shared/OpenerKit.js';

const SY = 560, BX = 560, BY = SY - 52, LX = 640, LY = 290, R = 175, BASE = 30;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
// [x, dent start, pinch time]
const SIPS = [[-70, 2.4, 3.3], [70, 4.6, 5.5]];
const SPOTS = [40, 70, 100];

function skin(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  const dentAt = (x) => SIPS.reduce((s, [cx, t0, tp]) => {
    const d = sm(cl((t - t0) / (tp - t0))) * (1 - sm(cl((t - tp) / 0.3)));
    return s + d * 70 * Math.exp(-((x - cx) ** 2) / 900);
  }, 0);
  // inside (below the skin) is a little darker
  ctx.globalAlpha = A * 0.3; ctx.fillStyle = tones.water; ctx.fillRect(-R, BASE, 2 * R, R);
  // the skin: a double row of beads
  for (const dy of [-8, 8]) {
    for (let x = -R; x <= R; x += 17) {
      const y = BASE + dy + dentAt(x);
      ctx.globalAlpha = A; ctx.fillStyle = tones.leaf;
      ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
    }
  }
  // the marked spots: little cups on the skin
  for (const x of SPOTS) {
    const y = BASE - 16 + dentAt(x);
    ctx.strokeStyle = tones.gold; ctx.lineWidth = 4; ctx.globalAlpha = A * (1 - cl((t - 5.5) / 0.3));
    ctx.beginPath(); ctx.moveTo(x - 9, y - 10); ctx.lineTo(x, y); ctx.lineTo(x + 9, y - 10); ctx.stroke();
  }
  // gold dots drift down and stick to the cups
  SPOTS.forEach((x, i) => {
    const t0 = 3.6 + i * 0.25, y = kv([[t0, -R + 20], [t0 + 0.8, BASE - 30]], t) + dentAt(x);
    if (t < t0 || t > 5.5) return;
    ball(ctx, tones, x + Math.sin(t * 3 + i) * 5 * (1 - cl((t - t0 - 0.8) / 0.2)), y, 9, 'gold');
  });
  // the pinched bubbles sink into the cell
  SIPS.forEach(([cx, , tp], k) => {
    if (t < tp) return;
    const y = BASE + 60 + Math.min(t - tp, 1.2) * 25, a = cl((t - tp) / 0.2);
    ctx.globalAlpha = A * a; ctx.strokeStyle = tones.leaf; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(cx, y, 30, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = A * a * 0.5; ctx.fillStyle = tones.lite; ctx.fill();
    if (k === 1) for (const dx of [-12, 0, 12]) ball(ctx, tones, cx + dx, y + (dx ? 6 : -8), 8, 'gold', a);
  });
  // a few water specks outside
  for (let i = 0; i < 7; i++) {
    ctx.globalAlpha = A * 0.6; ctx.fillStyle = tones.water;
    ctx.beginPath(); ctx.arc(-140 + i * 45, -60 + Math.sin(t + i * 2) * 10 - (i % 2) * 40, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = A;
}

export class SipOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Rain taps a bowl of water on the ledge. A lens opens over the skin '
    + 'of a cell. A dent in the skin deepens and pinches off into a bubble of plain water. Then '
    + 'gold dots drift down and stick to three marked spots, and only that patch dents and pinches '
    + 'off, carrying the gold dots inside. Ajji leans in. The question appears: How can a bubble choose?';
  static OPEN = opener({
    backdrop: '../../media/L05-03-02/open-bg.jpg',
    question: 'How can a bubble choose?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 640, 384, 1.12], [6.5, 640, 388, 1.12], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...bowl([BX, BY], { w: 300, deep: 70, tone: 'water' }),
      ...drops([BX, BY], { times: [0.4, 0.9, 1.4], xs: [-80, 30, 90], from: 220, r: 9, tone: 'water', stay: false }),
      ...lens([LX, LY], { r: R, from: [BX + 40, BY], t0: 1.6, inner: skin }),
      ...ring([LX + 70, LY + 90], { t0: 6.0, r: 70, tone: 'gold' }),
      ...cast('ajji-lean-in', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
