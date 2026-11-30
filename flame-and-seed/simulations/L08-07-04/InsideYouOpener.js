// hand-tuned (P-105-08): a big cell swallows a small bacterium; it lives on inside and divides with the cell
/**
 * InsideYouOpener - lesson 08-07-04 opener (motif: engulf). On the bench a big pale cell drifts toward
 * a small orange bacterium. Its edge reaches round and closes over it, and the bacterium sits inside in
 * a gold loop. It does not die: it divides into two, and then the big cell itself splits into two cells,
 * each with an orange one inside.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring } from '../shared/OpenerKit.js';

const SY = 480, CY = SY - 150, R = 120;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

function bug(ctx, tones, x, y, a = 1) {
  if (a <= 0.01) return;
  ctx.globalAlpha *= a;
  ctx.fillStyle = tones.warm; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(x, y, 30, 17, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = tones.flame; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - 18, y); ctx.quadraticCurveTo(x, y - 9, x + 18, y + 2); ctx.stroke();
  ctx.globalAlpha /= a;
}
function cellBody(ctx, tones, x, y, rx, ry, mouth) {   // mouth: 0 closed, 1 open gap facing right
  ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.dark; ctx.lineWidth = 5;
  const g = 0.55 * mouth;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, g, Math.PI * 2 - g); if (mouth > 0) ctx.lineTo(x + rx * 0.55, y); ctx.closePath();
  ctx.globalAlpha *= 0.9; ctx.fill(); ctx.globalAlpha /= 0.9; ctx.stroke();
  ctx.fillStyle = tones.water; ctx.beginPath(); ctx.arc(x - rx * 0.4, y - ry * 0.15, Math.min(rx, ry) * 0.22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = sm(cl((t - 0.2) / 0.5));
  const drift = sm(cl((t - 0.6) / 1.4)), open = sm(cl((t - 1.4) / 0.5)) * (1 - sm(cl((t - 2.3) / 0.4)));
  const split = sm(cl((t - 4.8) / 0.9)), div = sm(cl((t - 4.0) / 0.6));
  const cx = lerp(560, 640, drift), bx = lerp(860, cx + 40, sm(cl((t - 1.8) / 0.6)));
  ctx.globalAlpha = A * seen;
  if (split <= 0.01) {
    cellBody(ctx, tones, cx, CY, R * 1.15, R, open);
  } else {
    for (const s of [-1, 1]) cellBody(ctx, tones, cx + s * 120 * split, CY, R * lerp(1.15, 0.8, split), R * lerp(1, 0.82, split), 0);
  }
  // the bacterium and, once inside, its gold loop; then it divides and each half rides with a daughter cell
  const loop = cl((t - 2.5) / 0.4);
  let pos = [[bx, CY + 10]];
  if (div > 0) {
    const a = [bx - 45 * div, CY + 10 - 20 * div], b = [bx + 45 * div, CY + 10 + 20 * div];
    pos = [[lerp(a[0], cx - 120 + 10, split), lerp(a[1], CY + 10, split)], [lerp(b[0], cx + 120 + 10, split), lerp(b[1], CY + 10, split)]];
  }
  pos.forEach(([x, y]) => {
    ctx.globalAlpha = A * seen;
    if (loop > 0) { ctx.globalAlpha = A * loop; ctx.strokeStyle = tones.gold; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(x, y, 44, 30, 0.2, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = A * seen; }
    bug(ctx, tones, x, y);
  });
  ctx.globalAlpha = A;
} };

export class InsideYouOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the bench a big pale cell drifts toward a small orange bacterium. '
    + 'Its edge opens round it and closes over it, and the bacterium sits inside in a gold loop. It does '
    + 'not die: it divides into two, and then the big cell splits into two cells, each with an orange one '
    + 'inside. Kabir rests his chin in his hands. The question appears: How did bacteria end up inside '
    + 'our cells?';
  static OPEN = opener({
    backdrop: '../../media/L03-06-01/open-bg.jpg',
    question: 'How did bacteria end up inside our cells?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 680, 338, 1.25], [6.5, 680, 343, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([660, CY], { t0: 6.0, r: 260, tone: 'gold' }),
      ...cast('kabir-chin-in-hands', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
