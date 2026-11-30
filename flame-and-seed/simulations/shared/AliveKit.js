/**
 * AliveKit - the Alive-o-meter's shared pieces for DomSimulation scenes (the
 * Prologue and the Epilogue): the cards (flame, moong seed, salt crystal, mule,
 * dahi, virus, robot vacuum, monsoon cloud, and the edge cards), what each does on
 * the seven-signs checklist, and each one's six arrows of the loop. Colours are
 * var(--sim-*) only. Not a scene: no class export.
 */
import { esc } from 'simulations/base/SimUi.js';

export const SIGNS = ['eats', 'breathes', 'grows', 'moves', 'responds', 'reproduces', 'dies'];

/**
 * yes/no on each sign, as a careful observer would mark the thing in front of them
 * (the flame "eats" oil and "breathes" air; the dry seed in the dabba does none).
 */
export const CARDS = {
  flame: { name: 'a candle flame', signs: [1, 1, 1, 1, 1, 1, 1] },
  seed: { name: 'a moong seed from the dabba', short: 'moong seed', signs: [0, 0, 0, 0, 0, 0, 0] },
  salt: { name: 'a salt crystal growing in brine', short: 'salt crystal', signs: [0, 0, 1, 0, 0, 1, 0] },
  mule: { name: 'a mule', signs: [1, 1, 1, 1, 1, 0, 1] },
  dahi: { name: 'a bowl of dahi', short: 'dahi', signs: [1, 1, 1, 0, 1, 1, 1] },
  virus: { name: 'a virus', signs: [0, 0, 0, 0, 0, 1, 0] },
  robot: { name: 'a robot vacuum cleaner', short: 'robot vacuum', signs: [1, 0, 0, 1, 1, 0, 0] },
  cloud: { name: 'a monsoon cloud', short: 'monsoon cloud', signs: [1, 0, 1, 1, 0, 1, 1] },
  dryseed: { name: 'a dry seed in a dabba', short: 'dry seed' },
  machine: { name: 'a machine, not yet built, that copies itself', short: 'unbuilt machine' },
  boiled: { name: 'a boiled seed', short: 'boiled seed' },
};
export const EIGHT = ['flame', 'seed', 'salt', 'mule', 'dahi', 'virus', 'robot', 'cloud'];

/** The loop's six arrows, and each card's state on them: on, off, loan (borrowed), pause, maybe. */
export const ARROWS = ['a wall', 'energy caught in steps', 'a tape', 'machines built from the tape', 'copying', 'a kind that changes'];
export const LOOP = {
  flame: { arrows: ['off', 'off', 'off', 'off', 'off', 'off'], verdict: 'not alive', note: 'energy falling, and nothing else' },
  seed: { arrows: ['on', 'on', 'on', 'on', 'on', 'on'], verdict: 'alive', note: 'every arrow' },
  salt: { arrows: ['off', 'off', 'off', 'off', 'off', 'off'], verdict: 'not alive', note: 'a pattern repeating; no tape, no fire' },
  mule: { arrows: ['on', 'on', 'on', 'on', 'off', 'off'], verdict: 'open', note: 'full loops in its cells; its line does not continue' },
  dahi: { arrows: ['on', 'on', 'on', 'on', 'on', 'on'], verdict: 'alive', note: 'full of bacteria, each a closed loop' },
  virus: { arrows: ['loan', 'loan', 'on', 'loan', 'on', 'on'], verdict: 'open', note: 'a tape in a coat; the rest on loan from a cell' },
  robot: { arrows: ['off', 'off', 'off', 'off', 'off', 'off'], verdict: 'not alive', note: 'a program and a battery; no copying, no kind' },
  cloud: { arrows: ['off', 'off', 'off', 'off', 'off', 'off'], verdict: 'not alive', note: 'a pattern of water and air' },
  dryseed: { arrows: ['pause', 'pause', 'pause', 'pause', 'pause', 'pause'], verdict: 'open', note: 'every arrow there, every arrow paused' },
  machine: { arrows: ['maybe', 'maybe', 'maybe', 'maybe', 'maybe', 'maybe'], verdict: 'open', note: 'if built, every arrow, and no carbon at all' },
  boiled: { arrows: ['off', 'off', 'on', 'off', 'off', 'off'], verdict: 'not alive', note: 'the tape, machines unfolded; the rest empty' },
};

const S = (body) => `<svg class="ak-art" viewBox="0 0 100 80" aria-hidden="true">${body}</svg>`;

