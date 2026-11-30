// hand-tuned (P-105-03): the kit's LED circuit, with electrons drawn streaming round the loop
/**
 * InverterOpener - lesson 03-09-01 opener (motif: dead-spark). The house lights go out. A battery
 * sits on a shelf under the stairs, wired to a small lamp. Specks stream out of one end of the
 * battery, round the wire and through the lamp, back into the other end, and the lamp glows.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, ledCircuit, ring } from '../shared/OpenerKit.js';

const S = 560, LED = [900, S], BAT = [620, S - 32], BW = 230;
const q = (a, c, b, u) => [(1 - u) * (1 - u) * a[0] + 2 * u * (1 - u) * c[0] + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * u * (1 - u) * c[1] + u * u * b[1]];
const minus = [BAT[0] + BW * 0.485 + 18, BAT[1] + 5], legR = [LED[0] + 0.213 * 96 * 0.579, LED[1]];
const legL = [LED[0] - 0.233 * 96 * 0.579, LED[1]], plus = [BAT[0] - BW * 0.485 - 18, BAT[1] + 5];
const flow = { id: 'flow', kind: 'draw', front: true, at: [0, 0], draw(ctx, { t, tones }) {
  const on = kv([[2.4, 0], [2.8, 1]], t);
  if (on <= 0) return;
  ctx.fillStyle = tones.gold; ctx.globalAlpha *= on;
  for (let i = 0; i < 14; i++) {
    const u = ((t - 2.4) * 0.35 + i / 14) % 1;
    let p;
    if (u < 0.45) p = q(minus, [(minus[0] + legR[0]) / 2, Math.max(minus[1], legR[1]) + 40], legR, u / 0.45);
    else if (u < 0.55) p = [legR[0] + (legL[0] - legR[0]) * (u - 0.45) / 0.1, LED[1] - 40 * Math.sin(Math.PI * (u - 0.45) / 0.1)];
    else p = q(legL, [plus[0] - 10, legL[1] - 10], plus, (u - 0.55) / 0.45);
    ctx.beginPath(); ctx.arc(p[0], p[1], 6, 0, Math.PI * 2); ctx.fill();
  }
} };

export class InverterOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. The house lights go out. A heavy battery sits on a shelf under the stairs, '
    + 'wired to a small lamp. Bright specks stream out of one end of the battery, round the wire and '
    + 'through the lamp, and back into its other end. The lamp glows. Kabir stands watching. The '
    + 'question appears: Where did the electrons go inside the battery?';
  static OPEN = opener({
    backdrop: '../../media/L03-09-01/open-bg.jpg',
    question: 'Where did the electrons go inside the battery?',
    duration: 10,
    camera: [[0,672,384,1],[1,760,448,1.35],[6.5,760,448,1.35],[8,672,384,1]],
    night: [[0,0.15],[1.5,0.6]],
    layers: [
      ...ledCircuit(LED, BAT, { batW: BW, lit: [[3.2, 0], [3.8, 1]] }),
      flow,
      ...ring([BAT[0], BAT[1]], { t0: 4.6, r: 150, tone: 'gold' }),
      ...cast('kabir-stand-watch', 'left', { t: 4.5, h: 0.42 }),
    ],
  });
}
