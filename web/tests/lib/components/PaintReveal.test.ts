// web/tests/lib/components/PaintReveal.test.ts
//
// Tests for the PaintReveal component.
//
// Tested:
// - Draws an aria-hidden layer filled with the color
// - Plays the reveal on the layer and the ink on its parent once on mount, with the same duration
// - Does not play again when its props change
// - Draws the layer with no animation under reduced motion and without animation support
//
// What is covered:
// - The layer in each motion state; animate is stubbed on the prototype, no real animation runs
//
// Run with: cd web && pnpm exec vitest run tests/lib/components/PaintReveal.test.ts
//
// SEE: web/src/lib/components/PaintReveal.svelte
import { render } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import PaintReveal from '../../../src/lib/components/PaintReveal.svelte';
import { circleReveal } from '../../../src/lib/hero/reveal';

const proto = HTMLElement.prototype as { animate?: unknown };

beforeEach(() => {
	document.documentElement.style.setProperty('--paint-circle-duration', '1.8s');
	document.documentElement.style.setProperty('--paint-circle-ease', 'linear');
});

afterEach(() => {
	delete proto.animate;
	vi.unstubAllGlobals();
	document.documentElement.removeAttribute('style');
});

const props = { color: '#0077c0', ink: 'light' as const, preset: circleReveal };

describe('PaintReveal', () => {
	it('draws an aria-hidden layer filled with the color', () => {
		const { container } = render(PaintReveal, { props });
		const layer = container.querySelector('.paint') as HTMLElement;
		expect(layer.getAttribute('aria-hidden')).toBe('true');
		expect(layer.style.backgroundColor).toBe('rgb(0, 119, 192)');
	});

	it('plays the shape and the ink once on mount, with the same duration', () => {
		const animate = vi.fn(() => ({ cancel: () => {} }));
		proto.animate = animate;
		vi.stubGlobal('matchMedia', () => ({ matches: false }));
		const { container } = render(PaintReveal, { props });
		expect(animate).toHaveBeenCalledTimes(2);
		const calls = animate.mock.calls as unknown as [Keyframe[], KeyframeAnimationOptions][];
		expect(calls[0][1].duration).toBe(1800);
		expect(calls[1][1].duration).toBe(1800);
		expect(container.querySelector('.paint')).toBeTruthy();
	});

	it('does not play again when its props change', async () => {
		const animate = vi.fn(() => ({ cancel: () => {} }));
		proto.animate = animate;
		vi.stubGlobal('matchMedia', () => ({ matches: false }));
		const { rerender } = render(PaintReveal, { props });
		await rerender({ ...props, color: '#fdb927', ink: 'dark' });
		expect(animate).toHaveBeenCalledTimes(2);
	});

	it('draws the layer with no animation under reduced motion', () => {
		const animate = vi.fn(() => ({ cancel: () => {} }));
		proto.animate = animate;
		vi.stubGlobal('matchMedia', () => ({ matches: true }));
		const { container } = render(PaintReveal, { props });
		expect(animate).not.toHaveBeenCalled();
		expect(container.querySelector('.paint')).toBeTruthy();
	});

	it('draws the layer without animation support', () => {
		vi.stubGlobal('matchMedia', () => ({ matches: false }));
		const { container } = render(PaintReveal, { props });
		expect(container.querySelector('.paint')).toBeTruthy();
	});
});
