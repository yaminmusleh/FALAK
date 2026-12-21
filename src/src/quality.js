// Picks rendering quality once at start-up from the device's capabilities.
export function detectQuality() {
  const coarse = window.matchMedia?.('(pointer: coarse)').matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const lowMemory = navigator.deviceMemory && navigator.deviceMemory <= 4;
  const mobile = Boolean(coarse || small || lowMemory);
  const cores = navigator.hardwareConcurrency || 4;
  return {
    tier: mobile ? 'mobile' : 'desktop',
    lowW: 512,
    hiW: mobile ? 1024 : 2048,
    stars: mobile ? 4500 : 9000,
    segments: mobile ? 64 : 96,
    nebulaOctaves: mobile ? 3 : 5,
    maxDpr: mobile ? 1.75 : 2,
    anisotropy: mobile ? 4 : 8,
    ultraEarth: !mobile && (navigator.deviceMemory === undefined || navigator.deviceMemory >= 8),
    workers: Math.max(1, Math.min(mobile ? 2 : 4, cores - 1)),
  };
}

export function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}
