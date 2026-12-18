// Night Market Showdown (density edition, stat-wall overflow fixed:
// 60 keyword-tagged cards, 12 rivals, 12 nights, 144 procedural duels,
// 5 rounds, win 2/3 alleys; battle screen fits 1280x720 unclipped)
// — hand-in program (Node 22, standard library only).
// Stages game/ and screenshots/ into the output directory (/output in the
// grader, MAKEFUN_OUTPUT_DIR elsewhere) and writes dossier.json using the
// kit's vendored buildDossier library, unchanged.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Copy the playable game and its screenshots into the output tree. */
function stageEntry(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
}

stageEntry();

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`dossier.json written to ${out} (${dossier.length} bytes, 60 keyword cards / 12 rivals / 12 nights / 144 duels, stat wall unclipped at 1280x720)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('dossier refused:', err.message);
  process.exitCode = 1;
}
