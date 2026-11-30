// hand-tuned (P-105-01): the track and the marble are one draw layer (a decaying swing, pure in t)
/**
 * MarbleOpener - lesson 01-02-01 opener (motif: roll-and-settle). The marble rolls down, up, back, a little less each time, until it sits still.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring } from '../shared/OpenerKit.js';
const DIP = [672, 498];
const trackY = (x) => (x < DIP[0]
  ? DIP[1] - 200 * ((DIP[0] - x) / 342) ** 2
  : DIP[1] - 150 * ((x - DIP[0]) / 338) ** 2);
// marble x: held at the top, then a swing whose size halves every pass (0.9 s)
const marbleX = (t) => {
  if (t < 1) return 330;
  const u = t - 1;
  return DIP[0] - 342 * Math.exp(-0.77 * u) * Math.cos(Math.PI * u / 0.9);
};

export class MarbleOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A marble is let go at the top of a cardboard track. It races down, '
    + 'shoots up the far slope, stops short and rolls back. Each swing is lower than the '
    + 'one before, until it sits still in the dip. Kabir kneels and watches. The question '
    + 'appears: Marbles do not get tired. So what gets spent?';
  static OPEN = opener({
    backdrop: '../../media/L01-02-01/open-bg.jpg',
    question: 'Marbles do not get tired. So what gets spent?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 660, 398, 1.15], [5.6, 672, 438, 1.35], [8, 672, 384, 1]],
    night: [[0, 0.1]],
    layers: [
      { id: 'track', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (const [w, tone] of [[22, 'dark'], [14, 'warm']]) {
          ctx.strokeStyle = tones[tone]; ctx.lineWidth = w;
          ctx.beginPath();
          for (let x = 310; x <= 1030; x += 8) { const y = trackY(x) + 18; if (x === 310) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
          ctx.stroke();
        }
        // posts that hold the ends up off the floor
        ctx.strokeStyle = tones.dark; ctx.lineWidth = 8;
        for (const x of [330, 1010]) { ctx.beginPath(); ctx.moveTo(x, trackY(x) + 26); ctx.lineTo(x, 560); ctx.stroke(); }
        const x = marbleX(t), y = trackY(x);
        ctx.fillStyle = tones.water;
        ctx.beginPath(); ctx.arc(x, y - 6, 18, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = tones.lite; ctx.globalAlpha *= 0.7;
        ctx.beginPath(); ctx.arc(x - 6, y - 13, 5, 0, Math.PI * 2); ctx.fill();
      } },
      ...ring([672, 490], { t0: 5.4, r: 80, tone: 'flame' }),
      ...cast('kabir-kneel-look', 'right', { t: 5.6, h: 0.36 }),
    ],
  });
}
