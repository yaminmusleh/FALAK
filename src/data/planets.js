// Non-translatable planet data: visual scale, motion and rendering hints.
// All human-readable text lives in src/i18n/locales/*.
export const PLANETS = [
  { id: 'mercury', kind: 'terrestrial', radius: 0.35, spin: 0.03, tilt: 0.03, fallback: '#8c857c', bumpScale: 1.6, atmosphere: null },
  { id: 'venus', kind: 'terrestrial', radius: 0.62, spin: 0.025, tilt: 177.4, fallback: '#d9b97a', atmosphere: { color: '#f2c97d', halo: 0.55, rim: 0.5 } },
  { id: 'earth', kind: 'terrestrial', radius: 0.65, spin: 0.12, tilt: 23.4, fallback: '#2f5f9e', clouds: true, bumpScale: 0.8, atmosphere: { color: '#5b9bff', halo: 1.0, rim: 0.9 } },
  { id: 'mars', kind: 'terrestrial', radius: 0.45, spin: 0.118, tilt: 25.2, fallback: '#b5653e', bumpScale: 1.2, atmosphere: { color: '#e08a5c', halo: 0.35, rim: 0.3 } },
  { id: 'jupiter', kind: 'gas', radius: 1.55, spin: 0.29, tilt: 3.1, fallback: '#c9a37c', atmosphere: { color: '#d9b48c', halo: 0.3, rim: 0.25 } },
  { id: 'saturn', kind: 'gas', radius: 1.2, spin: 0.27, tilt: 26.7, fallback: '#d6bf8a', rings: true, atmosphere: { color: '#e6cf9a', halo: 0.3, rim: 0.25 } },
  { id: 'uranus', kind: 'ice', radius: 0.85, spin: 0.17, tilt: 97.8, fallback: '#a3dbe3', atmosphere: { color: '#9fe3ee', halo: 0.7, rim: 0.6 } },
  { id: 'neptune', kind: 'ice', radius: 0.82, spin: 0.18, tilt: 28.3, fallback: '#3e66c8', atmosphere: { color: '#4f7dff', halo: 0.8, rim: 0.7 } },
];

// Scientific numbers (NASA planetary fact sheets). Language-neutral; formatted and labelled by the UI.
// rotation = length of one day (one spin), orbit = length of one year; retro = spins backwards.
// Moon counts keep rising for the giant planets; "+" means "at least" (moonsPlus).
export const PLANET_STATS = {
  mercury: { distanceMkm: 57.9, au: 0.39, diameterKm: 4879, rotation: { value: 58.6, unit: 'days' }, orbit: { value: 88, unit: 'days' }, tempC: 167, moons: 0, gravity: 3.7 },
  venus: { distanceMkm: 108.2, au: 0.72, diameterKm: 12104, rotation: { value: 243, unit: 'days', retro: true }, orbit: { value: 225, unit: 'days' }, tempC: 464, moons: 0, gravity: 8.87 },
  earth: { distanceMkm: 149.6, au: 1, diameterKm: 12742, rotation: { value: 24, unit: 'hours' }, orbit: { value: 365.25, unit: 'days' }, tempC: 15, moons: 1, gravity: 9.8 },
  mars: { distanceMkm: 227.9, au: 1.52, diameterKm: 6779, rotation: { value: 24.6, unit: 'hours' }, orbit: { value: 687, unit: 'days' }, tempC: -65, moons: 2, gravity: 3.73 },
  jupiter: { distanceMkm: 778.5, au: 5.2, diameterKm: 139820, rotation: { value: 9.9, unit: 'hours' }, orbit: { value: 11.9, unit: 'years' }, tempC: -110, moons: 115, moonsPlus: true, gravity: 24.79 },
  saturn: { distanceMkm: 1432, au: 9.58, diameterKm: 116460, rotation: { value: 10.7, unit: 'hours' }, orbit: { value: 29.4, unit: 'years' }, tempC: -140, moons: 285, moonsPlus: true, gravity: 10.44 },
  uranus: { distanceMkm: 2867, au: 19.2, diameterKm: 50724, rotation: { value: 17.2, unit: 'hours', retro: true }, orbit: { value: 84, unit: 'years' }, tempC: -195, moons: 29, gravity: 8.87 },
  neptune: { distanceMkm: 4515, au: 30.05, diameterKm: 49244, rotation: { value: 16.1, unit: 'hours' }, orbit: { value: 164.8, unit: 'years' }, tempC: -200, moons: 16, gravity: 11.15 },
};

// Surface exploration. kind: 'solid' = a real ground; 'clouds' = no solid surface, the map shows cloud tops.
// swatches[i] is the colour chip for material id i (ids match the generator in textures/planetGen.js).
export const SURFACE = {
  mercury: { kind: 'solid', walk: true, swatches: ['#8d867c', '#5d5853', '#b9b1a5', '#dbe7f0'] },
  venus: { kind: 'clouds', walk: true, swatches: ['#f0e2b0', '#c9a45a'] },
  earth: { kind: 'solid', swatches: ['#06204f', '#1a6a96', '#eef4f8', '#2f6a35', '#8f9b4a', '#d4b479', '#7a6a58', '#8b8870'] },
  mars: { kind: 'solid', walk: true, swatches: ['#c27a4c', '#5d3a2c', '#eee9e4', '#8f5a3e'] },
  jupiter: { kind: 'clouds', flight: true, swatches: ['#efe0c0', '#8a5a3e', '#b9482c', '#9a948a'] },
  saturn: { kind: 'clouds', flight: true, swatches: ['#e8d6a0', '#a8895c', '#9b9684'] },
  uranus: { kind: 'clouds', flight: true, swatches: ['#9ed2dc', '#c4eaee'] },
  neptune: { kind: 'clouds', flight: true, swatches: ['#3556b8', '#142a78', '#dbe8ff'] },
};
