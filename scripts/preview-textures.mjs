// Generates every planet texture in Node and writes raw RGBA files to /tmp/planets for inspection.
import { generatePlanet } from '../src/textures/planetGen.js';
import { writeFileSync, mkdirSync } from 'node:fs';

const W = Number(process.argv[2]) || 1024;
const H = W / 2;
mkdirSync('/tmp/planets', { recursive: true });
for (const id of ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']) {
  const t0 = performance.now();
  const r = generatePlanet(id, W, H);
  const ms = Math.round(performance.now() - t0);
  writeFileSync(`/tmp/planets/${id}.rgba`, r.color);
  if (r.clouds) writeFileSync(`/tmp/planets/${id}_clouds.rgba`, r.clouds);
  console.log(id.padEnd(8), `${W}x${H}`, ms + ' ms');
}
