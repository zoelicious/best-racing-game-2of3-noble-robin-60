// main.ts — Safari Savanna GP entrypoint.
// Copies game/ and screenshots/ from this repository into the output
// directory and writes the dossier buildDossier derives from them.
// Node 22 standard library only; no network; deterministic output:
// running it twice from any working directory writes identical bytes.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// Every path resolves from this file's own location, never from the
// process working directory, so the program works from any cwd.
const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const GAME_DIR = join(REPO_ROOT, 'game');
const SHOTS_DIR = join(REPO_ROOT, 'screenshots');

// The grader hands the output directory in MAKEFUN_OUTPUT_DIR; outside
// the grader it stands in for /output.
const OUTPUT_DIR = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

// Count plain files under a directory (for the summary line only).
function countFiles(dir: string): number {
  let n = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) n += countFiles(p);
    else if (entry.isFile()) n += 1;
  }
  return n;
}

function main(): void {
  for (const dir of [GAME_DIR, SHOTS_DIR]) {
    if (!existsSync(dir) || !statSync(dir).isDirectory()) {
      throw new Error(`main.ts: missing required directory: ${dir}`);
    }
  }
  // Create the output tree (mkdir only; nothing already there is removed,
  // and the program never deletes: it writes game/, screenshots/ and
  // dossier.json into place).
  mkdirSync(join(OUTPUT_DIR, 'game'), { recursive: true });
  mkdirSync(join(OUTPUT_DIR, 'screenshots'), { recursive: true });
  cpSync(GAME_DIR, join(OUTPUT_DIR, 'game'), { recursive: true });
  cpSync(SHOTS_DIR, join(OUTPUT_DIR, 'screenshots'), { recursive: true });
  const dossier = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
  console.log(
    `safari-savanna-gp: ${countFiles(GAME_DIR)} game files + ` +
      `${countFiles(SHOTS_DIR)} screenshots -> ${OUTPUT_DIR} ` +
      `(dossier ${dossier.length} bytes)`,
  );
}

main();
