# THIRD_PARTY_NOTICES

This repository is FOSS-only. Code dependencies are distributed under the licenses listed below (all OSI-approved:
MIT, ISC, BSD-* or Apache-2.0). This file lists every **direct** dependency of both packages and the notable
transitive dependencies. Upstream text of each license is included in the installed package (see
node_modules/<name>/LICENSE or README). Generated from package-lock.json — regenerate when dependencies change.

Code license: MIT · Book/text/figure license: CC BY-SA 4.0 · Author: Sean Wong (DevSecOps Academy).


## app

### @types/node

- Version: 22.20.8
- License: MIT
- Upstream: https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/node
- Copyright: project contributors

### typescript

- Version: 5.8.3
- License: Apache-2.0
- Upstream: https://www.typescriptlang.org/
- Copyright: Microsoft Corp.

### vite

- Version: 6.4.6
- License: MIT
- Upstream: https://vite.dev
- Copyright: Evan You

### vitest

- Version: 3.2.7
- License: MIT
- Upstream: https://github.com/vitest-dev/vitest#readme
- Copyright: Anthony Fu <anthonyfu117@hotmail.com>


## website

### @react-three/drei

- Version: 10.7.9
- License: MIT
- Upstream: https://github.com/pmndrs/drei
- Copyright: the package authors

### @react-three/fiber

- Version: 9.8.2
- License: MIT
- Upstream: https://github.com/pmndrs/react-three-fiber#readme
- Copyright: Paul Henschel (https://github.com/drcmda)

### class-variance-authority

- Version: 0.7.1
- License: Apache-2.0
- Upstream: https://github.com/joe-bell/cva#readme
- Copyright: Joe Bell (https://joebell.co.uk)

### clsx

- Version: 2.1.1
- License: MIT
- Upstream: https://www.npmjs.com/package/clsx
- Copyright: Luke Edwards

### highlight.js

- Version: 11.13.0
- License: BSD-3-Clause
- Upstream: https://highlightjs.org/
- Copyright: Josh Goebel <hello@joshgoebel.com>

### react

- Version: 19.3.1
- License: MIT
- Upstream: https://react.dev/
- Copyright: the package authors

### react-dom

- Version: 19.3.1
- License: MIT
- Upstream: https://react.dev/
- Copyright: the package authors

### react-router-dom

- Version: 7.18.8
- License: MIT
- Upstream: https://github.com/remix-run/react-router
- Copyright: Remix Software <hello@remix.run>

### tailwind-merge

- Version: 3.7.3
- License: MIT
- Upstream: https://github.com/dcastil/tailwind-merge
- Copyright: Dany Castillo

### three

- Version: 0.175.0
- License: MIT
- Upstream: https://threejs.org/
- Copyright: mrdoob

### @playwright/test

- Version: 1.66.1
- License: Apache-2.0
- Upstream: https://playwright.dev
- Copyright: Microsoft Corporation

### @tailwindcss/vite

- Version: 4.3.5
- License: MIT
- Upstream: https://tailwindcss.com
- Copyright: the package authors

### @testing-library/jest-dom

- Version: 6.9.1
- License: MIT
- Upstream: https://github.com/testing-library/jest-dom#readme
- Copyright: Ernesto Garcia <gnapse@gmail.com> (http://gnapse.github.io)

### @testing-library/react

- Version: 16.3.3
- License: MIT
- Upstream: https://github.com/testing-library/react-testing-library#readme
- Copyright: Kent C. Dodds <me@kentcdodds.com> (https://kentcdodds.com)

### @testing-library/user-event

- Version: 14.6.15
- License: MIT
- Upstream: https://github.com/testing-library/user-event#readme
- Copyright: Giorgio Polvara <polvara@gmail.com>

### @types/react

- Version: 19.3.4
- License: MIT
- Upstream: https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/react
- Copyright: project contributors

### @types/react-dom

- Version: 19.3.0
- License: MIT
- Upstream: https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/react-dom
- Copyright: project contributors

### @types/three

- Version: 0.175.0
- License: MIT
- Upstream: https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/three
- Copyright: project contributors

### @vitejs/plugin-react

- Version: 4.7.0
- License: MIT
- Upstream: https://github.com/vitejs/vite-plugin-react/tree/main/packages/plugin-react#readme
- Copyright: Evan You

### eslint

- Version: 9.39.5
- License: MIT
- Upstream: https://eslint.org
- Copyright: Nicholas C. Zakas <nicholas+npm@nczconsulting.com>

### jsdom

- Version: 26.1.0
- License: MIT
- Upstream: git+https://github.com/jsdom/jsdom.git
- Copyright: the package authors

### tailwindcss

- Version: 4.3.5
- License: MIT
- Upstream: https://tailwindcss.com
- Copyright: the package authors

### typescript-eslint

- Version: 8.77.0
- License: MIT
- Upstream: https://typescript-eslint.io/packages/typescript-eslint/
- Copyright: the package authors


## Transitive dependencies of note

- three (MIT) and its examples fonts (MIT) — used by the 3D game scene
- rollup/esbuild toolchains (MIT/Apache-2.0) — build only, not shipped to learners
- highlight.js themes (BSD-3-Clause) — reader syntax highlighting

## Media attribution

See `website/public/content/attributions.json` for the per-figure manifest (charts generated with matplotlib; cartoons AI-generated for this course). All text and figures: CC BY-SA 4.0.
