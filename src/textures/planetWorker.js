import { generatePlanet } from './planetGen.js';

self.onmessage = (e) => {
  const { id, pass, w, h } = e.data;
  try {
    const result = generatePlanet(id, w, h);
    const transfer = [];
    for (const k of ['color', 'bump', 'rough', 'clouds']) if (result[k]) transfer.push(result[k].buffer);
    self.postMessage({ id, pass, w, h, result }, transfer);
  } catch (err) {
    self.postMessage({ id, pass, error: String((err && err.message) || err) });
  }
};
