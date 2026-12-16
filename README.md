# Readmore

[![npm version](https://img.shields.io/npm/v/@frontfactory/readmore?style=flat-square)](https://www.npmjs.com/package/@frontfactory/readmore)
[![npm downloads](https://img.shields.io/npm/dm/@frontfactory/readmore?style=flat-square)](https://www.npmjs.com/package/@frontfactory/readmore)
[![License](https://img.shields.io/npm/l/@frontfactory/readmore?style=flat-square)](https://github.com/front-factory/readmore/blob/main/LICENSE.md)
[![Docs](https://img.shields.io/badge/docs-readmore.frontfactory.dev-blue?style=flat-square)](https://readmore.frontfactory.dev/guide/)

Clamp text to N lines or a fixed height, with an accessible **Read more / Read less** button that only appears when
there is something left to read. Zero dependencies, framework-agnostic, typed.

- **CSS-driven.** The browser clamps with `-webkit-line-clamp` or `max-height`; Readmore only measures and toggles.
- **Only when needed.** The button is mounted when the text overflows, and removed when it fits again, on every resize.
- **Accessible.** A real `<button>` with `aria-expanded` and `aria-controls`; focus inside the hidden part expands it.
- **Animatable.** Height mode transitions with `max-height`, helped by transient `is-opening` / `is-closing` classes.
- **Under control.** `toggle()`, `refresh()`, `destroy()`, a cancelable `readmore:beforetoggle` event and callbacks.

## Installation

```shell
npm install @frontfactory/readmore
```

The package ships untranspiled ES2022 and runs in Chrome/Edge 85+, Firefox 90+ and Safari 15+.

## Quick start

```html
<p class="excerpt">A long text that will be clamped to three lines…</p>
```

```ts
import { ReadMore } from '@frontfactory/readmore';
import '@frontfactory/readmore/style.css';

ReadMore.init('.excerpt', {
    lines: 3
});
```

The paragraph is clamped to three lines and, if it overflows, a button is inserted right after it. Use `height: 80`
instead of `lines` to clamp to a pixel height.

Try it live on [StackBlitz](https://stackblitz.com/~/github.com/front-factory/readmore), or run `npm run dev` in a clone
of this repository.

### From a CDN

Without a bundler, load the stylesheet and the module build. Pin the major version in production:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@frontfactory/readmore@1/dist/readmore.css">
<script type="module">
    import { ReadMore } from 'https://cdn.jsdelivr.net/npm/@frontfactory/readmore@1/dist/readmore.js';

    ReadMore.init('.excerpt', {
        lines: 3
    });
</script>
```

For a page that cannot use modules, `dist/readmore.iife.js` exposes the same class as `FrontFactory.ReadMore`.

## Options

| Option             | Default          | Description                                                                  |
|--------------------|------------------|------------------------------------------------------------------------------|
| `lines`            | `3`              | Lines to clamp to. A number, or a function called with the element.          |
| `height`           | —                | Height to clamp to, in pixels. Takes precedence over `lines`.                |
| `threshold`        | `0`              | Hidden overflow, in pixels, tolerated before the button is mounted.          |
| `moreText`         | `'Read more'`    | Button text while collapsed.                                                 |
| `lessText`         | `'Read less'`    | Button text while expanded.                                                  |
| `moreLabel`        | —                | `aria-label` while collapsed; should contain `moreText`.                     |
| `lessLabel`        | —                | `aria-label` while expanded; should contain `lessText`.                      |
| `buttonClass`      | `'readmore-btn'` | Class of the button.                                                         |
| `buttonContainer`  | —                | Element the button is appended to, instead of being inserted after the text. |
| `expandedClass`    | `'is-expanded'`  | Class on the element while expanded.                                         |
| `openingClass`     | `'is-opening'`   | Class on the element while it expands.                                       |
| `closingClass`     | `'is-closing'`   | Class on the element while it collapses.                                     |
| `scrollOnCollapse` | `false`          | On collapse, scroll the element back into view if its top is off-screen.     |
| `onBeforeToggle`   | —                | `(expanded, instance)`, called before a toggle; return `false` to cancel.    |
| `onToggle`         | —                | `(expanded, instance)`, called after each toggle.                            |

Types, validation and edge cases are in the [API reference](https://readmore.frontfactory.dev/api/#options).

## API

```ts
const instance = new ReadMore(element, options);

instance.toggle();       // expand or collapse; toggle(true) / toggle(false) forces a state
instance.refresh();      // check the overflow again after a content change
instance.destroy();      // remove the button, classes, listeners and generated id
instance.expanded;       // whether the text is expanded
instance.button;         // the mounted button, or null
instance.el;             // the clamped element
instance.options;        // the resolved options

ReadMore.init(target, options, root); // selector, element or list of elements; returns ReadMore[]
ReadMore.getInstance(element);        // the instance bound to an element, or undefined
```

Both events bubble and carry `{ expanded, instance }` in `event.detail`:

```ts
document.addEventListener('readmore:beforetoggle', (event) => {
    if (event.detail.expanded && !userMayExpand) event.preventDefault();
});

document.addEventListener('readmore:toggle', (event) => {
    console.log(event.detail.expanded);
});
```

## With a framework

Create the instance after mount, call `destroy()` before unmount, and give the button an element the framework owns
with `buttonContainer`, so a re-render never drops or duplicates it. With React:

```tsx
useEffect(() => {
    const instance = new ReadMore(textRef.current!, {
        buttonContainer: buttonRef.current!
    });

    return () => instance.destroy();
}, []);
```

Vue and server rendering are covered in the [Frameworks](https://readmore.frontfactory.dev/guide/frameworks) guide.

## Documentation

Full guides on **[readmore.frontfactory.dev](https://readmore.frontfactory.dev/guide/)**:

- [Modes](https://readmore.frontfactory.dev/guide/modes): lines or height, function values, ignoring a small overflow.
- [Controlling instances](https://readmore.frontfactory.dev/guide/controlling): expand all, events, content changes.
- [Styling](https://readmore.frontfactory.dev/guide/styling) and [Animation](https://readmore.frontfactory.dev/guide/animation):
  the button, the fade, `max-height` transitions.
- [Accessibility](https://readmore.frontfactory.dev/guide/accessibility): naming several buttons, translating, focus.
- [How it works](https://readmore.frontfactory.dev/guide/how-it-works): measuring, resizing, and the known limits.

## Contributing

Building from source requires Node.js `^22.22.2 || >=24.22`.

```shell
npm install
npm run dev            # playground
npm test               # unit tests (jsdom)
npm run test:browser   # Chromium, Firefox and WebKit (npx playwright install first)
npm run lint
npm run docs:dev       # documentation site
```

Commits follow [Conventional Commits](https://www.conventionalcommits.org), which drive the releases.

## License

[MIT](https://github.com/front-factory/readmore/blob/main/LICENSE.md)
