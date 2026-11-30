/**
 * CircuitKit - the kitchen circuit tester of L01-04-01, shared by the three
 * KitchenCircuitScene presets: the six glasses, the LED brightness each one
 * really gives, Kabir's rule ("anything dissolved in water conducts"), and the
 * drawing of the rig - torch battery, two bare wires a finger apart, a
 * real-sized tumbler and the little LED from a broken toy. Not a scene: no
 * class export.
 *
 * The numbers are ours, and they are the slide's own words made into a
 * brightness: distilled nothing, tap the faintest glow, salt bright and
 * brighter with every extra spoon, sugar nothing however much you add, nimbu
 * a glow, mustard oil nothing.
 *
 * The word "ion" belongs to the NEXT lesson (L01-04-02), so nothing inside
 * the liquid is drawn here at all - which is exactly what the Lens card on
 * the observe slide promises the learner.
 */
import {
  alpha, mix, lighten, darken, rr, ellipse, pill,
} from '../shared/StoryKit.js';

// -- The six glasses, in the order the results slide lists them --------------------

export const ORDER = ['distilled', 'tap', 'salt', 'sugar', 'nimbu', 'oil'];

/**
 * Colour is the weakest way to tell six liquids apart, and the weakest thing to
 * look at. So each carries a `char` as well - what you would actually see if
 * you held the glass up to the window - and the glass is drawn from it:
 *
 *   clear   distilled: crystal, still, one crisp surface
 *   hazy    tap:       faintly cloudy, the pipes
 *   brine   salt:      cloudy, crystals down in the bottom
 *   syrup   sugar:     milky and heavy-looking
 *   pulp    nimbu:     cloudy, a few flecks of pulp in it
 *   oily    oil:       a film on the top, and it does not wet the wire
 *
 * `wets` is what the film is for: oil is the one liquid here that a bare wire
 * comes out of dry. None of this is charge - the Lens card's promise that
 * nothing inside the water is shown is about ions, and L01-04-02 is where
 * those arrive.
 */
export const LIQ = {
  distilled: { name: 'distilled water', tag: 'distilled', result: 'nothing', key: 's7', level: 0.6, char: 'clear', wets: true },
  tap: { name: 'tap water', tag: 'tap', result: 'faintest glow', key: 's1', level: 0.64, char: 'hazy', wets: true },
  salt: { name: 'salt water', tag: 'salt', result: 'bright', key: 's3', level: 0.66, char: 'brine', wets: true, solid: 'salt' },
  sugar: { name: 'sugar water', tag: 'sugar', result: 'nothing', key: 's4', level: 0.66, char: 'syrup', wets: true, solid: 'sugar' },
  nimbu: { name: 'nimbu pani', tag: 'nimbu', result: 'a glow', key: 's2', level: 0.66, char: 'pulp', wets: true },
  oil: { name: 'mustard oil', tag: 'oil', result: 'nothing', key: 's8', level: 0.56, char: 'oily', wets: false },
};

export const SPOON_MAX = 3;

/** How brightly the LED really burns, 0..1. Spoons only matter for the two solids. */
export function truthLit(id, spoons = 0) {
  if (id === 'tap') return 0.18;
  if (id === 'nimbu') return 0.38;
  if (id === 'salt') return Math.min(1, 0.54 + 0.153 * spoons);
  return 0;
}

/** How many pips the whole scale has. Every bar in the course uses this. */
export const SEGS = 6;

/** Segments lit on a bar of `segs` steps. */
export function segsFor(lit, segs = 5) {
  if (lit <= 0.02) return 0;
  return Math.max(1, Math.min(segs, Math.round(lit * segs)));
}

/**
 * Kabir's rule: anything dissolved in water conducts. Right about five of the
 * six glasses. It is wrong about sugar water, and only sugar water.
 */
export function ruleLit(id) {
  if (id === 'distilled' || id === 'oil') return 0;   // nothing is dissolved in them
  return 0.92;
}

/** Does the rule and the LED agree about this glass? */
export function ruleAgrees(id) {
  return !!ruleLit(id) === truthLit(id) > 0.02;
}

