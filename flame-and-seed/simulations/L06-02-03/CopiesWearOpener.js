// hand-tuned (P-105-06): the master card, the copies that fly out and wear away are drawn here
/**
 * CopiesWearOpener - lesson 06-02-03 opener (motif: fading-copies). A gold-edged master card stands on
 * the stall counter. Copy cards fly from it to the far end, one after another, and each copy fades
 * away a little after it lands. After the fourth copy no more are sent, and soon none are left.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, tape } from '../shared/OpenerKit.js';

const SY = 496, MX = 500, CX = 900;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;
const SENT = [0.8, 1.8, 2.8, 3.8], FLY = 0.9, WEAR = 1.6;
const WORD = 'AUGC';

function card(ctx, tones, x, y, a, edge, wear = 0) {
  if (a <= 0.01) return;
  const A = ctx.globalAlpha, w = 92, h = 116;
  ctx.globalAlpha = A * a * 0.3; ctx.fillStyle = tones.dark; ctx.fillRect(x - w / 2 + 4, y - h + 4, w, h);
  ctx.globalAlpha = A * a; ctx.fillStyle = tones.lite; ctx.fillRect(x - w / 2, y - h, w, h);
  ctx.strokeStyle = tones[edge]; ctx.lineWidth = edge === 'gold' ? 7 : 3; ctx.strokeRect(x - w / 2, y - h, w, h);
  ctx.globalAlpha = A;
  tape(ctx, tones, x - 40, y - h / 2 - 16, WORD, { cell: 20, h: 18, a: a * (1 - wear * 0.6) });
  tape(ctx, tones, x - 40, y - h / 2 + 14, 'GCUA', { cell: 20, h: 18, a: a * (1 - wear * 0.6) });
  // worn: holes nibble the card's edge
  if (wear > 0) {
    ctx.globalAlpha = A * a * wear; ctx.fillStyle = tones.glass;
    for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(x - w / 2 + 10 + k * 18, y - h + (k % 2 ? 6 : 12), 8 + 4 * wear, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.globalAlpha = A;
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  card(ctx, tones, MX, SY - 4, cl((t - 0.2) / 0.4), 'gold');
  SENT.forEach((s, i) => {
    const u = sm(cl((t - s) / FLY));
    if (t < s) return;
    const land = s + FLY, wear = cl((t - land - 0.4) / WEAR);
    const x = lerp(MX + 20, CX + i * 6, u), y = lerp(SY - 4, SY - 4 - i * 4, u) - Math.sin(Math.PI * u) * 110;
    card(ctx, tones, x, y, cl((t - s) / 0.2) * (1 - sm(wear)), 'water', wear);
  });
} };

export class CopiesWearOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A gold-edged master card stands on the stall counter. Copy cards '
    + 'fly from it to the far end of the counter, one after another. Each copy wears away and fades a '
    + 'little after it lands. After the fourth copy no more are sent, and soon none are left. The master '
    + 'card stays whole. Ajji folds her arms. The question appears: Why is a copy that wears out good?';
  static OPEN = opener({
    backdrop: '../../media/L03-08-02/open-bg.jpg',
    question: 'Why is a copy that wears out good?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 374, 1.2], [6.5, 700, 378, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([CX + 10, SY - 60], { t0: 5.8, r: 120, tone: 'gold' }),
      ...cast('ajji-arms-folded', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
