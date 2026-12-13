// PAPER CRANE PARADE — hand-in program (Node 22, standard library only).
// Copies this repository's game/ and screenshots/ into the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR elsewhere) and writes
// dossier.json with the vendored make.fun library, exactly as the kit asks.
//
// The output directory itself is never created, removed, or chmodded: in the
// grader it is a mount owned by another user, so touching it fails. Only the
// game/ and screenshots/ folders inside it are emptied and refilled, and only
// files we wrote get their mode set (0644).

import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const localOut = process.env.MAKEFUN_OUTPUT_DIR;
const out = localOut ?? '/output';

// Locally the caller may point at a folder that does not exist yet; in the
// grader /output already exists as a mount and must be left alone.
if (localOut !== undefined) mkdirSync(out, { recursive: true });

/** Empty a folder inside the output directory, keeping the folder itself. */
function emptyInside(name: string): string {
  const dir = join(out, name);
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
  return dir;
}

/** Copy a tree of plain files, in sorted order so both runs write the same. */
function copyTree(from: string, to: string): number {
  let files = 0;
  for (const entry of readdirSync(from, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : 1,
  )) {
    const src = join(from, entry.name);
    const dst = join(to, entry.name);
    if (entry.isDirectory()) {
      mkdirSync(dst, { recursive: true });
      files += copyTree(src, dst);
    } else if (entry.isFile()) {
      copyFileSync(src, dst);
      chmodSync(dst, 0o644);
      files += 1;
    }
  }
  return files;
}

if (!existsSync(join(here, 'game', 'index.html'))) {
  throw new Error('game/index.html is missing — the parade cannot start without its page');
}
const gameFiles = copyTree(join(here, 'game'), emptyInside('game'));
const shotDir = join(here, 'screenshots');
const shotFiles = existsSync(shotDir) && statSync(shotDir).isDirectory()
  ? copyTree(shotDir, emptyInside('screenshots'))
  : 0;

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const dossierPath = join(out, 'dossier.json');
writeFileSync(dossierPath, buildDossier(out, caps));
chmodSync(dossierPath, 0o644);

if (shotFiles < 3 || shotFiles > 4) {
  console.error(`paper-crane-parade: warning — ${shotFiles} screenshots, the gate wants 3 or 4`);
}
console.log(
  `paper-crane-parade: handed in ${gameFiles} game files, ${shotFiles} screenshots, dossier.json`,
);
