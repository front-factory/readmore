---
description: Animate the expand and collapse with a max-height transition in height mode, and use the transient is-opening and is-closing classes.
---

# Animation

Lines mode cannot be animated: neither `display` nor `line-clamp` can transition. To animate, use
[height mode](/guide/modes#height) and transition `max-height`.

<ReadmoreDemo animate :options="{ height: 80 }" />

## Recipe

```ts
ReadMore.init('.excerpt', {
    height: 80
});
```

```css
.excerpt {
    overflow: hidden;
    transition: max-height 0.4s ease-in-out;
}

.excerpt.is-expanded {
    max-height: var(--readmore-full-height);
}

@media (prefers-reduced-motion: reduce) {
    .excerpt {
        transition: none;
    }
}
```

Three details make it work:

- **`overflow: hidden` is yours.** Readmore removes `readmore-clamp`, and the `overflow: hidden` that comes with it,
  the moment the text expands. Without your own rule, the text would appear at once and only the box would animate.
- **`max-height` on `.is-expanded` is the target.** A transition needs a value to reach, and `none` is not one.
  `--readmore-full-height` is the full content height, in `px`, that Readmore measures on each expand and keeps up
  to date while the text stays expanded, so the transition runs exactly over the text's height.
- **Collapsing plays the same transition backwards**, from that target down to the `height` option.

::: details Using a fixed target instead
A fixed `max-height` also works, but it must be a little above the tallest text you expect. Too large, and the
expansion finishes early while the collapse starts late: the box has nothing to move through between the text's height
and the target. Too small, and the text is cut off.
:::

## Transient classes

Two short-lived classes mark the movement itself, next to `is-expanded` which stays for the whole open state:

| Class        | Option         | Present                                    |
|--------------|----------------|--------------------------------------------|
| `is-opening` | `openingClass` | From the start of an expand, until it ends |
| `is-closing` | `closingClass` | From the start of a collapse, until it ends |

They are removed once the longest transition declared on the element has elapsed, `transition-duration` plus
`transition-delay`, or on the next tick when there is none. Use them for anything that should only run while the text is
moving:

```css
.excerpt.is-opening,
.excerpt.is-closing {
    /* Hint the browser only while the box is resizing. */
    will-change: max-height;
}
```

The overflow check that mounts or unmounts the button waits for that moment too, so the button stays where it is during
a collapse instead of vanishing halfway.

::: tip Respect reduced motion
The recipe turns the transition off under `prefers-reduced-motion: reduce`. With no transition, the transient classes
last a single tick, and the text still expands and collapses.
:::
