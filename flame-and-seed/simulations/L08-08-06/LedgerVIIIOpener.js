// hand-tuned (P-105-08): the open notebook; seven lines write themselves in, then an eighth gold line is left as a blank to fill
/**
 * LedgerVIIIOpener - lesson 08-08-06 opener (motif: ledger-line). On the desk the open notebook. Line
 * after line writes itself across the two pages, seven lines, one for each Book so far, each with a
 * small coloured mark. The eighth place stays a dotted gold blank with a pen point blinking at its
 * start.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, prop, hz } from '../shared/OpenerKit.js';

const SY = 589, NW = 404, NH = 240, NX = 672 - NW / 2, NY = SY - NH;
const PAGE = [[NX + NW * 0.1, NX + NW * 0.46], [NX + NW * 0.54, NX + NW * 0.9]];
const LINE = Array.from({ length: 8 }, (_, i) => [i >> 2, NY + NH * (0.2 + (i % 4) * 0.17)]);
const MARK = ['flame', 'leaf', 'water', 'warm', 'seed', 'gold', 'flame', 'gold'];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  LINE.forEach(([p, y], i) => {
    const [x0, x1] = PAGE[p];
    ctx.globalAlpha = A;
    if (i === 7) {
      const a = cl((t - 4.2) / 0.4);
      if (a <= 0) return;
      ctx.globalAlpha = A * a; ctx.strokeStyle = tones.gold; ctx.lineWidth = 3; ctx.setLineDash([4, 5]);
      ctx.beginPath(); ctx.moveTo(x0 + 12, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.setLineDash([]);
      if (Math.floor(t * 2.5) % 2 === 0 || t > 7) { ctx.fillStyle = tones.dark; ctx.fillRect(x0 + 12, y - 9, 2.5, 11); }
      ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.arc(x0 + 4, y - 3, 4, 0, Math.PI * 2); ctx.fill();
      return;
    }
    const u = sm(cl((t - 1.0 - i * 0.45) / 0.45));
    if (u <= 0) return;
    ctx.fillStyle = tones[MARK[i]]; ctx.beginPath(); ctx.arc(x0 + 4, y - 3, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    const end = lerp(x0 + 12, x1 - hz(i, 3) * 20, u);
    ctx.beginPath(); ctx.moveTo(x0 + 12, y);
    for (let x = x0 + 12; x <= end; x += 4) ctx.lineTo(x, y - 2 + Math.sin(x * 0.7 + i) * 2.2 + (Math.sin(x * 0.13 + i * 3) > 0.85 ? -2 : 0));
    ctx.stroke();
  });
  ctx.globalAlpha = A;
} };

export class LedgerVIIIOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the desk lies the open notebook. Line after line writes itself '
    + 'across the two pages, seven lines, one for each Book so far, each with a small coloured mark. The '
    + 'eighth place stays a dotted gold blank with a pen point blinking at its start. Kabir folds his '
    + 'arms. The question appears: Can you write the Book VIII line?';
  static OPEN = opener({
    backdrop: '../../media/L02-01-03/open-bg.jpg',
    question: 'Can you write the Book VIII line?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 440, 1.35], [6.5, 672, 440, 1.35], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...prop('prop-notebook-open', [672, SY], { h: NH }),
      film,
      ...ring([PAGE[1][0] + 60, LINE[7][1]], { t0: 6.0, r: 90, tone: 'gold' }),
      ...cast('kabir-arms-crossed', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
