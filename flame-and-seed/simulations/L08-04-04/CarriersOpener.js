// hand-tuned (P-105-08): ten people as discs, some carrying one or two sickle marks; a fever sweeps; the one-mark discs stay well
/**
 * CarriersOpener - lesson 08-04-04 opener (motif: one-in-five). Over the clinic desk a row of ten round
 * discs, one for each person. Two carry one small orange sickle mark; one carries two. A grey fever
 * sweeps along the row: the unmarked discs go grey, the two-mark disc goes grey too, but the two
 * one-mark discs stay green and glow.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring } from '../shared/OpenerKit.js';

const SY = 524, RY = SY - 110, XS = Array.from({ length: 10 }, (_, i) => 420 + i * 56), MARKS = [0, 0, 1, 0, 0, 0, 1, 0, 2, 0];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

function sickle(ctx, tones, x, y) {
  ctx.fillStyle = tones.flame; ctx.beginPath();
  ctx.arc(x, y, 9, Math.PI * 0.15, Math.PI * 1.15); ctx.arc(x + 3, y - 3, 6, Math.PI * 1.15, Math.PI * 0.15, true); ctx.fill();
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the fever: a grey haze sweeping left to right from 3 s
  const u = (t - 3.0) / 1.2, wx = lerp(380, 1000, u);
  if (u > 0 && u < 1.3) { ctx.globalAlpha = A * 0.4 * (1 - cl((u - 1) / 0.3)); ctx.fillStyle = tones.smoke; ctx.beginPath(); ctx.ellipse(wx, RY, 70, 60, 0, 0, Math.PI * 2); ctx.fill(); }
  XS.forEach((x, i) => {
    const b = sm(cl((t - 0.4 - i * 0.06) / 0.3)), hit = cl((t - 3.0 - (x - 380) / 620 * 1.2) / 0.4);
    if (b <= 0) return;
    const well = MARKS[i] === 1, sick = well ? 0 : hit;
    if (well && hit > 0) { ctx.globalAlpha = A * hit; ctx.strokeStyle = tones.gold; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, RY, 32, 0, Math.PI * 2); ctx.stroke(); }
    ctx.globalAlpha = A * b * (1 - 0.45 * sick);
    ctx.fillStyle = sick > 0.5 ? tones.glass : tones.leaf; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, RY, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const m = cl((t - 1.0 - i * 0.05) / 0.4);
    if (MARKS[i] && m > 0) { ctx.globalAlpha = A * b * m; if (MARKS[i] === 1) sickle(ctx, tones, x, RY); else { sickle(ctx, tones, x - 8, RY); sickle(ctx, tones, x + 8, RY); } }
  });
  ctx.globalAlpha = A;
} };

export class CarriersOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Over the clinic desk a row of ten green discs, one for each person. '
    + 'Two carry one small orange sickle mark; one carries two. A grey fever sweeps along the row: the '
    + 'unmarked discs go grey, the disc with two marks goes grey too, but the two discs with one mark '
    + 'stay green and glow. Kabir looks glum. The question appears: Why does a harmful allele stay in a '
    + 'population?';
  static OPEN = opener({
    backdrop: '../../media/L03-07-05/open-bg.jpg',
    question: 'Why does a harmful allele stay in a population?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 380, 1.25], [6.5, 672, 380, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([672, RY], { t0: 5.8, r: 300, tone: 'flame' }),
      ...cast('kabir-glum', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
