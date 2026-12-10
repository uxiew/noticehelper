// Copy the tesseract.js OCR runtime assets into public/ocr/ so the
// deployed app is fully self-hosted and never depends on a third-party
// CDN at runtime. Runs automatically via the prebuild/predev npm hooks.
//
// The assets are binary (WASM core, gzipped language data), so they are
// NOT committed to git (see .gitignore); they are reproduced from the
// pinned npm dependencies on every build, including on Amplify Hosting.
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public', 'ocr');
mkdirSync(outDir, { recursive: true });

const assets = [
  // Worker script that tesseract.js spawns in the browser.
  ['node_modules/tesseract.js/dist/worker.min.js', 'worker.min.js'],
  // LSTM WASM cores (SIMD + fallback); the worker picks based on
  // browser SIMD support. The .wasm.js builds embed the WASM binary.
  ['node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js',
    'tesseract-core-simd-lstm.wasm.js'],
  ['node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js',
    'tesseract-core-lstm.wasm.js'],
  // English language data (best_int, the variant tesseract.js uses
  // for LSTM-only mode).
  ['node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
    'eng.traineddata.gz'],
];

for (const [src, name] of assets) {
  copyFileSync(join(root, src), join(outDir, name));
  console.log(`ocr asset: ${name}`);
}
