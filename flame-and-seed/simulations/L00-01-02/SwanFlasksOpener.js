// hand-tuned (P-105-00): three flasks of clear broth (open, capped, swan neck); the sun crosses the window twice and only the open flask clouds over
/**
 * SwanFlasksOpener - lesson 00-01-02 opener (motif: three-flasks). On the kitchen table three flasks
 * of clear broth stand in a row: one open, one capped, one with a long curved neck. The sun crosses
 * the window twice (days pass). Specks drift into the open flask and its broth turns cloudy; the
 * other two stay clear.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, vessel, sun, hz } from '../shared/OpenerKit.js';

const SY = 516, XS = [520, 672, 824], FW = 100, FH = 130, NECK = 40;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = sm(cl((t - 0.3) / 0.5));
  if (seen <= 0) return;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // necks: a short open neck, a capped neck, a swan neck curving down and up again
  const top = SY - FH;
  ctx.globalAlpha = A * seen; ctx.strokeStyle = tones.glass; ctx.lineWidth = 6;
  for (let i = 0; i < 2; i++) {
    const x = XS[i];
    ctx.beginPath(); ctx.moveTo(x - 16, top); ctx.lineTo(x - 16, top - NECK); ctx.moveTo(x + 16, top); ctx.lineTo(x + 16, top - NECK); ctx.stroke();
  }
  const cap = sm(cl((t - 0.8) / 0.4));
  if (cap > 0) {
    ctx.globalAlpha = A * seen * cap; ctx.fillStyle = tones.flame; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(XS[1] - 24, top - NECK - 18 - 20 * (1 - cap), 48, 22, 6); ctx.fill(); ctx.stroke();
  }
  const sw = sm(cl((t - 0.8) / 0.7)), x2 = XS[2];
  if (sw > 0) {
    ctx.globalAlpha = A * seen; ctx.strokeStyle = tones.glass; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(x2, top);
    const pts = 40, path = [];
    for (let k = 0; k <= pts * sw; k++) {
      const u = k / pts;
      path.push([x2 + 130 * u, top - 70 * Math.sin(u * Math.PI * 0.9) + 60 * u * u]);
    }
    path.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke();
    ctx.strokeStyle = tones.lite; ctx.lineWidth = 4; ctx.stroke();
  }
  // specks drift down into the open flask only and cloud its broth
  const n = 14;
  for (let k = 0; k < n; k++) {
    const t0 = 1.6 + k * 0.17, u = cl((t - t0) / 1.2);
    if (u <= 0) continue;
    const x = XS[0] + (hz(k, 1) - 0.5) * 60, y = lerp(top - 140, SY - 30 - hz(k, 2) * 50, sm(u));
    ctx.globalAlpha = A * 0.8; ctx.fillStyle = tones.dark;
    ctx.beginPath(); ctx.arc(x + Math.sin(t * 3 + k) * 4 * (1 - u), y, 3 + 2 * u, 0, Math.PI * 2); ctx.fill();
  }
  const cloud = sm(cl((t - 2.2) / 1.8));
  if (cloud > 0) {
    ctx.globalAlpha = A * 0.4 * cloud; ctx.fillStyle = tones.glass;
    ctx.fillRect(XS[0] - FW / 2 + 6, SY - 6 - (FH - 18) * 0.6, FW - 12, (FH - 18) * 0.6);
  }
  ctx.globalAlpha = A;
} };

export class SwanFlasksOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the kitchen table three flasks of clear broth stand in a row: '
    + 'one open, one capped, one with a long curved neck. The sun crosses the window twice. Specks '
    + 'drift into the open flask and its broth turns cloudy. The other two stay clear. Ajji stands '
    + 'with her arms folded. The question appears: Where does new life come from?';
  static OPEN = opener({
    backdrop: '../../media/L00-01-02/open-bg.jpg',
    question: 'Where does new life come from?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 404, 1.25], [6.5, 672, 409, 1.25], [8, 672, 384, 1]],
    night: [[0, 0], [1.6, 0], [2.2, 0.35], [2.8, 0], [3.4, 0.35], [4.0, 0]],
    layers: [
      ...sun([[1.4, 320, 80], [2.4, 1000, 80], [2.41, 320, 80], [3.6, 1000, 80]], { r: 160, alpha: 0.6 }),
      ...XS.flatMap((x, i) => vessel('f' + i, [x, SY], { w: FW, h: FH, level: 0.6, tone: 'gold' })),
      film,
      ...ring([672, SY - 120], { t0: 5.8, r: 240, tone: 'gold' }),
      ...cast('ajji-arms-folded', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
