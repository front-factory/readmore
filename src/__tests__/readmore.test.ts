import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi
} from 'vitest';

import { ReadMore } from '../readmore';

/**
 * jsdom has no ResizeObserver. The plugin creates a single one, shared by every
 * instance and kept across tests, so the stub is installed once and records the
 * observed elements; triggerResize() reports all of them as resized.
 */
const observed = new Set<Element>();
const resizeObservers: unknown[] = [];
const unobserve = vi.fn((el: Element) => observed.delete(el));

let triggerResize: () => void = () => {};

vi.stubGlobal('ResizeObserver', class {
    constructor(cb: ResizeObserverCallback) {
        resizeObservers.push(this);

        triggerResize = () => cb(
            Array.from(observed, target => ({
                target
            }) as ResizeObserverEntry),
            this as unknown as ResizeObserver
        );
    }

    observe = (el: Element) => observed.add(el);
    unobserve = unobserve;
});

/**
 * jsdom always reports scrollHeight/clientHeight as 0. We override the
 * getters per element so we can simulate overflow on demand.
 */
function setOverflow(el: HTMLElement, overflowing: boolean): void {
    Object.defineProperty(el, 'scrollHeight', {
        configurable: true,
        get: () => (overflowing ? 200 : 50)
    });

    Object.defineProperty(el, 'clientHeight', {
        configurable: true,
        get: () => 50
    });
}

function makeEl(overflowing = false): HTMLElement {
    const el = document.createElement('div');

    el.textContent = 'Some long content that may overflow';
    document.body.appendChild(el);
    setOverflow(el, overflowing);

    return el;
}

