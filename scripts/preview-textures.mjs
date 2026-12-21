// Generates every planet texture in Node and writes raw RGBA files to /tmp/planets for inspection.
import { generatePlanet, setEarthMask } from '../src/textures/planetGen.js';
import { writeFileSync, readFileSync, mkdirSync, existsSync } from 'node:fs';

const W = Number(process.argv[2]) || 1024;
const H = W / 2;
mkdirSync('/tmp/planets', { recursive: true });
if (existsSync('/tmp/earth-mask.raw')) setEarthMask(new Uint8Array(readFileSync('/tmp/earth-mask.raw')), 4096, 2048);
for (const id of ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']) {
  const t0 = performance.now();
  const r = generatePlanet(id, W, H);
  const ms = Math.round(performance.now() - t0);
  writeFileSync(`/tmp/planets/${id}.rgba`, r.color);
  writeFileSync(`/tmp/planets/${id}.mat`, r.mat);
  if (r.clouds) writeFileSync(`/tmp/planets/${id}_clouds.rgba`, r.clouds);
  const counts = {}; for (const v of r.mat) counts[v] = (counts[v] || 0) + 1;
  console.log(id.padEnd(8), `${W}x${H}`, (ms + ' ms').padEnd(8), 'materials %:', Object.entries(counts).map(([k, v]) => `${k}=${Math.round(100 * v / r.mat.length)}`).join(' '));
}
