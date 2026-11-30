// hand-tuned (P-105-05 part 2): two flasks, the stopper, the bubbles and the sugar gauges are drawn here
/**
 * PasteurOpener - lesson 05-08-04 opener (motif: two-flasks). Two flasks of grape juice and yeast
 * stand in the hall at night. The left one is open to the air and bubbles gently. The right one is
 * stoppered, its gas escaping through a bent tube into a glass of water; it froths hard. A gold
 * gauge beside each shows the sugar left: the sealed flask's gauge falls much faster.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, bubbles, foam, kv } from '../shared/OpenerKit.js';

const SY = 520, LX = 440, RX = 710, FW = 150, FH = 190;
const sugar = { open: [[1.0, 0.9], [8.0, 0.68]], sealed: [[2.4, 0.9], [8.0, 0.18]] };

function flask(ctx, tones, x, level) {
  const nw = 34, neck = 70, body = FH - neck;
  const path = () => {
    ctx.beginPath(); ctx.moveTo(x - nw / 2, SY - FH); ctx.lineTo(x - nw / 2, SY - body);
    ctx.lineTo(x - FW / 2, SY - 8); ctx.quadraticCurveTo(x - FW / 2, SY, x - FW / 2 + 10, SY);
    ctx.lineTo(x + FW / 2 - 10, SY); ctx.quadraticCurveTo(x + FW / 2, SY, x + FW / 2, SY - 8);
    ctx.lineTo(x + nw / 2, SY - body); ctx.lineTo(x + nw / 2, SY - FH);
  };
  ctx.save(); path(); ctx.closePath(); ctx.clip();
  ctx.fillStyle = tones.warm; ctx.fillRect(x - FW / 2, SY - body * level, FW, body * level);
  ctx.restore();
  path(); ctx.strokeStyle = tones.glass; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.stroke();
}

function gauge(ctx, tones, x, f) {
  const h = 150, y0 = SY;
  ctx.fillStyle = tones.dark; ctx.globalAlpha *= 0.35; ctx.fillRect(x - 9, y0 - h, 18, h); ctx.globalAlpha /= 0.35;
  ctx.fillStyle = tones.gold; ctx.fillRect(x - 7, y0 - h * f, 14, h * f);
  ctx.strokeStyle = tones.glass; ctx.lineWidth = 3; ctx.strokeRect(x - 10, y0 - h - 2, 20, h + 2);
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  flask(ctx, tones, LX, 0.55);
  flask(ctx, tones, RX, 0.55);
  // the stopper and the bent tube from the sealed flask into a small glass of water
  ctx.fillStyle = tones.seed; ctx.fillRect(RX - 22, SY - FH - 16, 44, 26);
  ctx.strokeStyle = tones.glass; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(RX, SY - FH - 16); ctx.lineTo(RX, SY - FH - 50); ctx.quadraticCurveTo(RX, SY - FH - 80, RX + 40, SY - FH - 80);
  ctx.lineTo(RX + 90, SY - FH - 80); ctx.quadraticCurveTo(RX + 120, SY - FH - 80, RX + 120, SY - FH - 40); ctx.lineTo(RX + 120, SY - 30); ctx.stroke();
  ctx.fillStyle = tones.water; ctx.globalAlpha = A * 0.6; ctx.fillRect(RX + 92, SY - 70, 56, 66); ctx.globalAlpha = A;
  ctx.strokeStyle = tones.glass; ctx.lineWidth = 4; ctx.strokeRect(RX + 90, SY - 90, 60, 90);
  // gas from the tube: bubbles out of its end in the little glass, fast once the froth starts
  for (let i = 0; i < 8; i++) {
    const u = ((t - 2.6) * 2.4 + i / 8) % 1;
    if (t < 2.6 + i / 8 / 2.4) continue;
    ctx.globalAlpha = A * (1 - u); ctx.strokeStyle = tones.lite; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(RX + 120 + Math.sin(i * 2) * 6, SY - 30 - u * 40, 4, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = A;
  // the sugar gauges
  gauge(ctx, tones, LX - FW / 2 - 40, kv(sugar.open, t));
  gauge(ctx, tones, RX - FW / 2 - 40, kv(sugar.sealed, t));
} };

export class PasteurOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Two flasks of grape juice and yeast stand in the hall at night. '
    + 'The left one is open to the air and bubbles gently. The right one is stoppered, its gas '
    + 'escaping through a bent tube into a glass of water, and it froths hard. A gold gauge beside '
    + 'each flask shows the sugar left: the sealed flask\'s gauge falls much faster. Kabir rests his '
    + 'chin in his hands. The question appears: What does yeast do when you take away air?';
  static OPEN = opener({
    backdrop: '../../media/L04-08-03/open-bg.jpg',
    question: 'What does yeast do when you take away air?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 670, 384, 1.2], [6.5, 670, 388, 1.2], [8, 672, 384, 1]],
    night: [[0, 0.25]],
    layers: [
      film,
      ...bubbles([LX, SY - 8], { t0: 1.0, dur: 6.0, n: 6, r: 7, rise: 60, w: 90 }),
      ...bubbles([RX, SY - 8], { t0: 2.4, dur: 5.0, n: 30, r: 8, rise: 60, w: 110 }),
      ...foam([RX, SY - 66], { t0: 2.6, grow: 1.6, w: 76, up: 34, n: 22 }),
      ...ring([RX - FW / 2 - 40, SY - 80], { t0: 6.0, r: 100, tone: 'gold' }),
      ...cast('kabir-chin-in-hands', 'right', { t: 4.8, h: 0.42 }),
    ],
  });
}
