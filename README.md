# The Solar System — interactive 3D experience

React + Three.js + React Three Fiber + drei. English / Arabic (RTL).

```bash
npm install
npm run dev        # http://localhost:5173
npm run build
npm run textures:preview   # optional: generates planet maps in Node (writes to /tmp/planets)
```

## Structure
```
src/
  data/planets.js            non-text planet data (size, spin, tilt, atmosphere)
  i18n/                      translation system (languages.js registry, locales/en.js, locales/ar.js)
  scene/                     everything 3D (no translations, no UI)
  textures/                  procedural planet maps (Web Worker), Saturn ring texture, texture store
  ui/                        header, language switcher, hint, loading screen
  styles/                    global.css (tokens, fonts), ui.css (logical properties, RTL)
```

## Stages
1. Foundation, i18n + RTL, deep space, eight planets, hover        <- done
2. Cinematic click-to-focus camera + information panel (EN/AR content)
3. Sound design, mobile bottom sheet, performance + polish

## Adding a language
Copy `src/i18n/locales/en.js`, translate it, set `meta.dir`, register it in `src/i18n/languages.js`.
