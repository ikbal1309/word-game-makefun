// tide.js — the tide engine of Tide Words: the clock, the waves that sweep
// old letters away and wash fresh ones in, and where each letter sits on
// the sand. Pure state + small helpers; main.js owns the DOM.

import { drawHand, drawLetter } from './words.js';

export const ROUND_SECONDS = 90;
export const WAVE_EVERY_SECONDS = 20;
export const HAND_SIZE = 12;

/** A tiny seeded RNG (mulberry32) so ?shot= screenshots are deterministic. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One letter tile on the shore. */
export function makeTile(letter, index, rng, golden) {
  return {
    id: index,
    letter,
    golden: !!golden,
    tideLetter: false,
    // Drift: each tile bobs on its own little patch of sand.
    x: 4 + rng() * 88,          // percent across the shore
    y: 6 + rng() * 62,          // percent down the shore
    bobPhase: rng() * Math.PI * 2,
    bornAt: 0,                  // seconds into the round when it washed in
  };
}

export function createGame(seed) {
  const rng = makeRng(seed);
  const tideLetter = 'AEIOU'[Math.floor(rng() * 5)];
  const tiles = drawHand(HAND_SIZE, rng).map((letter, i) => makeTile(letter, i, rng, false));
  // One golden tile per hand, worth double points.
  tiles[Math.floor(rng() * tiles.length)].golden = true;
  tiles.forEach((t) => { if (t.letter === tideLetter) t.tideLetter = true; });
  return {
    seed,
    rng,
    tideLetter,
    tiles,
    nextId: HAND_SIZE,
    score: 0,
    wordsFound: [],
    bestWord: '',
    streak: 0,
    timeLeft: ROUND_SECONDS,
    elapsed: 0,
    nextWaveIn: WAVE_EVERY_SECONDS,
    over: false,
    started: false,
  };
}

/** Wash in `count` fresh letters, replacing the oldest tiles first. */
export function washIn(game, count) {
  // Oldest tiles (lowest bornAt, then lowest id) get swept away.
  const sorted = [...game.tiles].sort((a, b) => (a.bornAt - b.bornAt) || (a.id - b.id));
  const swept = sorted.slice(0, count);
  const sweptIds = new Set(swept.map((t) => t.id));
  game.tiles = game.tiles.filter((t) => !sweptIds.has(t.id));
  const fresh = drawHand(count, game.rng);
  fresh.forEach((letter) => {
    const tile = makeTile(letter, game.nextId++, game.rng, false);
    tile.bornAt = game.elapsed;
    game.tiles.push(tile);
  });
  // Keep exactly one golden tile on the sand.
  if (!game.tiles.some((t) => t.golden)) {
    game.tiles[Math.floor(game.rng() * game.tiles.length)].golden = true;
  }
  // Never strand the player without vowels: swap a consonant for a vowel.
  const VOWELS = 'AEIOU';
  let vowels = game.tiles.filter((t) => VOWELS.includes(t.letter)).length;
  while (vowels < 2) {
    const idx = game.tiles.findIndex((t) => !VOWELS.includes(t.letter) && !t.golden);
    if (idx === -1) break;
    game.tiles[idx].letter = VOWELS[Math.floor(game.rng() * VOWELS.length)];
    vowels++;
  }
  game.tiles.forEach((t) => { t.tideLetter = t.letter === game.tideLetter; });
  return swept.length;
}

/** Advance the clock by dt seconds; returns 'wave' when a big wave rolls in. */
export function tick(game, dt) {
  if (game.over) return null;
  game.elapsed += dt;
  game.timeLeft = Math.max(0, ROUND_SECONDS - game.elapsed);
  game.nextWaveIn -= dt;
  if (game.timeLeft <= 0) {
    game.over = true;
    return 'over';
  }
  if (game.nextWaveIn <= 0) {
    game.nextWaveIn = WAVE_EVERY_SECONDS;
    return 'wave';
  }
  return null;
}