/** Flat two-tone drawings for each card. */
export const ART = {
  flame: S(`<rect class="ak-f-wax" x="40" y="44" width="20" height="30" rx="4"/>
    <path class="ak-f-out" d="M50 8 Q66 30 60 40 Q56 48 50 48 Q44 48 40 40 Q34 30 50 8Z"/>
    <path class="ak-f-in" d="M50 22 Q58 34 55 40 Q53 44 50 44 Q47 44 45 40 Q42 34 50 22Z"/>`),
  seed: S(`<ellipse class="ak-shade" cx="50" cy="48" rx="26" ry="18"/><ellipse class="ak-seed" cx="50" cy="44" rx="26" ry="18"/>
    <ellipse class="ak-shine" cx="41" cy="37" rx="8" ry="4"/><rect class="ak-hilum" x="50" y="52" width="14" height="4" rx="2"/>`),
  dryseed: S(`<rect class="ak-tin" x="18" y="24" width="64" height="46" rx="8"/><rect class="ak-tinlid" x="14" y="18" width="72" height="10" rx="4"/>
    <ellipse class="ak-seed" cx="40" cy="50" rx="10" ry="7"/><ellipse class="ak-seed" cx="58" cy="54" rx="10" ry="7"/><ellipse class="ak-seed" cx="50" cy="42" rx="10" ry="7"/>`),
  boiled: S(`<ellipse class="ak-shade" cx="50" cy="48" rx="28" ry="19"/><ellipse class="ak-seed ak-seed--boiled" cx="50" cy="44" rx="28" ry="19"/>
    <path class="ak-steam" d="M40 16 q4 -5 0 -10 M52 18 q4 -5 0 -10 M64 16 q4 -5 0 -10"/>`),
  salt: S(`<ellipse class="ak-dish" cx="50" cy="64" rx="40" ry="10"/>
    <path class="ak-salt" d="M36 58 L36 34 L50 26 L64 34 L64 58 Z"/><path class="ak-salt-hi" d="M36 34 L50 42 L64 34 L50 26Z"/>`),
  mule: S(`<rect class="ak-mule" x="24" y="30" width="46" height="24" rx="10"/><rect class="ak-mule" x="62" y="18" width="18" height="24" rx="7"/>
    <path class="ak-mule-ear" d="M66 18 L63 4 L70 14Z M76 18 L79 4 L72 14Z"/>
    <rect class="ak-mule-leg" x="28" y="50" width="7" height="22" rx="3"/><rect class="ak-mule-leg" x="58" y="50" width="7" height="22" rx="3"/>
    <circle class="ak-eye" cx="73" cy="28" r="2.4"/>`),
  dahi: S(`<path class="ak-bowl" d="M16 38 L84 38 Q80 70 50 70 Q20 70 16 38Z"/><ellipse class="ak-dahi" cx="50" cy="38" rx="34" ry="8"/>
    <circle class="ak-bug" cx="40" cy="38" r="2.5"/><circle class="ak-bug" cx="56" cy="36" r="2.5"/><circle class="ak-bug" cx="62" cy="40" r="2.5"/>`),
  virus: S(`<g class="ak-virus-spikes"><path d="M50 12 L50 22 M50 58 L50 68 M22 40 L32 40 M68 40 L78 40 M30 20 L37 27 M63 53 L70 60 M70 20 L63 27 M37 53 L30 60"/></g>
    <circle class="ak-virus" cx="50" cy="40" r="18"/><path class="ak-virus-tape" d="M42 36 q4 -6 8 0 q4 6 8 0"/>`),
  robot: S(`<ellipse class="ak-shade" cx="50" cy="56" rx="34" ry="12"/><ellipse class="ak-robot" cx="50" cy="50" rx="34" ry="14"/>
    <ellipse class="ak-robot-top" cx="50" cy="46" rx="22" ry="7"/><circle class="ak-robot-led" cx="50" cy="45" r="3"/>`),
  cloud: S(`<path class="ak-cloud" d="M22 56 Q10 56 12 44 Q14 34 26 36 Q28 22 44 24 Q52 12 66 20 Q84 20 82 36 Q92 40 88 50 Q84 58 72 56Z"/>
    <path class="ak-rain" d="M32 64 l-3 8 M48 64 l-3 8 M64 64 l-3 8"/>`),
  machine: S(`<rect class="ak-mach" x="24" y="22" width="52" height="40" rx="8" stroke-dasharray="6 5"/>
    <circle class="ak-gear" cx="42" cy="42" r="9"/><circle class="ak-gear" cx="60" cy="42" r="7"/><path class="ak-plug" d="M76 42 L90 42 M88 36 L88 48"/>`),
};

