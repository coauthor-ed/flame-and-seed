/**
 * AjjiHouseArcade - the Flame-and-Seed arcade world: Ajji's house in the monsoon, in place of the
 * kit's polar world, with Kabir and Ajji standing in Quill's spots (kit hooks: arcade-games.md,
 * "A course's own world"). Not a scene: a mixin for a thin wrapper per archetype, and every F&S
 * arcade game extends one of them instead of the kit archetype. Each game's CONFIG is untouched;
 * a game names its Book (static BOOK, 0 = Prologue .. 9 = Epilogue) and the Book picks the place.
 *
 *   FsSort, FsJudge, FsMatch, FsOrder, FsRoute   the wrappers (Catch keeps its own orchard world)
 *
 * The places (5 at most, by Book):
 *   verandah  on a monsoon night      Prologue, I, Epilogue
 *   kitchen   Ajji's kitchen shelf    II-IV
 *   courtyard tulsi and sprouts       V-VI
 *   study     Ajji's lab bench        VII
 *   patch     the pea patch in rain   VIII
 * Each place has a background picture (media/arcade/arc-bg-0N.jpg, the free model's room only,
 * no people, no props drawn there) under a token scrim, and a drawn floor the set stands on. With
 * no picture yet (or a failed load) the place is drawn from tokens. Dark theme: the same picture
 * under a night tint, rain and a diya's glow, all from tokens.
 *
 * Set pieces, drawn here in canvas from theme tokens only:
 *   Sort    clay pots (sky skin) or steel dabbas (belt skin) on the counter; the belt is a bamboo mat
 *   Judge   Ajji's two wooden doors, each over a rangoli step
 *   Match   brass lotas on wooden stands
 *   Order   a clothes line with pegs (train skin) or Ajji's shelf rack (stack skin)
 *   Route   the lane to the gate in rain, banana plants and fence posts, a handcart with a lantern
 *           (outdoors: a Book set indoors runs its Route game in the courtyard)
 *
 * Cast (owner art, media/cast/*.png, 320x320 busts with a straight bottom cut: moved and faded only,
 * never redrawn). The cut is always hidden: each host stands behind a sill of the place's own
 * material (cast.front), is clipped at the sill, rises from behind it instead of walking in from
 * the edge, and never hops higher than the sill hides.
 *   Kabir  menu (arms crossed, a dare) and field: walk-in, grin on a right answer, the mango
 *          triumph on every 5th, "oops" on a wrong try, surprised on a slip, crowned in the boss round.
 *   Ajji   beside the why card as a listener only (think; sniff after a slip: the card says why),
 *          and beside the end card: happy on a win, offer (the next try) on a loss. Never on the field.
 *   Quill  not in these games' canvas.
 */
import { HUD_H, SKY_HZ, isDarkTheme } from 'simulations/base/kit/ArcadeScene.js';
import { W, H, rr, font, mix, alpha, lighten, darken, mulberry32, drawShadow } from 'simulations/base/kit/SimLook.js';
import { lookOf } from 'simulations/base/kit/lookProfile.js';

const media = (p) => new URL(`../../media/${p}`, import.meta.url).href;

/** Book -> place. */
const PLACE_OF_BOOK = ['verandah', 'verandah', 'kitchen', 'kitchen', 'kitchen', 'courtyard', 'courtyard', 'study', 'patch', 'verandah'];
const PLACES = {
  verandah:  { bg: 'arc-bg-01', floor: 'stone',   indoor: false },
  kitchen:   { bg: 'arc-bg-02', floor: 'counter', indoor: true },
  courtyard: { bg: 'arc-bg-03', floor: 'tiles',   indoor: false },
  study:     { bg: 'arc-bg-04', floor: 'table',   indoor: true },
  patch:     { bg: 'arc-bg-05', floor: 'earth',   indoor: false },
};

const KABIR = {
  idle: 'kabir-default', walk: 'kabir-default', happy: 'kabir-grin', cheer: 'kabir-grin-mango',
  wrong: 'kabir-oops', slip: 'kabir-surprised', menu: 'kabir-proud',
};
const AJJI = { idle: 'ajji-default', why: 'ajji-think', whySlip: 'ajji-sniff', won: 'ajji-happy', lost: 'ajji-offer' };
const castMoods = (m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, media(`cast/${v}.png`)]));
const SILL = 0.17;            // the sill hides this much of a bust's height (the cut is at the bottom)
const BUST = 0.86;            // a bust's height per host spot height (the spot is sized for a whole bird)

const RNG = mulberry32(98);
const RAIN = Array.from({ length: 70 }, () => [RNG() * (W + 120) - 60, RNG() * H, 0.6 + RNG() * 0.8, RNG()]);
const SPECKS = Array.from({ length: 90 }, () => [RNG() * W, RNG(), 0.8 + RNG() * 1.6, RNG()]);

// -- materials (all from tokens) -------------------------------------------------------------------
function wood(c) { return mix(c.s8, c.bgDeep, isDarkTheme(c) ? 0.5 : 0.42); }
function clay(c) { return darken(mix(c.s8, c.s6, 0.45), isDarkTheme(c) ? 0.2 : 0.08); }
function brass(c) { return mix(c.gold, c.s8, 0.28); }
function steel(c) { return mix(c.glass, c.stroke, isDarkTheme(c) ? 0.35 : 0.5); }
function leaf(c) { return mix(c.s3, c.bgDeep, isDarkTheme(c) ? 0.35 : 0.2); }

