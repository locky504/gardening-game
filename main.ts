// Seasons in Bloom — hand-in program for make.fun's gardening bounty (Node 22, stdlib only).
//
// The entry is the static game in game/ beside this file. This program copies game/ and
// screenshots/ into the output directory (/output in the grader, MAKEFUN_OUTPUT_DIR locally)
// and writes dossier.json there with the vendored make.fun library, so the judge's summary is
// built from exactly the files being handed in. Both grader runs must produce identical bytes,
// so nothing here reads the clock, the network or any random source.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps the sealed scorer applies; text_max_bytes is the one that shapes dossier.json's bytes,
// the rest make this program refuse an entry the scorer would refuse anyway.
const scorerCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntryFiles(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  const shots = join(repoRoot, 'screenshots');
  if (existsSync(shots)) cpSync(shots, join(outputDir, 'screenshots'), { recursive: true });
}

function writeDossier(): number {
  const dossier = buildDossier(outputDir, scorerCaps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  return Buffer.byteLength(dossier);
}

copyEntryFiles();
try {
  const bytes = writeDossier();
  console.log(`Seasons in Bloom: game/, screenshots/ and dossier.json (${bytes} bytes) written to ${outputDir}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('Seasons in Bloom: dossier refused —', err.message);
  console.error('Fix the named file, then run: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts');
  process.exitCode = 1;
}
