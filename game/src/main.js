// main.js — Tide Words: wires the tide engine to the DOM, runs the screens
// (start / play / end), handles mouse + keyboard input, and renders the
// deterministic ?shot=start|play|end states the screenshots are taken from.

import { isWord, scoreWord } from './words.js';
import { createGame, tick, washIn, ROUND_SECONDS } from './tide.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);

let game = createGame(seed);
let picked = [];          // tile ids in the order the player picked them
let timer = null;
let lastTick = 0;

const shore = $('shore');

function tileEl(tile) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'tile' + (tile.golden ? ' golden' : '') + (tile.tideLetter ? ' tideletter' : '');
  b.textContent = tile.letter;
  b.dataset.id = String(tile.id);
  b.style.left = `calc(${tile.x}% - 28px)`;
  b.style.top = `calc(${tile.y}% - 28px)`;
  b.style.setProperty('--bob', `${Math.sin(tile.bobPhase + game.elapsed * 1.4) * 3}px`);
  b.title = tile.golden ? 'Golden letter — double points' : (tile.tideLetter ? `Tide letter ${game.tideLetter} — doubles the word` : 'Letter');
  b.addEventListener('click', () => pickTile(tile.id));
  return b;
}

function renderShore() {
  shore.querySelectorAll('.tile').forEach((el) => el.remove());
  for (const tile of game.tiles) shore.appendChild(tileEl(tile));
}

function renderWord() {
  const word = $('word');
  word.querySelectorAll('.slot').forEach((el) => el.remove());
  for (const id of picked) {
    const tile = game.tiles.find((t) => t.id === id);
    const slot = document.createElement('div');
    slot.className = 'slot' + ((tile && (tile.golden || tile.tideLetter)) ? ' gold' : '');
    slot.textContent = tile ? tile.letter : '?';
    slot.title = 'Click to take this letter back';
    slot.style.cursor = 'pointer';
    slot.addEventListener('click', () => unpickTile(id));
    word.appendChild(slot);
  }
  $('submitBtn').disabled = picked.length < 3;
}

function renderHud() {
  $('score').textContent = String(game.score);
  $('words').textContent = String(game.wordsFound.length);
  $('best').textContent = game.bestWord || '—';
  $('streak').textContent = String(game.streak);
  $('time').textContent = String(Math.ceil(game.timeLeft));
  $('tidefill').style.width = `${(game.timeLeft / ROUND_SECONDS) * 100}%`;
}

function renderLog() {
  const log = $('log');
  log.querySelectorAll('.chip').forEach((el) => el.remove());
  for (const w of game.wordsFound.slice(-10)) {
    const chip = document.createElement('span');
    chip.className = 'chip';
    chip.textContent = `${w.word} +${w.points}`;
    log.appendChild(chip);
  }
}

function say(text, good) {
  const msg = $('msg');
  msg.textContent = text;
  msg.className = good ? 'good' : '';
  $('status').textContent = text;
}

function pickTile(id) {
  if (game.over || !game.started) return;
  const tile = game.tiles.find((t) => t.id === id);
  if (!tile || picked.includes(id)) return;
  picked.push(id);
  document.querySelector(`.tile[data-id="${id}"]`)?.classList.add('used');
  renderWord();
}

function unpickTile(id) {
  picked = picked.filter((x) => x !== id);
  document.querySelector(`.tile[data-id="${id}"]`)?.classList.remove('used');
  renderWord();
}

function clearPick() {
  for (const id of picked) document.querySelector(`.tile[data-id="${id}"]`)?.classList.remove('used');
  picked = [];
  renderWord();
}

function submitWord() {
  if (game.over || !game.started || picked.length < 3) return;
  const word = picked.map((id) => game.tiles.find((t) => t.id === id).letter).join('');
  if (!isWord(word)) {
    $('word').classList.add('shake');
    setTimeout(() => $('word').classList.remove('shake'), 320);
    game.streak = 0;
    say(`"${word}" is not in the dictionary — streak lost.`, false);
    renderHud();
    return;
  }
  let points = scoreWord(word.length);
  const used = picked.map((id) => game.tiles.find((t) => t.id === id));
  const golden = used.some((t) => t.golden);
  const tide = used.some((t) => t.tideLetter);
  if (golden) points *= 2;
  if (tide) points *= 2;
  points += game.streak * 10;
  game.score += points;
  game.streak += 1;
  game.wordsFound.push({ word, points });
  if (!game.bestWord || word.length > game.bestWord.length) game.bestWord = word;
  const swept = washIn(game, picked.length);
  void swept;
  picked = [];
  renderShore();
  renderWord();
  renderHud();
  renderLog();
  say(`"${word}" +${points}${golden ? ' ⭐ golden!' : ''}${tide ? ' 🌊 tide letter!' : ''} — fresh letters wash in!`, true);
}

