// Every material id the generator can output must have a text entry (and swatch) in every language.
import { readFileSync, existsSync } from 'node:fs';
import { generatePlanet, setEarthMask } from '../src/textures/planetGen.js';
import en from '../src/i18n/locales/en.js';
import ar from '../src/i18n/locales/ar.js';
import { SURFACE } from '../src/data/planets.js';
if (existsSync('/tmp/earth-mask.raw')) setEarthMask(new Uint8Array(readFileSync('/tmp/earth-mask.raw')), 4096, 2048);
let bad = 0;
for (const id of Object.keys(SURFACE)) {
  const { mat } = generatePlanet(id, 512, 256);
  const used = [...new Set(mat)].sort((a, b) => a - b);
  const max = used[used.length - 1] + 1;
  const counts = [en.planets[id].materials.length, ar.planets[id].materials.length, SURFACE[id].swatches.length];
  const ok = counts.every((n) => n >= max);
  if (!ok) bad++;
  console.log(id.padEnd(8), 'ids used', used.join(','), '| en/ar/swatches', counts.join('/'), ok ? 'OK' : 'MISMATCH');
}
process.exit(bad ? 1 : 0);
