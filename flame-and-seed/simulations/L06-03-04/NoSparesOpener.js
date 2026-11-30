// hand-tuned (P-105-06): the two bead rows, the typos and what each does are drawn here
/**
 * NoSparesOpener - lesson 06-03-04 opener (motif: typo-race). Two rows of eight beads float over the
 * corridor bench. A red typo drops on the fourth bead of each row. In the top row (a code with spares)
 * the bead flickers and settles back to the same green. In the bottom row (no spares) the bead goes
 * dark and every bead after it drops away.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball, rod } from '../shared/OpenerKit.js';

const SY = 560, X0 = 450, DX = 62, Y1 = 330, Y2 = 450, HIT = 3, DROP = 2.0;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const TONES = ['leaf', 'water', 'gold', 'leaf', 'warm', 'water', 'gold', 'leaf'];

function row(ctx, tones, t, y, spares) {
  const hit = cl((t - DROP - 0.4) / 0.3);
  const P = TONES.map((_, i) => {
    let fy = y, a = 1;
    if (!spares && i > HIT) { const u = cl((t - 3.0 - (i - HIT) * 0.12) / 0.9); fy = y + u * u * 160; a = 1 - sm(cl((u - 0.5) / 0.5)); }
    return [X0 + i * DX, fy, a];
  });
  for (let i = 0; i + 1 < 8; i++) {
    const a = Math.min(P[i][2], P[i + 1][2]) * (spares || i < HIT ? 1 : 1 - hit);
    rod(ctx, tones, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], 6, 'lite', a * cl((t - 0.3) / 0.4));
  }
  P.forEach(([x, py, a], i) => {
    let tone = TONES[i];
    if (i === HIT) {
      if (spares) { const f = Math.sin(Math.PI * cl((t - DROP - 0.4) / 0.6)); ball(ctx, tones, x, py, 20, tone, cl((t - 0.3) / 0.4)); ball(ctx, tones, x, py, 20, 'water', f * 0.8); return; }
      tone = hit > 0.5 ? 'smoke' : tone;
    }
    ball(ctx, tones, x, py, 20, tone, a * cl((t - 0.3) / 0.4));
  });
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  row(ctx, tones, t, Y1, true);
  row(ctx, tones, t, Y2, false);
  // the two typos: small red drops falling onto bead HIT of each row
  for (const y of [Y1, Y2]) {
    const u = cl((t - DROP) / 0.4);
    if (t < DROP - 0.3 || t > DROP + 0.7) continue;
    const a = cl((t - DROP + 0.3) / 0.3) * (1 - cl((t - DROP - 0.4) / 0.3));
    ball(ctx, tones, X0 + HIT * DX, y - 120 * (1 - u * u) - 4, 9, 'flame', a);
  }
} };

export class NoSparesOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Two rows of eight coloured beads float over the corridor bench. A '
    + 'small red typo drops on the fourth bead of each row. In the top row the bead flickers and settles '
    + 'back to the same green. In the bottom row the bead goes grey and every bead after it drops away. '
    + 'Ajji watches. The question appears: Which code survives typos better, spares or none?';
  static OPEN = opener({
    backdrop: '../../media/L03-06-04/open-bg.jpg',
    question: 'Which code survives typos better, spares or none?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 420, 1.2], [6.5, 700, 424, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([X0 + HIT * DX, (Y1 + Y2) / 2], { t0: 5.8, r: 130, tone: 'flame' }),
      ...cast('ajji-stand-watch', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
