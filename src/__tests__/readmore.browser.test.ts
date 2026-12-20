/// <reference types="vite/client" />

import {
    afterEach,
    describe,
    expect,
    it
} from 'vitest';

import { ReadMore } from '../readmore';
import '../readmore.css';
import css from '../readmore.css?inline';

const LINE_HEIGHT = 20;
const LONG_TEXT = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. '.repeat(8);

const instances: ReadMore[] = [];

function wait(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function makeEl(text = LONG_TEXT, className = ''): HTMLElement {
    const el = document.createElement('p');

    el.className = className;
    el.textContent = text;
    el.style.width = '200px';
    el.style.margin = '0';
    el.style.font = `16px/${LINE_HEIGHT}px monospace`;
    document.body.appendChild(el);

    return el;
}

function readMore(...args: ConstructorParameters<typeof ReadMore>): ReadMore {
    const instance = new ReadMore(...args);

    instances.push(instance);

    return instance;
}

afterEach(() => {
    instances.splice(0).forEach(instance => instance.destroy());
    document.body.innerHTML = '';
    document.head.querySelectorAll('style[data-test]').forEach(style => style.remove());
});

function addStyle(css: string): void {
    const style = document.createElement('style');

    style.dataset.test = '';
    style.textContent = css;
    document.head.appendChild(style);
}

describe('ReadMore in a real browser', () => {
    it('clamps to the given number of lines and mounts the button', () => {
        const el = makeEl();

        readMore(el, {
            lines: 2
        });

        expect(el.clientHeight).toBe(2 * LINE_HEIGHT);
        expect(el.scrollHeight).toBeGreaterThan(2 * LINE_HEIGHT);
        expect(el.nextElementSibling).toBeInstanceOf(HTMLButtonElement);
    });

    describe('focus inside the clamped text', () => {
        function makeWithLinks(): {
            el: HTMLElement;
            visible: HTMLAnchorElement;
            hidden: HTMLAnchorElement;
        } {
            const el = makeEl('');
            const visible = document.createElement('a');
            const hidden = document.createElement('a');

            visible.href = hidden.href = '#';
            visible.textContent = 'first';
            hidden.textContent = 'last';
            el.append(visible, ` ${LONG_TEXT} `, hidden);

            return {
                el,
                visible,
                hidden
            };
        }

        // Height mode: WebKit places inline boxes hidden by -webkit-line-clamp inside the visible area.
        it('expands when a hidden element receives focus', () => {
            const { el, hidden } = makeWithLinks();

            const rm = readMore(el, {
                height: 50
            });

            let events = 0;

            el.addEventListener('readmore:toggle', () => events++);
            hidden.focus();

            expect(rm.expanded).toBe(true);
            expect(events).toBe(1);
        });

        it('stays collapsed when a visible element receives focus', () => {
            const { el, visible } = makeWithLinks();

            const rm = readMore(el, {
                lines: 2
            });

            visible.focus();

            expect(rm.expanded).toBe(false);
        });

        // Height mode, as above: WebKit reports line-clamped boxes inside the visible area.
        it('moves focus to the button when a collapse by code hides the focused element', async () => {
            const { el, hidden } = makeWithLinks();

            const rm = readMore(el, {
                height: 50
            });

            hidden.focus();
            expect(rm.expanded).toBe(true);

            rm.toggle(false);
            await expect.poll(() => document.activeElement).toBe(el.nextElementSibling);
            expect(el.scrollTop).toBe(0);
        });

        it('keeps focus on a visible element when collapsing by code', async () => {
            const { el, visible } = makeWithLinks();

            const rm = readMore(el, {
                lines: 2
            });

            rm.toggle(true);
            visible.focus();
            rm.toggle(false);
            await expect.poll(() => el.classList.contains('is-closing')).toBe(false);

            expect(document.activeElement).toBe(visible);
        });

        it('no longer expands after destroy()', () => {
            const { el, hidden } = makeWithLinks();

            const rm = readMore(el, {
                height: 50
            });

            rm.destroy();
            hidden.focus();

            expect(rm.expanded).toBe(false);
        });
    });

    it('does not mount the button when the text fits', () => {
        const el = makeEl('Short text.');

        readMore(el, {
            lines: 2
        });

        expect(el.clientHeight).toBe(LINE_HEIGHT);
        expect(el.nextElementSibling).toBeNull();
    });

    it('clamps to a fixed height in height mode', () => {
        const el = makeEl();

        readMore(el, {
            height: 50
        });

        expect(el.clientHeight).toBe(50);
        expect(el.nextElementSibling).toBeInstanceOf(HTMLButtonElement);
    });

    it('fades the bottom in height mode with readmore-fade, only while collapsed', () => {
        const el = makeEl(LONG_TEXT, 'readmore-fade');

        const rm = readMore(el, {
            height: 60
        });

        expect(getComputedStyle(el).maskImage).toContain('linear-gradient');

        rm.toggle();
        expect(getComputedStyle(el).maskImage).toBe('none');
    });

    describe('printing', () => {
        // Media emulation is not available here: load the stylesheet again with its print rules
        // applied to every medium. From the source text, as WebKit re-serializes
        // `-webkit-line-clamp` as `line-clamp`, which it does not support.
        function applyPrintRules(): void {
            expect(css).toContain('@media print');
            addStyle(css.replace('@media print', '@media all'));
        }

        it('prints the whole text in lines mode, without the button', () => {
            const el = makeEl();

            readMore(el, {
                lines: 2
            });

            applyPrintRules();

            expect(el.clientHeight).toBe(el.scrollHeight);
            expect(el.clientHeight).toBeGreaterThan(2 * LINE_HEIGHT);
            expect(getComputedStyle(el.nextElementSibling!).display).toBe('none');
        });

        it('prints the whole text in height mode, without the fade', () => {
            const el = makeEl(LONG_TEXT, 'readmore-fade');

            readMore(el, {
                height: 50
            });

            applyPrintRules();

            expect(el.clientHeight).toBeGreaterThan(50);
            expect(el.clientHeight).toBe(el.scrollHeight);
            expect(getComputedStyle(el).maskImage).toBe('none');
        });
    });

    it('does not fade in lines mode', () => {
        const el = makeEl(LONG_TEXT, 'readmore-fade');

        readMore(el, {
            lines: 2
        });

        expect(getComputedStyle(el).maskImage).toBe('none');
    });

    it('expands to the full height and collapses back', () => {
        const el = makeEl();

        const rm = readMore(el, {
            lines: 2
        });

        rm.toggle();
        // Firefox on Linux reports a scrollHeight 1px above the box.
        expect(Math.abs(el.clientHeight - el.scrollHeight)).toBeLessThanOrEqual(1);
        expect(el.clientHeight).toBeGreaterThan(2 * LINE_HEIGHT);

        rm.toggle();
        expect(el.clientHeight).toBe(2 * LINE_HEIGHT);
    });

    it('clamps an element of an iframe and follows its resizes', async () => {
        const frame = document.createElement('iframe');

        document.body.appendChild(frame);

        const doc = frame.contentDocument!;
        const style = doc.createElement('style');
        const el = doc.createElement('p');

        style.textContent = css;
        doc.head.appendChild(style);
        el.textContent = LONG_TEXT;
        el.style.cssText = `width: 200px; margin: 0; font: 16px/${LINE_HEIGHT}px monospace`;
        doc.body.appendChild(el);

        readMore(el, {
            lines: 2
        });

        expect(el.clientHeight).toBe(2 * LINE_HEIGHT);
        expect(el.nextElementSibling?.tagName).toBe('BUTTON');

        el.style.width = '10000px';
        await expect.poll(() => el.nextElementSibling).toBeNull();
    });

    it('mounts or removes the button when the element is resized', async () => {
        const el = makeEl();

        readMore(el, {
            lines: 2
        });

        expect(el.nextElementSibling).toBeInstanceOf(HTMLButtonElement);

        el.style.width = '10000px';
        await expect.poll(() => el.nextElementSibling).toBeNull();

        el.style.width = '200px';
        await expect.poll(() => el.nextElementSibling).toBeInstanceOf(HTMLButtonElement);
    });

    it('keeps the focused button in place during a max-height collapse transition', async () => {
        addStyle(`
            .animated { transition: max-height 200ms linear; }
            .animated.is-expanded { max-height: 1000px; }
        `);

        const el = makeEl(LONG_TEXT, 'animated');

        const rm = readMore(el, {
            height: 60
        });

        const btn = el.nextElementSibling as HTMLButtonElement;

        rm.toggle();
        await wait(300);
        btn.focus();

        rm.toggle();
        // Early in the collapse, max-height is still above the content height:
        // the text does not overflow yet, but the button must stay.
        await wait(50);
        expect(el.scrollHeight - el.clientHeight).toBeLessThanOrEqual(1);
        expect(el.nextElementSibling).toBe(btn);
        expect(document.activeElement).toBe(btn);

        await wait(300);
        expect(el.clientHeight).toBe(60);
        expect(el.nextElementSibling).toBe(btn);
        expect(document.activeElement).toBe(btn);
    });

    it('removes the transient class when the declared transition animates nothing', async () => {
        const el = makeEl();

        // In lines mode, toggling only changes non-animatable properties, so no
        // `transitionend` ever fires.
        el.style.transition = 'all 100ms';

        const rm = readMore(el, {
            lines: 2
        });

        rm.toggle();
        expect(el.classList.contains('is-opening')).toBe(true);

        await expect.poll(() => el.classList.contains('is-opening'), {
            timeout: 1000
        }).toBe(false);
    });

    it('sets --readmore-full-height to the full content height on expand', () => {
        const el = makeEl();

        const rm = readMore(el, {
            height: 50
        });

        const full = el.scrollHeight;

        rm.toggle();
        expect(el.style.getPropertyValue('--readmore-full-height')).toBe(`${full}px`);
        expect(full).toBeGreaterThan(50);
    });

    it('animates up to --readmore-full-height', async () => {
        addStyle(`
            .animated { overflow: hidden; transition: max-height 100ms linear; }
            .animated.is-expanded { max-height: var(--readmore-full-height); }
        `);

        const el = makeEl(LONG_TEXT, 'animated');

        const rm = readMore(el, {
            height: 60
        });

        const full = el.scrollHeight;

        rm.toggle();
        await wait(250);
        expect(Math.abs(el.clientHeight - full)).toBeLessThanOrEqual(1);
    });

    it('scrolls the element back into view on collapse with scrollOnCollapse', () => {
        const el = makeEl();

        const rm = readMore(el, {
            lines: 2,
            scrollOnCollapse: true
        });

        el.style.marginBottom = '3000px';
        el.scrollIntoView();
        rm.toggle();
        window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + 1000);
        expect(el.getBoundingClientRect().top).toBeLessThan(0);

        rm.toggle();
        expect(el.getBoundingClientRect().top).toBeGreaterThanOrEqual(0);
    });

    // Clamping shortens the page, which can remove its scrollbar and widen the
    // element so the text fits. The clamp stays on, so the layout must settle.
    it('settles when clamping removes the page scrollbar', async () => {
        const el = makeEl();
        const filler = document.createElement('div');
        const word = 'x'.repeat(Math.floor(document.documentElement.clientWidth / 9.6 / 2) - 1);

        document.body.style.margin = '0';
        el.style.width = 'auto';
        el.textContent = `${word} ${word}`;
        filler.style.height = `${window.innerHeight - 30}px`;
        document.body.appendChild(filler);

        const rm = readMore(el, {
            lines: 1
        });

        const states: boolean[] = [];

        for (let i = 0; i < 10; i++) {
            states.push(rm.el.nextElementSibling instanceof HTMLButtonElement);
            await new Promise(requestAnimationFrame);
        }

        document.body.style.margin = '';
        expect(states.filter((state, i) => i > 0 && state !== states[i - 1]).length).toBeLessThanOrEqual(1);
    });

    // An image loading in a clamped element does not resize the element itself,
    // so the ResizeObserver stays silent while the content now overflows.
    it('mounts the button when an image loads and makes the content overflow', async () => {
        const el = makeEl('short');
        const img = document.createElement('img');
        const loaded = new Promise(resolve => img.addEventListener('load', resolve));

        el.appendChild(img);

        readMore(el, {
            height: 50
        });

        expect(el.nextElementSibling).toBeNull();

        img.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="200"></svg>';
        await loaded;
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);

        expect(el.scrollHeight).toBeGreaterThan(50);
        expect(el.nextElementSibling).toBeInstanceOf(HTMLButtonElement);
    });

    it('mounts the button only when the hidden overflow is greater than threshold', () => {
        // 3 lines of content (60px) in a 50px clamp: 10px hidden.
        const strict = makeEl('a\nb\nc', '');
        const tolerant = makeEl('a\nb\nc', '');

        strict.style.whiteSpace = tolerant.style.whiteSpace = 'pre';

        readMore(strict, {
            height: 50
        });

        readMore(tolerant, {
            height: 50,
            threshold: 16
        });

        expect(strict.scrollHeight - strict.clientHeight).toBeGreaterThan(1);
        expect(strict.nextElementSibling).toBeInstanceOf(HTMLButtonElement);
        expect(tolerant.nextElementSibling).toBeNull();
    });

    it('clamps each element to the number of lines returned by a function', () => {
        const one = makeEl();
        const three = makeEl();

        one.dataset.lines = '1';
        three.dataset.lines = '3';

        ReadMore.init([
            one,
            three
        ], {
            lines: el => Number(el.dataset.lines)
        }).forEach(instance => instances.push(instance));

        expect(one.clientHeight).toBe(LINE_HEIGHT);
        expect(three.clientHeight).toBe(3 * LINE_HEIGHT);
    });

    it('keeps the text clamped when a beforetoggle listener cancels the button click', () => {
        const el = makeEl();

        readMore(el, {
            lines: 2
        });

        el.addEventListener('readmore:beforetoggle', e => e.preventDefault());
        (el.nextElementSibling as HTMLButtonElement).click();

        expect(el.clientHeight).toBe(2 * LINE_HEIGHT);
        expect(el.nextElementSibling?.getAttribute('aria-expanded')).toBe('false');
    });

    it('does not scroll on collapse without scrollOnCollapse', () => {
        const el = makeEl();

        const rm = readMore(el, {
            lines: 2
        });

        el.style.marginBottom = '3000px';
        rm.toggle();
        window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + 1000);

        rm.toggle();
        expect(el.getBoundingClientRect().top).toBeLessThan(0);
    });
});