/** A floor material: { top (the lit lip), face, line }. */
function floorMat(c, kind) {
  const dark = isDarkTheme(c);
  const base = {
    stone:   mix(darken(c.s6, 0.35), c.s8, 0.25),
    counter: mix(c.stroke, c.bgSurface, dark ? 0.35 : 0.55),
    tiles:   mix(c.glass, c.stroke, 0.55),
    table:   wood(c),
    earth:   darken(mix(c.s8, c.stroke, 0.5), dark ? 0.45 : 0.12),
  }[kind];
  const face = dark ? darken(base, 0.25) : base;
  return { face, top: lighten(face, dark ? 0.12 : 0.22), line: darken(face, 0.35) };
}

/** The floor the set stands on, from y down: the place's material with its own detail. */
function drawFloorOf(ctx, c, t, y, kind, still) {
  const m = floorMat(c, kind);
  ctx.fillStyle = m.face;
  ctx.fillRect(0, y, W, H - y);
  ctx.fillStyle = m.top;
  ctx.fillRect(0, y, W, 8);
  ctx.fillStyle = alpha(m.line, 0.6);
  ctx.fillRect(0, y + 8, W, 2);
  const g = ctx.createLinearGradient(0, y, 0, H);
  g.addColorStop(0, alpha(c.bgDeep, 0));
  g.addColorStop(1, alpha(darken(c.bgDeep, 0.3), isDarkTheme(c) ? 0.35 : 0.12));
  ctx.fillStyle = g;
  ctx.fillRect(0, y + 10, W, H - y - 10);
  const hgt = H - y - 10;
  if (kind === 'tiles') {
    ctx.strokeStyle = alpha(m.line, 0.45); ctx.lineWidth = 1.5;
    for (let x = 0; x <= W; x += 68) { ctx.beginPath(); ctx.moveTo(x, y + 10); ctx.lineTo(x + (x - W / 2) * 0.18, H); ctx.stroke(); }
    for (let k = 1; k < 4; k++) { const yy = y + 10 + hgt * (k * k) / 12; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke(); }
  } else if (kind === 'table') {
    ctx.strokeStyle = alpha(m.line, 0.35); ctx.lineWidth = 1.2;
    for (let k = 0; k < 6; k++) {
      const yy = y + 18 + k * (hgt / 6);
      ctx.beginPath(); ctx.moveTo(0, yy);
      for (let x = 0; x <= W; x += 40) ctx.lineTo(x, yy + Math.sin(x * 0.02 + k) * 2.5);
      ctx.stroke();
    }
  } else if (kind === 'counter') {
    for (const [x, v, r] of SPECKS) { ctx.fillStyle = alpha(v > 0.5 ? m.top : m.line, 0.5); ctx.fillRect(x, y + 12 + v * (hgt - 4), r, r); }
  } else if (kind === 'stone') {
    ctx.fillStyle = alpha(lighten(m.face, 0.4), 0.12);   // the wet polish: one soft sheen band
    ctx.fillRect(0, y + 14, W, Math.min(18, hgt * 0.2));
  } else if (kind === 'earth') {
    for (let i = 0; i < 5; i++) {   // puddles, rings spreading in each
      const px = 60 + i * 140 + (i % 2) * 30, py = y + 22 + ((i * 37) % Math.max(1, hgt - 30));
      ctx.fillStyle = alpha(mix(c.water, c.bgDeep, 0.4), 0.35);
      ctx.beginPath(); ctx.ellipse(px, py, 34, 6, 0, 0, Math.PI * 2); ctx.fill();
      if (!still) {
        const u = (t * 0.7 + i * 0.31) % 1;
        ctx.strokeStyle = alpha(c.glass, 0.4 * (1 - u)); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(px - 8 + i * 3, py, 4 + u * 18, 1 + u * 3, 0, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }
}

/** The sill a bust stands behind: (x, y) the middle of its bottom, w wide, h tall, the place's material. */
function drawSill(ctx, c, x, y, w, h, kind) {
  const m = floorMat(c, kind);
  const brick = kind === 'earth' || kind === 'tiles';   // the garden's low brick wall, the tulsi planter's edge
  const face = brick ? darken(mix(c.s6, c.s8, 0.4), isDarkTheme(c) ? 0.35 : 0.15) : m.face;
  const top = brick ? lighten(face, 0.2) : m.top;
  drawShadow(ctx, c, x, y + 2, w * 0.55, 5, 0.8);
  ctx.fillStyle = face;
  rr(ctx, x - w / 2, y - h, w, h + 2, 4); ctx.fill();
  ctx.fillStyle = top;
  rr(ctx, x - w / 2 - 4, y - h - 3, w + 8, 7, 3); ctx.fill();
  ctx.strokeStyle = alpha(darken(face, 0.4), 0.5); ctx.lineWidth = 1.2;
  if (brick) {
    const rows = Math.max(2, Math.round(h / 9));
    for (let r = 0; r < rows; r++) {
      const yy = y - h + 4 + (r * (h - 4)) / rows;
      ctx.beginPath(); ctx.moveTo(x - w / 2, yy); ctx.lineTo(x + w / 2, yy); ctx.stroke();
      for (let bx = x - w / 2 + (r % 2 ? 10 : 22); bx < x + w / 2; bx += 24) { ctx.beginPath(); ctx.moveTo(bx, yy); ctx.lineTo(bx, yy + (h - 4) / rows); ctx.stroke(); }
    }
  } else {
    ctx.beginPath(); ctx.moveTo(x - w / 2 + 6, y - h * 0.4); ctx.lineTo(x + w / 2 - 6, y - h * 0.4); ctx.stroke();
  }
}

// -- the world behind the set: picture or drawn place, scrim, night, rain ---------------------------
function drawDrawnPlace(ctx, c, t, p, floorY) {
  const dark = isDarkTheme(c);
  const g = ctx.createLinearGradient(0, 0, 0, floorY);
  g.addColorStop(0, c.setSkyTop); g.addColorStop(1, c.setSkyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, floorY);
  if (p.indoor) {   // a wall, a rainy window, one high shelf with jars (or books)
    ctx.fillStyle = mix(c.setParchment, c.bgSurface, dark ? 0.5 : 0.2);
    ctx.fillRect(0, 0, W, floorY);
    const wx = W - 210, wy = HUD_H + 30;
    ctx.fillStyle = mix(c.setSkyLow, c.glass, 0.3);
    rr(ctx, wx, wy, 150, 120, 6); ctx.fill();
    ctx.strokeStyle = wood(c); ctx.lineWidth = 8;
    rr(ctx, wx, wy, 150, 120, 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(wx + 75, wy); ctx.lineTo(wx + 75, wy + 120); ctx.moveTo(wx, wy + 60); ctx.lineTo(wx + 150, wy + 60); ctx.stroke();
    const sy = HUD_H + 130;
    ctx.fillStyle = wood(c);
    ctx.fillRect(20, sy, 380, 10);
    for (let i = 0; i < 8; i++) {
      const x = 34 + i * 46, h = 30 + ((i * 13) % 22);
      ctx.fillStyle = i % 3 === 0 ? brass(c) : i % 3 === 1 ? steel(c) : clay(c);
      rr(ctx, x, sy - h, 32, h, 6); ctx.fill();
    }
  } else {          // far wall or trees, and for the verandah two pillars and the roof edge
    ctx.fillStyle = alpha(mix(c.setGroundFar, c.s3, 0.25), 0.85);
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(40 + i * 105, floorY - 40, 60 + (i % 3) * 18, Math.PI, 0); ctx.fill(); }
    ctx.fillStyle = mix(c.setGround, c.s6, 0.2);
    ctx.fillRect(0, floorY - 46, W, 46);
    if (p.floor === 'stone') {
      ctx.fillStyle = mix(c.bgSurface, c.label, dark ? 0.12 : 0.04);
      ctx.fillRect(18, HUD_H, 34, floorY - HUD_H); ctx.fillRect(W - 52, HUD_H, 34, floorY - HUD_H);
      ctx.fillStyle = darken(clay(c), 0.2);
      ctx.fillRect(0, HUD_H, W, 16);
    }
  }
}

/** Night over the place (dark theme): a tint from the night sky token, a diya's warm glow low on the left. */
function drawNight(ctx, c, t, floorY, still) {
  ctx.fillStyle = alpha(c.setSkyTop, 0.6);
  ctx.fillRect(0, 0, W, H);
  const fl = still ? 1 : 1 + Math.sin(t * 7) * 0.04 + Math.sin(t * 13) * 0.03;
  const gx = 40, gy = floorY - 6, r = 240 * fl;
  const g = ctx.createRadialGradient(gx, gy, 4, gx, gy, r);
  g.addColorStop(0, alpha(c.flame, 0.32)); g.addColorStop(1, alpha(c.flame, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function drawRain(ctx, c, t, still, k = 1) {
  ctx.strokeStyle = alpha(c.glass, (isDarkTheme(c) ? 0.28 : 0.38) * k);
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  for (const [x0, y0, v, ph] of RAIN) {
    const y = still ? y0 : (y0 + t * 420 * v + ph * 50) % (H + 40) - 20;
    const x = x0 - (y / H) * 60;
    ctx.moveTo(x, y); ctx.lineTo(x - 5 * v, y + 16 * v);
  }
  ctx.stroke();
}

/** The picture fills the frame (cover); the top of it is kept (the room's detail is in the upper two thirds). */
function drawCover(ctx, img) {
  const k = Math.max(W / img.naturalWidth, H / img.naturalHeight);
  const w = img.naturalWidth * k, h = img.naturalHeight * k;
  ctx.drawImage(img, (W - w) / 2, 0, w, h);
}

// -- the mixin: world, floor, cast, and every archetype's set pieces ---------------------------------
/** Seconds the menu holds still before an attract demo plays. */
const MENU_HOLD_S = 3;

/** The archetype, from the kit base's KIND. */
const KINDS = { 'Catch and sort': 'sort', 'True or false': 'judge', 'Match it': 'match', 'In order': 'order', 'Run the key': 'route' };

/** Ajji's house over a kit archetype: class FsSort extends ajjiHouse(ArcadeSortScene) {} (see FsSort.js and its siblings). */
export const ajjiHouse = (Base) => { const kind = KINDS[Base.KIND]; return class AjjiHouse extends Base {
  /** 0 = Prologue .. 9 = Epilogue; picks the place. Each game sets its own. */
  static BOOK = 0;
  static OWN_WORLD = true;

  _place() {
    const p = PLACES[PLACE_OF_BOOK[this.constructor.BOOK] || 'verandah'];
    return kind === 'route' && p.indoor ? PLACES.courtyard : p;   // the lane is outdoors: an indoor Book runs it in the courtyard
  }
  _still() { return this._reduced(); }
  /** The world's own weather (rain, ripples) holds still on the menu, so the menu comes to rest; it runs in play. */
  _calm() { return this._still() || this.phase === 'menu'; }
  /** An attract demo (Judge) waits while Kabir rises: the card first sits still over the answers (u 0.12 = fully
   *  popped, not yet leaning), then the kit's demo plays. The first look stays calm and inside the frame. */
  attractU() {
    const s = this.constructor.ATTRACT_S;
    if (!s || this._reduced()) return 1;
    const k = (this._menuT || 0) - MENU_HOLD_S;
    return k <= 0 ? 0.12 : Math.min(1, 0.12 + 0.88 * k / s);
  }
  /** The floor's material: the Route game is always out on the lane. */
  _floorKind() { return kind === 'route' ? 'earth' : this._place().floor; }

  drawWorld(ctx, c, t) {
    if (lookOf().backdrop !== 'world') { super.drawWorld(ctx, c, t); return; }
    const p = this._place(), still = this._calm(), dark = isDarkTheme(c), fy = this.floeY();
    const img = this._imageUrl(media(`arcade/${p.bg}.jpg`));
    if (img) drawCover(ctx, img); else drawDrawnPlace(ctx, c, t, p, fy);
    if (dark) drawNight(ctx, c, t, fy, true);   // a steady lamp glow: a flicker would keep every frame moving
    // the scrim: the picture steps back so the HUD, the cards and the set read first
    ctx.fillStyle = alpha(c.bgDeep, dark ? 0.3 : 0.34);
    ctx.fillRect(0, 0, W, H);
    const top = ctx.createLinearGradient(0, 0, 0, HUD_H + 70);
    top.addColorStop(0, alpha(c.bgDeep, 0.55)); top.addColorStop(1, alpha(c.bgDeep, 0));
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, W, HUD_H + 70);
    if (this.phase === 'menu') {   // the menu's text column reads on a calm wash, the cast and samples on the picture
      if (this.phoneUi()) {   // the phone menu is centred, full width
        ctx.fillStyle = alpha(c.bgDeep, dark ? 0.5 : 0.72);
        ctx.fillRect(0, 0, W, H);
      } else {
        const m = ctx.createLinearGradient(0, 0, 600, 0);
        m.addColorStop(0, alpha(c.bgDeep, dark ? 0.6 : 0.8)); m.addColorStop(0.75, alpha(c.bgDeep, dark ? 0.4 : 0.6)); m.addColorStop(1, alpha(c.bgDeep, 0));
        ctx.fillStyle = m;
        ctx.fillRect(0, 0, 600, H);
      }
    }
    if (!p.indoor || kind === 'route') drawRain(ctx, c, t, still);
    this.drawFloe(ctx, c, t, fy);
  }

  drawFloe(ctx, c, t, y) {
    if (kind === 'route') {   // the lane's plain runs to the horizon: earth, darker far off
      const g = ctx.createLinearGradient(0, y, 0, H);
      const m = floorMat(c, 'earth');
      g.addColorStop(0, mix(m.face, c.setSkyLow, 0.45)); g.addColorStop(1, m.face);
      ctx.fillStyle = g;
      ctx.fillRect(0, y, W, H - y);
      return;
    }
    drawFloorOf(ctx, c, t, y, this._floorKind(), this._calm());
  }

  // -- the cast -------------------------------------------------------------------------------------
  castHost(where) {
    if (where === 'field' && kind === 'match' && this.phoneUi()) return false;
    if (!this._cast) {
      const fk = () => this._floorKind();
      const front = (ctx, c, x, y, size) => drawSill(ctx, c, x, y, size * 0.92, size * SILL + 4, fk());
      this._cast = {
        kabir: {
          moods: castMoods(KABIR), size: BUST, ay: 0.99, top: 0.07, front,
          say: (w, best) => (best ? `Beat ${best}? Bet you mix one up!` : 'Bet you mix one up!'),
        },
        ajji: { moods: castMoods(AJJI), size: BUST, ay: 0.99, top: 0.07, crown: false, front },
      };
    }
    return where === 'why' || where === 'end' ? this._cast.ajji : this._cast.kabir;
  }

  /**
   * The kit moves the still; here it also keeps the bust's cut out of sight: clipped at the sill,
   * risen from behind the sill instead of walking in, and never lifted higher than the sill hides.
   */
  drawCast(ctx, c, t, cast, o) {
    const size = (cast.size ?? 1) * o.h, sill = size * SILL;
    const q = { ...o };
    if (q.mood === 'walk' && q.dx) {
      const span = -70 - o.x - o.h * 0.4;
      const e = Math.max(0, Math.min(1, 1 - q.dx / span));
      q.dx = 0; q.rot = 0;
      q.dy = (1 - e) * size * 0.9;
    }
    if ((q.dy || 0) < 0) q.dy = Math.max(-sill * 0.6, q.dy * 0.35);
    ctx.save();
    ctx.beginPath(); ctx.rect(-40, -40, W + 80, o.y - sill * 0.5 + 40); ctx.clip();
    super.drawCast(ctx, c, t, { ...cast, front: null }, q);
    ctx.restore();
    cast.front?.(ctx, c, o.x, o.y, size, o.where);
  }

  // -- Sort: clay pots (sky), steel dabbas (belt), a bamboo mat for the belt ----------------------------
  drawBin(ctx, c, o) {
    if (o.crate) { this._dabba(ctx, c, o); return; }
    const { x, y, w, h, col, glow } = o;
    const shake = o.mood === 'oops' && !this._still() ? Math.sin(o.t * 40) * 2.5 : 0;
    const cx = x + w / 2 + shake, rx = Math.min(w * 0.44, 74), ry = h * 0.36, by = y + h * 0.6;
    const body = clay(c);
    drawShadow(ctx, c, cx, y + h - 2, rx * 1.05, 7, 1);
    ctx.fillStyle = darken(body, 0.25);
    ctx.beginPath(); ctx.ellipse(cx, by + 3, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(cx, by, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = alpha(lighten(body, 0.5), 0.35);   // the lit side
    ctx.beginPath(); ctx.ellipse(cx - rx * 0.35, by - ry * 0.3, rx * 0.35, ry * 0.45, -0.3, 0, Math.PI * 2); ctx.fill();
    const nw = rx * 0.62, ny = by - ry * 0.92;   // the neck and the rolled rim
    ctx.fillStyle = darken(body, 0.1);
    rr(ctx, cx - nw / 2, ny - 10, nw, 14, 4); ctx.fill();
    ctx.fillStyle = lighten(body, 0.12);
    ctx.beginPath(); ctx.ellipse(cx, ny - 10, nw * 0.62, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = glow > 0 ? mix(c.bgDeep, c.good, 0.5 + glow * 0.4) : darken(body, 0.6);
    ctx.beginPath(); ctx.ellipse(cx, ny - 10, nw * 0.45, 3.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 3;   // a painted band in the group's tone
    ctx.beginPath(); ctx.ellipse(cx, by + ry * 0.55, rx * 0.84, ry * 0.18, 0, 0.15, Math.PI - 0.15); ctx.stroke();
    this._tag(ctx, c, o.label, cx, by - 4, Math.min(w - 12, rx * 2 + 10), col, glow);
  }

  _dabba(ctx, c, o) {
    const { x, y, w, h, col, glow } = o;
    const s = steel(c), cx = x + w / 2, bw = Math.min(w - 8, 150), top = y + 8;
    drawShadow(ctx, c, cx, y + h - 2, bw * 0.55, 6, 1);
    ctx.fillStyle = darken(s, 0.3);
    rr(ctx, cx - bw / 2, top + 4, bw, h - 12, 10); ctx.fill();
    const g = ctx.createLinearGradient(cx - bw / 2, 0, cx + bw / 2, 0);
    g.addColorStop(0, darken(s, 0.1)); g.addColorStop(0.3, lighten(s, 0.35)); g.addColorStop(1, darken(s, 0.18));
    ctx.fillStyle = g;
    rr(ctx, cx - bw / 2, top, bw, h - 14, 10); ctx.fill();
    ctx.fillStyle = lighten(s, 0.2);   // the lid and its knob
    rr(ctx, cx - bw / 2 - 4, top - 6, bw + 8, 12, 6); ctx.fill();
    ctx.fillStyle = darken(s, 0.2);
    rr(ctx, cx - 10, top - 12, 20, 7, 3); ctx.fill();
    if (glow > 0) { ctx.fillStyle = alpha(c.good, 0.35 * glow); rr(ctx, cx - bw / 2, top, bw, h - 14, 10); ctx.fill(); }
    this._tag(ctx, c, o.label, cx, top + (h - 14) / 2 + 2, bw - 14, col, glow);
  }

  /** A paper label tied on, rimmed in the group's tone (the word must read first). */
  _tag(ctx, c, label, cx, cy, sw, col, glow) {
    const f = this.fitText(ctx, c, label, sw - 14, 17, 11, 800, true);
    const sh = f.lines.length * (f.size + 2) + 12, sy = cy - sh / 2;
    ctx.fillStyle = darken(col, 0.45);
    rr(ctx, cx - sw / 2, sy + 3, sw, sh, 7); ctx.fill();
    ctx.fillStyle = mix(mix(c.bgSurface, col, 0.28), c.good, Math.min(1, glow) * 0.45);
    rr(ctx, cx - sw / 2, sy, sw, sh, 7); ctx.fill();
    ctx.strokeStyle = mix(col, c.bgDeep, 0.15); ctx.lineWidth = 2.5;
    rr(ctx, cx - sw / 2 + 1.25, sy + 1.25, sw - 2.5, sh - 2.5, 6); ctx.stroke();
    ctx.font = font(c, 800, f.size, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    f.lines.forEach((l, k) => ctx.fillText(l, cx, sy + 6 + f.size / 2 + 1 + k * (f.size + 2)));
    ctx.textAlign = 'left';
  }

  /** The belt skin: a bamboo mat sliding over two rolling pins on a wooden frame; the drop at its end stays a warning. */
  drawBelt(ctx, c) {
    const pl = this.play;
    const x0 = 14, x1 = W - 70, bh = 104, y = 280 - 34 - bh / 2, r = 14;
    const wd = wood(c), mat = mix(c.s2, c.s8, isDarkTheme(c) ? 0.55 : 0.35);
    ctx.fillStyle = darken(wd, 0.2);
    rr(ctx, x0 - 4, y - 4, x1 - x0 + 8, bh + 12, r + 2); ctx.fill();
    ctx.fillStyle = darken(mat, 0.15);
    rr(ctx, x0, y, x1 - x0, bh, r); ctx.fill();
    ctx.save();
    rr(ctx, x0, y, x1 - x0, bh, r); ctx.clip();
    ctx.fillStyle = lighten(mat, 0.1);   // the weave: slats sliding with the belt
    for (let k = x0 - 20 + ((pl?.belt || 0) % 20); k < x1; k += 20) ctx.fillRect(k, y, 10, bh);
    ctx.fillStyle = alpha(darken(mat, 0.4), 0.35);
    for (let yy = y + 12; yy < y + bh; yy += 22) ctx.fillRect(x0, yy, x1 - x0, 3);
    ctx.restore();
    for (const rx of [x0 + 18, x1 - 18]) {   // the rolling pins' ends
      ctx.fillStyle = lighten(wd, 0.2);
      ctx.beginPath(); ctx.arc(rx, y + bh / 2, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = darken(wd, 0.4); ctx.lineWidth = 2.5; ctx.stroke();
    }
    const tx = x1 + 8, tw = W - 10 - tx;
    ctx.fillStyle = alpha(c.bad, 0.18);
    rr(ctx, tx, y, tw, bh, r); ctx.fill();
    ctx.save();
    rr(ctx, tx, y, tw, bh, r); ctx.clip();
    ctx.fillStyle = alpha(c.bad, 0.55);
    for (let k = tx - bh; k < tx + tw; k += 22) {
      ctx.beginPath(); ctx.moveTo(k, y); ctx.lineTo(k + 10, y); ctx.lineTo(k + 10 + bh, y + bh); ctx.lineTo(k + bh, y + bh); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = c.bad; ctx.lineWidth = 3;
    rr(ctx, tx + 1.5, y + 1.5, tw - 3, bh - 3, r - 1); ctx.stroke();
  }

  // -- Judge: Ajji's two wooden doors over a rangoli step ------------------------------------------
  drawDoor(ctx, c, o) {
    const { x, base, truth, col, open, t } = o;
    const dw = 140, dh = 172, top = base - dh, wd = wood(c);
    this._rangoli(ctx, c, x, base + 14, truth);
    ctx.fillStyle = mix(floorMat(c, 'stone').face, c.label, 0.06);   // the step
    rr(ctx, x - dw / 2 - 22, base - 4, dw + 44, 12, 4); ctx.fill();
    ctx.fillStyle = darken(wd, 0.35);   // the frame
    rr(ctx, x - dw / 2 - 12, top - 14, dw + 24, dh + 14, 8); ctx.fill();
    const glow = mix(c.bgDeep, c.warning, isDarkTheme(c) ? 0.55 : 0.45);   // the lit room behind
    ctx.fillStyle = mix(darken(c.bgDeep, 0.2), glow, open);
    ctx.fillRect(x - dw / 2, top, dw, dh - 4);
    const leafW = (dw / 2) * (1 - 0.78 * open);
    for (const d of [-1, 1]) {   // two leaves, hinged at the outer edges, swinging in
      const lx = d < 0 ? x - dw / 2 : x + dw / 2 - leafW;
      ctx.fillStyle = mix(wd, c.s8, 0.15);
      ctx.fillRect(lx, top, leafW, dh - 4);
      ctx.strokeStyle = darken(wd, 0.35); ctx.lineWidth = 2;
      if (leafW > 14) {
        for (const py of [top + 12, top + dh / 2 + 4]) { rr(ctx, lx + 7, py, leafW - 14, dh / 2 - 22, 4); ctx.stroke(); }
        ctx.fillStyle = brass(c);
        ctx.beginPath(); ctx.arc(d < 0 ? lx + leafW - 9 : lx + 9, top + dh / 2, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
    for (let i = 0; i < 9; i++) {   // the toran of leaves over the door
      const lx = x - dw / 2 + 8 + i * ((dw - 16) / 8), ly = top - 6 + Math.sin(t * 2 + i) * (this._still() ? 0 : 1);
      ctx.fillStyle = i % 2 ? leaf(c) : mix(c.warning, c.s8, 0.3);
      ctx.beginPath(); ctx.ellipse(lx, ly + 7, 4.5, 9, 0, 0, Math.PI * 2); ctx.fill();
    }
    const bw = 112, by = top - 50;   // the word on a board, rimmed in the call's colour
    ctx.fillStyle = darken(col, 0.45);
    rr(ctx, x - bw / 2, by + 3, bw, 34, 9); ctx.fill();
    ctx.fillStyle = mix(c.bgSurface, col, 0.25);
    rr(ctx, x - bw / 2, by, bw, 34, 9); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 2.5;
    rr(ctx, x - bw / 2 + 1.25, by + 1.25, bw - 2.5, 31.5, 8); ctx.stroke();
    ctx.font = font(c, 800, 22, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(truth ? 'TRUE' : 'FALSE', x, by + 18);
    ctx.textAlign = 'left';
    return { x: x - dw / 2 - 12, y: by, w: dw + 24, h: base - by };
  }

  /** A rangoli on the floor before a door, seen low: a ring of dots and petals. */
  _rangoli(ctx, c, x, y, truth) {
    const cols = truth ? [c.s4, c.s2, c.s3] : [c.s1, c.s4, c.s2];
    ctx.save();
    ctx.translate(x, y); ctx.scale(1, 0.28);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.fillStyle = cols[i % 2];
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * 30, Math.sin(a) * 30, 15, 7, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = cols[2];
    ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c.label;
    for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8; ctx.beginPath(); ctx.arc(Math.cos(a) * 50, Math.sin(a) * 50, 2.6, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }

  // -- Match: brass lotas on wooden stands --------------------------------------------------------
  drawTarget(ctx, c, o) {
    const { pos, a, sc, floor } = o;
    const x = pos.x, y = pos.y, b = brass(c), wd = wood(c);
    ctx.save();
    ctx.globalAlpha *= a;
    const by = y + 26 * sc;
    if (!o.phone || y > 200) {   // the stand down to the floor (the phone's upper row hangs)
      ctx.fillStyle = darken(wd, 0.2);
      rr(ctx, x - 5, by, 10, floor - by + 2, 3); ctx.fill();
      ctx.fillStyle = wd;
      rr(ctx, x - 24, by - 4, 48, 8, 3); ctx.fill();
      rr(ctx, x - 18, floor - 4, 36, 6, 3); ctx.fill();
    }
    const r = 21 * sc, cy = by - r - 2;
    ctx.fillStyle = darken(b, 0.35);
    ctx.beginPath(); ctx.arc(x, cy + 2, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = b;
    ctx.beginPath(); ctx.arc(x, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = darken(b, 0.12);   // the neck and the flared rim
    rr(ctx, x - r * 0.42, cy - r * 1.35, r * 0.84, r * 0.6, 3); ctx.fill();
    ctx.fillStyle = lighten(b, 0.15);
    ctx.beginPath(); ctx.ellipse(x, cy - r * 1.38, r * 0.66, r * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = darken(b, 0.55);
    ctx.beginPath(); ctx.ellipse(x, cy - r * 1.38, r * 0.42, r * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = alpha(lighten(b, 0.75), 0.7);   // the shine
    ctx.beginPath(); ctx.ellipse(x - r * 0.4, cy - r * 0.3, r * 0.18, r * 0.36, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = darken(b, 0.3); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(x, cy + r * 0.15, r * 0.95, r * 0.22, 0, 0.1, Math.PI - 0.1); ctx.stroke();
    ctx.restore();
  }

  // -- Order: a clothes line (train skin) or Ajji's shelf rack (stack skin) -----------------------------
  drawRail(ctx, c, t) {
    const wd = wood(c);
    if (this.cfg.skin === 'train') {
      const y0 = 404, sag = 22, fy = this.floeY();
      for (const px of [16, W - 16]) {   // two bamboo poles
        ctx.fillStyle = mix(c.s2, c.s3, 0.35);
        rr(ctx, px - 5, y0 - 16, 10, fy - y0 + 22, 4); ctx.fill();
        ctx.fillStyle = darken(mix(c.s2, c.s3, 0.35), 0.3);
        for (let k = y0 + 8; k < fy; k += 22) ctx.fillRect(px - 5, k, 10, 2);
      }
      ctx.strokeStyle = mix(c.label, c.s8, 0.35); ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(16, y0);
      ctx.quadraticCurveTo(W / 2, y0 + sag * 2, W - 16, y0); ctx.stroke();
      return;
    }
    const x0 = 572 - 108, x1 = 572 + 108, top = HUD_H + 66, fy = this.floeY();
    ctx.fillStyle = alpha(darken(wd, 0.4), 0.55);   // the rack's back
    rr(ctx, x0, top, x1 - x0, fy - top, 8); ctx.fill();
    ctx.fillStyle = wd;
    rr(ctx, x0 - 6, top - 8, 12, fy - top + 10, 4); ctx.fill();
    rr(ctx, x1 - 6, top - 8, 12, fy - top + 10, 4); ctx.fill();
    rr(ctx, x0 - 12, top - 12, x1 - x0 + 24, 10, 4); ctx.fill();
    for (let i = 0; i < 6; i++) {
      const sy = 468 - i * 58 + 27;
      if (sy < top + 10) break;
      ctx.fillStyle = lighten(wd, 0.12);
      ctx.fillRect(x0, sy, x1 - x0, 6);
      ctx.fillStyle = alpha(darken(wd, 0.5), 0.6);
      ctx.fillRect(x0, sy + 6, x1 - x0, 2);
    }
  }

  drawRailMount(ctx, c, s) {
    if (this.cfg.skin !== 'train') return;
    const wd = lighten(wood(c), 0.15);
    for (const dx of [-s.w * 0.3, s.w * 0.3]) {   // two pegs pinning the piece to the line
      ctx.fillStyle = darken(wd, 0.3);
      rr(ctx, s.x + dx - 4, s.y - s.h / 2 - 12, 8, 22, 3); ctx.fill();
      ctx.fillStyle = wd;
      rr(ctx, s.x + dx - 4, s.y - s.h / 2 - 14, 8, 20, 3); ctx.fill();
    }
  }

  // -- Route: the lane to the gate in rain -------------------------------------------------------
  drawTrack(ctx, c) {
    const pl = this.play, dark = isDarkTheme(c);
    const fNear = (H - SKY_HZ) / (440 - SKY_HZ), zNear = 1 / fNear;
    const mud = lighten(floorMat(c, 'earth').face, dark ? 0.06 : 0.18), brick = darken(mix(c.s6, c.s8, 0.4), dark ? 0.35 : 0.1);
    const lanes = this.cfg.skin === 'rail' ? [[270, 58], [410, 58]] : [[340, 150]];
    for (const [lx, hw] of lanes) {
      ctx.fillStyle = brick;
      this._strip(ctx, lx - hw - 12, lx + hw + 12);
      ctx.fillStyle = mud;
      this._strip(ctx, lx - hw, lx + hw);
    }
    const sp = 0.7, off = ((pl?.scroll || 0) / 110) % sp;   // puddles and stepping stones coming towards us
    for (let z = zNear - off + sp; z < 12; z += sp) {
      const f = 1 / z;
      if (f > fNear) continue;
      const y = this._py(f);
      lanes.forEach(([lx], i) => {
        const k = Math.round(z / sp + i) % 2;
        ctx.fillStyle = k ? alpha(mix(c.water, c.glass, 0.4), dark ? 0.35 : 0.45) : alpha(lighten(mud, 0.25), 0.8);
        ctx.beginPath(); ctx.ellipse(this._px(lx + (k ? -40 : 34), f), y, (k ? 46 : 22) * f, (k ? 7 : 5) * f, 0, 0, Math.PI * 2); ctx.fill();
      });
    }
    const gx = 340, gy = SKY_HZ;   // the gate at the lane's end
    ctx.fillStyle = brick;
    ctx.fillRect(gx - 34, gy - 34, 10, 36); ctx.fillRect(gx + 24, gy - 34, 10, 36);
    ctx.strokeStyle = mix(c.stroke, c.bgDeep, 0.3); ctx.lineWidth = 1.6;
    for (let k = -20; k <= 20; k += 5) { ctx.beginPath(); ctx.moveTo(gx + k, gy - 26); ctx.lineTo(gx + k, gy); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(gx - 24, gy - 26); ctx.lineTo(gx + 24, gy - 26); ctx.moveTo(gx - 24, gy - 12); ctx.lineTo(gx + 24, gy - 12); ctx.stroke();
  }

  /** One roadside thing: a banana plant, a fence post, or a potted tulsi. */
  drawSide(ctx, c, x, base, h, a, k) {
    ctx.save();
    ctx.globalAlpha *= a;
    if (k === 1) {
      const wd = wood(c);
      ctx.fillStyle = wd;
      rr(ctx, x - h * 0.06, base - h * 0.7, h * 0.12, h * 0.7, 2); ctx.fill();
      ctx.strokeStyle = alpha(mix(c.stroke, c.label, 0.3), 0.7); ctx.lineWidth = Math.max(1, h * 0.02);
      for (const f of [0.35, 0.6]) { ctx.beginPath(); ctx.moveTo(x - h * 0.5, base - h * f); ctx.lineTo(x + h * 0.5, base - h * f); ctx.stroke(); }
    } else if (k === 2) {
      ctx.fillStyle = clay(c);
      ctx.beginPath(); ctx.moveTo(x - h * 0.22, base - h * 0.32); ctx.lineTo(x + h * 0.22, base - h * 0.32); ctx.lineTo(x + h * 0.16, base); ctx.lineTo(x - h * 0.16, base); ctx.closePath(); ctx.fill();
      ctx.fillStyle = leaf(c);
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x + (i - 2) * h * 0.08, base - h * (0.42 + (i % 2) * 0.12), h * 0.11, 0, Math.PI * 2); ctx.fill(); }
    } else {
      ctx.fillStyle = mix(leaf(c), c.s2, 0.25);
      rr(ctx, x - h * 0.05, base - h * 0.6, h * 0.1, h * 0.6, 2); ctx.fill();
      ctx.fillStyle = leaf(c);
      for (const [ang, len] of [[-2.4, 0.55], [-1.9, 0.62], [-1.2, 0.6], [-0.7, 0.5]]) {
        ctx.save();
        ctx.translate(x, base - h * 0.58); ctx.rotate(ang + Math.PI / 2);
        ctx.beginPath(); ctx.ellipse(0, -h * len * 0.5, h * 0.09, h * len * 0.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  /** The handcart the item rides, seen from behind: a plank bed, two spoked wheels, a lantern. */
  drawRunner(ctx, c, x, y, t) {
    const wd = wood(c);
    for (const d of [-1, 1]) {
      const wx = x + d * 104, wy = y + 12;
      ctx.fillStyle = darken(wd, 0.45);
      rr(ctx, wx - 7, wy - 22, 14, 44, 6); ctx.fill();
    }
    ctx.fillStyle = darken(wd, 0.35);
    rr(ctx, x - 112, y - 2, 224, 16, 5); ctx.fill();
    ctx.fillStyle = wd;
    rr(ctx, x - 112, y - 6, 224, 14, 5); ctx.fill();
    ctx.strokeStyle = alpha(darken(wd, 0.5), 0.5); ctx.lineWidth = 1.5;
    for (const dx of [-56, 0, 56]) { ctx.beginPath(); ctx.moveTo(x + dx, y - 5); ctx.lineTo(x + dx, y + 7); ctx.stroke(); }
    const fl = this._still() ? 1 : 1 + Math.sin(t * 9) * 0.08;   // the hurricane lantern hanging at the back
    ctx.fillStyle = alpha(c.flame, 0.25);
    ctx.beginPath(); ctx.arc(x, y + 16, 16 * fl, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = darken(c.stroke, 0.3);
    rr(ctx, x - 6, y + 6, 12, 4, 2); ctx.fill();
    ctx.fillStyle = mix(c.warning, c.flame, 0.3);
    ctx.beginPath(); ctx.ellipse(x, y + 17, 5, 7 * fl, 0, 0, Math.PI * 2); ctx.fill();
  }
};
};