/** The three rules the learner can test on the last beat of the observe slide. */
export const RULES = [
  {
    id: 'wet', short: 'anything wet', lines: ['anything wet', 'conducts'],
    says: () => true,
  },
  {
    id: 'dissolved', short: 'anything dissolved', lines: ['anything dissolved', 'in water conducts'],
    says: (id) => !['distilled', 'oil'].includes(id),
  },
  {
    id: 'charge', short: 'charge that can move', lines: ['a current needs', 'charge that can move'],
    says: (id) => truthLit(id) > 0.02,
  },
];

/** How many of the six glasses a rule gets right. */
export function ruleScore(rule) {
  return ORDER.filter((id) => !!rule.says(id) === truthLit(id) > 0.02).length;
}

/**
 * The colour of the lens. A weak bulb is a dim *amber*, not a muddy olive -
 * how bright it looks is carried by the halo and the core, so the hue itself
 * can stay the same at every reading and the two are not fighting.
 */
export function ledColour(c, lit) {
  const off = mix(c.raised, c.glass, 0.5);
  if (lit <= 0.02) return off;
  return mix(off, c.warning, Math.min(1, 0.62 + lit * 0.5));
}

// -- The LED from the broken toy ---------------------------------------------------

/**
 * The little LED, seen face on: a domed lens in a bezel, the cup inside it that
 * you can just see through the plastic, two splayed legs, one specular.
 *
 * Brightness is not one dial either. A weak glow is a small soft halo and a
 * dull amber core; a middle one widens the halo; a bright one throws rays and a
 * lens streak and burns a near-white core. A dead LED is dark blue-grey, so it
 * still reads as a part rather than as a hole in the picture.
 *
 * o: { ghost: true for what a RULE predicts (dashed, no halo), legs: draw the
 * two legs, spill: throw light down onto whatever is below }.
 */
