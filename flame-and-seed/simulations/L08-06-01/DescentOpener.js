// hand-tuned (P-105-08): a family tree growing fork by fork to eight living tips; two far tips trace back to one root
/**
 * DescentOpener - lesson 08-06-01 opener (motif: tree-grows). On the stone platform under the banyan a
 * single line rises and forks, and forks again, and again, into eight tips, each a different living
 * thing. Then a gold spark from each of the two outermost tips runs back down the branches; they meet
 * at the one root.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball } from '../shared/OpenerKit.js';

const SY = 580, ROOT = [672, SY - 6], TRUNK = [672, SY - 110];
const LEVEL = [[SY - 195, 240], [SY - 265, 120], [SY - 330, 62]];   // y, spacing
const node = (d, i) => (d < 0 ? TRUNK : [672 + (i - ((1 << (d + 1)) - 1) / 2) * LEVEL[d][1], LEVEL[d][0]]);
const TIPS = ['leaf', 'gold', 'water', 'flame', 'warm', 'seed', 'lite', 'leaf'];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

function edge(ctx, tones, a, b, g, w) {
  if (g <= 0) return;
  const x = lerp(a[0], b[0], g), y = lerp(a[1], b[1], g);
  ctx.lineCap = 'round'; ctx.strokeStyle = tones.dark; ctx.lineWidth = w + 5;
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(x, y); ctx.stroke();
  ctx.strokeStyle = tones.leaf; ctx.lineWidth = w; ctx.stroke();
}

function path(j) { return [node(2, j), node(1, j >> 1), node(0, j >> 2), TRUNK, ROOT]; }
function along(P, u) {   // a point a fraction u along a polyline
  const k = Math.min(P.length - 2, Math.floor(u * (P.length - 1))), f = u * (P.length - 1) - k;
  return [lerp(P[k][0], P[k + 1][0], f), lerp(P[k][1], P[k + 1][1], f)];
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  edge(ctx, tones, ROOT, TRUNK, sm(cl((t - 0.6) / 0.8)), 16);
  for (let d = 0; d < 3; d++) {
    const g = sm(cl((t - 1.4 - d * 0.8) / 0.8));
    for (let i = 0; i < (1 << (d + 1)); i++) edge(ctx, tones, node(d - 1, i >> 1), node(d, i), g, 12 - d * 3);
  }
  TIPS.forEach((tone, j) => { const [x, y] = node(2, j); ball(ctx, tones, x, y - 4, 17, tone, sm(cl((t - 3.7 - j * 0.05) / 0.3))); });
  // two sparks from the outermost tips run home to the root
  for (const j of [0, 7]) {
    const u = sm(cl((t - 4.4) / 1.4));
    if (u <= 0 || t > 6.6) continue;
    const [x, y] = along(path(j), u);
    ctx.globalAlpha = A * (1 - cl((t - 6.0) / 0.6)); ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fill();
  }
  const home = cl((t - 5.8) / 0.4);
  if (home > 0) { ctx.globalAlpha = A * home; ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.arc(ROOT[0], ROOT[1] - 6, 16, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha = A;
} };

export class DescentOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the stone platform under the banyan a single green line rises and '
    + 'forks, and forks again, and again, into eight tips, each a bead of a different colour. Then a gold '
    + 'spark from each of the two outermost tips runs back down the branches, and they meet at the one '
    + 'root. Ajji points. The question appears: How can all living things be one family?';
  static OPEN = opener({
    backdrop: '../../media/L08-06-01/open-bg.jpg',
    question: 'How can all living things be one family?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 400, 1.2], [6.5, 672, 400, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([ROOT[0], ROOT[1] - 10], { t0: 6.0, r: 150, tone: 'gold' }),
      ...cast('ajji-point-explain', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
