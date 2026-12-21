// web/tests/lib/components/PaintReveal.test.ts
//
// Tests for the PaintReveal component.
//
// Tested:
// - Draws an aria-hidden layer filled with the color
// - Plays the reveal on the layer and the ink on its parent once on mount, with the same duration
// - With an edge and a lead preset, draws the edge layer first and plays three animations (edge shape, paint shape and ink, the last two after the lead); one layer without an edge or a lead
// - With a settle preset (the star), draws the paint layer then the settle layer and plays three animations (shape, ink, settle); a preset with no settle token draws no settle layer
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
import { circleReveal, curtainReveal, starReveal } from '../../../src/lib/hero/reveal';

const proto = HTMLElement.prototype as { animate?: unknown };

beforeEach(() => {
	document.documentElement.style.setProperty('--paint-curtain-duration', '0.8s');
	document.documentElement.style.setProperty('--paint-curtain-lead', '140ms');
	document.documentElement.style.setProperty(
		'--paint-curtain-ease',
		'cubic-bezier(0.3, 0.6, 0.3, 1)'
	);
	document.documentElement.style.setProperty('--paint-curtain-from', 'polygon(0 0, 0 0, 0 1px)');
	document.documentElement.style.setProperty('--paint-curtain-to', 'polygon(0 0, 1px 0, 0 1px)');
	document.documentElement.style.setProperty('--paint-circle-duration', '0.9s');
	document.documentElement.style.setProperty(
		'--paint-circle-ease',
		'cubic-bezier(0.3, 0.6, 0.3, 1)'
	);
});

afterEach(() => {
	delete proto.animate;
	vi.unstubAllGlobals();
	document.documentElement.removeAttribute('style');
});

const props = { color: '#0077c0', ink: 'light' as const, preset: circleReveal };

const curtain = { ...props, preset: curtainReveal, edge: '#c4ced4' };

describe('PaintReveal with an edge', () => {
	it('draws the edge layer first, then the paint', () => {
		const { container } = render(PaintReveal, { props: curtain });
		const layers = container.querySelectorAll<HTMLElement>('.paint');
		expect(layers).toHaveLength(2);
		expect(layers[0].style.backgroundColor).toBe('rgb(196, 206, 212)');
		expect(layers[1].style.backgroundColor).toBe('rgb(0, 119, 192)');
	});

	it('plays the edge at once and the paint and ink after the lead, once on mount', async () => {
		const animate = vi.fn(() => ({ cancel: () => {} }));
		proto.animate = animate;
		vi.stubGlobal('matchMedia', () => ({ matches: false }));
		const { rerender } = render(PaintReveal, { props: curtain });
		const calls = animate.mock.calls as unknown as [Keyframe[], KeyframeAnimationOptions][];
		expect(calls).toHaveLength(3);
		expect(calls.map((c) => c[1].delay)).toEqual([0, 140, 140]);
		expect(calls.map((c) => c[1].duration)).toEqual([800, 800, 800]);
		await rerender({ ...curtain, color: '#fdb927', edge: '#000000' });
		expect(animate).toHaveBeenCalledTimes(3);
	});

	it('draws both layers and plays nothing under reduced motion', () => {
		const animate = vi.fn(() => ({ cancel: () => {} }));
		proto.animate = animate;
		vi.stubGlobal('matchMedia', () => ({ matches: true }));
		const { container } = render(PaintReveal, { props: curtain });
		expect(animate).not.toHaveBeenCalled();
		expect(container.querySelectorAll('.paint')).toHaveLength(2);
	});

	it('draws one layer and plays two animations with no delay without an edge', () => {
		const animate = vi.fn(() => ({ cancel: () => {} }));
		proto.animate = animate;
		vi.stubGlobal('matchMedia', () => ({ matches: false }));
		const { container } = render(PaintReveal, { props: { ...curtain, edge: null } });
		expect(container.querySelectorAll('.paint')).toHaveLength(1);
		const calls = animate.mock.calls as unknown as [Keyframe[], KeyframeAnimationOptions][];
		expect(calls.map((c) => c[1].delay)).toEqual([0, 0]);
	});

	it('draws one layer for a preset with no lead', () => {
		const { container } = render(PaintReveal, { props: { ...props, edge: '#c4ced4' } });
		expect(container.querySelectorAll('.paint')).toHaveLength(1);
	});
});

describe('PaintReveal with a settle layer', () => {
	beforeEach(() => {
		const root = document.documentElement.style;
		root.setProperty('--paint-star-duration', '0.9s');
		root.setProperty('--paint-star-ease', 'cubic-bezier(0.3, 0.6, 0.3, 1)');
		root.setProperty('--paint-star-shape', 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)');
		root.setProperty('--paint-star-from', '0');
		root.setProperty('--paint-star-turn-from', '-20deg');
		root.setProperty('--paint-star-turn-to', '16deg');
		root.setProperty('--paint-star-frames', '13');
		root.setProperty('--paint-star-settle', '0.75');
	});

	const star = { ...props, preset: starReveal };

	it('draws the star layer then the settle layer, both aria-hidden with the color', () => {
		const { container } = render(PaintReveal, { props: star });
		const layers = container.querySelectorAll<HTMLElement>('.paint');
		expect(layers).toHaveLength(2);
		for (const layer of layers) {
			expect(layer.getAttribute('aria-hidden')).toBe('true');
			expect(layer.style.backgroundColor).toBe('rgb(0, 119, 192)');
		}
	});

	it('plays the shape, the ink and the settle once on mount', async () => {
		const animate = vi.fn(() => ({ cancel: () => {} }));
		proto.animate = animate;
		vi.stubGlobal('matchMedia', () => ({ matches: false }));
		const { rerender } = render(PaintReveal, { props: star });
		const calls = animate.mock.calls as unknown as [Keyframe[], KeyframeAnimationOptions][];
		expect(calls).toHaveLength(3);
		expect(calls.map((c) => c[1].duration)).toEqual([900, 900, 900]);
		await rerender({ ...star, color: '#fdb927' });
		expect(animate).toHaveBeenCalledTimes(3);
	});

	it('draws both layers and plays nothing under reduced motion', () => {
		const animate = vi.fn(() => ({ cancel: () => {} }));
		proto.animate = animate;
		vi.stubGlobal('matchMedia', () => ({ matches: true }));
		const { container } = render(PaintReveal, { props: star });
		expect(animate).not.toHaveBeenCalled();
		expect(container.querySelectorAll('.paint')).toHaveLength(2);
	});

	it('draws no settle layer for the circle', () => {
		const { container } = render(PaintReveal, { props });
		expect(container.querySelectorAll('.paint')).toHaveLength(1);
	});
});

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
		expect(calls[0][1].duration).toBe(900);
		expect(calls[1][1].duration).toBe(900);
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
