# 🌊 Tide Words

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?ref=1g1wfec7)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ikbal1309/word-game-makefun/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?ref=1g1wfec7)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ikbal1309/word-game-makefun/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?ref=1g1wfec7)

A word game built for make.fun's **"Build a Word Game People Want to Play"** bounty ($100 in USDC).

## The game

Letters wash ashore on the tide — and the tide always takes them back. Spell real words from the letters on the sand **before they drift away**. Every word you bank pulls fresh letters in with the next wave.

**The twist:** the board is alive. Every 20 seconds a big wave sweeps the oldest letters away and washes in fresh ones, so the letters you need are always on a timer. Golden letters are worth double, and the Tide Letter doubles any word that uses it.

## How to play

- Click letter tiles (or type on your keyboard) to build a word, then press **Enter** or **Submit**. Words must be 3+ letters and in the dictionary.
- Click a letter in your word to take it back; **Backspace** removes the last letter.
- Longer words score much more: 3 letters = 30, 4 = 60, 5 = 100, 6 = 150, 7+ = 210+. Streaks add +10 per word in a row.
- You have **90 seconds**. When the tide comes in, the round ends.

## Controls

- Mouse: click tiles & buttons
- Keyboard: type letters, **Enter** submit, **Backspace** undo

## Run it

No install, no network. Serve the `game/` folder with any static server and open `index.html` in desktop Chrome:

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

## Files

- `game/index.html` — the page (rules, controls and the twist are shown in-game)
- `game/src/main.js` — screens, input and rendering
- `game/src/tide.js` — the tide engine: clock, waves, letter drift
- `game/src/words.js` — dictionary, letter bag and scoring
- `main.ts` — hands the game in to make.fun (copies `game/` + `screenshots/`, writes `dossier.json`)
- `screenshots/` — real renders of the game: how-to-play, a round in progress, the end of a round

## License

MIT — see [LICENSE](LICENSE).
