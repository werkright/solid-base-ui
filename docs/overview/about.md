# About solid-base-ui

An unstyled SolidJS 2 component library with the API of Base UI v1.9, built on native web platform features.

solid-base-ui ports the parts, props, state, data attributes and CSS variables of [Base UI](https://base-ui.com) v1.9 to Solid 2. Code written for Base UI, including shadcn's Base UI styles, ports to Solid with Solid syntax changes only. Where the browser now does something natively (the top layer, anchor positioning, modal dialogs, close requests), the component uses the browser feature instead of a JavaScript reimplementation.

The library is part of [werkright](https://github.com/werkright), which uses it for its website. It is not affiliated with MUI or Base UI.

## Features

### Headless

The components are unstyled, ship no CSS and prescribe no styling solution. Tailwind, CSS Modules, plain CSS and other approaches all work. You keep full control of your CSS.

### Accessible

The components follow the [WAI-ARIA design patterns](https://www.w3.org/WAI/ARIA/apg/patterns/). See [Accessibility](./accessibility.md) for what is covered and what is left to you.

### Composable

Every part renders one element that you can style, replace with the `render` prop, or wrap in your own component. See [Composition](../handbook/composition.md).

### Small

There are no runtime dependencies besides `solid-js` and `@solidjs/web`. No Floating UI, no focus trap library, no portal or z-index manager. Each module is its own entry point.

### Server rendered

Every component renders on the server and hydrates without warnings. See [Server rendering](../handbook/ssr.md).

## Browser support

Current stable releases only, Chrome 159, Firefox 162 and Safari 27.3 and newer, without polyfills. Base UI targets Baseline Widely Available instead, which is a much older floor. See [Browser support](../handbook/browser-support.md).

## Solid versions

Solid 2 only (`solid-js` and `@solidjs/web` 2.x). Solid 1 is not supported.

## Bundler support

The package ships source under the `solid` export condition and is compiled by your app. Vite with `@solidjs/vite-plugin` 3.x is the tested setup.

## License

MIT. The API and documentation are adapted from Base UI, which is MIT licensed, Copyright (c) 2019 Material-UI SAS.

Adapted from the Base UI documentation (MIT, Copyright (c) 2019 Material-UI SAS).
