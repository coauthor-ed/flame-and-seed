/**
 * BreakKabirsRuleScene - blk-l00-01-04-a02 (arcade, the Prologue's flagship game).
 * Kabir posts a rule made from the seven signs ("Alive if it GROWS"). Ajji's cards
 * fall one at a time. The learner catches every card that BREAKS the rule (the rule
 * calls a living thing not alive, or a thing that is not alive, alive) and lets the
 * cards that agree with it fall. Three breaks and the rule cracks; Kabir posts a
 * harder one. Six rules; the last is the whole list, and it falls to the flame and
 * the seed. The win condition is the Prologue's claim: no checklist survives.
 *
 * On the kit's Catch game (ArcadeCatchScene, orchard skin: Quill and his basket):
 * the kit owns pace, hearts, the why card, the HUD, the menu and the end card. This
 * file adds only what the idea needs:
 *   - the deck's rules become the kit's targets; a card's "is" list = the rules it breaks;
 *   - the queue: per rule 3 breakers and 2 cards that agree, the last one a breaker, and a
 *     missed breaker comes back inside the same rule, so a rule only leaves broken 3 times;
 *   - the rule board with Kabir (owner art, CastKit) in place of the kit's sign;
 *   - cards drawn as Ajji's cards (AliveKit drawings), one plain rim for all of them;
 *   - the why line per rule and card, from the deck (the lessons' own wording).
 * No boss round: the last rule is the boss.
 */
import { ArcadeCatchScene } from 'simulations/base/kit/ArcadeCatchScene.js';
import { itemName, shuffle, HUD_H } from 'simulations/base/kit/ArcadeScene.js';
import { W, rr, font, mix, alpha, darken, pill, outBack } from 'simulations/base/kit/SimLook.js';
import { drawKabir, repaintWhenCastLoads } from '../shared/CastKit.js';
import { ART, ALIVE_CSS } from '../shared/AliveKit.js';
import { BREAK_THE_RULE } from '../shared/Book00Deck.js';

const PER_RULE = 5;                  // cards per rule: 3 that break it, 2 that agree
const BREAKS = 3;                    // breaks that crack a rule
const CARD_W = 112, CARD_H = 100;
const BOARD = { x: 14, y: HUD_H + 8, kab: 66, w: 232, h: 72 };
const KIT_SIGN_W = 196;              // the kit sign's width (its demo places the sign by it)
const KIT_RULE = 'A wrong catch only breaks your streak. Letting a match fall costs a heart.';
const OUR_RULE = 'A wrong catch only breaks your streak. Letting a rule-breaker fall costs a heart.';

