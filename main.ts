// DealForge entry program (Node 22+, standard library only).
//
// The site is plain static files under app/ next to this file — no build
// step, no network at run time. This program hands the entry in: it copies
// app/ and screenshots/ into the output directory and writes dossier.json
// there with the kit's vendored make.fun library, exactly as the scorer
// rebuilds the entry.
//
// Paths come from import.meta.url, never from the working directory: the
// grader runs this program from elsewhere, so a relative path would fail
// with ENOENT. The output directory comes from MAKEFUN_OUTPUT_DIR and
// defaults to /output (the grader's mount). The program never deletes the
// output directory: on the grader /output is a mount point, and removing it
// fails the run. mkdirSync with recursive:true is all it needs.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const appDir = join(repoRoot, "app");
const shotsDir = join(repoRoot, "screenshots");

function fileCount(dir) {
  let total = 0;
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    total += statSync(full).isDirectory() ? fileCount(full) : 1;
  }
  return total;
}

mkdirSync(outDir, { recursive: true });
cpSync(appDir, join(outDir, "app"), { recursive: true });
mkdirSync(join(outDir, "screenshots"), { recursive: true });
if (existsSync(shotsDir)) {
  cpSync(shotsDir, join(outDir, "screenshots"), { recursive: true });
}

const appFiles = fileCount(appDir);
const shotFiles = existsSync(shotsDir) ? readdirSync(shotsDir).length : 0;
console.log(`DealForge: copied ${appFiles} site files and ${shotFiles} screenshots to ${outDir}`);

// The scorer's caps, as the kit's starter passes them: the dossier text is
// capped, at most 4 screenshots of at most 256 KiB each, app/ at most 993
// files and 16 MiB. buildDossier refuses anything past them.
writeFileSync(
  join(outDir, "dossier.json"),
  buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);
console.log("DealForge: dossier.json written");
