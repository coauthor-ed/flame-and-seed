// hand-tuned (P-105-05): the two potatoes and their cut faces are drawn here
/**
 * PotatoOpener - lesson 05-01-04 opener (motif: cut-open). A small and a big boiled potato steam
 * on the kitchen counter. Both are cut open: the small one is cooked all through, the big one
 * still has a pale raw core.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, steam, ring } from '../shared/OpenerKit.js';

const SY = 392, CUT = 3.0;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);

function potato(x, r, core) {
  return { id: 'potato-' + x, kind: 'draw', at: [x, SY], draw(ctx, { t, tones }) {
    const A = ctx.globalAlpha, u = sm(cl((t - CUT) / 0.6)), ry = r * 0.72;
    const gap = u * r * 0.55;
    ctx.globalAlpha = A * 0.25; ctx.fillStyle = tones.dark;
    ctx.beginPath(); ctx.ellipse(0, -3, r + gap, 9, 0, 0, Math.PI * 2); ctx.fill();
    for (const s of u > 0 ? [-1, 1] : [0]) {
      const ox = s * gap;
      // the skin
      ctx.globalAlpha = A; ctx.fillStyle = tones.seed;
      ctx.beginPath(); ctx.ellipse(ox, -ry, r, ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = A * 0.3; ctx.fillStyle = tones.dark;
      for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(ox + (k - 1.5) * r * 0.4, -ry + (k % 2 ? 10 : -14), 3, 0, Math.PI * 2); ctx.fill(); }
      if (!s) continue;
      // the cut face, turned toward us as the halves part
      const fw = r * 0.78 * u, fx = ox - s * r * 0.15;
      ctx.globalAlpha = A; ctx.fillStyle = tones.gold;
      ctx.beginPath(); ctx.ellipse(fx, -ry, fw, ry * 0.86, 0, 0, Math.PI * 2); ctx.fill();
      if (core) {
        ctx.fillStyle = tones.lite;
        ctx.beginPath(); ctx.ellipse(fx, -ry, fw * 0.5, ry * 0.46, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = A * 0.5; ctx.strokeStyle = tones.glass; ctx.lineWidth = 3; ctx.stroke();
      }
    }
    ctx.globalAlpha = A;
  } };
}

export class PotatoOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A small and a big boiled potato steam on the kitchen counter. '
    + 'Both are cut open. The small one is golden all the way through. The big one is golden '
    + 'only at the edge, with a pale raw core in the middle. Ajji holds up a finger. The question '
    + 'appears: Why is the big potato raw in the middle?';
  static OPEN = opener({
    backdrop: '../../media/L03-02-04/open-bg.jpg',
    question: 'Why is the big potato raw in the middle?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 720, 330, 1.3], [6.5, 720, 334, 1.3], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      potato(540, 58, false),
      potato(850, 118, true),
      ...steam([540, SY - 90], { t0: 0.4, t1: 3.0, n: 3, rise: 100, w: 70 }),
      ...steam([850, SY - 170], { t0: 0.4, t1: 3.0, n: 5, rise: 110, w: 130 }),
      ...ring([850 + 47, SY - 85], { t0: 5.6, r: 80, tone: 'lite' }),
      ...cast('ajji-hold-up', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
