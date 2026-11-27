// Hand-in program for the turkey escape bounty. Node 22 runs this file as-is.
// It stages the static game and the screenshots in the output directory, then
// asks the vendored kit library to emit the canonical dossier. No fetch, no
// dependency install, no clock reads: two runs write identical bytes.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Copy the two deliverable trees, then write the dossier from what actually
// landed in the output directory. Re-running over an old output is harmless.
function stageEntry() {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(here, 'game'), join(outputDir, 'game'), { recursive: true });
  const shots = join(outputDir, 'screenshots');
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), shots, { recursive: true });
  } else {
    mkdirSync(shots, { recursive: true });
  }
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
}

stageEntry();
