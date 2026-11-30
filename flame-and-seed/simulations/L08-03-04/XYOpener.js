// hand-tuned (P-105-08): the mother's matched pair, the father's odd pair, halves meeting as two children
/**
 * XYOpener - lesson 08-03-04 opener (motif: two-sets). On the left a matched pair of long sticks (the
 * mother's), on the right an odd pair, one long and one short (the father's). Each pair splits into
 * halves. A long half from the mother meets a half from the father, twice: one child gets long plus
 * long, the other long plus short.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring } from '../shared/OpenerKit.js';

const SY = 670, MX = 460, FX = 884, CX = 672, YT = SY - 300, YB = SY - 140;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

function stick(ctx, tones, x, y, len, tone, glow = 0) {   // a stick centred on (x, y)
  ctx.lineCap = 'round';
  if (glow > 0) { ctx.save(); ctx.globalAlpha *= glow; ctx.strokeStyle = tones.gold; ctx.lineWidth = 34; ctx.beginPath(); ctx.moveTo(x, y - len / 2); ctx.lineTo(x, y + len / 2); ctx.stroke(); ctx.restore(); }
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(x, y - len / 2); ctx.lineTo(x, y + len / 2); ctx.stroke();
  ctx.strokeStyle = tones[tone]; ctx.lineWidth = 15; ctx.stroke();
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = sm(cl((t - 0.2) / 0.5)), split = sm(cl((t - 2.0) / 0.8)), meet = sm(cl((t - 3.6) / 1.0));
  const mid = (SY - 220);
  ctx.globalAlpha = A * seen;
  // the parents' homes: a pale ring round each pair before it splits
  ctx.strokeStyle = tones.lite; ctx.lineWidth = 4; ctx.globalAlpha = A * seen * (1 - split) * 0.8;
  for (const x of [MX, FX]) { ctx.beginPath(); ctx.arc(x, mid, 100, 0, Math.PI * 2); ctx.stroke(); }
  ctx.globalAlpha = A * seen;
  // the children's rings, once the halves meet
  if (meet > 0.5) {
    ctx.globalAlpha = A * (meet - 0.5) * 2; ctx.strokeStyle = tones.lite; ctx.lineWidth = 4;
    for (const y of [YT, YB]) { ctx.beginPath(); ctx.arc(CX, y, 70, 0, Math.PI * 2); ctx.stroke(); }
    ctx.globalAlpha = A * seen;
  }
  // mother: two long sticks; one half goes to each child
  stick(ctx, tones, lerp(lerp(MX - 18, MX, split), CX - 20, meet), lerp(mid, YT, split), 110, 'water');
  stick(ctx, tones, lerp(lerp(MX + 18, MX, split), CX - 20, meet), lerp(mid, YB, split), 110, 'water');
  // father: one long, one short; the short one decides
  stick(ctx, tones, lerp(lerp(FX - 18, FX, split), CX + 20, meet), lerp(mid, YT, split), 110, 'water');
  stick(ctx, tones, lerp(lerp(FX + 18, FX, split), CX + 20, meet), lerp(mid + 28, YB + 28, split), 54, 'warm', cl((t - 4.6) / 0.5));
  ctx.globalAlpha = A;
} };

export class XYOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Over the low table, on the left a matched pair of long blue sticks, '
    + 'the mother\'s; on the right an odd pair, one long blue stick and one short orange stick, the '
    + 'father\'s. Each pair splits into halves. The halves meet in the middle as two children: one gets '
    + 'long plus long, the other gets long plus short, and the short stick glows. Ajji folds her arms. '
    + 'The question appears: What decides a child\'s sex at the start?';
  static OPEN = opener({
    backdrop: '../../media/L03-08-05/open-bg.jpg',
    question: 'What decides a child\'s sex at the start?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 450, 1.2], [6.5, 672, 450, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([CX, SY - 220], { t0: 5.8, r: 220, tone: 'warm' }),
      ...cast('ajji-arms-folded', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
