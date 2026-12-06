// Tide Words — the hand-in program for the make.fun word-game bounty.
//
// What it does, in three moves: stage the playable game and its
// screenshots into the output folder, ask the house library to build
// the dossier from what landed there, and save that dossier next to
// them. Nothing here fetches anything from the network; the game is
// plain files and the dossier is derived from those files alone.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";
import type { DossierCaps } from "./vendor/makefun-game.ts";

// The folder this file lives in is the repository root: the game and
// the screenshots sit beside it.
const repoRoot = fileURLToPath(new URL(".", import.meta.url));

// The grader hands us /output; outside the grader, MAKEFUN_OUTPUT_DIR
// lets us point the same program at a scratch folder instead.
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The bounty gate's caps, exactly as the competition states them:
// the dossier text stays under 160 KiB, at most four screenshots of
// at most 256 KiB each, and game/ stays under 993 entries / 48 MiB
// with no path longer than 1000 UTF-8 bytes. buildDossier enforces
// all of them, so a hand-in that breaks one fails here, loudly,
// instead of silently reaching the judge.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Copy one top-level folder (game/ or screenshots/) into the output
// folder when it is there; skip it quietly when it is not, and let
// buildDossier complain if something it needs turns out missing.
function stageFolder(name: string): void {
  const from = join(repoRoot, name);
  if (!existsSync(from)) return;
  cpSync(from, join(outDir, name), { recursive: true });
}

// Stage, build, save. A DossierError means the hand-in itself is
// invalid (a missing index.html, a shot over its cap, a game past its
// limits): print the library's message and leave with code 1 so the
// failure is visible instead of a half-written output folder.
function handIn(): void {
  mkdirSync(outDir, { recursive: true });
  stageFolder("game");
  stageFolder("screenshots");
  let dossier: Uint8Array;
  try {
    dossier = buildDossier(outDir, caps);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`dossier refused: ${err.message}`);
      process.exit(1);
    }
    throw err;
  }
  const target = join(outDir, "dossier.json");
  writeFileSync(target, dossier);
  console.log(`wrote ${target} (${dossier.length} bytes)`);
}

handIn();
