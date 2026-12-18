export default {
  meta: { code: 'en', dir: 'ltr', short: 'EN', nativeName: 'English' },
  ui: {
    title: 'The Solar System',
    subtitle: 'An interactive journey through our cosmic neighborhood.',
    instruction: 'Select a planet to explore.',
    instructionTouch: 'Tap a planet to explore.',
    loading: 'Preparing the solar system',
    loadingDetail: 'Rendering planetary surfaces',
    language: 'Language',
    noWebgl: 'Your browser or device does not support WebGL, which this experience requires.',
  },
  classification: {
    terrestrial: 'Terrestrial planet',
    gas: 'Gas giant',
    ice: 'Ice giant',
  },
  planets: {
    mercury: { name: 'Mercury' },
    venus: { name: 'Venus' },
    earth: { name: 'Earth' },
    mars: { name: 'Mars' },
    jupiter: { name: 'Jupiter' },
    saturn: { name: 'Saturn' },
    uranus: { name: 'Uranus' },
    neptune: { name: 'Neptune' },
  },
};