/** A card: art, name, and a slot the scene fills (verdict, ticks). */
export function cardHtml(id, o = {}) {
  const c = CARDS[id];
  return `<button type="button" class="sim-card ak-card${o.cls ? ` ${o.cls}` : ''}" data-card="${id}" aria-label="${esc(c.name)}">
    ${ART[id]}
    <span class="ak-name">${esc(c.short ?? c.name.replace(/^an? /, ''))}</span>
    <span class="ak-slot"></span>
  </button>`;
}

/**
 * A tick and a cross drawn as SVG paths, not as the characters U+2713 and U+2717.
 * Those live in the dingbats block, and a font stack with no glyph for them draws an
 * empty box: p00 hit exactly that live, with the leader pills on
 * L00-01-03/SeedRaceScene-results coming out as tofu until that scene drew its own
 * tick as a path. Drawn here, every scene that mounts an Alive board is safe whatever
 * the device's fonts cover. `currentColor` keeps the ink matching the badge it sits
 * in, and the badges carry their own aria-label, so the SVG is aria-hidden.
 */
const GLYPH = (d) => `<svg class="ak-glyph" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"`
  + ` fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">`
  + `<path d="${d}"/></svg>`;
export const TICK_SVG = GLYPH('M5 12.5 L10 17.5 L19 7');
export const CROSS_SVG = GLYPH('M6.5 6.5 L17.5 17.5 M17.5 6.5 L6.5 17.5');

/** The seven signs as a checklist for one card; `upto` rows revealed. */
export function signsHtml(id, upto = 7) {
  const c = CARDS[id];
  return `<ul class="ak-signs">${SIGNS.map((s, i) => {
    const yes = c.signs?.[i];
    const shown = i < upto;
    return `<li class="ak-sign${shown ? ' ak-sign--shown' : ''}" style="--i:${i}"><span>${s}</span>
      <b class="ak-mark ak-mark--${yes ? 'yes' : 'no'}" role="img" aria-label="${yes ? 'yes' : 'no'}">${yes ? TICK_SVG : CROSS_SVG}</b></li>`;
  }).join('')}</ul>`;
}

/** The six loop arrows for one card, with their states. */
export function arrowsHtml(id) {
  const L = LOOP[id];
  const word = { on: 'yes', off: 'no', loan: 'borrowed', pause: 'paused', maybe: 'if built' };
  return `<ul class="ak-arrows">${ARROWS.map((a, i) => `<li class="ak-arrow ak-arrow--${L.arrows[i]}" style="--i:${i}">
      <span class="ak-arrow__dot" aria-hidden="true"></span><span>${esc(a)}</span><b>${word[L.arrows[i]]}</b></li>`).join('')}</ul>`;
}

export function verdictHtml(id, o = {}) {
  const v = LOOP[id].verdict;
  if (o.badge) {
    const g = { alive: TICK_SVG, 'not alive': CROSS_SVG, open: '?' }[v];
    return `<span class="ak-badge ak-verdict--${v.replace(' ', '-')}" aria-label="${v}">${g}</span>`;
  }
  return `<span class="sim-tag ak-verdict ak-verdict--${v.replace(' ', '-')}">${v}</span>`;
}

