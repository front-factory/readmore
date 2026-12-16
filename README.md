# Readmore JS

[![Version](https://flat.badgen.net/npm/v/@frontfactory/readmore)](https://www.npmjs.com/package/@frontfactory/readmore)
[![Downloads](https://flat.badgen.net/npm/dt/@frontfactory/readmore)](https://www.npmjs.com/package/@frontfactory/readmore)
[![License](https://flat.badgen.net/npm/license/@frontfactory/readmore)](https://www.npmjs.com/package/@frontfactory/readmore)

Lightweight, framework-agnostic plugin to clamp text to N lines (or a fixed pixel height) with an ellipsis and a
`Read more` / `Read less` toggle button.

- Zero dependencies
- TypeScript types included
- CSS-driven clamping via `-webkit-line-clamp` or `max-height`
- The toggle button is only created when the text actually overflows
- Accessible by default: `aria-expanded` and `aria-controls` on the toggle button

## Installation

```bash
npm install @frontfactory/readmore
```

Requires Node.js `^22.22.2 || >=24.22` to build from source. The published package is shipped as untranspiled ES2022
(private class members, logical assignment, `ResizeObserver`) and runs in Chrome/Edge 85+, Firefox 90+ and Safari 15+.

### From a CDN

Without a bundler, load the stylesheet and the IIFE build, which exposes `FrontFactory.ReadMore` (an existing
`FrontFactory` global is extended, not replaced). Pin the major version in production:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@frontfactory/readmore@1/dist/readmore.css">
<script src="https://cdn.jsdelivr.net/npm/@frontfactory/readmore@1/dist/readmore.iife.js"></script>
<script>
    FrontFactory.ReadMore.init('.excerpt', {
        lines: 3
    });
</script>
```

## Playground

Try it live on StackBlitz — no installation required:

[![Open in StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/~/github.com/front-factory/readmore)

Or run it locally:

```shell
npm run dev
```

## Usage

```ts
import { ReadMore } from '@frontfactory/readmore';
import '@frontfactory/readmore/style.css';

// clamp to 3 lines
ReadMore.init('.excerpt', {
    lines: 3
});

// clamp to a fixed pixel height
ReadMore.init('.excerpt', {
    height: 80
});
```

`ReadMore.init()` also accepts an element, or any iterable or array-like of elements (`NodeList`, `HTMLCollection`,
array, `Set`…). A third argument restricts a selector to a container:

```ts
ReadMore.init(document.querySelectorAll<HTMLElement>('.excerpt'), {
    lines: 3
});

// only the excerpts inside #news
ReadMore.init('.excerpt', {
    lines: 3
}, document.querySelector('#news')!);
```

Calling `ReadMore.init()` again is safe: elements that are already initialized keep their instance (and its options) and
are returned as is, so you can re-run it after injecting new content.

Or instantiate against a single element:

```ts
const el = document.querySelector<HTMLElement>('#bio');

if (el) new ReadMore(el, {
    lines: 4,
    onToggle: (expanded) => console.log('expanded:', expanded)
});
```

Each toggle also dispatches a bubbling `readmore:toggle` event on the element, handy for event delegation:

```ts
document.addEventListener('readmore:toggle', (event) => {
    const { expanded, instance } = event.detail;
});
```

To veto a toggle, return `false` from the `onBeforeToggle` option, or call `preventDefault()` on the cancelable
`readmore:beforetoggle` event. Both receive the state about to be entered (`expanded`); the callback runs first, and the
event is not dispatched if it returned `false`. A cancelled toggle changes nothing and fires neither `onToggle` nor
`readmore:toggle`. If `onBeforeToggle` throws, the error propagates and the toggle does not happen. It only runs for
toggles that would really happen (no-ops are skipped), including the automatic expansion on focus.

```ts
document.addEventListener('readmore:beforetoggle', (event) => {
    if (event.detail.expanded && !userMayExpand) event.preventDefault();
});
```

Pass `true` or `false` to `toggle()` to force a state, e.g. for an "Expand all" button. Instances already in that
state are left untouched and fire neither `onToggle` nor the event:

```ts
const instances = ReadMore.init('.excerpt');

expandAllButton.addEventListener('click', () => instances.forEach((instance) => instance.toggle(true)));
```

The clamp is re-measured when the element resizes and each time web fonts finish loading. Content changes that keep the
element's size are not detected: call `refresh()` so the button is mounted or removed as needed:

```ts
instance.el.textContent = newText;
instance.refresh();
```

### With a framework (React, Vue…)

The instance holds a button outside the element and is watched by a `ResizeObserver`, so call `destroy()` when the
component unmounts. By default the button is inserted as a sibling of the element, which a framework may remove or
leave behind when it re-renders. The recommended fix is `buttonContainer`: pass an element the framework owns (a ref)
and the button is appended there instead. For example with React:

```tsx
useEffect(() => {
    const instance = new ReadMore(textRef.current!, {
        buttonContainer: buttonRef.current!
    });

    return () => instance.destroy();
}, []);

return (
    <>
        <p ref={textRef}>{children}</p>
        <div ref={buttonRef} />
    </>
);
```

## Options

| Option             | Type                                                         | Default          | Description                                                                                                    |
|--------------------|--------------------------------------------------------------|------------------|----------------------------------------------------------------------------------------------------------------|
| `lines`            | `number \| (el) => number`                                   | `3`              | Number of lines to clamp to (min `1`). Ignored if `height` is set. A function is called with the element.      |
| `height`           | `number \| (el) => number`                                   | —                | Max height in pixels (greater than `0`). Takes precedence over `lines`. A function is called with the element. |
| `threshold`        | `number`                                                     | `0`              | Hidden overflow in pixels tolerated before the button is mounted (min `0`; at least 1px is always required).   |
| `moreText`         | `string`                                                     | `'Read more'`    | Label of the button when the text is collapsed.                                                                |
| `lessText`         | `string`                                                     | `'Read less'`    | Label of the button when the text is expanded.                                                                 |
| `moreLabel`        | `string`                                                     | —                | `aria-label` of the button when collapsed. Should contain `moreText`.                                          |
| `lessLabel`        | `string`                                                     | —                | `aria-label` of the button when expanded. Should contain `lessText`.                                           |
| `buttonClass`      | `string`                                                     | `'readmore-btn'` | Class applied to the toggle button.                                                                            |
| `buttonContainer`  | `HTMLElement`                                                | —                | Element the button is appended to, instead of being inserted after the text.                                   |
| `expandedClass`    | `string`                                                     | `'is-expanded'`  | Class applied to the target element while expanded.                                                            |
| `openingClass`     | `string`                                                     | `'is-opening'`   | Transient class applied while expanding, removed after transition.                                             |
| `closingClass`     | `string`                                                     | `'is-closing'`   | Transient class applied while collapsing, removed after transition.                                            |
| `scrollOnCollapse` | `boolean`                                                    | `false`          | On collapse, scroll the element back into view if its top ended up above the viewport.                         |
| `onBeforeToggle`   | `(expanded: boolean, instance: ReadMore) => boolean \| void` | —                | Called before a toggle with the state about to be entered; returning `false` cancels it.                       |
| `onToggle`         | `(expanded: boolean, instance: ReadMore) => void`            | —                | Callback fired after each toggle, before the `readmore:toggle` event (still dispatched if it throws).          |

For every `*Class` option (`buttonClass`, `expandedClass`, `openingClass` and `closingClass`), an empty string falls back to the default.

## API

```ts
const instance = new ReadMore(element, options);

instance.el;            // the target element
instance.options;       // resolved options (read-only)
instance.toggle();      // expand / collapse programmatically
instance.toggle(true);  // force expand (false: force collapse); no-op if already in that state
instance.expanded;      // boolean getter
instance.button;        // the mounted button, or null
instance.refresh();     // re-check the overflow after a content change
instance.destroy();     // remove button, classes, listeners and generated id; toggle() is a no-op afterwards

ReadMore.init(target, options, root);  // target: selector | element | iterable of elements — returns ReadMore[], reusing existing instances
ReadMore.getInstance(element);         // returns the ReadMore bound to an element, or undefined

// events (both typed in HTMLElementEventMap / DocumentEventMap), event.detail: { expanded, instance }
//   'readmore:beforetoggle' (bubbles, cancelable) — before a toggle; preventDefault() cancels it
//   'readmore:toggle' (bubbles) — after a toggle
```

### Errors

The constructor throws instead of failing silently:

| Error        | When                                                                                                                   |
|--------------|------------------------------------------------------------------------------------------------------------------------|
| `TypeError`  | `element` is not an `HTMLElement`.                                                                                     |
| `Error`      | The element is already initialized — call `destroy()` before re-initializing.                                          |
| `RangeError` | `lines` is not an integer `>= 1`, `height` is not a finite number `> 0`, or `threshold` is not a finite number `>= 0`. |
| `RangeError` | `expandedClass`, `openingClass` or `closingClass` is not a string or contains whitespace.                              |

A `buttonContainer` that is not an `HTMLElement` also throws a `TypeError`.

### Server-side rendering

Importing the module is safe without a browser. There, `ReadMore.init()` is a no-op that returns `[]`, and the
constructor throws a `TypeError` (no `HTMLElement`).

`lines`, `height` and `threshold` also accept numeric strings such as `'3'` (e.g. read from a `data-*` attribute); blank or
non-numeric strings throw a `RangeError`.

`lines` and `height` can also be a function, called with the element, whose returned value is validated like a literal
one (a `RangeError` if invalid). It runs at construction and on each `refresh()`, not on every resize: call
`refresh()` from your own breakpoint listener to re-evaluate it.

```js
ReadMore.init('.excerpt', {
    lines: (el) => (window.innerWidth < 600 ? 2 : Number(el.dataset.lines) || 4)
});

matchMedia('(max-width: 600px)').addEventListener('change', () => {
    document.querySelectorAll('.excerpt').forEach((el) => ReadMore.getInstance(el)?.refresh());
});
```

## Accessibility

When the button is mounted, it gets `aria-expanded` (kept in sync on every toggle) and `aria-controls`
pointing to the target element. If the element has no `id`, a unique one (`readmore-1`, `readmore-2`, …, skipping ids
already used in the page) is generated and removed again on `destroy()`; an existing `id` is always preserved.

When several buttons share the same visible text, give each one a distinct accessible name with `moreLabel` and
`lessLabel`. Keep the visible text inside the label so voice control users can still activate the button by its text:

```ts
new ReadMore(el, {
    moreLabel: 'Read more about Product A',
    lessLabel: 'Read less about Product A'
});
```

## How it works

The plugin sets a CSS custom property on the target element and toggles `.readmore-clamp`. In **lines mode** (default),
it sets `--readmore-lines` and the bundled stylesheet applies `-webkit-line-clamp`, producing an ellipsis at the end of
the last visible line. In **height mode** (`height` option), it sets `--readmore-height` and applies `max-height` via
the `.readmore-clamp--height` modifier class instead. When expanding in height mode, it also sets `--readmore-full-height`
(the full content height in `px`), handy as the `max-height` target of an animation. The toggle button is mounted (right after the element, or inside
`buttonContainer` when set) only when the content actually overflows; a single `ResizeObserver`, shared by every instance, watches the elements and unmounts the
button again if the text ends up fitting (or mounts it later if it starts overflowing). All resized elements are
measured before any button is added or removed, to avoid a layout per element.

### Transient classes for animations

In addition to `expandedClass` (which stays applied for the entire expanded state), the plugin applies short-lived
`openingClass` and `closingClass` markers on the target element at the moment of expand and collapse respectively. Each
is added when the toggle starts and removed automatically once the longest CSS transition declared on the element
(duration + delay) has elapsed — or on the next tick if no transition is declared. The overflow check that mounts or
unmounts the button waits for that moment too, so the button stays in place during a collapse animation. Use them as
hooks to drive enter/leave animations:

```css
.is-opening { 
    /* expand animation */
}

.is-closing {
    /* collapse animation */ 
}
```

### Reduced motion

If you animate the expansion, turn the transition off for users who ask for less motion:

```css
@media (prefers-reduced-motion: reduce) {
    .excerpt {
        transition: none;
    }
}
```

### Fade in height mode

Add the `readmore-fade` class to the element to fade out the bottom of the clamped text in height mode (lines mode
already ends with an ellipsis). The fade is removed while expanded; its size defaults to `2em` and can be changed with
the `--readmore-fade-size` custom property:

```html
<p class="excerpt readmore-fade" style="--readmore-fade-size: 3em">…</p>
```

## Limitations

- While collapsed, `.readmore-clamp` sets `display: -webkit-box` (lines mode) or `display: block` (height mode), which
  overrides the element's own `display`. To clamp a flex or grid container, wrap its content in an inner element and
  initialize the plugin on that element instead.
- In lines mode, how `-webkit-line-clamp` handles several block children (e.g. multiple `<p>`) varies between browsers.
  For rich content, prefer height mode.
- Lines mode cannot be animated: neither `display` nor `line-clamp` can transition. For an animated expand/collapse, use
  height mode with a `max-height` transition.
- In lines mode on Safari/WebKit, `-webkit-line-clamp` places hidden inline elements inside the visible area, so the
  automatic expansion on focus does not trigger. It works in height mode on all browsers, and in lines mode on Chromium
  and Firefox. For focusable content (links, buttons) in clamped text, prefer height mode.
