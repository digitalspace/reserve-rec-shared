// Bundles the standalone waiting room page into the built package, after `ng build`.
// The apps copy dist/.../waiting-room/assets/* next to their index.html.
import { build } from 'esbuild';
import { copyFile, mkdir } from 'node:fs/promises';

const page = 'projects/reserve-rec-shared/waiting-room/page';
const out = 'dist/reserve-rec-shared/waiting-room/assets';

await mkdir(out, { recursive: true });
await build({
  entryPoints: [`${page}/waitingroom.js`],
  outfile: `${out}/waitingroom.js`,
  bundle: true,
  format: 'iife',
  target: 'es2020',
  logLevel: 'warning',
});
await Promise.all(['waitingroom.html', 'waitingroom.css'].map(f => copyFile(`${page}/${f}`, `${out}/${f}`)));