export const ALIVE_CSS = `
.ak-card {
  display: flex; flex-direction: column; align-items: center; gap: var(--sim-space-1);
  padding: var(--sim-space-2); min-width: 0; cursor: pointer;
  font: inherit; color: inherit; text-align: center;
  transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1), border-color 0.2s;
}
.ak-card:hover { transform: translateY(-2px); }
.ak-card--sel { border-color: var(--sim-accent); box-shadow: 0 var(--sim-lift) 0 var(--sim-accent); }
.ak-card--bad { border-color: var(--sim-bad); box-shadow: 0 var(--sim-lift) 0 var(--sim-bad); }
.ak-card--good { border-color: var(--sim-good); box-shadow: 0 var(--sim-lift) 0 var(--sim-good); }
.ak-art { width: 100%; max-width: 88px; height: auto; display: block; }
.ak-name { font-size: var(--sim-text-sm); font-weight: 800; line-height: 1.15; min-height: 2.3em; display: grid; place-items: center; }
.ak-slot:empty { display: none; }

.ak-shade { fill: color-mix(in oklab, var(--sim-chloro) 55%, var(--sim-bg-deep)); }
.ak-seed { fill: var(--sim-chloro); }
.ak-seed--boiled { fill: color-mix(in oklab, var(--sim-chloro) 45%, var(--sim-waste)); }
.ak-shine { fill: color-mix(in oklab, var(--sim-chloro) 40%, var(--sim-label)); opacity: 0.7; }
.ak-hilum { fill: color-mix(in oklab, var(--sim-chloro) 25%, var(--sim-label)); }
.ak-steam { fill: none; stroke: var(--sim-label-muted); stroke-width: 3; stroke-linecap: round; }
.ak-tin { fill: color-mix(in oklab, var(--sim-label-muted) 55%, var(--sim-bg-surface)); }
.ak-tinlid { fill: var(--sim-label-muted); }
.ak-f-wax { fill: var(--sim-series-2); }
.ak-f-out { fill: var(--sim-flame); }
.ak-f-in { fill: var(--sim-warning); }
.ak-dish { fill: color-mix(in oklab, var(--sim-glass) 50%, var(--sim-bg-surface)); }
.ak-salt { fill: color-mix(in oklab, var(--sim-glass) 55%, var(--sim-label-muted)); }
.ak-salt-hi { fill: var(--sim-label); opacity: 0.8; }
.ak-mule, .ak-mule-ear, .ak-mule-leg { fill: color-mix(in oklab, var(--sim-wedge) 45%, var(--sim-waste)); }
.ak-eye { fill: var(--sim-bg-deep); }
.ak-bowl { fill: var(--sim-series-8); }
.ak-dahi { fill: color-mix(in oklab, var(--sim-label) 80%, var(--sim-glucose)); }
.ak-bug { fill: var(--sim-series-5); }
.ak-virus { fill: var(--sim-series-4); }
.ak-virus-spikes path { stroke: var(--sim-series-4); stroke-width: 4; stroke-linecap: round; fill: none; }
.ak-virus-tape { fill: none; stroke: var(--sim-bg-deep); stroke-width: 3; stroke-linecap: round; }
.ak-robot { fill: var(--sim-series-1); }
.ak-robot-top { fill: color-mix(in oklab, var(--sim-series-1) 50%, var(--sim-label)); }
.ak-robot-led { fill: var(--sim-good); }
.ak-cloud { fill: color-mix(in oklab, var(--sim-label-muted) 50%, var(--sim-label)); }
.ak-rain { stroke: var(--sim-water); stroke-width: 3; stroke-linecap: round; }
.ak-mach { fill: none; stroke: var(--sim-label-muted); stroke-width: 3; }
.ak-gear { fill: none; stroke: var(--sim-series-2); stroke-width: 4; stroke-dasharray: 4 3; }
.ak-plug { stroke: var(--sim-label-muted); stroke-width: 3; stroke-linecap: round; }

.ak-signs, .ak-arrows { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; width: 100%; }
.ak-sign, .ak-arrow {
  display: flex; align-items: center; gap: var(--sim-space-2);
  padding: 3px var(--sim-space-2); border-radius: var(--sim-radius-sm);
  background: var(--sim-surface-raised); font-size: var(--sim-text-sm); font-weight: 700;
}
.ak-sign span, .ak-arrow span:not(.ak-arrow__dot) { flex: 1 1 auto; min-width: 0; }
.ak-sign { opacity: 0.25; }
.ak-sign--shown { opacity: 1; animation: ak-in 0.3s ease both; animation-delay: calc(var(--i) * 0.12s); }
.ak-mark { width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; color: var(--sim-bg-deep); font-size: var(--sim-text-sm); }
.ak-mark--yes { background: var(--sim-good); }
.ak-mark--no { background: var(--sim-bad); }
.ak-arrow { animation: ak-in 0.3s ease both; animation-delay: calc(var(--i) * 0.08s); }
.ak-arrow b { font-size: var(--sim-text-sm); white-space: nowrap; }
.ak-badge { width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; font-weight: 800; font-size: var(--sim-text-md); }
.ak-arrow__dot { width: 14px; height: 14px; border-radius: 50%; border: 3px solid var(--sim-label-muted); flex: none; }
.ak-arrow--on .ak-arrow__dot { background: var(--sim-good); border-color: var(--sim-good); }
.ak-arrow--loan .ak-arrow__dot { border-color: var(--sim-warning); border-style: dashed; }
.ak-arrow--pause .ak-arrow__dot { background: color-mix(in oklab, var(--sim-good) 40%, var(--sim-bg-surface)); border-color: var(--sim-good); }
.ak-arrow--maybe .ak-arrow__dot { border-color: var(--sim-accent); border-style: dotted; }
.ak-verdict { font-weight: 800; }
.ak-verdict--alive { background: var(--sim-good); color: var(--sim-bg-deep); border-color: var(--sim-good); }
.ak-verdict--not-alive { background: var(--sim-label-muted); color: var(--sim-bg-deep); border-color: var(--sim-label-muted); }
.ak-verdict--open { background: var(--sim-warning); color: var(--sim-bg-deep); border-color: var(--sim-warning); }
@keyframes ak-in { from { transform: translateY(6px); opacity: 0; } to { transform: none; opacity: 1; } }
`;