afterEach(() => {
    // Instances share static state (live registry): don't leak them across tests.
    document.body.querySelectorAll<HTMLElement>('*').forEach(el => ReadMore.getInstance(el)?.destroy());
    document.body.innerHTML = '';
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('ReadMore - constructor', () => {
    it('throws TypeError when not given an HTMLElement', () => {
        expect(() => new ReadMore(null as unknown as HTMLElement)).toThrow(TypeError);
        expect(() => new ReadMore({} as HTMLElement)).toThrow(TypeError);
        expect(() => new ReadMore('div' as unknown as HTMLElement)).toThrow(TypeError);
    });

    it('throws RangeError when lines is less than 1', () => {
        const el = makeEl();

        expect(() => new ReadMore(el, {
            lines: 0
        })).toThrow(RangeError);

        expect(() => new ReadMore(el, {
            lines: -5
        })).toThrow(RangeError);
    });

    it('throws RangeError when height is 0 or negative', () => {
        const el = makeEl();

        expect(() => new ReadMore(el, {
            height: 0
        })).toThrow(RangeError);

        expect(() => new ReadMore(el, {
            height: -10
        })).toThrow(RangeError);
    });

    it('throws RangeError when lines is not an integer', () => {
        const el = makeEl();

        for (const lines of [
            NaN,
            2.5,
            Infinity
        ]) {
            expect(() => new ReadMore(el, {
                lines
            })).toThrow(RangeError);
        }
    });

    it('throws RangeError when height is not a finite number', () => {
        const el = makeEl();

        for (const height of [
            NaN,
            Infinity
        ]) {
            expect(() => new ReadMore(el, {
                height
            })).toThrow(RangeError);
        }
    });

    it('accepts numeric strings for lines and height', () => {
        const rm = new ReadMore(makeEl(), {
            lines: '2' as unknown as number
        });

        expect(rm.options.lines).toBe(2);
        rm.destroy();

        const rmHeight = new ReadMore(makeEl(), {
            height: '120' as unknown as number
        });

        expect(rmHeight.options.height).toBe(120);
        rmHeight.destroy();
    });

    it('still rejects blank and non-numeric strings', () => {
        for (const value of [
            '',
            ' ',
            'abc'
        ]) {
            expect(() => new ReadMore(makeEl(), {
                lines: value as unknown as number
            })).toThrow(RangeError);

            expect(() => new ReadMore(makeEl(), {
                height: value as unknown as number
            })).toThrow(RangeError);
        }
    });

    describe('function values for lines and height', () => {
        it('uses the returned value for lines and keeps the function in options', () => {
            const el = makeEl();
            const fn = vi.fn(() => 2);

            const rm = new ReadMore(el, {
                lines: fn
            });

            expect(fn).toHaveBeenCalledWith(el);
            expect(el.style.getPropertyValue('--readmore-lines')).toBe('2');
            expect(rm.options.lines).toBe(fn);
        });

        it('uses the returned value for height and selects height mode', () => {
            const el = makeEl();

            new ReadMore(el, {
                height: () => 120
            });

            expect(el.style.getPropertyValue('--readmore-height')).toBe('120px');
            expect(el.classList.contains('readmore-clamp--height')).toBe(true);
        });

        it('evaluates per element with init', () => {
            const a = makeEl();
            const b = makeEl();

            a.dataset.n = '1';
            b.dataset.n = '4';

            ReadMore.init([
                a,
                b
            ], {
                lines: el => Number(el.dataset.n)
            });

            expect(a.style.getPropertyValue('--readmore-lines')).toBe('1');
            expect(b.style.getPropertyValue('--readmore-lines')).toBe('4');
        });

        it('accepts a numeric string and rejects invalid returned values', () => {
            const el = makeEl();

            new ReadMore(el, {
                lines: () => '3' as unknown as number
            });

            expect(el.style.getPropertyValue('--readmore-lines')).toBe('3');

            for (const lines of [
                0,
                2.5,
                NaN,
                ''
            ]) {
                expect(() => new ReadMore(makeEl(), {
                    lines: () => lines as number
                })).toThrow(RangeError);
            }

            for (const height of [
                0,
                -1,
                Infinity,
                'abc'
            ]) {
                expect(() => new ReadMore(makeEl(), {
                    height: () => height as number
                })).toThrow(RangeError);
            }
        });

        it('re-evaluates on refresh() and updates the custom property', () => {
            const el = makeEl();

            let value = 2;

            const rm = new ReadMore(el, {
                lines: () => value
            });

            value = 5;
            rm.refresh();
            expect(el.style.getPropertyValue('--readmore-lines')).toBe('5');

            const heightEl = makeEl();

            let h = 100;

            const rmHeight = new ReadMore(heightEl, {
                height: () => h
            });

            h = 60;
            rmHeight.refresh();
            expect(heightEl.style.getPropertyValue('--readmore-height')).toBe('60px');
        });
    });

    describe('cancelable toggle', () => {
        it('passes the target state to onBeforeToggle and to the beforetoggle event', () => {
            const el = makeEl(true);
            const calls: boolean[] = [];
            const events: boolean[] = [];

            el.addEventListener('readmore:beforetoggle', e => events.push((e as CustomEvent).detail.expanded));

            const rm = new ReadMore(el, {
                onBeforeToggle: (expanded, instance) => {
                    calls.push(expanded);
                    expect(instance).toBe(rm);
                }
            });

            rm.toggle();
            rm.toggle();

            expect(calls).toEqual([
                true,
                false
            ]);

            expect(events).toEqual([
                true,
                false
            ]);
        });

        it('cancels when the callback returns false, without dispatching the event', () => {
            const el = makeEl(true);
            const onToggle = vi.fn();
            const before = vi.fn();
            const toggled = vi.fn();

            el.addEventListener('readmore:beforetoggle', before);
            el.addEventListener('readmore:toggle', toggled);

            const rm = new ReadMore(el, {
                onBeforeToggle: () => false,
                onToggle
            });

            rm.toggle();
            expect(rm.expanded).toBe(false);
            expect(el.classList.contains('is-expanded')).toBe(false);
            expect(el.classList.contains('readmore-clamp')).toBe(true);
            expect(rm.el.nextElementSibling?.getAttribute('aria-expanded')).toBe('false');
            expect(before).not.toHaveBeenCalled();
            expect(onToggle).not.toHaveBeenCalled();
            expect(toggled).not.toHaveBeenCalled();
        });

        it('cancels when the event is default-prevented', () => {
            const el = makeEl(true);
            const onToggle = vi.fn();
            const toggled = vi.fn();

            const rm = new ReadMore(el, {
                onToggle
            });

            el.addEventListener('readmore:beforetoggle', e => e.preventDefault());
            el.addEventListener('readmore:toggle', toggled);
            rm.toggle();
            expect(rm.expanded).toBe(false);
            expect(onToggle).not.toHaveBeenCalled();
            expect(toggled).not.toHaveBeenCalled();
        });

        it('allows the toggle when the callback returns undefined or true', () => {
            for (const result of [
                undefined,
                true
            ]) {
                const rm = new ReadMore(makeEl(true), {
                    onBeforeToggle: () => result
                });

                rm.toggle();
                expect(rm.expanded).toBe(true);
            }
        });

        it('does not call the callback or dispatch the event on a no-op toggle', () => {
            const el = makeEl(true);
            const onBeforeToggle = vi.fn();
            const before = vi.fn();

            const rm = new ReadMore(el, {
                onBeforeToggle
            });

            el.addEventListener('readmore:beforetoggle', before);
            rm.toggle(false);
            expect(onBeforeToggle).not.toHaveBeenCalled();
            rm.toggle(true);
            onBeforeToggle.mockClear();
            before.mockClear();
            rm.toggle(true);
            expect(onBeforeToggle).not.toHaveBeenCalled();
            expect(before).not.toHaveBeenCalled();
        });

        it('propagates an exception thrown by the callback and does not toggle', () => {
            const rm = new ReadMore(makeEl(true), {
                onBeforeToggle: () => {
                    throw new Error('boom');
                }
            });

            expect(() => rm.toggle()).toThrow('boom');
            expect(rm.expanded).toBe(false);
        });
    });

    it('defaults threshold to 0 and accepts numeric strings and non-negative numbers', () => {
        const defaults = new ReadMore(makeEl());

        expect(defaults.options.threshold).toBe(0);
        defaults.destroy();

        const rm = new ReadMore(makeEl(), {
            threshold: '16' as unknown as number
        });

        expect(rm.options.threshold).toBe(16);
        rm.destroy();
    });

    it('throws RangeError when threshold is negative, not finite or not numeric', () => {
        for (const threshold of [
            -1,
            NaN,
            Infinity,
            '',
            ' ',
            'abc'
        ]) {
            expect(() => new ReadMore(makeEl(), {
                threshold: threshold as number
            })).toThrow(RangeError);
        }
    });

    it('mounts the button only when the hidden overflow is greater than threshold', () => {
        // setOverflow(el, true) hides 150px.
        const over = new ReadMore(makeEl(true), {
            threshold: 149
        });

        const atLimit = new ReadMore(makeEl(true), {
            threshold: 150
        });

        expect(over.el.nextElementSibling).toBeInstanceOf(HTMLButtonElement);
        expect(atLimit.el.nextElementSibling).toBeNull();
    });

    it('throws RangeError when a state class is blank, contains whitespace or is not a string', () => {
        for (const key of [
            'expandedClass',
            'openingClass',
            'closingClass'
        ] as const) {
            for (const value of [
                ' ',
                'a b',
                null,
                1
            ]) {
                const el = makeEl();

                expect(() => new ReadMore(el, {
                    [key]: value
                } as never)).toThrow(RangeError);

                expect(ReadMore.getInstance(el)).toBeUndefined();
            }
        }
    });

    it('falls back to the default when a state class is an empty string', () => {
        for (const key of [
            'expandedClass',
            'openingClass',
            'closingClass'
        ] as const) {
            const rm = new ReadMore(makeEl(true), {
                [key]: ''
            });

            expect(rm.options[key]).toBe(`is-${key.replace('Class', '')}`);
            expect(() => rm.toggle()).not.toThrow();
            expect(rm.el.classList.contains('is-expanded')).toBe(true);
        }
    });

    it('accepts valid custom state classes', () => {
        const rm = new ReadMore(makeEl(true), {
            expandedClass: 'open',
            openingClass: 'opening',
            closingClass: 'closing'
        });

        expect(rm.options.expandedClass).toBe('open');
        expect(() => rm.toggle()).not.toThrow();
        rm.destroy();
    });

    it('falls back to defaults for options explicitly set to undefined', () => {
        const el = makeEl(true);

        const rm = new ReadMore(el, {
            lines: undefined,
            moreText: undefined,
            height: undefined
        });

        expect(rm.options.lines).toBe(3);
        expect(rm.options.moreText).toBe('Read more');
        expect(rm.options.height).toBeUndefined();
        expect(el.style.getPropertyValue('--readmore-lines')).toBe('3');
        expect(el.nextElementSibling?.textContent).toBe('Read more');
    });

    it('accepts valid lines and height values', () => {
        const a = makeEl();
        const b = makeEl();

        const rmA = new ReadMore(a, {
            lines: 1
        });

        const rmB = new ReadMore(b, {
            height: 1
        });

        expect(rmA.options.lines).toBe(1);
        expect(rmB.options.height).toBe(1);
        rmA.destroy();
        rmB.destroy();
    });

    it('throws when initialized twice on the same element', () => {
        const el = makeEl();
        const rm = new ReadMore(el);

        expect(() => new ReadMore(el)).toThrow('already initialized');
        rm.destroy();
    });

    it('allows re-initialization after destroy', () => {
        const el = makeEl();
        const rm = new ReadMore(el);

        rm.destroy();
        expect(() => new ReadMore(el)).not.toThrow();
    });

    it('getInstance returns the instance for a given element', () => {
        const el = makeEl();
        const rm = new ReadMore(el);

        expect(ReadMore.getInstance(el)).toBe(rm);
        rm.destroy();
        expect(ReadMore.getInstance(el)).toBeUndefined();
    });

    it('applies default options when none are provided', () => {
        const el = makeEl();
        const rm = new ReadMore(el);

        expect(rm.options.lines).toBe(3);
        expect(rm.options.moreText).toBe('Read more');
        expect(rm.options.lessText).toBe('Read less');
        expect(rm.options.buttonClass).toBe('readmore-btn');
        expect(rm.options.expandedClass).toBe('is-expanded');
        expect(rm.options.height).toBeUndefined();
    });

    it('types the resolved options as readonly', () => {
        const rm = new ReadMore(makeEl());

        // @ts-expect-error - checked by `tsc`: options are read-only.
        expect(() => (rm.options.lines = 5)).not.toThrow();
    });

    it('merges custom options over defaults', () => {
        const el = makeEl();

        const rm = new ReadMore(el, {
            lines: 5,
            moreText: 'Plus',
            lessText: 'Moins',
            buttonClass: 'my-btn',
            expandedClass: 'open'
        });

        expect(rm.options.lines).toBe(5);
        expect(rm.options.moreText).toBe('Plus');
        expect(rm.options.lessText).toBe('Moins');
        expect(rm.options.buttonClass).toBe('my-btn');
        expect(rm.options.expandedClass).toBe('open');
    });

    it('exposes the element on the instance', () => {
        const el = makeEl();
        const rm = new ReadMore(el);

        expect(rm.el).toBe(el);
        expect(rm.expanded).toBe(false);
    });
});

describe('ReadMore - lines mode', () => {
    it('sets --readmore-lines and adds the clamp class', () => {
        const el = makeEl();

        new ReadMore(el, {
            lines: 4
        });

        expect(el.style.getPropertyValue('--readmore-lines')).toBe('4');
        expect(el.classList.contains('readmore-clamp')).toBe(true);
        expect(el.classList.contains('readmore-clamp--height')).toBe(false);
        expect(el.style.getPropertyValue('--readmore-height')).toBe('');
    });

    it('uses default lines value when not specified', () => {
        const el = makeEl();

        new ReadMore(el);
        expect(el.style.getPropertyValue('--readmore-lines')).toBe('3');
    });
});

describe('ReadMore - height mode', () => {
    it('sets --readmore-height and adds both clamp classes', () => {
        const el = makeEl();

        new ReadMore(el, {
            height: 120
        });

        expect(el.style.getPropertyValue('--readmore-height')).toBe('120px');
        expect(el.classList.contains('readmore-clamp')).toBe(true);
        expect(el.classList.contains('readmore-clamp--height')).toBe(true);
    });

    it('does not set --readmore-lines in height mode', () => {
        const el = makeEl();

        new ReadMore(el, {
            height: 80
        });

        expect(el.style.getPropertyValue('--readmore-lines')).toBe('');
    });
});

describe('ReadMore - toggle()', () => {
    it('expands and collapses, flipping classes', () => {
        const el = makeEl(true);
        const rm = new ReadMore(el);

        expect(rm.expanded).toBe(false);
        expect(el.classList.contains('readmore-clamp')).toBe(true);
        expect(el.classList.contains('is-expanded')).toBe(false);

        rm.toggle();
        expect(rm.expanded).toBe(true);
        expect(el.classList.contains('readmore-clamp')).toBe(false);
        expect(el.classList.contains('is-expanded')).toBe(true);

        rm.toggle();
        expect(rm.expanded).toBe(false);
        expect(el.classList.contains('readmore-clamp')).toBe(true);
        expect(el.classList.contains('is-expanded')).toBe(false);
    });

    it('toggles the height clamp class only in height mode', () => {
        const el = makeEl(true);

        const rm = new ReadMore(el, {
            height: 100
        });

        expect(el.classList.contains('readmore-clamp--height')).toBe(true);
        rm.toggle();
        expect(el.classList.contains('readmore-clamp--height')).toBe(false);
        rm.toggle();
        expect(el.classList.contains('readmore-clamp--height')).toBe(true);
    });

    it('updates the button text on toggle', () => {
        const el = makeEl(true);

        const rm = new ReadMore(el, {
            moreText: 'More',
            lessText: 'Less'
        });

        const btn = el.nextElementSibling as HTMLButtonElement;

        expect(btn).toBeInstanceOf(HTMLButtonElement);
        expect(btn.textContent).toBe('More');

        rm.toggle();
        expect(btn.textContent).toBe('Less');

        rm.toggle();
        expect(btn.textContent).toBe('More');
    });

    it('toggles when clicking the button', () => {
        const el = makeEl(true);
        const rm = new ReadMore(el);
        const btn = el.nextElementSibling as HTMLButtonElement;

        btn.click();
        expect(rm.expanded).toBe(true);
        btn.click();
        expect(rm.expanded).toBe(false);
    });

    it('calls onToggle callback with the expanded state', () => {
        const onToggle = vi.fn();
        const el = makeEl(true);

        const rm = new ReadMore(el, {
            onToggle
        });

        rm.toggle();
        expect(onToggle).toHaveBeenCalledWith(true, rm);

        rm.toggle();
        expect(onToggle).toHaveBeenCalledWith(false, rm);

        expect(onToggle).toHaveBeenCalledTimes(2);
    });

    it('dispatches a bubbling readmore:toggle event after onToggle', () => {
        const calls: string[] = [];
        const el = makeEl(true);

        const rm = new ReadMore(el, {
            onToggle: () => calls.push('callback')
        });

        const events: Event[] = [];

        // `DocumentEventMap['readmore:toggle']` and the inferred `e` on the element
        // listener only type-check thanks to the global event map augmentation.
        const listener = (e: DocumentEventMap['readmore:toggle']): void => {
            events.push(e);
            calls.push(`event:${e.detail.expanded}`);
        };

        document.addEventListener('readmore:toggle', listener);
        el.addEventListener('readmore:toggle', e => e.detail.instance);
        rm.toggle();
        rm.toggle();
        document.removeEventListener('readmore:toggle', listener);

        expect(calls).toEqual([
            'callback',
            'event:true',
            'callback',
            'event:false'
        ]);

        expect(events[0].target).toBe(el);
        expect((events[0] as CustomEvent).detail.instance).toBe(rm);
    });

    it('still dispatches the event and propagates the error when onToggle throws', () => {
        const error = new Error('boom');
        const listener = vi.fn();
        const el = makeEl(true);

        const rm = new ReadMore(el, {
            onToggle: () => {
                throw error;
            }
        });

        el.addEventListener('readmore:toggle', listener);

        expect(() => rm.toggle()).toThrow(error);
        expect(listener).toHaveBeenCalledOnce();
        expect(rm.expanded).toBe(true);
        expect(el.classList.contains('is-expanded')).toBe(true);
        expect(el.classList.contains('readmore-clamp')).toBe(false);
    });

    it('does not throw when onToggle is not provided', () => {
        const el = makeEl(true);
        const rm = new ReadMore(el);

        expect(() => rm.toggle()).not.toThrow();
    });

    it('toggle(true) expands and toggle(false) collapses', () => {
        const el = makeEl(true);
        const rm = new ReadMore(el);

        rm.toggle(true);
        expect(rm.expanded).toBe(true);
        expect(el.classList.contains('is-expanded')).toBe(true);

        rm.toggle(false);
        expect(rm.expanded).toBe(false);
        expect(el.classList.contains('readmore-clamp')).toBe(true);
    });

    it('does nothing when forced into the current state', () => {
        const onToggle = vi.fn();
        const listener = vi.fn();
        const el = makeEl(true);

        const rm = new ReadMore(el, {
            onToggle
        });

        el.addEventListener('readmore:toggle', listener);
        rm.toggle(false);
        rm.toggle(true);
        rm.toggle(true);

        expect(rm.expanded).toBe(true);
        expect(onToggle).toHaveBeenCalledOnce();
        expect(listener).toHaveBeenCalledOnce();
        expect(el.classList.contains('is-opening')).toBe(true);
    });

    it('inverts the state when given a non-boolean, e.g. as an event listener', () => {
        const el = makeEl(true);
        const rm = new ReadMore(el);
        const trigger = document.createElement('button');

        // Plain JS usage: TypeScript rightly rejects an Event as `force`.
        trigger.addEventListener('click', rm.toggle.bind(rm) as unknown as EventListener);
        trigger.click();
        expect(rm.expanded).toBe(true);
        trigger.click();
        expect(rm.expanded).toBe(false);
    });
});

describe('ReadMore - destroy()', () => {
    it('removes classes and CSS variables', () => {
        const el = makeEl(true);

        const rm = new ReadMore(el, {
            height: 100
        });

        rm.toggle();
        rm.destroy();
        expect(el.classList.contains('readmore-clamp')).toBe(false);
        expect(el.classList.contains('readmore-clamp--height')).toBe(false);
        expect(el.classList.contains('is-expanded')).toBe(false);
        expect(el.style.getPropertyValue('--readmore-lines')).toBe('');
        expect(el.style.getPropertyValue('--readmore-height')).toBe('');
    });

    it('removes the button from the DOM', () => {
        const el = makeEl(true);
        const rm = new ReadMore(el);

        expect(el.nextElementSibling).not.toBeNull();
        rm.destroy();
        expect(el.nextElementSibling).toBeNull();
    });

    it('stops observing the element on destroy', () => {
        const el = makeEl();
        const rm = new ReadMore(el);

        expect(observed.has(el)).toBe(true);
        rm.destroy();
        expect(unobserve).toHaveBeenCalledWith(el);
        expect(observed.has(el)).toBe(false);
    });

    it('toggle() does nothing once destroyed', () => {
        const onToggle = vi.fn();
        const el = makeEl(true);

        const rm = new ReadMore(el, {
            onToggle
        });

        rm.destroy();
        rm.toggle();
        expect(rm.expanded).toBe(false);
        expect(el.className).toBe('');
        expect(onToggle).not.toHaveBeenCalled();
    });

    it('a stale destroy() does not affect a newer instance on the same element', () => {
        const el = makeEl(true);
        const first = new ReadMore(el);

        first.destroy();
        const second = new ReadMore(el);

        first.destroy();
        first.toggle();
        expect(ReadMore.getInstance(el)).toBe(second);
        expect(el.classList.contains('readmore-clamp')).toBe(true);
        expect(el.nextElementSibling).toBeInstanceOf(HTMLButtonElement);
        expect(second.expanded).toBe(false);
    });
});

describe('ReadMore - transient state classes', () => {
    function mockTransition(duration: string, delay: string): void {
        vi.spyOn(window, 'getComputedStyle').mockReturnValue({
            transitionDuration: duration,
            transitionDelay: delay
        } as CSSStyleDeclaration);
    }

    it('applies default opening/closing class names', () => {
        const el = makeEl();
        const rm = new ReadMore(el);

        expect(rm.options.openingClass).toBe('is-opening');
        expect(rm.options.closingClass).toBe('is-closing');
    });

    it('merges custom opening/closing class names', () => {
        const el = makeEl();

        const rm = new ReadMore(el, {
            openingClass: 'opening',
            closingClass: 'closing'
        });

        expect(rm.options.openingClass).toBe('opening');
        expect(rm.options.closingClass).toBe('closing');
    });

    it('adds is-opening on expand and removes it after the fallback timeout', () => {
        vi.useFakeTimers();
        const el = makeEl(true);
        const rm = new ReadMore(el);

        rm.toggle();
        expect(el.classList.contains('is-opening')).toBe(true);
        expect(el.classList.contains('is-closing')).toBe(false);
        vi.runAllTimers();
        expect(el.classList.contains('is-opening')).toBe(false);
    });

    it('adds is-closing on collapse and removes it after the fallback timeout', () => {
        vi.useFakeTimers();
        const el = makeEl(true);
        const rm = new ReadMore(el);

        rm.toggle(); // expand
        vi.runAllTimers();
        rm.toggle(); // collapse
        expect(el.classList.contains('is-closing')).toBe(true);
        expect(el.classList.contains('is-opening')).toBe(false);
        vi.runAllTimers();
        expect(el.classList.contains('is-closing')).toBe(false);
    });

    it('removes the opposite transient class when toggling rapidly', () => {
        vi.useFakeTimers();
        const el = makeEl(true);
        const rm = new ReadMore(el);

        rm.toggle(); // expand -> is-opening
        expect(el.classList.contains('is-opening')).toBe(true);
        rm.toggle(); // collapse -> should remove is-opening, add is-closing
        expect(el.classList.contains('is-opening')).toBe(false);
        expect(el.classList.contains('is-closing')).toBe(true);
    });

    it('removes the transient class once the longest duration + delay has elapsed', () => {
        vi.useFakeTimers();
        mockTransition('0.1s, 0.3s', '0.1s');
        const el = makeEl(true);
        const rm = new ReadMore(el);

        rm.toggle();
        vi.advanceTimersByTime(399);
        expect(el.classList.contains('is-opening')).toBe(true);
        vi.advanceTimersByTime(1);
        expect(el.classList.contains('is-opening')).toBe(false);
    });

    it('removes the transient class even if no transitionend event ever fires', () => {
        vi.useFakeTimers();
        mockTransition('0.3s', '0s');
        const el = makeEl(true);
        const rm = new ReadMore(el);

        rm.toggle();
        vi.advanceTimersByTime(300);
        expect(el.classList.contains('is-opening')).toBe(false);
    });

    it('keeps the button while the collapse transition runs', () => {
        vi.useFakeTimers();
        mockTransition('0.35s', '0s');
        const el = makeEl(true);

        const rm = new ReadMore(el, {
            height: 60
        });

        const btn = el.nextElementSibling as HTMLButtonElement;

        rm.toggle(); // expand
        vi.runAllTimers();
        btn.focus();

        // Right after collapsing, the element still has its expanded height.
        setOverflow(el, false);
        rm.toggle();
        triggerResize();
        expect(el.nextElementSibling).toBe(btn);
        expect(document.activeElement).toBe(btn);

        setOverflow(el, true);
        vi.advanceTimersByTime(350);
        expect(el.nextElementSibling).toBe(btn);
        expect(document.activeElement).toBe(btn);
    });

    it('refreshes the button once the collapse transition ends', () => {
        vi.useFakeTimers();
        mockTransition('0.35s', '0s');
        const el = makeEl(true);
        const rm = new ReadMore(el);

        rm.toggle(); // expand
        vi.runAllTimers();
        setOverflow(el, false);
        rm.toggle(); // collapse
        expect(el.nextElementSibling).not.toBeNull();
        vi.advanceTimersByTime(350);
        expect(el.nextElementSibling).toBeNull();
    });

    it('destroy() cancels a pending transient timer', () => {
        vi.useFakeTimers();
        const el = makeEl(true);
        const rm = new ReadMore(el);

        rm.toggle(); // expand
        vi.runAllTimers();
        rm.toggle(); // collapse
        rm.destroy();
        vi.runAllTimers();
        expect(el.nextElementSibling).toBeNull();
        expect(el.className).toBe('');
    });

    it('uses custom class names when provided', () => {
        vi.useFakeTimers();
        const el = makeEl(true);

        const rm = new ReadMore(el, {
            openingClass: 'opening',
            closingClass: 'closing'
        });

        rm.toggle();
        expect(el.classList.contains('opening')).toBe(true);
        vi.runAllTimers();
        expect(el.classList.contains('opening')).toBe(false);
        rm.toggle();
        expect(el.classList.contains('closing')).toBe(true);
        vi.runAllTimers();
        expect(el.classList.contains('closing')).toBe(false);
    });

    it('destroy() removes lingering transient classes', () => {
        const el = makeEl(true);
        const rm = new ReadMore(el);

        rm.toggle();
        expect(el.classList.contains('is-opening')).toBe(true);
        rm.destroy();
        expect(el.classList.contains('is-opening')).toBe(false);
        expect(el.classList.contains('is-closing')).toBe(false);
    });
});

describe('ReadMore.init - static', () => {
    it('returns a ReadMore array from a CSS selector', () => {
        const a = makeEl();
        const b = makeEl();

        a.classList.add('rm');
        b.classList.add('rm');
        const result = ReadMore.init('.rm');

        expect(Array.isArray(result)).toBe(true);
        expect(result).toHaveLength(2);
        expect(result[0]).toBeInstanceOf(ReadMore);
        expect(result[1]).toBeInstanceOf(ReadMore);
    });

    it('accepts an array of HTMLElements', () => {
        const a = makeEl();
        const b = makeEl();

        const result = ReadMore.init([
            a,
            b
        ], {
            lines: 2
        });

        expect(result).toHaveLength(2);
        expect(result[0].options.lines).toBe(2);
    });

    it('accepts a NodeList', () => {
        const a = makeEl();

        a.classList.add('rm-nl');
        const nodes = document.querySelectorAll<HTMLElement>('.rm-nl');
        const result = ReadMore.init(nodes);

        expect(result).toHaveLength(1);
    });

    it('accepts a single element, an HTMLCollection and any iterable', () => {
        const a = makeEl();
        const b = makeEl();
        const c = makeEl();

        b.classList.add('rm-col');

        expect(ReadMore.init(a)).toEqual([
            ReadMore.getInstance(a)
        ]);

        expect(ReadMore.init(document.getElementsByClassName('rm-col') as HTMLCollectionOf<HTMLElement>)).toEqual([
            ReadMore.getInstance(b)
        ]);

        expect(ReadMore.init(new Set([
            c
        ]))).toEqual([
            ReadMore.getInstance(c)
        ]);

        expect(ReadMore.getInstance(c)).toBeInstanceOf(ReadMore);
    });

    it('only looks for the selector inside root', () => {
        const container = document.createElement('section');
        const inside = makeEl();
        const outside = makeEl();

        inside.classList.add('rm-root');
        outside.classList.add('rm-root');
        container.appendChild(inside);
        document.body.appendChild(container);

        const result = ReadMore.init('.rm-root', {}, container);

        expect(result).toEqual([
            ReadMore.getInstance(inside)
        ]);

        expect(ReadMore.getInstance(outside)).toBeUndefined();
    });

    it('returns an empty array when nothing matches', () => {
        const result = ReadMore.init('.does-not-exist');

        expect(result).toEqual([]);
    });

    it('returns existing instances and initializes only the new elements', () => {
        const a = makeEl();
        const b = makeEl();

        a.classList.add('rm');

        const existing = new ReadMore(a, {
            lines: 5
        });

        b.classList.add('rm');

        const result = ReadMore.init('.rm', {
            lines: 2
        });

        expect(result).toHaveLength(2);
        expect(result[0]).toBe(existing);
        expect(result[0].options.lines).toBe(5);
        expect(result[1]).toBe(ReadMore.getInstance(b));
        expect(result[1].options.lines).toBe(2);
    });
});

describe('ReadMore - button mounting based on overflow', () => {
    it('does not mount the button when content does not overflow', () => {
        const el = makeEl(false);

        new ReadMore(el);
        expect(el.nextElementSibling).toBeNull();
    });

    it('mounts the button when content overflows', () => {
        const el = makeEl(true);

        new ReadMore(el);
        const btn = el.nextElementSibling as HTMLButtonElement;

        expect(btn).toBeInstanceOf(HTMLButtonElement);
        expect(btn.type).toBe('button');
        expect(btn.className).toBe('readmore-btn');
        expect(btn.textContent).toBe('Read more');
    });

    it('uses the configured buttonClass', () => {
        const el = makeEl(true);

        new ReadMore(el, {
            buttonClass: 'custom-btn'
        });

        const btn = el.nextElementSibling as HTMLButtonElement;

        expect(btn.className).toBe('custom-btn');
    });

    it('sets aria-expanded="false" and aria-controls on mount', () => {
        const el = makeEl(true);

        new ReadMore(el);
        const btn = el.nextElementSibling as HTMLButtonElement;

        expect(btn.getAttribute('aria-expanded')).toBe('false');
        expect(btn.getAttribute('aria-controls')).toBe(el.id);
        expect(el.id).toMatch(/^readmore-\d+$/);
        expect(btn.hasAttribute('aria-label')).toBe(false);
    });

    it('skips generated ids already used in the page', () => {
        const first = makeEl(true);

        new ReadMore(first);
        const n = Number(first.id.split('-')[1]);

        for (const offset of [
            1,
            2
        ]) {
            const taken = document.createElement('div');

            taken.id = `readmore-${n + offset}`;
            document.body.appendChild(taken);
        }

        const second = makeEl(true);

        new ReadMore(second);
        expect(second.id).toBe(`readmore-${n + 3}`);
    });

    it('sets aria-label from moreLabel / lessLabel', () => {
        const el = makeEl(true);

        const rm = new ReadMore(el, {
            moreLabel: 'Read more about A',
            lessLabel: 'Read less about A'
        });

        const btn = el.nextElementSibling as HTMLButtonElement;

        expect(btn.getAttribute('aria-label')).toBe('Read more about A');
        rm.toggle();
        expect(btn.getAttribute('aria-label')).toBe('Read less about A');
        expect(btn.textContent).toBe('Read less');
    });

    it('drops aria-label in a state without a label', () => {
        const el = makeEl(true);

        const rm = new ReadMore(el, {
            moreLabel: 'Read more about A'
        });

        const btn = el.nextElementSibling as HTMLButtonElement;

        rm.toggle();
        expect(btn.hasAttribute('aria-label')).toBe(false);
    });

    it('preserves an existing id on the element', () => {
        const el = makeEl(true);

        el.id = 'my-content';
        new ReadMore(el);
        const btn = el.nextElementSibling as HTMLButtonElement;

        expect(btn.getAttribute('aria-controls')).toBe('my-content');
        expect(el.id).toBe('my-content');
    });

    it('updates aria-expanded on toggle', () => {
        const el = makeEl(true);
        const rm = new ReadMore(el);
        const btn = el.nextElementSibling as HTMLButtonElement;

        expect(btn.getAttribute('aria-expanded')).toBe('false');
        rm.toggle();
        expect(btn.getAttribute('aria-expanded')).toBe('true');
        rm.toggle();
        expect(btn.getAttribute('aria-expanded')).toBe('false');
    });

    it('removes the generated id on destroy', () => {
        const el = makeEl(true);
        const rm = new ReadMore(el);

        expect(el.id).toMatch(/^readmore-\d+$/);
        rm.destroy();
        expect(el.id).toBe('');
    });

    it('does not remove a pre-existing id on destroy', () => {
        const el = makeEl(true);

        el.id = 'my-content';
        const rm = new ReadMore(el);

        rm.destroy();
        expect(el.id).toBe('my-content');
    });

    it('unmounts the button when overflow disappears on resize', () => {
        const el = makeEl(true);

        new ReadMore(el);
        expect(el.nextElementSibling).not.toBeNull();

        setOverflow(el, false);
        triggerResize();
        expect(el.nextElementSibling).toBeNull();
    });

    it('mounts the button later if overflow appears on resize', () => {
        const el = makeEl(false);

        new ReadMore(el);
        expect(el.nextElementSibling).toBeNull();

        setOverflow(el, true);
        triggerResize();
        expect(el.nextElementSibling).not.toBeNull();
    });

    it('refresh() re-checks the overflow without a resize', () => {
        const el = makeEl(true);
        const rm = new ReadMore(el);

        setOverflow(el, false);
        rm.refresh();
        expect(el.nextElementSibling).toBeNull();

        setOverflow(el, true);
        rm.refresh();
        expect(el.nextElementSibling).toBeInstanceOf(HTMLButtonElement);
    });

    it('refresh() does nothing once destroyed', () => {
        const el = makeEl(true);
        const rm = new ReadMore(el);

        rm.destroy();
        rm.refresh();
        expect(el.nextElementSibling).toBeNull();
    });

    it('shares a single ResizeObserver between instances', () => {
        const a = makeEl();
        const b = makeEl();

        new ReadMore(a);
        new ReadMore(b);
        expect(resizeObservers).toHaveLength(1);
        expect(observed.has(a) && observed.has(b)).toBe(true);
    });

    it('exposes the mounted button, or null', () => {
        const el = makeEl(true);
        const rm = new ReadMore(el);

        expect(rm.button).toBe(el.nextElementSibling);

        setOverflow(el, false);
        rm.refresh();
        expect(rm.button).toBeNull();

        setOverflow(el, true);
        rm.refresh();
        expect(rm.button).toBe(el.nextElementSibling);

        rm.destroy();
        expect(rm.button).toBeNull();
    });

    it('puts the button back next to an element moved in the page', () => {
        const el = makeEl(true);
        const rm = new ReadMore(el);
        const button = el.nextElementSibling;
        const list = document.createElement('div');

        document.body.appendChild(list);
        list.appendChild(el);
        rm.refresh();

        expect(el.nextElementSibling).toBe(button);
    });

    it('puts back a button removed by someone else', () => {
        const el = makeEl(true);
        const rm = new ReadMore(el);
        const button = el.nextElementSibling!;

        button.remove();
        triggerResize();

        expect(el.nextElementSibling).toBe(button);
        expect(rm.expanded).toBe(false);
    });

    it('leaves a button in buttonContainer where it is', () => {
        const el = makeEl(true);
        const container = document.createElement('div');

        document.body.appendChild(container);

        new ReadMore(el, {
            buttonContainer: container
        });

        triggerResize();

        expect(container.firstElementChild?.tagName).toBe('BUTTON');
        expect(el.nextElementSibling).toBe(container);
    });

    it('ignores a resize entry for an element that is no longer bound', () => {
        const el = makeEl(true);
        const stale = makeEl(true);

        new ReadMore(el);

        // An entry can still arrive for an element destroyed earlier in the same frame.
        observed.add(stale);

        try {
            expect(() => triggerResize()).not.toThrow();
            expect(stale.nextElementSibling).toBeNull();
            expect(el.nextElementSibling).toBeInstanceOf(HTMLButtonElement);
        } finally {
            observed.delete(stale);
        }
    });

    it('ignores a focusin whose target is not an element', () => {
        const el = makeEl(true);
        const rm = new ReadMore(el);

        el.firstChild!.dispatchEvent(new FocusEvent('focusin', {
            bubbles: true
        }));

        expect(rm.expanded).toBe(false);
    });

    it('measures every resized element before mounting any button', () => {
        const log: string[] = [];
        const a = makeEl();
        const b = makeEl();

        new ReadMore(a);
        new ReadMore(b);

        const spy = (el: HTMLElement, name: string): void => {
            Object.defineProperty(el, 'scrollHeight', {
                configurable: true,
                get: () => {
                    log.push(`read:${name}`);

                    return 200;
                }
            });

            const insert = el.insertAdjacentElement.bind(el);

            el.insertAdjacentElement = (where, node) => {
                log.push(`write:${name}`);

                return insert(where, node);
            };
        };

        spy(a, 'a');
        spy(b, 'b');
        triggerResize();

        expect(log).toEqual([
            'read:a',
            'read:b',
            'write:a',
            'write:b'
        ]);
    });
});

describe('ReadMore.init - batched measuring', () => {
    it('measures every new element before mounting any button', () => {
        const log: string[] = [];

        const els = [
            makeEl(),
            makeEl()
        ];

        els.forEach((el, i) => {
            Object.defineProperty(el, 'scrollHeight', {
                configurable: true,
                get: () => {
                    log.push(`read:${i}`);

                    return 200;
                }
            });

            const insert = el.insertAdjacentElement.bind(el);

            el.insertAdjacentElement = (where, node) => {
                log.push(`write:${i}`);

                return insert(where, node);
            };
        });

        ReadMore.init(els);

        expect(log).toEqual([
            'read:0',
            'read:1',
            'write:0',
            'write:1'
        ]);
    });

    it('still syncs the elements created before one throws', () => {
        const el = makeEl(true);

        expect(() => ReadMore.init([
            el,
            null as unknown as HTMLElement
        ])).toThrow(TypeError);

        expect(el.nextElementSibling).toBeInstanceOf(HTMLButtonElement);
    });
});

describe('ReadMore - elements from another window', () => {
    function frameEl(): HTMLElement {
        const frame = document.createElement('iframe');

        document.body.appendChild(frame);

        const doc = frame.contentDocument!;
        const el = doc.createElement('div');

        doc.body.appendChild(el);
        setOverflow(el, true);

        return el;
    }

    it('accepts an element from an iframe and builds the button in its document', () => {
        const el = frameEl();

        expect(el instanceof HTMLElement).toBe(false);

        const rm = new ReadMore(el);
        const btn = el.nextElementSibling;

        expect(btn?.tagName).toBe('BUTTON');
        expect(btn?.ownerDocument).toBe(el.ownerDocument);
        rm.destroy();
    });

    it('init() accepts a single element from an iframe', () => {
        const el = frameEl();

        const [
            rm
        ] = ReadMore.init(el);

        expect(rm?.el).toBe(el);
        rm?.destroy();
    });

    it('accepts a buttonContainer from an iframe', () => {
        const el = frameEl();
        const container = el.ownerDocument.createElement('div');

        el.ownerDocument.body.appendChild(container);

        const rm = new ReadMore(el, {
            buttonContainer: container
        });

        expect(container.firstElementChild?.tagName).toBe('BUTTON');
        rm.destroy();
    });
});

describe('ReadMore - shadow DOM', () => {
    it('does not reuse an id already taken inside the shadow root', () => {
        const probe = new ReadMore(makeEl(true));
        const next = Number(probe.el.id.replace('readmore-', '')) + 1;
        const host = document.createElement('div');

        const root = host.attachShadow({
            mode: 'open'
        });

        const taken = document.createElement('span');
        const el = document.createElement('div');

        taken.id = `readmore-${next}`;
        root.append(taken, el);
        document.body.appendChild(host);
        setOverflow(el, true);

        const rm = new ReadMore(el);

        expect(el.id).not.toBe(taken.id);
        expect(el.nextElementSibling?.getAttribute('aria-controls')).toBe(el.id);
        rm.destroy();
    });
});

describe('ReadMore - focus on button removal', () => {
    function focusButton(el: HTMLElement): void {
        const btn = el.nextElementSibling as HTMLButtonElement;

        btn.focus();
        expect(document.activeElement).toBe(btn);
    }

    it('moves focus to the element when a resize unmounts the focused button', () => {
        const el = makeEl(true);

        new ReadMore(el);
        focusButton(el);

        setOverflow(el, false);
        triggerResize();
        expect(el.nextElementSibling).toBeNull();
        expect(document.activeElement).toBe(el);
    });

    it('moves focus to the button when a collapse hides the focused element', () => {
        vi.useFakeTimers();

        const el = makeEl(true);
        const link = document.createElement('a');

        const rect = (bottom: number) => () => ({
            bottom
        }) as DOMRect;

        link.href = '#';
        el.appendChild(link);

        const rm = new ReadMore(el);

        rm.toggle(true);
        link.focus();
        el.getBoundingClientRect = rect(50);
        link.getBoundingClientRect = rect(180);
        rm.toggle(false);
        vi.runAllTimers();

        expect(document.activeElement).toBe(rm.button);
    });

    it('leaves focus on a visible element after a collapse', () => {
        vi.useFakeTimers();

        const el = makeEl(true);
        const link = document.createElement('a');

        link.href = '#';
        el.appendChild(link);

        const rm = new ReadMore(el);

        rm.toggle(true);
        link.focus();
        rm.toggle(false);
        vi.runAllTimers();

        expect(document.activeElement).toBe(link);
    });

    it('moves focus to the element inside a shadow root', () => {
        const host = document.createElement('div');
        const el = document.createElement('div');

        document.body.appendChild(host);

        host.attachShadow({
            mode: 'open'
        }).appendChild(el);

        setOverflow(el, true);

        const rm = new ReadMore(el);
        const btn = el.nextElementSibling as HTMLButtonElement;

        btn.focus();
        expect(host.shadowRoot!.activeElement).toBe(btn);

        setOverflow(el, false);
        triggerResize();
        expect(host.shadowRoot!.activeElement).toBe(el);
        rm.destroy();
    });

    it('moves focus to the element when destroy() removes the focused button', () => {
        const el = makeEl(true);
        const rm = new ReadMore(el);

        focusButton(el);
        rm.destroy();
        expect(document.activeElement).toBe(el);
    });

    it('removes the temporary tabindex once the element loses focus', () => {
        const el = makeEl(true);
        const rm = new ReadMore(el);

        focusButton(el);
        rm.destroy();
        expect(el.getAttribute('tabindex')).toBe('-1');
        el.blur();
        expect(el.hasAttribute('tabindex')).toBe(false);
    });

    it('keeps an existing tabindex untouched', () => {
        const el = makeEl(true);
        const rm = new ReadMore(el);

        el.setAttribute('tabindex', '0');
        focusButton(el);
        rm.destroy();
        expect(document.activeElement).toBe(el);
        el.blur();
        expect(el.getAttribute('tabindex')).toBe('0');
    });

    it('does not move focus when the button is not focused', () => {
        const el = makeEl(true);
        const other = document.createElement('input');
        const rm = new ReadMore(el);

        document.body.appendChild(other);
        other.focus();
        rm.destroy();
        expect(document.activeElement).toBe(other);
        expect(el.hasAttribute('tabindex')).toBe(false);
    });
});

describe('ReadMore - buttonContainer', () => {
    function makeContainer(): HTMLElement {
        const container = document.createElement('div');

        document.body.appendChild(container);

        return container;
    }

    it('appends the button inside the container, not next to the element', () => {
        const el = makeEl(true);
        const container = makeContainer();

        new ReadMore(el, {
            buttonContainer: container
        });

        expect(container.querySelector('button')).toBeInstanceOf(HTMLButtonElement);
        expect(el.nextElementSibling).toBe(container);
    });

    it('keeps inserting the button as a sibling by default', () => {
        const el = makeEl(true);

        new ReadMore(el);
        expect(el.nextElementSibling).toBeInstanceOf(HTMLButtonElement);
    });

    it('removes the button from the container on destroy()', () => {
        const el = makeEl(true);
        const container = makeContainer();

        const rm = new ReadMore(el, {
            buttonContainer: container
        });

        rm.destroy();
        expect(container.children).toHaveLength(0);
    });

    it('toggles from the button in the container', () => {
        const el = makeEl(true);
        const container = makeContainer();

        const rm = new ReadMore(el, {
            buttonContainer: container
        });

        container.querySelector('button')!.click();
        expect(rm.expanded).toBe(true);
    });

    it('throws TypeError when it is not an HTMLElement', () => {
        for (const bad of [
            '.container',
            {},
            42
        ]) {
            expect(() => new ReadMore(makeEl(), {
                buttonContainer: bad as unknown as HTMLElement
            })).toThrow(TypeError);
        }
    });

    it('does not leave the element bound when the option is rejected', () => {
        const el = makeEl();

        expect(() => new ReadMore(el, {
            buttonContainer: {} as HTMLElement
        })).toThrow(TypeError);

        expect(ReadMore.getInstance(el)).toBeUndefined();
    });

    it('ignores an undefined container', () => {
        const el = makeEl(true);

        new ReadMore(el, {
            buttonContainer: undefined
        });

        expect(el.nextElementSibling).toBeInstanceOf(HTMLButtonElement);
    });

    it('moves focus to the element when the focused button in the container is removed', () => {
        const el = makeEl(true);
        const container = makeContainer();

        new ReadMore(el, {
            buttonContainer: container
        });

        const btn = container.querySelector('button')!;

        btn.focus();
        expect(document.activeElement).toBe(btn);

        setOverflow(el, false);
        triggerResize();
        expect(container.children).toHaveLength(0);
        expect(document.activeElement).toBe(el);
    });
});

describe('ReadMore - web fonts', () => {
    function stubFonts(): () => void {
        let resolve!: () => void;

        const ready = new Promise<void>((r) => {
            resolve = r;
        });

        Object.defineProperty(document, 'fonts', {
            configurable: true,
            value: {
                ready
            }
        });

        return resolve;
    }

    afterEach(() => {
        delete (document as {
            fonts?: unknown;
        }).fonts;
    });

    it('re-measures once the fonts are ready', async () => {
        const resolve = stubFonts();
        const el = makeEl(false);
        const rm = new ReadMore(el);

        expect(el.nextElementSibling).toBeNull();

        setOverflow(el, true);
        resolve();
        await Promise.resolve();
        await Promise.resolve();

        expect(rm.el.nextElementSibling?.tagName).toBe('BUTTON');
    });

    it('works when document.fonts is undefined', () => {
        expect(document.fonts).toBeUndefined();
        expect(() => new ReadMore(makeEl(true))).not.toThrow();
    });

    it('does nothing after destroy()', async () => {
        const resolve = stubFonts();
        const el = makeEl(false);
        const rm = new ReadMore(el);

        rm.destroy();
        setOverflow(el, true);
        resolve();
        await Promise.resolve();
        await Promise.resolve();

        expect(el.nextElementSibling).toBeNull();
    });
});

describe('ReadMore - web fonts, same tick', () => {
    afterEach(() => {
        delete (document as {
            fonts?: unknown;
        }).fonts;
    });

    it('shares one measurement between instances created in the same tick', async () => {
        let resolve!: () => void;

        const ready = new Promise<void>((r) => {
            resolve = r;
        });

        Object.defineProperty(document, 'fonts', {
            configurable: true,
            value: {
                ready
            }
        });

        const first = makeEl(false);
        const second = makeEl(false);

        new ReadMore(first);
        new ReadMore(second);

        setOverflow(first, true);
        setOverflow(second, true);
        resolve();
        await Promise.resolve();
        await Promise.resolve();

        expect(first.nextElementSibling?.tagName).toBe('BUTTON');
        expect(second.nextElementSibling?.tagName).toBe('BUTTON');
    });
});

describe('ReadMore - web fonts, loadingdone', () => {
    const created: ReadMore[] = [];

    let fonts: EventTarget;

    function track(rm: ReadMore): ReadMore {
        created.push(rm);

        return rm;
    }

    beforeEach(() => {
        fonts = Object.assign(new EventTarget(), {
            ready: new Promise<void>(() => {})
        });

        Object.defineProperty(document, 'fonts', {
            configurable: true,
            value: fonts
        });
    });

    afterEach(() => {
        created.splice(0).forEach(rm => rm.destroy());

        delete (document as {
            fonts?: unknown;
        }).fonts;
    });

    it('resyncs a live instance when a late font finishes loading', () => {
        const el = makeEl(false);

        track(new ReadMore(el));
        expect(el.nextElementSibling).toBeNull();

        setOverflow(el, true);
        fonts.dispatchEvent(new Event('loadingdone'));
        expect(el.nextElementSibling?.tagName).toBe('BUTTON');

        setOverflow(el, false);
        fonts.dispatchEvent(new Event('loadingdone'));
        expect(el.nextElementSibling).toBeNull();
    });

    it('does not resync a destroyed instance', () => {
        const el = makeEl(false);
        const rm = new ReadMore(el);

        rm.destroy();
        setOverflow(el, true);
        fonts.dispatchEvent(new Event('loadingdone'));

        expect(el.nextElementSibling).toBeNull();
    });

    it('does not resync an expanded instance', () => {
        const el = makeEl(true);
        const rm = track(new ReadMore(el));

        rm.toggle(true);
        setOverflow(el, false);
        fonts.dispatchEvent(new Event('loadingdone'));

        expect(el.nextElementSibling?.tagName).toBe('BUTTON');
    });

    it('uses a single listener shared by all instances, removed with the last one', () => {
        const add = vi.spyOn(fonts, 'addEventListener');
        const remove = vi.spyOn(fonts, 'removeEventListener');
        const first = new ReadMore(makeEl(false));
        const second = new ReadMore(makeEl(false));

        expect(add).toHaveBeenCalledTimes(1);

        first.destroy();
        expect(remove).not.toHaveBeenCalled();

        second.destroy();
        expect(remove).toHaveBeenCalledTimes(1);
        expect(remove.mock.calls[0][1]).toBe(add.mock.calls[0][1]);
    });

    it('releases an instance whose element left the page without destroy()', () => {
        const remove = vi.spyOn(fonts, 'removeEventListener');
        const el = makeEl(false);
        const rm = new ReadMore(el);

        el.remove();
        triggerResize();

        expect(remove).toHaveBeenCalledWith('loadingdone', expect.any(Function));
        rm.destroy();
    });

    it('resyncs it again once its element is back in the page', () => {
        const el = makeEl(false);
        const rm = track(new ReadMore(el));

        el.remove();
        triggerResize();
        document.body.appendChild(el);
        triggerResize();

        setOverflow(el, true);
        fonts.dispatchEvent(new Event('loadingdone'));
        expect(rm.el.nextElementSibling?.tagName).toBe('BUTTON');
    });

    it('does not throw when document.fonts is missing', () => {
        delete (document as {
            fonts?: unknown;
        }).fonts;

        const rm = new ReadMore(makeEl(true));

        expect(() => rm.destroy()).not.toThrow();
    });
});

describe('ReadMore - toggle() without a button', () => {
    it('toggles the state when the text does not overflow', () => {
        const el = makeEl(false);
        const rm = new ReadMore(el);

        expect(() => rm.toggle(true)).not.toThrow();
        expect(el.nextElementSibling).toBeNull();
    });
});

describe('ReadMore - running CSS transitions', () => {
    class FakeTransition {}

    function stubRunning(el: HTMLElement, finished: Promise<unknown>): void {
        vi.stubGlobal('CSSTransition', FakeTransition);

        el.getAnimations = (() => [
            Object.assign(new FakeTransition(), {
                finished
            })
        ]) as unknown as typeof el.getAnimations;
    }

    afterEach(() => {
        delete (globalThis as {
            CSSTransition?: unknown;
        }).CSSTransition;
    });

    it('waits for running transitions before cleaning up', async () => {
        vi.useFakeTimers();

        let finish!: () => void;

        const el = makeEl(true);
        const rm = new ReadMore(el);

        stubRunning(el, new Promise<void>((r) => {
            finish = r;
        }));

        rm.toggle(true);
        vi.runAllTimers();

        expect(el.classList.contains(rm.options.openingClass)).toBe(true);

        finish();
        await Promise.resolve();
        await Promise.resolve();
        await Promise.resolve();

        expect(el.classList.contains(rm.options.openingClass)).toBe(false);
    });

    it('ignores a transition that ends after destroy()', async () => {
        vi.useFakeTimers();

        let finish!: () => void;

        const el = makeEl(true);
        const rm = new ReadMore(el);

        stubRunning(el, new Promise<void>((r) => {
            finish = r;
        }));

        rm.toggle(true);
        vi.runAllTimers();
        rm.destroy();

        finish();
        await Promise.resolve();
        await Promise.resolve();
        await Promise.resolve();

        expect(el.nextElementSibling).toBeNull();
    });
});

describe('ReadMore - without a browser (SSR)', () => {
    /** Hides the given globals for the duration of `fn`, restoring them even on failure. */
    async function withoutGlobals(names: Array<'HTMLElement' | 'document'>, fn: () => unknown): Promise<void> {
        const originals = names.map(name => globalThis[name]);

        names.forEach(name => vi.stubGlobal(name, undefined));

        try {
            await fn();
        } finally {
            names.forEach((name, i) => vi.stubGlobal(name, originals[i]));
        }
    }

    it('init() returns [] instead of throwing', async () => {
        await withoutGlobals([
            'HTMLElement',
            'document'
        ], () => {
            expect(ReadMore.init('.x')).toEqual([]);
        });
    });

    it('init() returns [] when only HTMLElement is missing', async () => {
        await withoutGlobals([
            'HTMLElement'
        ], () => {
            expect(ReadMore.init('.x')).toEqual([]);
        });
    });

    it('the constructor throws the documented TypeError', async () => {
        await withoutGlobals([
            'HTMLElement'
        ], () => {
            expect(() => new ReadMore({} as never)).toThrow(TypeError);
            expect(() => new ReadMore({} as never)).toThrow('an HTMLElement is required');
        });
    });

    it('importing the module does not throw', async () => {
        await withoutGlobals([
            'HTMLElement',
            'document'
        ], async () => {
            vi.resetModules();
            await expect(import('../readmore')).resolves.toBeDefined();
        });
    });
});

describe('ReadMore - --readmore-full-height', () => {
    it('is set on expand in height mode, measured from scrollHeight', () => {
        const el = makeEl(true);

        const rm = new ReadMore(el, {
            height: 50
        });

        expect(el.style.getPropertyValue('--readmore-full-height')).toBe('');

        rm.toggle();
        expect(el.style.getPropertyValue('--readmore-full-height')).toBe('200px');
    });

    it('follows the content height when the expanded element is resized', () => {
        const el = makeEl(true);

        const rm = new ReadMore(el, {
            height: 50
        });

        rm.toggle();

        // Narrower element: the text wraps onto more lines.
        Object.defineProperty(el, 'scrollHeight', {
            configurable: true,
            get: () => 320
        });

        triggerResize();
        expect(el.style.getPropertyValue('--readmore-full-height')).toBe('320px');

        Object.defineProperty(el, 'scrollHeight', {
            configurable: true,
            get: () => 280
        });

        rm.refresh();
        expect(el.style.getPropertyValue('--readmore-full-height')).toBe('280px');
    });

    it('is not set in lines mode', () => {
        const el = makeEl(true);

        new ReadMore(el).toggle();
        expect(el.style.getPropertyValue('--readmore-full-height')).toBe('');
    });

    it('is removed by destroy()', () => {
        const el = makeEl(true);

        const rm = new ReadMore(el, {
            height: 50
        });

        rm.toggle();
        rm.destroy();
        expect(el.style.getPropertyValue('--readmore-full-height')).toBe('');
    });
});

describe('ReadMore - scrollOnCollapse', () => {
    function mockScroll(el: HTMLElement, top: number): ReturnType<typeof vi.fn> {
        const scrollIntoView = vi.fn();

        el.scrollIntoView = scrollIntoView;

        el.getBoundingClientRect = () => ({
            top
        }) as DOMRect;

        return scrollIntoView;
    }

    it('defaults to false and never scrolls', () => {
        const el = makeEl(true);
        const rm = new ReadMore(el);
        const scrollIntoView = mockScroll(el, -100);

        expect(rm.options.scrollOnCollapse).toBe(false);
        rm.toggle();
        rm.toggle();
        expect(scrollIntoView).not.toHaveBeenCalled();
    });

    it('scrolls into view on collapse when the top is above the viewport', () => {
        const el = makeEl(true);

        const rm = new ReadMore(el, {
            scrollOnCollapse: true
        });

        const scrollIntoView = mockScroll(el, -100);

        rm.toggle();
        expect(scrollIntoView).not.toHaveBeenCalled();

        rm.toggle();

        expect(scrollIntoView).toHaveBeenCalledWith({
            block: 'nearest'
        });
    });

    it('does not scroll when the top is already visible', () => {
        const el = makeEl(true);

        const rm = new ReadMore(el, {
            scrollOnCollapse: true
        });

        const scrollIntoView = mockScroll(el, 10);

        rm.toggle();
        rm.toggle();
        expect(scrollIntoView).not.toHaveBeenCalled();
    });

    it('does not throw when scrollIntoView is missing', () => {
        const el = makeEl(true);

        const rm = new ReadMore(el, {
            scrollOnCollapse: true
        });

        el.getBoundingClientRect = () => ({
            top: -100
        }) as DOMRect;

        rm.toggle();
        expect(() => rm.toggle()).not.toThrow();
    });
});
