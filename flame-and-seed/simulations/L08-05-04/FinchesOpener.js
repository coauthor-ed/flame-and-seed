// hand-tuned (P-105-08): one island and its finches, the sea splitting it, the beaks drifting apart on each half
/**
 * FinchesOpener - lesson 08-05-04 opener (motif: island-splits). Out at sea a single island with six
 * finches, all alike. The sea rises through its middle and splits it in two. On the left half the
 * beaks grow thick and short; on the right half they grow long and thin. A left finch flies over to
 * the right half, finds no mate among them, and flies home.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring } from '../shared/OpenerKit.js';

const SY = 680, TOP = SY - 116, BASE = SY - 56;
const LEFT = [-230, -160, -90], RIGHT = [90, 160, 230];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

function finch(ctx, tones, x, y, thick, dir = 1, fly = 0) {   // thick: +1 heavy short beak, -1 long thin beak, 0 plain
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * 1.5, 1.5);
  ctx.fillStyle = tones.seed; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(0, -16, 18, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(14, -30, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (fly > 0) { ctx.fillStyle = tones.seed; ctx.beginPath(); ctx.moveTo(-4, -22); ctx.lineTo(-14, -22 - 22 * Math.abs(Math.sin(fly * 14))); ctx.lineTo(8, -24); ctx.fill(); ctx.stroke(); }
  const bw = lerp(5, thick > 0 ? 10 : 2.5, Math.abs(thick)), bl = lerp(10, thick > 0 ? 9 : 20, Math.abs(thick));
  ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.moveTo(21, -30 - bw); ctx.lineTo(21 + bl, -30); ctx.lineTo(21, -30 + bw); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.arc(16, -33, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function half(ctx, tones, cx, s, k) {   // one half of the island; s -1 left, 1 right; k 0..1 how rounded the cut end is
  const w = 165, x0 = s < 0 ? cx - w : cx, x1 = x0 + w;
  const il = s < 0 ? 0 : k, ir = s < 0 ? k : 0;   // rounding at the left / right end
  ctx.fillStyle = tones.warm; ctx.strokeStyle = tones.dark; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x0 - 20 * (s < 0 ? 1 : k), BASE); ctx.quadraticCurveTo(x0, TOP + (1 - il) * 0, x0 + 40 * il, TOP); ctx.lineTo(x1 - 40 * ir, TOP); ctx.quadraticCurveTo(x1, TOP, x1 + 20 * (s < 0 ? k : 1), BASE); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x0 - 20 * (s < 0 ? 1 : k), BASE); if (s < 0 || k > 0.02) { ctx.quadraticCurveTo(x0, TOP, x0 + 40 * il, TOP); } else ctx.moveTo(x0, TOP);
  ctx.lineTo(x1 - 40 * ir, TOP); if (s > 0 || k > 0.02) ctx.quadraticCurveTo(x1, TOP, x1 + 20 * (s < 0 ? k : 1), BASE); ctx.stroke();
  ctx.fillStyle = tones.leaf; ctx.beginPath(); ctx.ellipse((x0 + x1) / 2, TOP + 2, (x1 - x0) * 0.32, 10, 0, Math.PI, 0); ctx.fill();
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = sm(cl((t - 0.2) / 0.5)), split = sm(cl((t - 1.6) / 1.0)), beak = sm(cl((t - 2.6) / 1.0));
  const gap = 70 * split;
  ctx.globalAlpha = A * seen;
  half(ctx, tones, 672 - gap, -1, split); half(ctx, tones, 672 + gap, 1, split);
  // waves in the channel
  if (split > 0.02) {
    ctx.strokeStyle = tones.lite; ctx.lineWidth = 4; ctx.globalAlpha = A * split * 0.8;
    for (let k = 0; k < 3; k++) { const y = TOP + 18 + k * 14, ph = t * 3 + k; ctx.beginPath(); ctx.moveTo(672 - gap + 20, y + Math.sin(ph) * 3); ctx.quadraticCurveTo(672, y - 8 + Math.sin(ph) * 3, 672 + gap - 20, y + Math.sin(ph) * 3); ctx.stroke(); }
    ctx.globalAlpha = A * seen;
  }
  // the left finch that visits the right half: over at 4.0 - 4.7, back at 5.4 - 6.1
  const go = sm(cl((t - 4.0) / 0.7)), back = sm(cl((t - 5.4) / 0.7)), hop = go - back;
  LEFT.forEach((dx, i) => {
    const visit = i === 2 ? hop : 0, x = lerp(672 + dx - gap, 672 + 30 + gap, visit), y = TOP - Math.sin(Math.PI * visit) * 0;
    const air = i === 2 && ((t > 4.0 && t < 4.7) || (t > 5.4 && t < 6.1)) ? 1 : 0;
    finch(ctx, tones, x, y - air * 70 * Math.sin(Math.PI * (t > 5 ? back : go)), beak, visit > 0.5 && t < 5.4 ? -1 : 1, air ? t : 0);
  });
  RIGHT.forEach((dx) => finch(ctx, tones, 672 + dx + gap, TOP, -beak, -1));
  ctx.globalAlpha = A;
} };

export class FinchesOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Out at sea a single island with six finches, all alike. The sea '
    + 'cuts through its middle and splits it in two. On the left half the beaks grow thick and short; on '
    + 'the right half they grow long and thin. A finch from the left flies over to the right half, '
    + 'stands among them, and flies home again. Kabir points. The question appears: What makes two kinds '
    + 'of finch, not just colours?';
  static OPEN = opener({
    backdrop: '../../media/L08-05-04/open-bg.jpg',
    question: 'What makes two kinds of finch, not just colours?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 470, 1.35], [6.5, 672, 470, 1.35], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([672, TOP - 30], { t0: 6.2, r: 260, tone: 'gold' }),
      ...cast('kabir-point', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
