import content from './en.planets.js';
import surface from './en.surface.js';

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
    backToPlanet: surface.backToPlanet,
    surface: surface.ui,
    back: 'Solar system',
    soundOn: 'Sound on. Click to turn off',
    soundOff: 'Sound off. Click to turn on',
    panel: {
      about: 'About',
      didYouKnow: 'Did you know?',
      data: 'Planet data',
      facts: 'Interesting facts',
      learn: 'Understand the planet',
      moonsNote: 'Counts keep growing as astronomers confirm new small moons.',
    },
    stats: {
      distance: 'Distance from the Sun',
      diameter: 'Diameter',
      day: 'Length of a day',
      year: 'Length of a year',
      temperature: 'Average temperature',
      moons: 'Known moons',
      gravity: 'Gravity',
      atmosphere: 'Atmosphere',
    },
  },
  units: {
    millionKm: '{n} million km',
    km: '{n} km',
    au: '{n} AU',
    hours: '{n} hours',
    days: '{n} Earth days',
    years: '{n} Earth years',
    celsius: '{n} °C',
    gravity: '{n} m/s² ({g}× Earth)',
    noMoons: 'None',
    retro: 'spins backwards',
  },
  classification: {
    terrestrial: 'Terrestrial planet',
    gas: 'Gas giant',
    ice: 'Ice giant',
  },
  continents: surface.continents,
  planets: Object.fromEntries(
    Object.entries({
      mercury: 'Mercury', venus: 'Venus', earth: 'Earth', mars: 'Mars',
      jupiter: 'Jupiter', saturn: 'Saturn', uranus: 'Uranus', neptune: 'Neptune',
    }).map(([id, name]) => [id, { name, ...content[id], ...surface.planets[id] }]),
  ),
};
