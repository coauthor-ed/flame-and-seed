// hand-tuned (P-105-01): the dupatta, its knot (the shared pair) and the two atoms at its ends drawn here
/**
 * TugOpener - lesson 01-05-03 opener (motif: tug). A dupatta tug-of-war: the knot slides toward the stronger side.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, ring } from '../shared/OpenerKit.js';
const Y = 340, XL = 250, XR = 1094;
const KNOT = [[2, 672], [4.4, 900]];

export class TugOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A dupatta is stretched between two atoms, with a knot in the middle '
    + 'that holds the pair of electrons they share. The pull begins, the dupatta shivers, '
    + 'and the knot slides steadily toward the right-hand atom and stays there. Kabir '
    + 'stands with his arms crossed. The question appears: Which atom pulls the shared '
    + 'electrons harder?';
  static OPEN = opener({
    backdrop: '../../media/L01-05-03/open-bg.jpg',
    question: 'Which atom pulls the shared electrons harder?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 384, 1.15], [4.4, 800, 384, 1.35], [6.5, 800, 384, 1.35], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      { id: 'tug', kind: 'draw', at: [0, Y], draw(ctx, { t, tones }) {
        const k = kv(KNOT, t);
        const amp = t > 1.2 && t < 4.4 ? 4 : 0;
        const yy = (x) => amp * Math.sin(x * 0.04 + t * 22) * Math.sin(Math.PI * (x - XL) / (XR - XL));
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (const [w, tone] of [[26, 'dark'], [20, 'flame']]) {
          ctx.strokeStyle = tones[tone]; ctx.lineWidth = w; ctx.globalAlpha *= tone === 'dark' ? 0.35 : 1;
          ctx.beginPath();
          for (let x = XL; x <= XR; x += 12) { if (x === XL) ctx.moveTo(x, yy(x)); else ctx.lineTo(x, yy(x)); }
          ctx.stroke();
          ctx.globalAlpha /= tone === 'dark' ? 0.35 : 1;
        }
        // the knot, and the shared pair it carries
        ctx.fillStyle = tones.warm;
        ctx.beginPath(); ctx.ellipse(k, yy(k), 30, 24, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = tones.water;
        for (const d of [-9, 9]) { ctx.beginPath(); ctx.arc(k + d, yy(k), 7, 0, Math.PI * 2); ctx.fill(); }
        // the two atoms holding the ends
        for (const [x, tone] of [[XL, 'leaf'], [XR, 'gold']]) {
          ctx.fillStyle = tones[tone]; ctx.beginPath(); ctx.arc(x, 0, 52, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = tones.lite; ctx.globalAlpha *= 0.55;
          ctx.beginPath(); ctx.arc(x - 16, -16, 12, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha /= 0.55;
        }
      } },
      ...ring([900, Y], { t0: 4.4, r: 60, tone: 'gold' }),
      ...cast('kabir-arms-crossed', 'left', { t: 5, h: 0.42 }),
    ],
  });
}