export function drawLed(ctx, c, x, y, r, lit, o = {}) {
  const ghost = !!o.ghost;
  const on = !ghost && lit > 0.02;
  const k = on ? Math.max(0, Math.min(1, lit)) : 0;

  if (on) {
    // The halo. Small and soft when weak, wide when bright.
    const rad = r * (2.1 + 3.4 * k);
    const g = ctx.createRadialGradient(x, y, r * 0.7, x, y, rad);
    g.addColorStop(0, alpha(c.warning, 0.34 * k));
    g.addColorStop(0.45, alpha(c.warning, 0.12 * k));
    g.addColorStop(1, alpha(c.warning, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
    // Rays, but only once it is properly alight - a weak bulb does not flare.
    if (k > 0.5) {
      const n = 6, len = r * (1.2 + 1.6 * k);
      ctx.strokeStyle = alpha(c.warning, 0.45 * k);
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.PI / n;
        const r0 = r * 1.2, r1 = r0 + len * (i % 2 ? 0.5 : 1);
        ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
        ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
      }
      ctx.stroke();
    }
  }

  // The two legs, splayed out from the lens the way a 5 mm LED's are.
  if (o.legs !== false) {
    ctx.strokeStyle = darken(c.labelMuted, 0.3);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - r * 0.26, y + r * 0.66);
    ctx.lineTo(x - r * 0.46, y + r * 1.5);
    ctx.moveTo(x + r * 0.26, y + r * 0.66);
    ctx.lineTo(x + r * 0.46, y + r * 1.5);
    ctx.stroke();
  }

  const col = ghost ? mix(c.raised, c.warning, 0.28) : ledColour(c, lit);
  // The bezel: a dark ring round the dome, so the part has an edge when dark.
  ctx.beginPath();
  ctx.arc(x, y, r + 1.5, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.55);
  ctx.fill();
  // The dome, on a soft cushion.
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  // The anode post inside, which is what you can actually see through the lens.
  // (A filled cup here reads as a mouth, and the highlight as an eye.)
  if (r > 8) {
    ctx.beginPath();
    ctx.moveTo(x, y + r * 0.24);
    ctx.lineTo(x, y + r * 0.72);
    ctx.strokeStyle = alpha(darken(col, 0.45), 0.7);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // The hot core, for a bulb that is really burning.
  if (on && k > 0.3) {
    ctx.beginPath();
    ctx.arc(x, y, r * (0.2 + 0.34 * k), 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(c.warning, 0.75), 0.4 + 0.5 * k);
    ctx.fill();
  }
  // The lens streak: a thin bright line across the dome, bright only.
  if (on && k > 0.45) {
    ctx.beginPath();
    ctx.moveTo(x - r * 0.72, y);
    ctx.lineTo(x + r * 0.72, y);
    ctx.strokeStyle = alpha(lighten(c.warning, 0.7), 0.4 * k);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // The highlight is a crescent along the top-left of the dome - light caught on
  // the curve of the lens, not a blob sitting on it.
  ctx.beginPath();
  ctx.arc(x, y, r * 0.74, Math.PI * 1.08, Math.PI * 1.62);
  ctx.strokeStyle = alpha(lighten(col, 0.7), on ? 0.5 : 0.7);
  ctx.lineWidth = Math.max(2, r * 0.16);
  ctx.lineCap = 'round';
  ctx.stroke();

  if (ghost) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

/** The pool of light an alight LED throws on whatever is under it. */
export function drawLedSpill(ctx, c, x, y, w, h, lit) {
  if (lit <= 0.02) return;
  const g = ctx.createRadialGradient(x, y, w * 0.1, x, y, w);
  g.addColorStop(0, alpha(c.warning, 0.2 * lit));
  g.addColorStop(1, alpha(c.warning, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  ctx.fill();
}

// -- The glass ---------------------------------------------------------------------

/** Where the real LED burns, painted on the wall behind the glass. */
export function glassGlow(ctx, c, x, y, w, h, lit) {
  if (lit <= 0.02) return;
  const g = ctx.createRadialGradient(x, y - h * 0.55, w * 0.3, x, y - h * 0.55, w * 1.9);
  g.addColorStop(0, alpha(c.warning, 0.2 * lit));
  g.addColorStop(1, alpha(c.warning, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y - h * 0.55, w * 1.9, 0, Math.PI * 2);
  ctx.fill();
}

/** The outline of the liquid inside a glass of width w filled to `level`. */
function liquidPath(ctx, x, y, w, h, level) {
  const iw = w / 2, ibw = (w * 0.88) / 2;
  const ly = y - h * (1 - level);
  ctx.beginPath();
  ctx.moveTo(x - iw + 2, ly);
  ctx.lineTo(x + iw - 2, ly);
  ctx.lineTo(x + ibw, y - 7);
  ctx.quadraticCurveTo(x + ibw, y, x + ibw - 8, y);
  ctx.lineTo(x - ibw + 8, y);
  ctx.quadraticCurveTo(x - ibw, y, x - ibw, y - 7);
  ctx.closePath();
  return ly;
}

/**
 * The liquid, drawn from its character as well as its colour. Everything here
 * is macroscopic - a film, a cloud, a settled crystal, a fleck of pulp - so
 * nothing here is charge, and the Lens card's "nothing shown inside the water"
 * still holds. `t` is only used for a slow drift on the oil film.
 */
function drawLiquid(ctx, c, x, y, w, h, o) {
  const level = o.level ?? 0.66, char = o.char ?? 'hazy', col = o.col ?? c.water;
  const iw = w / 2, ibw = (w * 0.88) / 2;
  const ly = liquidPath(ctx, x, y, w, h, level);
  const body = mix(col, c.bgDeep, char === 'syrup' ? 0.05 : 0.12);
  ctx.fillStyle = body;
  ctx.fill();

  const depth = y - ly;                      // how much liquid there is
  const detail = h > 44;                     // the little record glasses keep the strong cues

  if (char === 'clear') {
    // Crystal: nothing in it at all, and the surface catches the light along
    // its whole front edge because there is nothing to scatter it.
    ellipse(ctx, x, ly, iw - 3, (iw - 3) * 0.24);
    ctx.fillStyle = mix(col, c.glass, 0.45);
    ctx.fill();
    if (detail) {
      ctx.beginPath();
      ctx.ellipse(x, ly, iw - 3, (iw - 3) * 0.24, 0, 0.15, Math.PI - 0.15);
      ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.8);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    return ly;
  }

  if (char === 'oily') {
    // Oil: a film rides on top of everything, and it is a different body.
    ellipse(ctx, x, ly, iw - 3, (iw - 3) * 0.24);
    ctx.fillStyle = mix(col, c.glass, 0.2);
    ctx.fill();
    if (detail) {
      // The film, as two thin bands drifting slowly against each other.
      for (let i = 0; i < 2; i++) {
        const w2 = iw * (0.5 + 0.16 * Math.sin((o.t ?? 0) * 0.7 + i * 2.1));
        ctx.beginPath();
        ctx.ellipse(x, ly - 1 + i * 3, Math.abs(w2), 2.5, 0, 0, Math.PI * 2);
        ctx.strokeStyle = alpha(lighten(col, 0.5), 0.55 - i * 0.18);
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    // A bright line where the oil meets the glass wall.
    ctx.beginPath();
    ctx.moveTo(x - iw + 3, ly + 2);
    ctx.lineTo(x + iw - 3, ly + 2);
    ctx.strokeStyle = alpha(lighten(col, 0.6), 0.5);
    ctx.lineWidth = 2;
    ctx.stroke();
    return ly;
  }

  // Everything else is a cloudy liquid with a lighter top.
  const cloud = char === 'syrup' ? 0.46 : char === 'brine' ? 0.34 : char === 'pulp' ? 0.3 : 0.2;
  ellipse(ctx, x, ly, iw - 3, (iw - 3) * 0.24);
  ctx.fillStyle = mix(col, c.glass, 0.32);
  ctx.fill();
  // The cloud: a pale body hanging just under the surface.
  ctx.save();
  liquidPath(ctx, x, y, w, h, level);
  ctx.clip();
  ctx.beginPath();
  ctx.ellipse(x, ly + depth * 0.17, iw * 0.9, depth * 0.26, 0, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.glass, cloud * 0.3);
  ctx.fill();
  ctx.restore();

  if (char === 'pulp' && detail) {
    // A few pale flecks of pulp, hanging where they hang.
    [[-0.42, 0.3, 3.4], [0.3, 0.44, 2.8], [0.06, 0.2, 2.4], [-0.14, 0.55, 3]].forEach(([fx, fy, s], i) => {
      ctx.beginPath();
      ctx.ellipse(x + iw * fx, ly + depth * fy, s, s * 0.7, i * 0.7, 0, Math.PI * 2);
      ctx.fillStyle = alpha(lighten(col, 0.55), 0.7);
      ctx.fill();
    });
  }
  if (o.solid && o.spoons) drawSolid(ctx, c, x, y, w * 0.88, o.solid, o.spoons, o.t ?? 0);
  return ly;
}

/**
 * A kitchen tumbler standing on (x, y): straight sides, a heavy base, one
 * highlight arc. o: { w, h, col, level, lit, solid, spoons, char, t }.
 */
export function drawGlass(ctx, c, x, y, o = {}) {
  const w = o.w ?? 116, h = o.h ?? 186;
  const bw = w * 0.88, iw = w / 2, ibw = bw / 2;
  const top = y - h, level = o.level ?? 0.66;
  const col = o.col ?? c.water;
  if (o.lit) glassGlow(ctx, c, x, y, w, h, o.lit);
  const ly = drawLiquid(ctx, c, x, y, w, h, o);
  // The glass: a faint tint, a heavy base, one highlight.
  ctx.beginPath();
  ctx.moveTo(x - iw, top + 12);
  ctx.quadraticCurveTo(x - iw, top, x - iw + 12, top);
  ctx.lineTo(x + iw - 12, top);
  ctx.quadraticCurveTo(x + iw, top, x + iw, top + 12);
  ctx.lineTo(x + ibw, y - 7);
  ctx.quadraticCurveTo(x + ibw, y, x + ibw - 9, y);
  ctx.lineTo(x - ibw + 9, y);
  ctx.quadraticCurveTo(x - ibw, y, x - ibw, y - 7);
  ctx.closePath();
  ctx.fillStyle = alpha(c.glass, o.char === 'oily' ? 0.05 : 0.1);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - iw, top + 12);
  ctx.quadraticCurveTo(x - iw, top, x - iw + 12, top);
  ctx.lineTo(x + iw - 12, top);
  ctx.quadraticCurveTo(x + iw, top, x + iw, top + 12);
  ctx.lineTo(x + ibw, y - 7);
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - iw + 10, y - 9);
  ctx.lineTo(x - iw + 10, top + 26);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.7), 0.75);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  // The base of the glass, sitting on the bench.
  ctx.beginPath();
  ctx.ellipse(x, y - 2, ibw, 7, 0, 0, Math.PI);
  ctx.fillStyle = alpha(lighten(c.glass, 0.45), 0.5);
  ctx.fill();
  return ly;
}

/** The spooned-in solid, settled on the bottom as a few little cubes. */
export function drawSolid(ctx, c, x, y, bw, kind, n, t) {
  const col = kind === 'salt' ? lighten(c.label, 0.55) : mix(lighten(c.label, 0.5), c.warning, 0.25);
  const rnd = (i) => 0.5 + 0.5 * Math.sin(i * 2.7 + n);
  for (let i = 0; i < n * 2; i++) {
    const cx = x - bw * 0.3 + ((i * 13.7) % (bw * 0.6));
    const s = 5 + 1.6 * rnd(i);
    const cy = y - 12 - ((i * 7) % 14);
    rr(ctx, cx - s / 2, cy - s / 2 + 2, s, s, 2);
    ctx.fillStyle = darken(col, 0.45);
    ctx.fill();
    rr(ctx, cx - s / 2, cy - s / 2, s, s, 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
}

/**
 * Where a wire crosses the surface. Water climbs a little way up the wire and
 * holds there; oil does not, so its wire comes out dry with a bead hanging off
 * the tip. This is the clearest thing on screen that says the oil is a
 * different liquid, and it needs no words.
 */
export function drawMeniscus(ctx, c, x, surfaceY, w, wet) {
  if (wet) {
    ctx.beginPath();
    ctx.ellipse(x, surfaceY, w * 0.09, w * 0.045, 0, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.glass, 0.65);
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.ellipse(x, surfaceY + w * 0.06, w * 0.05, w * 0.062, 0, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.glass, 0.7);
    ctx.fill();
  }
}

/** The rings the surface makes where a wire goes in, while it is going in. */
export function drawRipples(ctx, c, xs, surfaceY, w, k, wet) {
  if (k <= 0.01 || k >= 0.99 || !wet) return;
  for (const x of xs) {
    for (let i = 0; i < 2; i++) {
      const u = k * 2 - i * 0.5;
      if (u <= 0 || u >= 1) continue;
      ctx.beginPath();
      ctx.ellipse(x, surfaceY, w * (0.08 + u * 0.22), w * (0.03 + u * 0.08), 0, 0, Math.PI * 2);
      ctx.strokeStyle = alpha(c.glass, 0.5 * (1 - u));
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

/**
 * One dip inside one beat of a run: the wires go down, the light arrives once
 * the tips are under, the wires come out, next glass. u is 0..1 across the
 * beat, so every preset that walks the six can run the same little cycle.
 */
export function dipCycle(u, lit) {
  const k = Math.max(0, Math.min(1, u));
  const depth = k < 0.42 ? smooth(k / 0.42) : k < 0.72 ? 1 : Math.max(0, 1 - smooth((k - 0.72) / 0.28));
  const on = smooth((k - 0.3) / 0.28) * (k > 0.72 ? 1 - smooth((k - 0.72) / 0.28) : 1);
  return { depth, lit: lit * on };
}

// -- The rig: battery, two wires a finger apart, one glass, one LED -----------------

export const RIG = {
  gw: 116, gh: 186, rodDX: 30, railUp: 46, ledDX: 152, battW: 104, battH: 52, battDX: 140, retY: 12,
  // Where a wire's tip sits, as a fraction of the glass height above its base:
  // hovering just clear of the mouth, and well down in the liquid.
  rodUpFrac: 1.05, rodDownFrac: 0.23,
};

/**
 * Every point of the rig, for a glass standing at (x, y) with the wires `dip`
 * of the way down (0 = up and clear, 1 = in the liquid).
 */
export function rigGeom(x, y, s = 1, dip = 1) {
  const g = (v) => v * s;
  const gh = g(RIG.gh);
  const rodFrac = RIG.rodUpFrac + (RIG.rodDownFrac - RIG.rodUpFrac) * Math.max(0, Math.min(1, dip));
  return {
    x, y, s, dip,
    rim: y - gh, rail: y - gh - g(RIG.railUp), rodBot: y - gh * rodFrac,
    rodLX: x - g(RIG.rodDX), rodRX: x + g(RIG.rodDX),
    ledX: x + g(RIG.ledDX), ledY: y - gh - g(RIG.railUp),
    battX: x - g(RIG.battDX), battTop: y - g(RIG.battH),
    riser: x + g(RIG.ledDX + 62),
    gw: g(RIG.gw), gh,
  };
}

/** A wire run with its corners rounded, so it reads as a wire and not a box. */
function roundedPath(ctx, pts, r) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], a = pts[i - 1], b = pts[i + 1];
    const l1 = Math.max(1, Math.hypot(a[0] - p[0], a[1] - p[1]));
    const l2 = Math.max(1, Math.hypot(b[0] - p[0], b[1] - p[1]));
    const k = Math.min(r, l1 / 2, l2 / 2);
    ctx.lineTo(p[0] + ((a[0] - p[0]) / l1) * k, p[1] + ((a[1] - p[1]) / l1) * k);
    ctx.quadraticCurveTo(p[0], p[1], p[0] + ((b[0] - p[0]) / l2) * k, p[1] + ((b[1] - p[1]) / l2) * k);
  }
  ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
}

/** Bare wire: a dark rim, a warm metal body, one highlight. */
function wire(ctx, c, pts, width = 5) {
  const col = mix(c.labelMuted, c.warning, 0.35);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  roundedPath(ctx, pts, 14);
  ctx.strokeStyle = darken(col, 0.5);
  ctx.lineWidth = width + 2;
  ctx.stroke();
  roundedPath(ctx, pts, 14);
  ctx.strokeStyle = col;
  ctx.lineWidth = width;
  ctx.stroke();
  roundedPath(ctx, pts, 14);
  ctx.strokeStyle = alpha(lighten(col, 0.6), 0.55);
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** Kabir's torch battery, lying on its side. */
function drawBattery(ctx, c, g) {
  const x = g.battX, w = RIG.battW * g.s, h = RIG.battH * g.s, y = g.y - h;
  rr(ctx, x + 4, y + 4, w, h, 9);
  ctx.fillStyle = darken(c.s8, 0.5);
  ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = c.s8;
  ctx.fill();
  rr(ctx, x + 8, y + 6, w - 16, h - 20, 5);
  ctx.fillStyle = mix(c.s8, c.bgSurface, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + w - 2, y + h * 0.34);
  ctx.lineTo(x + w + 10, y + h * 0.42);
  ctx.lineTo(x + w + 10, y + h * 0.66);
  ctx.lineTo(x + w - 2, y + h * 0.74);
  ctx.closePath();
  ctx.fillStyle = darken(c.warning, 0.1);
  ctx.fill();
  pill(ctx, c, 'torch', x + w / 2, y + h / 2 + 1, { bg: lighten(c.s8, 0.2), size: 14 });
}

/**
 * The whole tester. The two bare wires really do go down into the glass:
 * `dip` 0 holds them just clear of the mouth, 1 puts them in the liquid, and
 * the surface rings and the meniscus follow them in and out.
 *
 * o: { x, y, s, dip, lit, col, level, char, solid, spoons, t }
 * Returns the two wire runs, so the flow dots can follow the real wires.
 */
export function drawRig(ctx, c, o = {}) {
  const g = rigGeom(o.x ?? 196, o.y ?? 486, o.s ?? 1, o.dip ?? 1);
  const lit = o.lit ?? 0;
  const level = o.level ?? 0.66;
  const char = o.char ?? 'hazy';
  const wet = o.wets ?? true;
  const col = o.col ?? c.water;
  const surfaceY = g.y - g.gh * (1 - level);
  const termL = [g.battX + 16, g.battTop + 18];
  const termR = [g.battX + RIG.battW * g.s - 14, g.battTop + 18];
  // The return wire lies along the bench, and passes behind the glass.
  wire(ctx, c, [[g.riser, g.y - RIG.retY], [termR[0], g.y - RIG.retY], termR]);
  drawBattery(ctx, c, g);
  if (lit > 0.02) drawLedSpill(ctx, c, g.ledX, g.y - 2, g.gw * 1.5, 26, lit);
  // The two wires coming down the rail, behind the glass.
  wire(ctx, c, [termL, [termL[0], g.rail], [g.rodLX, g.rail], [g.rodLX, g.rodBot]]);
  drawGlass(ctx, c, g.x, g.y, {
    w: g.gw, h: g.gh, col, level, char,
    solid: o.solid, spoons: o.spoons, t: o.t,
  });
  wire(ctx, c, [[g.rodRX, g.rodBot], [g.rodRX, g.rail], [g.ledX - 28, g.rail]]);
  // The two bare ends, in front of the glass now, a finger apart. Above the
  // surface the wire is dry metal; below it, seen through the liquid.
  const front = g.rodBot > g.rim + 2;
  if (front) {
    wire(ctx, c, [[g.rodLX, g.rim + 10], [g.rodLX, g.rodBot]]);
    wire(ctx, c, [[g.rodRX, g.rim + 10], [g.rodRX, g.rodBot]]);
    if (g.rodBot > surfaceY) {
      // the part that is under the liquid
      ctx.beginPath();
      ctx.moveTo(g.rodLX, surfaceY);
      ctx.lineTo(g.rodLX, g.rodBot);
      ctx.moveTo(g.rodRX, surfaceY);
      ctx.lineTo(g.rodRX, g.rodBot);
      ctx.strokeStyle = alpha(mix(col, c.bgDeep, 0.3), 0.5);
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    drawMeniscus(ctx, c, g.rodLX, surfaceY, g.gw, wet);
    drawMeniscus(ctx, c, g.rodRX, surfaceY, g.gw, wet);
  }
  // The rings the surface makes while the wires are on their way in.
  if (g.dip > 0.02 && g.dip < 0.99) {
    drawRipples(ctx, c, [g.rodLX, g.rodRX], surfaceY, g.gw, g.dip, wet);
  }
  wire(ctx, c, [[g.ledX + 28, g.rail], [g.riser, g.rail], [g.riser, g.y - RIG.retY]]);
  drawLed(ctx, c, g.ledX, g.ledY, 24 * g.s, lit, { legs: true });
  return {
    a: [termL, [termL[0], g.rail], [g.rodLX, g.rail], [g.rodLX, g.rodBot]],
    b: [[g.rodRX, g.rodBot], [g.rodRX, g.rail], [g.ledX, g.rail], [g.ledX + 28, g.rail],
      [g.riser, g.rail], [g.riser, g.y - RIG.retY], [termR[0], g.y - RIG.retY], termR],
    geom: g,
  };
}

// -- Charge on the move (the current), as dots on the wires -------------------------

function pointOn(pts, u) {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  let want = u * total;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (want <= d) {
      const k = want / d;
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k];
    }
    want -= d;
  }
  return pts[pts.length - 1];
}

/** Dots of charge going round the loop: down one wire, along the LED, back. */
export function drawFlow(ctx, c, a, b, t, lit, o = {}) {
  if (lit <= 0.02) return;
  const n = o.n ?? 7, sp = o.speed ?? 0.42;
  const col = o.col ?? c.warning;
  const ph = (t * sp) % 1;
  const dot = (p) => {
    ctx.beginPath();
    ctx.arc(p[0], p[1], 5.5, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgDeep, col, 0.85);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p[0] - 1, p[1] - 1.4, 2, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.7);
    ctx.fill();
  };
  for (let i = 0; i < n; i++) {
    const u = ph - i / n;
    if (u > 0) dot(pointOn(a, u));
    const v = ph - 0.5 - i / n;
    if (v > 0) dot(pointOn(b, v));
  }
}

// -- Small furniture ----------------------------------------------------------------

/** The brightness bar: `segs` pips, the first `filled` of them lit. */
export function drawBar(ctx, c, x, y, segs, filled, o = {}) {
  const sw = o.sw ?? 15, sh = o.sh ?? 10, gap = o.gap ?? 4;
  const col = o.col ?? c.warning;
  for (let i = 0; i < segs; i++) {
    const sx = x + i * (sw + gap);
    const bg = i < filled ? col : mix(c.raised, c.stroke, 0.5);
    rr(ctx, sx, y - sh / 2 + 2.5, sw, sh, sh / 2);
    ctx.fillStyle = darken(bg, 0.45);
    ctx.fill();
    rr(ctx, sx, y - sh / 2, sw, sh, sh / 2);
    ctx.fillStyle = bg;
    ctx.fill();
  }
  return segs * (sw + gap) - gap;
}

/** A tick or a cross, stamped on a glass. */
export function mark(ctx, c, x, y, ok, r = 13) {
  const col = ok ? c.good : c.bad;
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.45, y + r * 0.05);
    ctx.lineTo(x - r * 0.1, y + r * 0.42);
    ctx.lineTo(x + r * 0.5, y - r * 0.4);
  } else {
    ctx.moveTo(x - r * 0.4, y - r * 0.4);
    ctx.lineTo(x + r * 0.4, y + r * 0.4);
    ctx.moveTo(x + r * 0.4, y - r * 0.4);
    ctx.lineTo(x - r * 0.4, y + r * 0.4);
  }
  ctx.stroke();
}

/**
 * The "recorded" stamp, for the beats where a glass has simply been dipped. It
 * is a plain dot on purpose: a tick and a cross mean the rule agrees and the
 * rule does not, so a glass must not carry a green tick on the testing beat and
 * a red cross on the rule beat with nothing else about it having changed.
 */
export function recorded(ctx, c, x, y, r = 11) {
  const col = c.labelMuted;
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  // a small catch of light, so the dot reads as a solid and not as a hole
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.32, r * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = alpha(lighten(col, 0.55), 0.7);
  ctx.fill();
}

/** Ajji's notebook, open on a ruled page. o.write 0..1 pens the line. */
export function drawNotebook(ctx, c, x, y, w, h, o = {}) {
  rr(ctx, x + 4, y + 4, w, h, 10);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  // the spine
  ctx.beginPath();
  ctx.moveTo(x + 18, y + 4);
  ctx.lineTo(x + 18, y + h - 4);
  ctx.strokeStyle = alpha(c.accent, 0.5);
  ctx.lineWidth = 3;
  ctx.stroke();
  // the rules, as strokes (a fillRect here would look like a chip's plate)
  ctx.beginPath();
  for (let i = 1; i <= 4; i++) {
    const ry = y + 26 + i * ((h - 46) / 5);
    ctx.moveTo(x + 28, ry);
    ctx.lineTo(x + w - 12, ry);
  }
  ctx.strokeStyle = alpha(c.labelMuted, 0.28);
  ctx.lineWidth = 2;
  ctx.stroke();
  return { lineY: y + 26 + 1 * ((h - 46) / 5) - 7 };
}

// -- The dip: the one animated thing every preset needs ---------------------------

const LIFT_S = 0.3, DOWN_S = 1.1;

export function smooth(u) {
  const k = Math.max(0, Math.min(1, u));
  return k * k * (3 - 2 * k);
}

/**
 * The wires go down into the glass and the LED comes up to its reading, then
 * everything rests. Going in is what you watch; the light only arrives once
 * the tips are under the surface, so the order on screen is the order in life.
 * Re-dipping lifts the wires out first, and the light goes out with them.
 */
export class Dip {
  constructor() { this.reset(); }

  reset() {
    this.t = -1;        // seconds into the current phase; -1 when nothing is moving
    this.phase = 'down';
    this.id = null;
    this.spoons = 0;
    this.lit = 0;
    this.target = 0;
    this.depth = 0;     // 0 wires up and clear, 1 wires in the liquid
  }

  get moving() { return this.t >= 0; }

  /** Start a dip. Returns false if one is already running. */
  begin(id, spoons, lit) {
    if (this.moving) return false;
    this.id = id;
    this.spoons = spoons;
    this.target = lit;
    this.lit = 0;
    this.phase = this.depth > 0.03 ? 'lift' : 'down';
    this.t = 0;
    return true;
  }

  /** Returns true on the frame the dip ends. */
  step(d) {
    if (!this.moving) return false;
    this.t += d;
    if (this.phase === 'lift') {
      this.depth = Math.max(0, this.depth - d / LIFT_S);
      this.lit = this.target * (1 - smooth(this.t / LIFT_S));
      if (this.t >= LIFT_S) {
        this.phase = 'down';
        this.t = 0;
        this.depth = 0;
        this.lit = 0;
      }
      return false;
    }
    const u = this.t / DOWN_S;
    this.depth = smooth(u);
    // the light only once the tips are under the surface
    this.lit = this.target * smooth((u - 0.42) / 0.45);
    if (u >= 1) {
      this.depth = 1;
      this.lit = this.target;
      this.t = -1;
      return true;
    }
    return false;
  }
}

export { drawDial } from '../L01-01-03/TakeApartKit.js';
