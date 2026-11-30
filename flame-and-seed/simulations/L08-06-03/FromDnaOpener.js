// hand-tuned (P-105-08): two chalk trees on the blackboard, one from looks and one from DNA; two tips of the DNA tree swap places
/**
 * FromDnaOpener - lesson 08-06-03 opener (motif: two-trees). On the blackboard two small family trees
 * are chalked side by side, one drawn from looks, one drawn from DNA strips. Each grows to the same four
 * coloured tips. Then two middle tips of the DNA tree swap places, and gold lines join the blue tip in
 * both trees: it has moved to a different branch.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball, tape } from '../shared/OpenerKit.js';

const SY = 560, LX = 470, RX = 870, Y0 = SY - 80, YF = SY - 170, YN = SY - 250, YT = SY - 330;
const TIP = ['leaf', 'gold', 'water', 'flame'], CODE = ['ATG', 'ATC', 'GTC', 'GCC'];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

function chalk(ctx, tones, pts, g) {
  if (g <= 0) return;
  ctx.strokeStyle = tones.lite; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(lerp(pts[0][0], pts[1][0], g), lerp(pts[0][1], pts[1][1], g)); ctx.stroke();
}
function tree(ctx, tones, x, t, order, dna) {   // order: which tip sits in each of the four places
  const g1 = sm(cl((t - 0.8) / 0.6)), g2 = sm(cl((t - 1.4) / 0.7)), g3 = sm(cl((t - 2.1) / 0.7));
  chalk(ctx, tones, [[x, Y0], [x, YF]], g1);
  for (const s of [-1, 1]) {
    chalk(ctx, tones, [[x, YF], [x + s * 80, YN]], g2);
    for (const q of [-1, 1]) chalk(ctx, tones, [[x + s * 80, YN], [x + s * 80 + q * 40, YT]], g3);
  }
  const tipX = [x - 120, x - 40, x + 40, x + 120];
  order.forEach((tip, p) => {
    const id = Array.isArray(tip) ? tip[0] : tip, xx = Array.isArray(tip) ? tip[1] : tipX[p], yy = Array.isArray(tip) ? tip[2] : YT;
    const a = sm(cl((t - 2.8 - id * 0.08) / 0.3));
    ball(ctx, tones, xx, yy - 18, 18, TIP[id], a);
    if (dna) tape(ctx, tones, xx - 30, yy - 54, CODE[id], { cell: 20, h: 18, a });
  });
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, sw = sm(cl((t - 3.4) / 0.8));
  tree(ctx, tones, LX, t, [0, 1, 2, 3], false);
  // the DNA tree: tips 1 and 2 swap places along an arc
  const tx = (p) => RX - 120 + p * 80;   // the four tip places
  const b = [1, lerp(tx(1), tx(2), sw), YT - Math.sin(Math.PI * sw) * 50], c = [2, lerp(tx(2), tx(1), sw), YT + Math.sin(Math.PI * sw) * 30];
  tree(ctx, tones, RX, t, [0, b, c, 3], true);
  const j = sm(cl((t - 4.3) / 0.6));
  if (j > 0) {
    ctx.globalAlpha = A * j; ctx.strokeStyle = tones.gold; ctx.lineWidth = 5; ctx.setLineDash([12, 9]);
    ctx.beginPath(); ctx.moveTo(LX + 40, YT - 40); ctx.quadraticCurveTo((LX + RX) / 2, YT - 140, lerp(LX + 40, tx(1), j), YT - 40); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.globalAlpha = A;
} };

export class FromDnaOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the blackboard two small family trees are chalked side by side, '
    + 'one drawn from looks and one drawn from DNA, with letter strips over its tips. Both grow to the '
    + 'same four coloured tips. Then two middle tips of the DNA tree swap places, and a gold line joins '
    + 'the blue tip in both trees: it now sits on a different branch. Ajji holds up a finger. The question '
    + 'appears: Do looks and DNA draw the same tree?';
  static OPEN = opener({
    backdrop: '../../media/L04-01-04/open-bg.jpg',
    question: 'Do looks and DNA draw the same tree?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 370, 1.2], [6.5, 672, 370, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([RX, YN], { t0: 5.8, r: 190, tone: 'gold' }),
      ...cast('ajji-hold-up', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
