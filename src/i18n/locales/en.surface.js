// Surface exploration content (English). materials[i] matches material id i in textures/planetGen.js.
export default {
  backToPlanet: 'Back to planet',
  ui: {
    explore: 'Explore the surface',
    exploreClouds: 'Explore the cloud tops',
    title: 'Surface of {name}',
    titleClouds: 'Cloud tops of {name}',
    hint: 'Click anywhere on the map to discover what the ground is made of.',
    hintClouds: 'Click anywhere on the map to discover what the clouds are made of.',
    materials: 'Materials',
    madeOf: 'Made of',
    didYouKnow: 'Did you know?',
    none: 'Nothing selected yet. Click the map, or choose a material above.',
    mapHint: 'Drag to move. Scroll or pinch to zoom.',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    reset: 'Reset view',
    continentsNote: 'The labels on the map show the seven continents.',
  },
  continents: {
    northAmerica: 'North America', southAmerica: 'South America', europe: 'Europe', africa: 'Africa',
    asia: 'Asia', oceania: 'Oceania', antarctica: 'Antarctica',
  },
  planets: {
    mercury: { materials: [
      { name: 'Smooth plains', what: 'Wide, flat areas formed when ancient lava flooded the land and froze.', madeOf: 'Volcanic rock (basalt) covered in fine dust', fact: 'Mercury’s largest plains were made by lava floods billions of years ago.' },
      { name: 'Cratered highlands', what: 'The oldest and roughest ground, battered by countless impacts.', madeOf: 'Dark, dusty rock that contains carbon (graphite)', fact: 'Scientists think Mercury’s dark color comes partly from graphite, the same material as pencil lead.' },
      { name: 'Impact craters', what: 'Bowl-shaped holes dug by space rocks. Some have bright rays of splashed-out rock.', madeOf: 'Shattered rock thrown out by impacts', fact: 'With no air or weather to erase them, craters on Mercury can last for billions of years.' },
      { name: 'Polar ice', what: 'Water ice hiding in deep craters near the poles.', madeOf: 'Frozen water, probably mixed with dark dust', fact: 'Mercury is the closest planet to the Sun, yet ice survives in craters that sunlight never reaches.' },
    ] },
    venus: {
      surfaceNote: 'Venus’s surface is hidden under thick clouds, so this map shows the cloud tops, not the ground.',
      materials: [
        { name: 'Sulfuric acid clouds', what: 'Thick, bright clouds that wrap the whole planet.', madeOf: 'Tiny droplets of sulfuric acid', fact: 'The clouds reflect so much sunlight that Venus shines brighter than any star.' },
        { name: 'Darker sulfur haze', what: 'Darker patches in the clouds, where other substances absorb sunlight.', madeOf: 'Sulfur compounds and a still-unidentified ultraviolet absorber', fact: 'Scientists still do not know exactly what creates these dark streaks.' },
      ],
    },
    earth: { materials: [
      { name: 'Deep ocean', what: 'Open water far from the coast, kilometers deep.', madeOf: 'Salt water: about 96.5% water with dissolved salts', fact: 'The deepest point, the Mariana Trench, is nearly 11 km down, deeper than Everest is tall.' },
      { name: 'Shallow seas', what: 'Warmer, sunlit water over the continental shelf, full of life.', madeOf: 'Salt water over sand, mud and coral', fact: 'A huge share of ocean life lives in these sunlit shallows.' },
      { name: 'Ice and snow', what: 'Frozen water that covers the poles.', madeOf: 'Frozen fresh water', fact: 'Antarctica holds about 90% of all the ice on Earth.' },
      { name: 'Forests', what: 'Land covered by trees, from cold northern pine forests to hot rainforests.', madeOf: 'Trees, plants and rich soil', fact: 'Forests cover about one third of Earth’s land.' },
      { name: 'Grasslands and farmland', what: 'Open land where grasses grow, such as prairies, savannas and steppes.', madeOf: 'Grasses and fertile soil', fact: 'Much of the world’s food is grown on land that was once natural grassland.' },
      { name: 'Deserts', what: 'Dry land that gets very little rain.', madeOf: 'Sand, gravel and bare rock', fact: 'The Sahara is almost as big as the United States.' },
      { name: 'Mountains', what: 'High, rocky ranges where moving plates of Earth’s crust push the land upward.', madeOf: 'Rock, often capped with snow and ice', fact: 'The Himalayas are still growing taller by a few millimeters every year.' },
      { name: 'Tundra', what: 'Cold, treeless land with frozen ground, near the poles.', madeOf: 'Frozen soil (permafrost), moss and lichen', fact: 'Under the tundra, permafrost stays frozen all year and stores huge amounts of carbon.' },
    ] },
    mars: { materials: [
      { name: 'Rusty dust', what: 'Fine orange-red dust that covers most of the surface.', madeOf: 'Iron oxide (rust) mixed with fine rock', fact: 'Martian dust is so fine that winds can lift it into storms that cover the whole planet.' },
      { name: 'Dark volcanic rock', what: 'Darker regions where bare volcanic rock shows through.', madeOf: 'Basalt: cooled lava rich in iron and magnesium', fact: 'Mars was volcanic for billions of years, and Olympus Mons is one of its volcanoes.' },
      { name: 'Polar ice caps', what: 'Bright white caps at the poles that grow and shrink with the seasons.', madeOf: 'Water ice with frozen carbon dioxide (dry ice)', fact: 'In winter so much carbon dioxide freezes that the air pressure on Mars drops a little.' },
      { name: 'Craters and highlands', what: 'Ancient, heavily cratered ground.', madeOf: 'Old volcanic rock broken up by impacts', fact: 'Mars has one of the biggest impact basins known, Hellas, more than 2,000 km across.' },
    ] },
    jupiter: {
      surfaceNote: 'Jupiter has no solid surface. This map shows its visible cloud tops.',
      materials: [
        { name: 'Bright zones', what: 'Pale bands where warm gas rises to the top.', madeOf: 'Ammonia ice crystals', fact: 'Zones are high clouds. The darker belts are lower, where we see deeper into the atmosphere.' },
        { name: 'Dark belts', what: 'Darker, brownish bands where gas sinks and we see deeper.', madeOf: 'Ammonium hydrosulfide clouds and colorful compounds', fact: 'Winds blow in opposite directions on either side of each band, at hundreds of kilometers per hour.' },
        { name: 'Great Red Spot', what: 'A giant storm that has lasted for centuries.', madeOf: 'Swirling ammonia clouds, colored by chemicals scientists do not fully understand', fact: 'It has shrunk over the past century, yet it is still about as wide as Earth.' },
        { name: 'Polar haze', what: 'Hazier, grayer regions near the poles.', madeOf: 'Haze particles made by sunlight and auroras', fact: 'Jupiter’s polar auroras are the most powerful in the solar system.' },
      ],
    },
    saturn: {
      surfaceNote: 'Saturn has no solid surface. This map shows its visible cloud tops.',
      materials: [
        { name: 'Pale gold bands', what: 'Broad, creamy bands of high cloud.', madeOf: 'Ammonia ice crystals and haze', fact: 'Winds near Saturn’s equator blow at about 1,800 km/h.' },
        { name: 'Darker bands', what: 'Slightly darker stripes in deeper, thinner clouds.', madeOf: 'Ammonium hydrosulfide and hydrocarbon haze', fact: 'Saturn’s stripes are softer than Jupiter’s because a layer of haze blurs them.' },
        { name: 'Polar region', what: 'The cap near the poles, with a six-sided jet stream in the north.', madeOf: 'Hydrogen gas with ammonia haze', fact: 'The hexagon at Saturn’s north pole is wider than two Earths side by side.' },
      ],
    },
    uranus: {
      surfaceNote: 'Uranus has no solid surface. This map shows its visible cloud tops.',
      materials: [
        { name: 'Methane haze', what: 'The smooth blue-green layer we see around most of the planet.', madeOf: 'Hydrogen and helium with a little methane', fact: 'Methane absorbs red light, which gives Uranus its blue-green color.' },
        { name: 'Bright polar haze', what: 'A paler cap around the pole that faces the Sun.', madeOf: 'Thicker haze of methane ice particles', fact: 'Uranus is tipped on its side, so each pole gets 42 years of sunlight, then 42 years of darkness.' },
      ],
    },
    neptune: {
      surfaceNote: 'Neptune has no solid surface. This map shows its visible cloud tops.',
      materials: [
        { name: 'Deep blue atmosphere', what: 'The rich blue gas that covers most of the planet.', madeOf: 'Hydrogen, helium and methane', fact: 'Neptune’s blue is deeper than Uranus’s, and scientists are still working out exactly why.' },
        { name: 'Dark storm', what: 'A dark oval storm, like the Great Dark Spot that Voyager 2 saw in 1989.', madeOf: 'A swirl of gas where the clouds are thinner', fact: 'Neptune’s dark spots come and go. The one Voyager 2 saw had vanished by 1994, and new ones have appeared since.' },
        { name: 'White cirrus clouds', what: 'Bright, wispy streaks high above the blue.', madeOf: 'Methane ice crystals', fact: 'These clouds float high above most of the atmosphere, so they catch bright sunlight.' },
      ],
    },
  },
};