// -- Kabir's turn (L00-01-01 s02): the card that breaks the learner's rule ------

/** What Kabir says his flame does, sign by sign (from the first night, L00-01-01 s01). */
const FLAME_DOES = {
  eats: 'eats oil', breathes: 'breathes air', grows: 'grows when Ajji adds oil', moves: 'moves',
  responds: 'leans away from the wind', reproduces: 'made a baby', dies: 'dies under a glass',
};
const SALT_DOES = { grows: 'grows in the saucer', reproduces: 'makes new little crystals' };
const BASE_VERB = { eats: 'eat', breathes: 'breathe', grows: 'grow', moves: 'move', responds: 'respond', reproduces: 'reproduce', dies: 'die' };
// Kabir reaches for the most surprising card first; he avoids a card he has already played.
const KABIR_ORDER = ['salt', 'flame', 'seed', 'mule', 'cloud', 'robot', 'virus', 'dahi'];

/** Does the rule (one or two signs, sign2 'none' for one) call this card alive? */
export function ruleSays(id, sign1, sign2 = 'none') {
  const s = CARDS[id].signs;
  return !!(s[SIGNS.indexOf(sign1)] && (sign2 === 'none' || s[SIGNS.indexOf(sign2)]));
}

/**
 * Kabir's card against a rule and a sort (where: card id -> 'alive' | 'not' | 'table').
 * Returns { card, mood, line, fits } or null while a card is still unsorted.
 * A breaker is a card where the rule and the sort disagree. When none disagrees,
 * the sort must have put the seed with the not-alive cards (every rule passes the
 * flame and fails the dry seed), and Kabir plays the seed anyway: it sprouts.
 */
export function breakerFor(sign1, sign2, where, played = []) {
  if (EIGHT.some((id) => where[id] !== 'alive' && where[id] !== 'not')) return null;
  const signs = sign2 === 'none' || sign2 === sign1 ? [sign1] : [sign1, sign2];
  const off = KABIR_ORDER.filter((id) => ruleSays(id, sign1, sign2) !== (where[id] === 'alive'));
  if (!off.length) {
    return { card: 'seed', mood: 'proud', fits: true,
      line: 'Your rule says my flame is alive. It also says the seed is not. Plant the seed and wait a week.' };
  }
  const card = off.find((id) => !played.includes(id)) || off[0];
  const short = CARDS[card].short ?? CARDS[card].name.replace(/^an? /, '');
  if (ruleSays(card, sign1, sign2)) {
    if (card === 'flame') return { card, mood: 'proud', line: `My flame ${signs.map((s) => FLAME_DOES[s]).join(' and it ')}! Your rule says it is alive.` };
    if (card === 'salt') return { card, mood: 'grin', line: `The salt crystal ${signs.map((s) => SALT_DOES[s]).join(' and it ')}. Your rule says it is alive!` };
    return { card, mood: 'grin', line: `The ${short} passes your rule. So the ${short} is alive?` };
  }
  if (card === 'seed') return { card, mood: 'think', line: 'The dry seed does none of that. Is it still alive?' };
  if (card === 'mule') return { card, mood: 'grin', line: 'A mule cannot have babies. Your rule says a mule is not alive!' };
  const miss = signs.find((s) => !CARDS[card].signs[SIGNS.indexOf(s)]);
  const subj = card === 'dahi' ? 'Dahi does' : `The ${short} does`;
  return { card, mood: 'grin', line: `${subj} not ${BASE_VERB[miss]}. Your rule says it is not alive!` };
}