// The AliveKit drawings as stand-alone SVG pictures: their fill rules travel inside the
// picture, and the kit resolves the var(--sim-*) colours per theme.
const ART_CSS = ALIVE_CSS.split('\n').filter((l) => /^\.ak-[\w-]+[ ,{.]/.test(l) && /\b(fill|stroke)\b/.test(l)).join('\n');
const artSvg = (id) => ART[id].replace(/^<svg[^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 80" width="200" height="160"><style>${ART_CSS}</style>`);

const RULES = BREAK_THE_RULE.rules;
const ruleOf = (id) => RULES.find((r) => r.id === id);

export class BreakKabirsRuleScene extends ArcadeCatchScene {
  static CONTINUOUS = false;         // parks on the menu and the end card; busy() runs the game
  static ARIA_LABEL = 'Break Kabir\'s rule: Kabir posts a rule for what is alive, such as alive if it grows. '
    + 'Cards fall one at a time: a candle flame, a moong seed, a mule, a salt crystal, dahi, a robot vacuum, a monsoon cloud. '
    + 'Steer Quill under every card that breaks the rule and let the cards that agree with it fall. '
    + 'Three breaks crack a rule and Kabir posts the next one. There are six rules.';
  static CONFIG = {
    title: 'Break Kabir\'s rule',
    skin: 'orchard',
    how: 'Kabir posts a rule. Catch every card that breaks it. Let the cards that agree with it fall.',
    groups: RULES.map((r) => ({ id: r.id, label: r.label })),
    items: BREAK_THE_RULE.cards.map((cd) => ({
      id: cd.id, name: cd.name, art: { svg: artSvg(cd.id) },
      is: RULES.filter((r) => r.breaks[cd.id]).map((r) => r.id),
    })),
    targets: RULES.map((r) => r.id),
    perTarget: PER_RULE, share: BREAKS / PER_RULE, rounds: RULES.length * PER_RULE,
    fall: 5.6, boss: false,
  };

  async setup() {
    await super.setup();
    repaintWhenCastLoads(this);
  }

  /** The deck is checked here, not by the kit: the flame and the seed break EVERY rule (that is the lesson). */
  checkConfig(cfg) {
    const p = [];
    const ids = new Set(BREAK_THE_RULE.cards.map((cd) => cd.id));
    for (const r of RULES) {
      const b = Object.keys(r.breaks), a = Object.keys(r.agrees);
      if (b.length < BREAKS) p.push(`rule "${r.id}" needs at least ${BREAKS} cards that break it`);
      if (a.length < PER_RULE - BREAKS) p.push(`rule "${r.id}" needs at least ${PER_RULE - BREAKS} cards that agree`);
      for (const id of [...b, ...a, ...(r.must || [])]) if (!ids.has(id)) p.push(`rule "${r.id}" names an unknown card "${id}"`);
      for (const id of b) if (a.includes(id)) p.push(`rule "${r.id}": card "${id}" both breaks and agrees`);
    }
    if (!(cfg.fall > 0)) p.push('CONFIG.fall must be a number of seconds');
    return p;
  }

  // -- the run: three breakers and two that agree per rule, the last one a breaker -----------
  beginRun(run) {
    super.beginRun(run);
    const byId = new Map(this.cfg.items.map((it) => [it.id, it]));
    const used = new Map();
    const take = (ids, n, must = []) => {
      const rest = shuffle(ids.filter((id) => !must.includes(id))).sort((a, b) => (used.get(a) || 0) - (used.get(b) || 0));
      const out = [...must, ...rest].slice(0, n);
      for (const id of out) used.set(id, (used.get(id) || 0) + 1);
      return out;
    };
    const q = [];
    for (const r of RULES) {
      const b = take(Object.keys(r.breaks), BREAKS, r.must || []).map((id) => ({ it: byId.get(id), tg: r.id, member: true }));
      const a = take(Object.keys(r.agrees), PER_RULE - BREAKS).map((id) => ({ it: byId.get(id), tg: r.id, member: false }));
      const last = b.splice(Math.floor(Math.random() * b.length), 1)[0];
      let head = shuffle([...b, ...a]);
      // never the two that agree back to back at the start: the rule's first cards show both kinds
      for (let k = 0; k < 20 && !head[0].member && !head[1].member; k++) head = shuffle(head);
      q.push(...head, last);
    }
    run.queue = q;
    Object.assign(this.play, { cracks: 0, prev: null, kabT: 0, jolt: 0, finale: 0, broke: 0 });
  }

  /** A missed breaker comes back inside the SAME rule, as its last card: a rule leaves only when broken three times. */
  requeue(item) {
    const r = this.run, tg = this.play.target;
    r.repeats.set(item, (r.repeats.get(item) || 0) + 1);
    let at = r.queue.findIndex((e) => (e.tg || tg) !== tg);
    if (at < 0) at = r.queue.length;
    r.queue.splice(at, 0, { it: item, tg, member: true });
    r.total += 1;
  }

  _banner(tg, first = false) {
    const pl = this.play;
    pl.prev = first ? null : pl.target;
    super._banner(tg, first);
    // the kit's banner runs from 0 to 1.5 s; ours starts earlier: the old rule breaks, then the new one is read
    pl.banner.split = -1.1;
    pl.banner.t = first ? -1.1 : -2.4;
    if (!first) { pl.broke += 1; this.shake(5); }
    pl.cracks = 0;
  }

  /** The kit's field signs wait while a rule card is up: the rule is the thing to read. */
  banner(text, col, o = {}) {
    const pl = this.play;
    if (pl && (pl.banner || pl.finale > 0 || pl.cracks >= BREAKS - 1)) return;   // cracks is still 2 while the third catch scores
    super.banner(text, col, o);
  }

  _catch(cur) {
    super._catch(cur);
    const pl = this.play;
    pl.cracks = Math.min(BREAKS, pl.cracks + 1);
    pl.kabT = 1.3;
    pl.jolt = 1;
  }

  tickPlay(d, real) {
    const pl = this.play;
    pl.kabT = Math.max(0, pl.kabT - real);
    pl.jolt = Math.max(0, pl.jolt - real * 3);
    if (pl.finale > 0) pl.finale += real;
    super.tickPlay(d, real);
  }

  /** The last card of the last rule: show the rule breaking before the end card. */
  itemDone() {
    const r = this.run;
    if (r.done + 1 >= r.total || !r.queue.length) {
      r.done += 1;
      this.play.finale = 0.001;
      this.play.broke += 1;
      this.shake(6);
      this.after(2.4, () => this.endRun());
      return false;
    }
    return super.itemDone();
  }

  // -- the why card: one line per rule and card, from the deck --------------------------------
  _line(item) {
    const r = ruleOf(this.play?.target);
    return r?.breaks[item?.id] || r?.agrees[item?.id] || '';
  }

  wrongTry(info) {
    if (!info.item) { super.wrongTry(info); return; }
    super.wrongTry({
      ...info, said: `breaking ${this._short()}`, title: 'This card agrees with the rule',
      answer: this._line(info.item), why: 'The rule gets this card right. Let it fall.',
    });
  }

  slip(info) {
    if (!info.item) { super.slip(info); return; }
    const line = this._line(info.item);
    const alive = !/It is not alive\.$/.test(line);   // every "not alive" breaker line ends with these words
    super.slip({
      ...info, said: `following ${this._short()}`, title: 'That card breaks the rule!', answer: line,
      why: alive ? 'The rule calls it not alive. Catch it next time.' : 'The rule calls it alive. Catch it next time.',
    });
  }

  /** The rule's name for the end card's list, kept short: "GROWS + REPRODUCES". */
  _short() { return (ruleOf(this.play?.target)?.label || '').replace(' and ', ' + ').replace(/^shows | signs$/g, ''); }

  /**
   * The end card lists plain lines: "candle flame breaks GROWS" (a breaker let fall) and "robot vacuum agrees with
   * GROWS" (a card called a breaker that is not). said carries the rule as it stood at the mix-up, so a line names
   * the right rule even after the board has moved on. The full sentence stays on the why card.
   */
  mixupLine(m) {
    const said = String(m.said || '');
    const rule = said.replace(/^(breaking|following) /, '');
    if (!m.name || !rule || rule === said) return null;
    return said.startsWith('following') ? `${m.name} breaks ${rule}` : `${m.name} agrees with ${rule}`;
  }

  /** The kit's menu line says "a match"; in this course a match is a matchstick. */
  fitText(ctx, c, text, ...rest) {
    return super.fitText(ctx, c, text === KIT_RULE ? OUR_RULE : text, ...rest);
  }

  // -- drawing ---------------------------------------------------------------------------------
  drawPlay(ctx, c, t) {
    super.drawPlay(ctx, c, t);
    // the board again, over the cards: a card comes out from behind it
    this._sign(ctx, c, t);
    const pl = this.play;
    if (pl.finale > 0) {
      const u = Math.min(1, pl.finale / 0.3);
      this._ruleCard(ctx, c, t, {
        k: outBack(u), a: u, mood: 'surprised', rim: c.good,
        kicker: 'ALL SIX RULES BROKEN', head: 'No rule survived', sub: 'The flame and the seed broke every one.',
      });
    }
  }

  _kabMood() {
    const pl = this.play;
    if (!pl || this.phase === 'menu') return 'proud';
    if (pl.finale > 0) return 'surprised';
    if (pl.banner && pl.banner.t < pl.banner.split) return 'surprised';
    if (pl.kabT > 0) return 'oops';
    if (pl.cracks === BREAKS - 1) return 'think';
    return 'proud';
  }

  /** Kabir and his rule board, top left: "RULE 2 OF 6 / ALIVE IF IT / GROWS", three pips, the cracks. */
  _sign(ctx, c, t, lit = false, tg = this.play?.target, banner = this.play?.banner) {
    const pl = this.play;
    const demo = this.phase === 'menu';
    const k = !demo && this.phoneUi() ? 1.3 : 1;
    const breaking = !demo && banner && banner.t < banner.split && pl.prev;   // the old rule falls off
    const done = !demo && pl?.finale > 0;
    const id = breaking ? pl.prev : tg;
    const rule = ruleOf(id);
    if (!rule) return;
    const n = RULES.indexOf(rule) + 1;
    const cracks = demo ? 0 : breaking || done ? BREAKS : pl?.cracks ?? 0;
    const B = BOARD;
    const still = this._reduced();
    ctx.save();
    ctx.translate(B.x, B.y);
    if (demo) ctx.translate(-(B.kab + B.w - KIT_SIGN_W), 0);   // the kit placed a 196 px sign; ours is wider
    ctx.scale(k, k);
    // Kabir, beside his board
    drawKabir(ctx, c, B.kab / 2 - 1, B.h - 2, 0.54, this._kabMood(), t);
    // the board
    const bx = B.kab, bw = B.w, bh = B.h;
    const pulse = !breaking && banner && banner.t >= banner.split ? 1 + Math.sin(Math.min(1, (banner.t - banner.split) / 0.5) * Math.PI) * 0.08 : 1;
    const jolt = still || demo ? 0 : (pl?.jolt || 0);
    ctx.save();
    ctx.translate(bx + bw / 2, bh / 2);
    if (breaking && !still) {
      const u = Math.min(1, (banner.t + 2.4) / 1.1);
      ctx.translate(0, u * u * 90);
      ctx.rotate(u * 0.22);
      ctx.globalAlpha *= Math.max(0, 1 - u * u);
    } else if (breaking) ctx.globalAlpha *= 0.35;
    ctx.rotate(Math.sin(jolt * Math.PI * 3) * 0.035 * jolt);
    ctx.scale(pulse, pulse);
    ctx.translate(-bw / 2, -bh / 2);
    const rim = c.s8;
    if (lit) { ctx.fillStyle = alpha(c.good, 0.35 + 0.2 * Math.sin(t * 8)); rr(ctx, -8, -8, bw + 16, bh + 18, 22); ctx.fill(); }
    ctx.fillStyle = darken(rim, 0.35);
    rr(ctx, 0, 5, bw, bh, 16); ctx.fill();
    ctx.fillStyle = mix(c.bgDeep, rim, 0.14);
    rr(ctx, 0, 0, bw, bh, 16); ctx.fill();
    ctx.strokeStyle = rim; ctx.lineWidth = 3;
    rr(ctx, 1.5, 1.5, bw - 3, bh - 3, 15); ctx.stroke();
    // cracks: one per break, each a jagged line down the board, under the words
    ctx.strokeStyle = alpha(c.label, 0.45);
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    CRACKS.slice(0, cracks).forEach((pts) => {
      ctx.beginPath();
      pts.forEach(([px, py], i) => (i ? ctx.lineTo(px * bw, py * bh) : ctx.moveTo(px * bw, py * bh)));
      ctx.stroke();
    });
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = font(c, 800, 13);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(`RULE ${n} OF ${RULES.length}  -  ALIVE IF IT`, 14, 19);
    const f = this.fitText(ctx, c, rule.label, bw - 28, 25, 15, 800, true, 1);
    ctx.font = font(c, 800, f.size, true);
    ctx.fillStyle = c.label;
    ctx.fillText(f.lines[0], 14, 47);
    // three pips on the bottom edge: breaks so far
    for (let i = 0; i < BREAKS; i++) {
      const px = bw - 20 - (BREAKS - 1 - i) * 18, py = bh + 3;
      ctx.fillStyle = darken(rim, 0.35);
      ctx.beginPath(); ctx.arc(px, py + 2, 7.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i < cracks ? c.warning : mix(c.bgDeep, rim, 0.14);
      ctx.beginPath(); ctx.arc(px, py, 7.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = rim; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(px, py, 6.5, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
    ctx.textAlign = 'left';
  }

  /** The kit's "NEW TARGET" banner, as ours: the old rule is broken, then the new rule is read. */
  _drawBanner(ctx, c, t) {
    const b = this.play.banner;
    const tg = this.play.target;
    const rule = ruleOf(tg);
    const n = RULES.indexOf(rule) + 1;
    if (b.t < b.split) {
      const u = b.t + 2.4;                       // 0 .. 1.3
      const k = u < 0.2 ? outBack(u / 0.2) : u > 1.1 ? Math.max(0, 1 - (u - 1.1) / 0.2) : 1;
      const old = ruleOf(this.play.prev);
      this._ruleCard(ctx, c, t ?? this.clock, {
        k, a: Math.min(1, k), mood: 'surprised', rim: c.good,
        kicker: `RULE ${n - 1} OF ${RULES.length}`, head: 'Rule broken!', sub: old ? `"Alive if it ${old.label}" does not hold.` : '',
      });
      return;
    }
    const u = b.t - b.split, end = 1.5 - b.split;   // 0 .. 2.6
    const k = u < 0.2 ? outBack(u / 0.2) : u > end - 0.25 ? Math.max(0, (end - u) / 0.25) : 1;
    this._ruleCard(ctx, c, t ?? this.clock, {
      k, a: Math.min(1, k), mood: 'proud', rim: c.s8,
      kicker: n === RULES.length ? 'KABIR\'S LAST RULE' : n === 1 ? 'KABIR\'S FIRST RULE' : `KABIR'S RULE ${n} OF ${RULES.length}`,
      head: `Alive if it ${rule.label}`, sub: 'Catch every card that breaks it.',
    });
  }

  /** A card in the middle of the field with Kabir's head on its left: kicker, one big line, one small line. */
  _ruleCard(ctx, c, t, o) {
    const s = this.phoneUi() ? 1.3 : 1;
    const w = 470, h = 118, cx = W / 2, cy = s > 1 ? 262 : 232;   // on a phone the board above is bigger
    ctx.save();
    ctx.globalAlpha *= Math.max(0, Math.min(1, o.a ?? 1));
    ctx.translate(cx, cy + (1 - (o.k ?? 1)) * 20);
    ctx.scale(s, s);
    ctx.translate(-w / 2, -h / 2);
    ctx.fillStyle = darken(o.rim, 0.4); rr(ctx, 0, 6, w, h, 24); ctx.fill();
    ctx.fillStyle = c.bgSurface; rr(ctx, 0, 0, w, h, 24); ctx.fill();
    ctx.strokeStyle = o.rim; ctx.lineWidth = 4; rr(ctx, 0, 0, w, h, 24); ctx.stroke();
    drawKabir(ctx, c, 58, h - 14, 0.78, o.mood, t);
    const tx = 112, tw = w - tx - 20;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = font(c, 800, 14);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(o.kicker, tx, 26);
    const f = this.fitText(ctx, c, o.head, tw, 30, 17, 800, true, 1);
    ctx.font = font(c, 800, f.size, true);
    ctx.fillStyle = c.label;
    ctx.fillText(f.lines[0], tx, 58);
    const g = this.fitText(ctx, c, o.sub, tw, 16, 13, 700, false, 1);
    ctx.font = font(c, 700, g.size);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(g.lines[0], tx, 92);
    ctx.restore();
    ctx.textAlign = 'left';
  }

  /** One of Ajji's cards: the drawing, the name under it. Every card has the same rim (no colour gives the answer). */
  _size(ctx, c, it) {
    const name = itemName(it);
    const phone = this.phoneUi();
    this._cardFit = this._cardFit || new Map();
    let m = this._cardFit.get(name);
    if (!m || m.phone !== phone) {
      const s = phone ? 1.3 : 1;
      const f = this.fitText(ctx, c, name, CARD_W - 14, 16, 13, 800, false, 2);
      m = { w: CARD_W * s, h: CARD_H * s, f, s, phone };
      this._cardFit.set(name, m);
    }
    return m;
  }

  /** How far from Quill's middle a catch counts: about half a card. */
  _reach() { return this.phoneUi() ? 74 : 60; }

  _item(ctx, c, it, x, y, o = {}) {
    const m = this._size(ctx, c, it);
    const s = (o.scale ?? 1) * m.s;
    const t = o.t ?? 0;
    const w = CARD_W, h = CARD_H, r = 14;
    const rim = c.s7;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((o.spin || 0) + (o.live && !this._reduced() ? Math.sin(t * 2.4) * 0.05 : 0));
    ctx.scale(s, s);
    ctx.globalAlpha *= o.alpha ?? 1;
    ctx.fillStyle = darken(rim, 0.42);
    rr(ctx, -w / 2, -h / 2 + 5, w, h, r); ctx.fill();
    ctx.fillStyle = c.raised ?? c.bgSurface;
    rr(ctx, -w / 2, -h / 2, w, h, r); ctx.fill();
    ctx.strokeStyle = rim; ctx.lineWidth = 3;
    rr(ctx, -w / 2 + 1.5, -h / 2 + 1.5, w - 3, h - 3, r - 1); ctx.stroke();
    const img = it?.art?.svg ? this._svgImage(it.art.svg, c) : null;
    const lines = m.f.lines, fs = m.f.size;
    const textH = lines.length * (fs + 2);
    const artH = h - 16 - textH - 4;
    if (img) {
      const aw = Math.min(w - 20, artH * 1.25);
      ctx.drawImage(img, -aw / 2, -h / 2 + 8 + (artH - aw * 0.8) / 2, aw, aw * 0.8);
    }
    ctx.font = font(c, 800, fs);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((l, i) => ctx.fillText(l, 0, h / 2 - 9 - textH + (i + 0.5) * (fs + 2)));
    ctx.restore();
    ctx.textAlign = 'left';
  }

  /** Over the end card: what the run showed, and Kabir's face about it. */
  endDecor(ctx, c, t) {
    super.endDecor(ctx, c, t);
    const won = !!this.run?.won;
    const all = (this.play?.broke || 0) >= RULES.length;
    const text = all ? 'No rule from the list survived.' : 'Kabir\'s rule still stands.';
    ctx.textBaseline = 'middle';
    pill(ctx, c, text, W / 2, 36, { bg: all ? c.gold : c.s8, size: this.uiPx(17, 12) });
    drawKabir(ctx, c, 590, 508, 0.8, won && all ? 'oops' : 'proud', t);
    ctx.textAlign = 'left';
  }
}

// Crack lines over the board, in fractions of its width and height (one per break).
const CRACKS = [
  [[0.60, 0], [0.57, 0.22], [0.63, 0.4], [0.58, 0.62], [0.62, 0.8], [0.59, 1]],
  [[0.30, 0], [0.34, 0.2], [0.29, 0.45], [0.33, 0.7], [0.3, 1]],
  [[0.84, 0], [0.8, 0.3], [0.86, 0.55], [0.82, 0.78], [0.85, 1]],
];
