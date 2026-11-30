// hand-tuned (P-105-03): pushes up a ramp with slips back; two bars: put in, got back
/**
 * PushUpOpener - lesson 03-09-04 opener (motif: push-uphill). A marble is pushed up a ramp in four
 * shoves, slipping back a little after each. A red bar counts the climbing put in. Let go at the
 * top, it rolls all the way down, and a green bar counts what came back: it ends shorter.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, ring, track } from '../shared/OpenerKit.js';

const S = 610, X = 700, BX0 = 380;
const f = (x) => { const u = Math.max(0, Math.min(1, (x + 210) / 380)); return -6 - 200 * u * u * (3 - 2 * u); };
const BX = [[0, -190], [1.4, -190], [1.9, -110], [2.2, -132], [2.6, -30], [2.9, -56], [3.3, 60], [3.6, 34], [4.1, 190],
  [5.6, 190], [6.4, -190], [6.7, -166], [7.0, -186]];
// height climbed (put in) and height fallen after the release (got back), summed up to time t
function sums(t) {
  let up = 0, back = 0, h = -f(kv(BX, 0));
  for (let s = 0.02; s <= t; s += 0.02) {
    const h2 = -f(kv(BX, s)), d = h2 - h;
    if (d > 0) up += d; else if (s > 5.6) back -= d;
    h = h2;
  }
  return [up, Math.min(back, 200) * 0.78];   // a ball that rolls back loses some to rub and noise
}
const bars = { id: 'bars', kind: 'draw', at: [BX0, S], draw(ctx, { t, tones }) {
  const [up, back] = sums(t), k = 0.75;
  for (const [x, v, tone] of [[0, up, 'flame'], [62, back, 'leaf']]) {
    ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    ctx.fillRect(x - 22, -260, 44, 260); ctx.strokeRect(x - 22, -260, 44, 260);
    ctx.fillStyle = tones[tone]; ctx.fillRect(x - 19, -v * k, 38, v * k);
  }
} };
const push = { id: 'push', kind: 'draw', at: [X, S], draw(ctx, { t, tones }) {
  for (const t0 of [1.4, 2.2, 2.9, 3.6]) {
    const u = (t - t0) / 0.5;
    if (u < 0 || u > 1) continue;
    const x = kv(BX, t) - 46, y = f(x) - 26;
    ctx.globalAlpha = Math.sin(Math.PI * u); ctx.strokeStyle = tones.gold; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 40, y + 8); ctx.lineTo(x, y); ctx.lineTo(x - 14, y - 12); ctx.moveTo(x, y); ctx.lineTo(x - 10, y + 16); ctx.stroke();
  }
} };

export class PushUpOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. In a playground a marble is pushed up a ramp in four shoves, slipping back '
    + 'a little after each one. A red bar grows with every bit of climbing put in. Let go at the top, '
    + 'the marble rolls all the way down, and a green bar grows with what came back. The green bar '
    + 'ends shorter than the red. Kabir stands with his hands on his hips. The question appears: Why '
    + 'does charging cost more than it gives back?';
  static OPEN = opener({
    backdrop: '../../media/L03-09-04/open-bg.jpg',
    question: 'Why does charging cost more than it gives back?',
    duration: 10,
    camera: [[0,672,384,1],[1,640,470,1.35],[6.5,640,470,1.35],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      ...track([X, S], { f, x0: -230, x1: 250, bx: BX, r: 22, tone: 'flame', fill: 'glass' }),
      push,
      bars,
      ...ring([BX0 + 31, S - 150], { t0: 7.0, r: 110, tone: 'gold' }),
      ...cast('kabir-hands-hips', 'right', { t: 4.5, h: 0.42 }),
    ],
  });
}