function endRound() {
  game.over = true;
  clearInterval(timer);
  $('finalScore').textContent = `Score: ${game.score}  ·  ${game.wordsFound.length} words`;
  const best = game.bestWord ? `Best word: ${game.bestWord}. ` : '';
  $('finalStats').textContent = `${best}The tide took the rest of the letters.`;
  $('finalWords').textContent = game.wordsFound.length
    ? 'Your words: ' + game.wordsFound.map((w) => `${w.word} (+${w.points})`).join(', ')
    : 'No words banked this round — the tide waits for no one.';
  $('endScreen').hidden = false;
  say('Round over — the tide came in!', false);
}

function startRound() {
  game.started = true;
  $('startScreen').style.display = 'none';
  $('endScreen').hidden = true;
  lastTick = performance.now();
  clearInterval(timer);
  timer = setInterval(() => {
    const now = performance.now();
    const dt = (now - lastTick) / 1000;
    lastTick = now;
    const event = tick(game, dt);
    if (event === 'wave') {
      washIn(game, 4);
      renderShore();
      say('🌊 Big wave! Old letters swept away, fresh ones wash in.', true);
    } else if (event === 'over') {
      renderHud();
      endRound();
      return;
    }
    renderHud();
    // Gentle bobbing of the tiles.
    shore.querySelectorAll('.tile').forEach((el) => {
      const tile = game.tiles.find((t) => t.id === Number(el.dataset.id));
      if (tile) el.style.setProperty('--bob', `${Math.sin(tile.bobPhase + game.elapsed * 1.4) * 3}px`);
    });
  }, 200);
}

function showHow() {
  $('startScreen').style.display = 'flex';
}

$('playBtn').addEventListener('click', startRound);
$('againBtn').addEventListener('click', () => {
  game = createGame((Math.random() * 1e9) | 0);
  picked = [];
  renderShore(); renderWord(); renderHud(); renderLog();
  say('', false);
  startRound();
});
$('submitBtn').addEventListener('click', submitWord);
$('clearBtn').addEventListener('click', clearPick);
$('howBtn').addEventListener('click', showHow);
$('endHowBtn').addEventListener('click', showHow);

document.addEventListener('keydown', (e) => {
  if (!game.started || game.over) {
    if (e.key === 'Enter' && $('startScreen').style.display !== 'none') startRound();
    return;
  }
  if (e.key === 'Enter') submitWord();
  else if (e.key === 'Backspace') {
    const last = picked[picked.length - 1];
    if (last !== undefined) unpickTile(last);
    e.preventDefault();
  } else if (/^[a-zA-Z]$/.test(e.key)) {
    const letter = e.key.toUpperCase();
    const tile = game.tiles.find((t) => t.letter === letter && !picked.includes(t.id));
    if (tile) pickTile(tile.id);
  }
});

// ---- deterministic screenshot states (?shot=start|play|end) ----
function seedDemoPlay() {
  // Play a few real words through the real submit path so the play shot
  // shows a lived-in board: score, found words and fresh tiles. Try a list
  // of common words and bank the first three the hand can spell.
  const demo = ['SEA', 'SAND', 'WAVE', 'TIDE', 'RED', 'END', 'AIR', 'RAIN', 'SUN', 'TEA', 'EAT', 'NET', 'PEN', 'AND', 'ARE', 'DAY', 'MAP', 'JUMP', 'PLAY'];
  let banked = 0;
  for (const word of demo) {
    if (banked >= 3) break;
    const ids = [];
    let ok = true;
    for (const ch of word) {
      const tile = game.tiles.find((t) => t.letter === ch && !ids.includes(t.id));
      if (!tile) { ok = false; break; }
      ids.push(tile.id);
    }
    if (!ok) continue;
    picked = ids;
    submitWord();
    banked++;
  }
  // Leave one word half-built in the tray so the shot shows the word in progress.
  for (const word of demo) {
    const ids = [];
    let ok = true;
    for (const ch of word) {
      const tile = game.tiles.find((t) => t.letter === ch && !ids.includes(t.id) && !picked.includes(t.id));
      if (!tile) { ok = false; break; }
      ids.push(tile.id);
    }
    if (!ok) continue;
    for (const id of ids) pickTile(id);
    break;
  }
  game.timeLeft = 62;
  game.elapsed = ROUND_SECONDS - 62;
}

if (shot === 'play' || shot === 'end') {
  game.started = true;
  $('startScreen').style.display = 'none';
  seedDemoPlay();
  if (shot === 'end') endRound();
  else say('Click letters to spell a word — the tide is coming!', true);
}

renderShore();
renderWord();
renderHud();
renderLog();
