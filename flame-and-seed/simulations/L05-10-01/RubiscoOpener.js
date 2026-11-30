// hand-tuned (P-105-05 part 2): the enzyme, its row of beads and the drifting beads are drawn here
/**
 * RubiscoOpener - lesson 05-10-01 opener (motif: catch-co2). A big lumpy enzyme sits on the classroom
 * table holding a row of five green beads, its mouth open on top. Small pale beads drift past
 * in the air. One bumps off its lip; the next is caught, and the row becomes six. Then the six break
 * into two rows of three that roll out onto the table.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball, rod, kv } from '../shared/OpenerKit.js';

const SY = 600, EX = 700, EY = SY - 90, ER = 120;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const MOUTH = [EX - 60, EY - 60];
const CATCH = 2.8, SPLIT = 4.4;
const jaw = [[0.5, 0.05], [1.0, 0.32], [CATCH, 0.32], [CATCH + 0.25, 0.04], [SPLIT - 0.4, 0.04], [SPLIT, 0.3]];

// the row of beads inside: five, then six (the caught one joins at the left), then two threes
function rowAt(t) {
  const n6 = cl((t - CATCH - 0.2) / 0.5), s = sm(cl((t - SPLIT) / 0.9));
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const inRow = [EX - 40 + (i - 0.5 * n6) * 28 + (1 - n6) * 14, EY + 10];
    const piece = i < 3 ? 0 : 1, k = i % 3;
    const out = [EX + 150 + piece * 125 + k * 30, SY - 14];
    pts.push([inRow[0] + (out[0] - inRow[0]) * s, inRow[1] + (out[1] - inRow[1]) * s - Math.sin(Math.PI * s) * 120]);
  }
  return pts;
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the enzyme: a wide lumpy warm body with a pocket on top; its two lips open and shut
  const j = kv(jaw, t);
  ctx.globalAlpha = A * 0.3; ctx.fillStyle = tones.dark;
  ctx.beginPath(); ctx.ellipse(EX, SY - 4, ER * 1.1, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A * 0.92; ctx.fillStyle = tones.warm; ctx.strokeStyle = tones.dark; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(EX - ER * 1.2, EY + 20);
  ctx.bezierCurveTo(EX - ER * 1.3, EY - 80, EX - 70, EY - 100, MOUTH[0] - 30, EY - 84);
  ctx.quadraticCurveTo(MOUTH[0], EY - 40, MOUTH[0] + 30, EY - 84);
  ctx.bezierCurveTo(EX + 40, EY - 120, EX + ER * 1.3, EY - 90, EX + ER * 1.2, EY + 10);
  ctx.bezierCurveTo(EX + ER * 1.2, EY + 90, EX - ER * 1.1, EY + 100, EX - ER * 1.2, EY + 20);
  ctx.closePath(); ctx.fill(); ctx.globalAlpha = A; ctx.stroke();
  ctx.globalAlpha = A * 0.35; ctx.fillStyle = tones.lite;
  ctx.beginPath(); ctx.ellipse(EX + 60, EY - 60, 40, 14, -0.2, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A; ctx.fillStyle = tones.warm;
  [[-1, MOUTH[0] - 30], [1, MOUTH[0] + 30]].forEach(([sd, x]) => {
    ctx.save(); ctx.translate(x, EY - 84); ctx.rotate(-sd * (j * 1.6 - 0.1));
    ctx.beginPath(); ctx.ellipse(sd * 4, -16, 12, 22, sd * 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
  });
  // the green row
  const pts = rowAt(t), shown = t >= CATCH + 0.2 ? 6 : 5, s = cl((t - SPLIT) / 0.9);
  for (let i = 0; i < 2; i++) {
    if (s <= 0) break;
    const a = pts[i * 3], b = pts[i * 3 + 2];
    rod(ctx, tones, a[0], a[1], b[0], b[1], 5, 'lite', cl((s - 0.6) / 0.4));
  }
  if (s <= 0) rod(ctx, tones, pts[shown === 6 ? 0 : 1][0], pts[0][1], pts[5][0], pts[5][1], 5, 'lite');
  for (let i = 6 - shown; i < 6; i++) ball(ctx, tones, pts[i][0], pts[i][1], 12, i === 0 ? 'lite' : 'leaf');
  // drifting pale beads; #1 bumps off the lip, #2 is caught, the rest drift on past
  for (let k = 0; k < 5; k++) {
    const t0 = 0.8 + k * 0.9, u = (t - t0) / 2.2;
    if (u < 0) continue;
    let x = 240 + u * 520, y = EY - 170 + Math.sin(u * 6 + k) * 14 - k * 6;
    if (k === 1) {
      const hit = (MOUTH[0] - 240) / 520;
      if (u > hit) { const b = u - hit; x = MOUTH[0] - 30 - b * 300; y = EY - 170 - b * 160; }
    } else if (k === 2) {
      const reach = cl((t - (CATCH - 0.5)) / 0.5);
      if (t > CATCH - 0.5) { const sx = 240 + ((CATCH - 0.5 - 2.6) / 2.2) * 520, sy = EY - 170; x = sx + (pts[0][0] - sx) * reach; y = sy + (pts[0][1] - sy) * reach * reach; }
      if (t > CATCH + 0.2) continue;
    } else if (k > 2) { y -= 60; }
    if (x > 1080 || y < 60) continue;
    ball(ctx, tones, x, y, 10, 'lite');
  }
  ctx.globalAlpha = A;
} };

export class RubiscoOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A big lumpy enzyme sits on the classroom table holding a row of five '
    + 'green beads, its mouth open on top. Small pale beads drift past in the air. One bumps off '
    + 'its lip; the next is caught, and the row becomes six. Then the six break into two rows of three '
    + 'that roll out onto the table. Ajji points. The question appears: How does a leaf grab carbon from the air?';
  static OPEN = opener({
    backdrop: '../../media/L03-01-02/open-bg.jpg',
    question: 'How does a leaf grab carbon from the air?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 680, 440, 1.25], [6.5, 680, 444, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([MOUTH[0], MOUTH[1] - 20], { t0: 5.8, r: 80, tone: 'leaf' }),
      ...cast('ajji-point-explain', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
