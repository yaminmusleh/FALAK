import { generatePlanet, setEarthMask } from './planetGen.js';

self.onmessage = (e) => {
  const msg = e.data;
  if (msg.type === 'mask') {
    setEarthMask(new Uint8Array(msg.buffer), msg.w, msg.h);
    self.postMessage({ type: 'mask-ready' });
    return;
  }
  const { id, pass, w, h } = msg;
  try {
    const result = generatePlanet(id, w, h);
    const transfer = [];
    for (const k of ['color', 'bump', 'rough', 'mat', 'clouds']) if (result[k]) transfer.push(result[k].buffer);
    self.postMessage({ id, pass, w, h, result }, transfer);
  } catch (err) {
    self.postMessage({ id, pass, error: String((err && err.message) || err) });
  }
};
