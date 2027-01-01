# Changelog

All notable changes to this project will be documented in this file. See [commit-and-tag-version](https://github.com/absolute-version/commit-and-tag-version) for commit guidelines.

## [0.1.7](https://github.com/KristjanESPERANTO/leaflet-theme-control/compare/v0.1.6...v0.1.7) (2027-01-01)

### Bug Fixes

* **a11y:** complete theme editor keyboard support ([67dcf30](https://github.com/KristjanESPERANTO/leaflet-theme-control/commit/67dcf30a4ebbfd364d3b4d87dfbc8233d51ef675))
* **a11y:** restore focus after closing theme editor ([c59d1ae](https://github.com/KristjanESPERANTO/leaflet-theme-control/commit/c59d1ae9216569d6a3deea25d72382fbfdd87fe2))
* harden theme persistence ([244b530](https://github.com/KristjanESPERANTO/leaflet-theme-control/commit/244b5303ec5ff0d807fee5153194a26f0547d0a0))

### Chores

* update devDependencies ([cd2094c](https://github.com/KristjanESPERANTO/leaflet-theme-control/commit/cd2094c9eaaa2bb4d7e2b0b360006dc40b098816))

### Performance Improvements

* defer theme editor persistence ([e98eb99](https://github.com/KristjanESPERANTO/leaflet-theme-control/commit/e98eb991bf9016b4cce9e2eb97a6661509d13329))

## [0.1.6](https://github.com/KristjanESPERANTO/leaflet-theme-control/compare/v0.1.5...v0.1.6) (2026-11-20)

### Bug Fixes

* avoid duplicate theme change callbacks ([b98cb56](https://github.com/KristjanESPERANTO/leaflet-theme-control/commit/b98cb5675901d775027bdafb4f7facae4b3c6b8d))
* modernize public type declarations ([dfe7e3b](https://github.com/KristjanESPERANTO/leaflet-theme-control/commit/dfe7e3b39d0a9910c7910de8bf3138d9bd245d99))
* preserve CSS during tree shaking ([ee46cc4](https://github.com/KristjanESPERANTO/leaflet-theme-control/commit/ee46cc4a9c2846a82069bfbf5eb3f4441d195846))
* respect manual theme selection ([38786ef](https://github.com/KristjanESPERANTO/leaflet-theme-control/commit/38786ef0dbdfba1a378de84c49601554719dc37d))
* restore control lifecycle on re-add ([5fd1d15](https://github.com/KristjanESPERANTO/leaflet-theme-control/commit/5fd1d154df92b0f8d691c66a8dfb4fbc2fb8233c))
* support Leaflet 2 beta API ([ae54261](https://github.com/KristjanESPERANTO/leaflet-theme-control/commit/ae54261017f8d15b0954c9963c27d4474e0cb48c))

### Documentation

* update examples for Leaflet 2 ([0cb8ba0](https://github.com/KristjanESPERANTO/leaflet-theme-control/commit/0cb8ba0bee02094e3c7af9d3f3f1e21209d5c725))

### Chores

* update devDependencies ([591ccdf](https://github.com/KristjanESPERANTO/leaflet-theme-control/commit/591ccdf14cccc7615f26ca1fc19df84f4c7ffbf7))

## [0.1.5](https://github.com/KristjanESPERANTO/leaflet-theme-control/compare/v0.1.4...v0.1.5) (2026-03-14)


### Bug Fixes

* use epsilon for float comparisons in filter string builder ([17acac7](https://github.com/KristjanESPERANTO/leaflet-theme-control/commit/17acac7fa24bde74008d2ac26bbf9dcd8d9e4db7))
* use nullish coalescing for slider default values ([7344103](https://github.com/KristjanESPERANTO/leaflet-theme-control/commit/734410394acc3df12e82ef9ad526702a4be2c9b1))


### Chores

* add CHANGELOG.md to .prettierignore ([fc058b9](https://github.com/KristjanESPERANTO/leaflet-theme-control/commit/fc058b9c58b7f3bb789aa6cc10cd822c3a5d341d))
* add dependabot configuration for npm and GitHub Actions ([53d8bd9](https://github.com/KristjanESPERANTO/leaflet-theme-control/commit/53d8bd98fb82fab2c7c9528f14d48e3971c9b90e))
* add GitHub Actions workflow for publishing to npm ([e843507](https://github.com/KristjanESPERANTO/leaflet-theme-control/commit/e843507dc55747cee89ec1e0e5a03e2c81d27d88))
* correct capitalization of GitHub username in URLs ([6b2f2d9](https://github.com/KristjanESPERANTO/leaflet-theme-control/commit/6b2f2d9989e6d1e20cadad54ca1574c24dde2b0f))
* update devDependencies ([3532b00](https://github.com/KristjanESPERANTO/leaflet-theme-control/commit/3532b001efbefe3c798fb0af9556532dd9c57b95))


### Performance Improvements

* hoist labels constant and simplify filter parsing ([281a511](https://github.com/KristjanESPERANTO/leaflet-theme-control/commit/281a511448cbefaa1aac3e84de904aac9f72edb4))

## [0.1.4](https://github.com/kristjanesperanto/leaflet-theme-control/compare/v0.1.3...v0.1.4) (2025-12-28)

### Bug Fixes

- reset to user-provided theme values instead of plugin defaults ([e0274f4](https://github.com/kristjanesperanto/leaflet-theme-control/commit/e0274f4953ee77fce74e41b3907c0e09ad155bd2))

### Documentation

- remove emojis ([1c04d06](https://github.com/kristjanesperanto/leaflet-theme-control/commit/1c04d06db31d39efa182caf10cc7ac6b53b1f1f1))

### Chores

- **types:** add TypeScript definitions for ThemeEditor ([8026bee](https://github.com/kristjanesperanto/leaflet-theme-control/commit/8026beeb459f29128109bf11fcf850f698676ab2))

## [0.1.3](https://github.com/kristjanesperanto/leaflet-theme-control/compare/v0.1.2...v0.1.3) (2025-12-26)

### Documentation

- improve and modernize README ([a0eab73](https://github.com/kristjanesperanto/leaflet-theme-control/commit/a0eab731f43652425a00c70a16c88ff77551f8d0))

### Chores

- correct API references and improve discoverability ([d7a1233](https://github.com/kristjanesperanto/leaflet-theme-control/commit/d7a12331a30e6f277814660d37ee90ba544c0bae))

## [0.1.2](https://github.com/kristjanesperanto/leaflet-theme-control/compare/v0.1.1...v0.1.2) (2025-12-26)

### Documentation

- update installation section (npm package is published) ([8fd83c7](https://github.com/kristjanesperanto/leaflet-theme-control/commit/8fd83c7aaaf1f86b08010ad93a605d883485dc28))

### Chores

- **examples:** improve info-box readability in dark mode ([e147b67](https://github.com/kristjanesperanto/leaflet-theme-control/commit/e147b673b462b81da4625c0aba2f523bafe9a4bd))

## [0.1.1](https://github.com/kristjanesperanto/leaflet-theme-control/compare/v0.1.0...v0.1.1) (2025-12-26)

### Chores

- update homepage URL to point to GitHub Pages ([65c24ce](https://github.com/kristjanesperanto/leaflet-theme-control/commit/65c24ce0a968a41d73f864848785a6fcf595aa98))
- update TypeScript types and homepage URL ([fd5b32b](https://github.com/kristjanesperanto/leaflet-theme-control/commit/fd5b32bdc0d0fabd108dc49828a7e6c2811aa964))

## [0.1.0](https://github.com/kristjanesperanto/leaflet-theme-control/compare/v0.0.5...v0.1.0) (2025-12-26)

### Features

- auto-update button label on language change ([edc98d3](https://github.com/kristjanesperanto/leaflet-theme-control/commit/edc98d3186888965e151a82331e5ea5d1afdcfda))

## [0.0.5](https://github.com/kristjanesperanto/leaflet-theme-control/compare/v0.0.4...v0.0.5) (2025-12-26)

### Features

- support i18n for button aria-label and title ([c2bd797](https://github.com/kristjanesperanto/leaflet-theme-control/commit/c2bd7975cddcfa7bc441a6ececf6d45bbd2fe375))

## [0.0.4](https://github.com/kristjanesperanto/leaflet-theme-control/compare/v0.0.3...v0.0.4) (2025-12-26)

### Bug Fixes

- only show edit button for the active theme ([17b65f8](https://github.com/kristjanesperanto/leaflet-theme-control/commit/17b65f818be8ce50f91ad9ee53f660ed4d0fdddb))

## [0.0.3](https://github.com/kristjanesperanto/leaflet-theme-control/compare/v0.0.2...v0.0.3) (2025-12-26)

### Bug Fixes

- reset button now properly restores default theme values ([e04c83d](https://github.com/kristjanesperanto/leaflet-theme-control/commit/e04c83d70befeb1ca8863173bb8544b2b4e10e43))

## [0.0.2](https://github.com/kristjanesperanto/leaflet-theme-control/compare/v0.0.1...v0.0.2) (2025-12-25)

### Features

- add panelPosition and panelZIndex options ([cabb053](https://github.com/kristjanesperanto/leaflet-theme-control/commit/cabb053526bf81b9a3979086e706e1fbccfdf6fe))
- comprehensive editor improvements ([380e982](https://github.com/kristjanesperanto/leaflet-theme-control/commit/380e9822c772225f506fe9f75d61b25c839a53b2))
- enhance mobile UX and CSS integration ([2c31288](https://github.com/kristjanesperanto/leaflet-theme-control/commit/2c31288f95a2e5fb90375eae92a440b70b9eeb10))

### Documentation

- update README with new options and improvements ([62efc73](https://github.com/kristjanesperanto/leaflet-theme-control/commit/62efc73be551131754343b25d0fd304ea077da55))

### Chores

- add .versionrc.json for versioning configuration ([799689c](https://github.com/kristjanesperanto/leaflet-theme-control/commit/799689cb02ec7f2a42a88f0c52ec43c029e1134f))

## [0.0.1] - 2024-12-25

### Initial Release

First public release of Leaflet Theme Control - a Leaflet control for switching between visual themes using CSS filters.

#### Features

- **Multiple Built-in Themes**: Light, Dark, Grayscale, and Custom themes out of the box
- **CSS Filter-based**: No need for multiple tile sources - themes use CSS filters on existing tiles
- **Persistent Storage**: Saves user theme preference in localStorage
- **System Theme Detection**: Automatically detects OS dark mode preference via `prefers-color-scheme`
- **Live Theme Switching**: Instant theme changes without reloading map tiles
- **Theme Editor**: Optional UI for customizing themes with visual sliders (filters: invert, hue-rotate, saturate, brightness, contrast, sepia, grayscale)
- **Accessibility**: ARIA labels, keyboard navigation, role="radiogroup" for theme selection
- **i18n Ready**: Customizable labels via `getLabel` and `getEditorLabels` callback functions
- **TypeScript Definitions**: Full type definitions in `types/index.d.ts`
- **CSS Custom Properties**: 60+ CSS variables (`--ltc-*`) for easy visual customization
- **Programmatic API**: Use without UI button for custom integrations
- **ES6 Modules**: Modern ES6 module with named exports (`ThemeControl`, `ThemeEditor`, `DEFAULT_THEMES`)

#### Requirements

- **Leaflet** ≥2.0.0-alpha.1 (Leaflet v2 only, does not support Leaflet v1.x)

#### API

**Options:**

- `position`: Control position (default: `"topright"`)
- `themes`: Theme definitions (default: `DEFAULT_THEMES`)
- `defaultTheme`: Initial theme key (default: `"light"`)
- `storageKey`: localStorage key (default: `"leaflet-theme"`)
- `detectSystemTheme`: Detect OS dark mode (default: `true`)
- `cssSelector`: Elements to apply filter to (default: `".leaflet-tile-pane"`)
- `addButton`: Add UI button to map (default: `true`)
- `enableEditor`: Enable theme editor UI (default: `false`)
- `onChange`: Callback when theme changes: `(themeKey, theme) => {}`
- `getLabel`: Function for translated theme labels: `(themeKey) => string`
- `getEditorLabels`: Function for translated editor UI labels: `(key) => string`

**Methods:**

- `setTheme(themeKey)`: Switch to specific theme
- `getCurrentTheme()`: Get current theme key
- `getThemes()`: Get all available themes

**Editor Methods (when `enableEditor: true`):**

- `editor.open()`: Open theme selector panel
- `editor.openThemeEditor(themeKey)`: Open editor for specific theme
- `editor.close()`: Close editor panel

#### Credits

Originally developed for the [Veggiekarte](https://veggiekarte.de) project.

[0.0.1]: https://github.com/kristjanesperanto/leaflet-theme-control/releases/tag/v0.0.1
