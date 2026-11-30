// hand-tuned (P-105-08): the three-to-one card, the cell with its pair of sticks, a gold line between, the pair parting
/**
 * LawsLiveOpener - lesson 08-03-03 opener (motif: match-cards). Under the hanging bulb, a card shows
 * Mendel's count: three green dots and one orange. Beside it a cell holds a pair of sticks, one with a
 * green band and one with an orange band. A gold line joins the card to the cell; the pair parts and
 * each half of the cell takes one stick.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball } from '../shared/OpenerKit.js';

const SY = 570, CARD = [480, SY - 180], CELL = [880, SY - 180], R = 100;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

function stick(ctx, tones, x, y, band) {
  ctx.lineCap = 'round'; ctx.strokeStyle = tones.dark; ctx.lineWidth = 20;
  ctx.beginPath(); ctx.moveTo(x, y - 60); ctx.lineTo(x, y + 60); ctx.stroke();
  ctx.strokeStyle = tones.lite; ctx.lineWidth = 13; ctx.stroke();
  ctx.strokeStyle = tones[band]; ctx.lineCap = 'butt'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x, y + 18); ctx.stroke();
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = sm(cl((t - 0.2) / 0.5)), join = sm(cl((t - 2.4) / 0.6)), part = sm(cl((t - 3.2) / 1.0));
  // the card: three green, one orange
  ctx.globalAlpha = A * seen; ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.dark; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(CARD[0] - 90, CARD[1] - 66, 180, 132, 12); ctx.fill(); ctx.stroke();
  ctx.globalAlpha = A;
  ['leaf', 'leaf', 'leaf', 'warm'].forEach((tone, i) => ball(ctx, tones, CARD[0] - 57 + i * 38, CARD[1], 15, tone, seen));
  // the gold line, drawn from the card to the cell
  if (join > 0) {
    ctx.globalAlpha = A * (1 - 0.5 * part); ctx.strokeStyle = tones.gold; ctx.lineWidth = 6; ctx.setLineDash([14, 10]);
    ctx.beginPath(); ctx.moveTo(CARD[0] + 96, CARD[1]); ctx.lineTo(lerp(CARD[0] + 96, CELL[0] - R - 10, join), CARD[1]); ctx.stroke(); ctx.setLineDash([]);
  }
  // the cell, pinching in two as the pair parts
  const d = 70 * part, rr = lerp(R, 72, part);
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.arc(CELL[0] + s * d, CELL[1], rr, 0, Math.PI * 2);
    ctx.fillStyle = tones.leaf; ctx.globalAlpha = A * seen * 0.22; ctx.fill();
    ctx.globalAlpha = A * seen; ctx.strokeStyle = tones.leaf; ctx.lineWidth = 6; ctx.stroke();
  }
  ctx.globalAlpha = A * seen;
  stick(ctx, tones, CELL[0] - 16 - d * 0.95, CELL[1], 'leaf');
  stick(ctx, tones, CELL[0] + 16 + d * 0.95, CELL[1], 'warm');
  ctx.globalAlpha = A;
} };

export class LawsLiveOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Under the hanging bulb a card shows three green dots and one orange '
    + 'dot. Beside it a cell holds a pair of sticks, one with a green band and one with an orange band. '
    + 'A gold line joins the card to the cell. The pair parts and the cell pinches in two, each half '
    + 'taking one stick. Ajji holds up a finger. The question appears: Where in the cell do Mendel\'s '
    + 'laws live?';
  static OPEN = opener({
    backdrop: '../../media/L01-02-04/open-bg.jpg',
    question: 'Where in the cell do Mendel\'s laws live?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 690, 410, 1.2], [6.5, 690, 410, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([CELL[0], CELL[1]], { t0: 5.8, r: 220, tone: 'gold' }),
      ...cast('ajji-hold-up', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
