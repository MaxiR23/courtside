// web/tests/lib/hero/reveal.test.ts
//
// Tests for the champion paint reveal.
//
// Tested:
// - curtainReveal sweeps from the from token to the to token whatever the origin and radius, over the curtain duration, ease and lead tokens
// - paintParams and inkParams carry a given delay token and none without one
// - paint with the edge layer plays only its shape with no delay; with the main layer shape and ink after the lead; a single layer no delay
// - INK_TAG reads the ink roles
// - circleReveal grows a circle from the from token to the given radius at the origin, over the circle duration and easing tokens
// - originAt gives the origin's center relative to the box, and the box center without an origin
// - farthestCorner gives the distance to the farthest box corner from the origin center (box center without one), rounded up, 0 for an empty box
// - inkStyle maps every role to its light token, and to its dark token
// - inkParams animates every role from its current color token (the ring from transparent) to the ink token, over the preset's duration and easing, with backwards fill
// - registerInkRoles registers each role once as an inherited color, and does nothing without CSS.registerProperty
// - paint on a layer with no parent plays nothing and destroys safely
// - the circle, the curtain's main layer and the star play the shape and the ink with the same duration and easing
// - paint plays the shape on the layer and the ink on its parent, nothing under reduced motion or without animate, and destroy cancels both
// - originPoint gives the origin center in px (the box center without one)
// - starFrames grows a turning polygon from the origin until its farthest point reaches the reach; fewer than 2 frames or an unparsable shape gives none
// - starReveal reads the star tokens, needs the geometry, and names the settle token
// - settleParams fades opacity in from the settle offset, linear, backwards fill; a settle layer plays opacity only
// - a single or main layer holds [data-paint-clear] elements see-through for the preset's time and cancels them on destroy; an edge or settle layer, reduced motion and a box with none play nothing on them
//
// What is covered:
// - Happy path, reduced motion, missing animation support
//
// Run with: cd web && pnpm exec vitest run tests/lib/hero/reveal.test.ts
//
// SEE: web/src/lib/hero/reveal.ts
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
	circleReveal,
	curtainReveal,
	farthestCorner,
	INK_TAG,
	inkParams,
	inkStyle,
	INK_ROLES,
	originAt,
	originPoint,
	paint,
	paintParams,
	registerInkRoles,
	settleParams,
	starFrames,
	starReveal
} from '../../../src/lib/hero/reveal';

const CURVE = 'cubic-bezier(0.3, 0.6, 0.3, 1)';

const tokens: Record<string, string> = {
	'--paint-circle-duration': '0.9s',
	'--paint-circle-ease': CURVE,
	'--paint-circle-from': '0%',
	'--paint-curtain-duration': '0.8s',
	'--paint-curtain-lead': '140ms',
	'--paint-curtain-ease': CURVE,
	'--paint-curtain-from': 'polygon(1)',
	'--paint-curtain-to': 'polygon(2)',
	'--paint-star-duration': '0.9s',
	'--paint-star-ease': CURVE,
	'--paint-star-shape': 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)',
	'--paint-star-from': '0',
	'--paint-star-turn-from': '-20deg',
	'--paint-star-turn-to': '16deg',
	'--paint-star-frames': '13',
	'--paint-star-settle': '0.75'
};
for (const r of INK_ROLES) {
	if (r.from) tokens[r.from] = `from(${r.from})`;
	tokens[r.light] = `light(${r.light})`;
	tokens[r.dark] = `dark(${r.dark})`;
}
const read = (name: string) => tokens[name] ?? '';

function rect(left: number, top: number, width: number, height: number): DOMRectReadOnly {
	return { left, top, width, height } as DOMRectReadOnly;
}

function setup(withOrigin: boolean) {
	for (const [name, value] of Object.entries(tokens)) {
		document.documentElement.style.setProperty(name, value);
	}
	const box = document.createElement('div');
	const layer = document.createElement('div');
	box.append(layer);
	if (withOrigin) {
		const origin = document.createElement('div');
		origin.setAttribute('data-paint-origin', '');
		origin.getBoundingClientRect = () => rect(300, 60, 100, 100) as DOMRect;
		box.append(origin);
	}
	box.getBoundingClientRect = () => rect(100, 10, 800, 400) as DOMRect;
	const cancelLayer = vi.fn();
	const cancelBox = vi.fn();
	Object.assign(layer, { animate: vi.fn(() => ({ cancel: cancelLayer })) });
	Object.assign(box, { animate: vi.fn(() => ({ cancel: cancelBox })) });
	document.body.append(box);
	return { box, layer, cancelLayer, cancelBox };
}

function reducedMotion(reduced: boolean) {
	vi.stubGlobal('matchMedia', () => ({ matches: reduced }));
}

afterEach(() => {
	vi.unstubAllGlobals();
	document.body.replaceChildren();
	document.documentElement.removeAttribute('style');
});

describe('circleReveal', () => {
	it('grows a circle from the from token to the to token at the origin', () => {
		expect(circleReveal.keyframes(read, '40px 50px', '627px')).toEqual([
			{ clipPath: 'circle(0% at 40px 50px)' },
			{ clipPath: 'circle(627px at 40px 50px)' }
		]);
		expect(circleReveal.durationToken).toBe('--paint-circle-duration');
		expect(circleReveal.easing).toBe('--paint-circle-ease');
	});
});

describe('curtainReveal', () => {
	it('sweeps from the from token to the to token, whatever the origin and radius', () => {
		const expected = [{ clipPath: 'polygon(1)' }, { clipPath: 'polygon(2)' }];
		expect(curtainReveal.keyframes(read, '1px 2px', '9px')).toEqual(expected);
		expect(curtainReveal.keyframes(read, '50% 50%', '400px')).toEqual(expected);
		expect(curtainReveal.durationToken).toBe('--paint-curtain-duration');
		expect(curtainReveal.easing).toBe('--paint-curtain-ease');
		expect(curtainReveal.leadToken).toBe('--paint-curtain-lead');
	});

	it('has no lead on the circle', () => {
		expect(circleReveal.leadToken).toBeUndefined();
	});
});

describe('INK_TAG', () => {
	it('reads the ink roles', () => {
		expect(INK_TAG).toEqual({ borderColor: 'var(--ink-accent)', color: 'var(--ink-accent-light)' });
	});
});

describe('delay tokens', () => {
	it('are carried when given and absent without one', () => {
		expect(paintParams(curtainReveal, 'x', 'y', '--paint-curtain-lead').delayToken).toBe(
			'--paint-curtain-lead'
		);
		expect(inkParams(curtainReveal, 'dark', '--paint-curtain-lead').delayToken).toBe(
			'--paint-curtain-lead'
		);
		expect(paintParams(curtainReveal, 'x', 'y').delayToken).toBeUndefined();
		expect(inkParams(curtainReveal, 'dark').delayToken).toBeUndefined();
	});
});

describe('originAt', () => {
	it("gives the origin's center relative to the box", () => {
		expect(originAt(rect(100, 10, 800, 400), rect(300, 60, 100, 100))).toBe('250px 100px');
	});

	it('gives the box center without an origin', () => {
		expect(originAt(rect(100, 10, 800, 400), null)).toBe('50% 50%');
	});
});

describe('farthestCorner', () => {
	it("gives the distance to the farthest corner from the origin's center", () => {
		expect(farthestCorner(rect(100, 10, 800, 400), rect(300, 60, 100, 100))).toBe(627);
	});

	it('gives the half diagonal without an origin', () => {
		expect(farthestCorner(rect(0, 0, 800, 400), null)).toBe(448);
	});

	it('gives the full diagonal for an origin centered on a corner', () => {
		expect(farthestCorner(rect(0, 0, 300, 400), rect(-5, -5, 10, 10))).toBe(500);
	});

	it('gives 0 for an empty box without an origin', () => {
		expect(farthestCorner(rect(0, 0, 0, 0), null)).toBe(0);
	});

	it('rounds a fractional distance up', () => {
		expect(farthestCorner(rect(0, 0, 10, 10), null)).toBe(8);
	});
});

describe('inkStyle', () => {
	it('maps every role to its light token', () => {
		const style = inkStyle('light');
		for (const r of INK_ROLES) expect(style).toContain(`${r.name}: var(${r.light})`);
	});

	it('maps every role to its dark token', () => {
		const style = inkStyle('dark');
		for (const r of INK_ROLES) expect(style).toContain(`${r.name}: var(${r.dark})`);
	});
});

describe('inkParams', () => {
	it('animates every role from its current color to the ink, the ring from transparent', () => {
		const params = inkParams(circleReveal, 'dark');
		const [from, to] = params.keyframes(read);
		for (const r of INK_ROLES) {
			expect(from[r.name]).toBe(r.from ? `from(${r.from})` : 'transparent');
			expect(to[r.name]).toBe(`dark(${r.dark})`);
		}
		expect(from['--ink-ring']).toBe('transparent');
		expect(params.durationToken).toBe('--paint-circle-duration');
		expect(params.easing).toBe('--paint-circle-ease');
		expect(params.fill).toBe('backwards');
	});

	it('holds the paint shape at its first look before it starts, with the preset time', () => {
		const params = paintParams(circleReveal, '1px 2px', '9px');
		expect(params.fill).toBe('backwards');
		expect(params.durationToken).toBe('--paint-circle-duration');
		expect(params.keyframes(read)[0]).toEqual({ clipPath: 'circle(0% at 1px 2px)' });
		expect(params.keyframes(read)[1]).toEqual({ clipPath: 'circle(9px at 1px 2px)' });
	});
});

describe('registerInkRoles', () => {
	it('registers each role once as an inherited color', async () => {
		vi.resetModules();
		const registerProperty = vi.fn();
		vi.stubGlobal('CSS', { registerProperty });
		const mod = await import('../../../src/lib/hero/reveal');
		mod.registerInkRoles();
		mod.registerInkRoles();
		expect(registerProperty).toHaveBeenCalledTimes(INK_ROLES.length);
		expect(registerProperty).toHaveBeenCalledWith({
			name: '--ink-text',
			syntax: '<color>',
			inherits: true,
			initialValue: 'transparent'
		});
	});

	it('does nothing without CSS.registerProperty', () => {
		vi.stubGlobal('CSS', {});
		expect(() => registerInkRoles()).not.toThrow();
	});

	it('survives a role that is already registered', async () => {
		vi.resetModules();
		vi.stubGlobal('CSS', {
			registerProperty: vi.fn(() => {
				throw new Error('registered');
			})
		});
		const mod = await import('../../../src/lib/hero/reveal');
		expect(() => mod.registerInkRoles()).not.toThrow();
	});
});

describe('paint', () => {
	it('plays nothing on a layer with no parent', () => {
		const lone = document.createElement('div');
		const animate = vi.fn();
		Object.assign(lone, { animate });
		expect(() => paint(lone, { preset: circleReveal, ink: 'light' }).destroy()).not.toThrow();
		expect(animate).not.toHaveBeenCalled();
	});

	it('plays the shape on the layer and the ink on its parent, from the origin', () => {
		reducedMotion(false);
		const { layer, box } = setup(true);
		paint(layer, { preset: circleReveal, ink: 'light' });
		const layerCall = (layer.animate as ReturnType<typeof vi.fn>).mock.calls[0] as unknown as [
			Keyframe[],
			KeyframeAnimationOptions
		];
		expect(layerCall[0][0].clipPath).toBe('circle(0% at 250px 100px)');
		expect(layerCall[0][1].clipPath).toBe('circle(627px at 250px 100px)');
		expect(layerCall[1].duration).toBe(900);
		expect(layerCall[1].fill).toBe('backwards');
		const boxCall = (box.animate as ReturnType<typeof vi.fn>).mock.calls[0] as unknown as [
			Keyframe[],
			KeyframeAnimationOptions
		];
		expect(boxCall[0][1]['--ink-text']).toBe('light(--paint-ink-light)');
		expect(boxCall[1].duration).toBe(900);
		expect(layerCall[1].easing).toBe(CURVE);
		expect(boxCall[1].easing).toBe(CURVE);
	});

	it('plays only the shape of an edge layer, with no delay', () => {
		reducedMotion(false);
		const { layer, box } = setup(false);
		paint(layer, { preset: curtainReveal, ink: 'dark', layer: 'edge' });
		const call = (layer.animate as ReturnType<typeof vi.fn>).mock.calls[0] as unknown as [
			Keyframe[],
			KeyframeAnimationOptions
		];
		expect(call[0][0].clipPath).toBe('polygon(1)');
		expect(call[1].delay).toBe(0);
		expect(call[1].duration).toBe(800);
		expect(box.animate).not.toHaveBeenCalled();
	});

	it('plays the shape and the ink of a main layer after the lead', () => {
		reducedMotion(false);
		const { layer, box } = setup(false);
		paint(layer, { preset: curtainReveal, ink: 'dark', layer: 'main' });
		const call = (layer.animate as ReturnType<typeof vi.fn>).mock.calls[0] as unknown as [
			Keyframe[],
			KeyframeAnimationOptions
		];
		const boxCall = (box.animate as ReturnType<typeof vi.fn>).mock.calls[0] as unknown as [
			Keyframe[],
			KeyframeAnimationOptions
		];
		expect(call[1].delay).toBe(140);
		expect(call[1].duration).toBe(800);
		expect(boxCall[1].delay).toBe(140);
		expect(boxCall[1].duration).toBe(800);
		expect(call[1].easing).toBe(CURVE);
		expect(boxCall[1].easing).toBe(CURVE);
	});

	it('plays a single layer with no delay', () => {
		reducedMotion(false);
		const { layer, box } = setup(false);
		paint(layer, { preset: circleReveal, ink: 'dark' });
		const call = (layer.animate as ReturnType<typeof vi.fn>).mock.calls[0] as unknown as [
			Keyframe[],
			KeyframeAnimationOptions
		];
		expect(call[1].delay).toBe(0);
		expect((box.animate as ReturnType<typeof vi.fn>).mock.calls).toHaveLength(1);
	});

	it('grows from the box center without an origin', () => {
		reducedMotion(false);
		const { layer } = setup(false);
		paint(layer, { preset: circleReveal, ink: 'dark' });
		const call = (layer.animate as ReturnType<typeof vi.fn>).mock.calls[0] as unknown as [
			Keyframe[]
		];
		expect(call[0][0].clipPath).toBe('circle(0% at 50% 50%)');
		expect(call[0][1].clipPath).toBe('circle(448px at 50% 50%)');
	});

	it('plays nothing under reduced motion', () => {
		reducedMotion(true);
		const { layer, box } = setup(true);
		paint(layer, { preset: circleReveal, ink: 'light' });
		expect(layer.animate).not.toHaveBeenCalled();
		expect(box.animate).not.toHaveBeenCalled();
	});

	it('plays nothing without animation support', () => {
		reducedMotion(false);
		const { layer, box } = setup(true);
		Object.assign(layer, { animate: undefined });
		Object.assign(box, { animate: undefined });
		expect(() => paint(layer, { preset: circleReveal, ink: 'light' }).destroy()).not.toThrow();
	});

	it('cancels both animations on destroy', () => {
		reducedMotion(false);
		const { layer, cancelLayer, cancelBox } = setup(true);
		paint(layer, { preset: circleReveal, ink: 'light' }).destroy();
		expect(cancelLayer).toHaveBeenCalledTimes(1);
		expect(cancelBox).toHaveBeenCalledTimes(1);
	});
});

const SQUARE = 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)';

function points(clipPath: unknown): number[][] {
	return [...String(clipPath).matchAll(/(-?[\d.]+)px (-?[\d.]+)px/g)].map((m) => [
		Number(m[1]),
		Number(m[2])
	]);
}

describe('originPoint', () => {
	it("gives the origin's center relative to the box, and the box center without one", () => {
		expect(originPoint(rect(100, 10, 800, 400), rect(300, 60, 100, 100))).toEqual({
			x: 250,
			y: 100
		});
		expect(originPoint(rect(100, 10, 800, 400), null)).toEqual({ x: 400, y: 200 });
	});
});

describe('starFrames', () => {
	const geo = { x: 100, y: 50, reach: 80 };

	it('returns the asked frames', () => {
		expect(starFrames(SQUARE, geo, 0, -20, 16, 13)).toHaveLength(13);
	});

	it('starts with every point on the origin', () => {
		const first = starFrames(SQUARE, geo, 0, -20, 16, 13)[0];
		expect(points(first.clipPath)).toEqual([
			[100, 50],
			[100, 50],
			[100, 50],
			[100, 50]
		]);
	});

	it('ends with the farthest point at the reach, turned to the end angle', () => {
		const last = starFrames(SQUARE, geo, 0, -20, 16, 13)[12];
		const list = points(last.clipPath);
		for (const [x, y] of list) expect(Math.hypot(x - 100, y - 50)).toBeCloseTo(80, 1);
		// the top point (0, -0.5) turned 16deg clockwise
		const angle = Math.atan2(list[0][0] - 100, -(list[0][1] - 50));
		expect((angle * 180) / Math.PI).toBeCloseTo(16, 0);
	});

	it('turns half way in the middle frame', () => {
		const mid = starFrames(SQUARE, geo, 0, -20, 16, 13)[6];
		const [x, y] = points(mid.clipPath)[0];
		const angle = Math.atan2(x - 100, -(y - 50));
		expect((angle * 180) / Math.PI).toBeCloseTo(-2, 0);
	});

	it('starts from the given scale', () => {
		const first = starFrames(SQUARE, geo, 0.5, 0, 0, 2)[0];
		expect(points(first.clipPath)[0]).toEqual([100, 10]);
	});

	it('returns nothing for one frame or an unparsable shape', () => {
		expect(starFrames(SQUARE, geo, 0, -20, 16, 1)).toEqual([]);
		expect(starFrames('none', geo, 0, -20, 16, 13)).toEqual([]);
	});
});

describe('starReveal', () => {
	it('names the star tokens and the settle token', () => {
		expect(starReveal.durationToken).toBe('--paint-star-duration');
		expect(starReveal.easing).toBe('--paint-star-ease');
		expect(starReveal.settleToken).toBe('--paint-star-settle');
		expect(starReveal.leadToken).toBeUndefined();
	});

	it('reads the shape and turn tokens', () => {
		const frames = starReveal.keyframes(read, '0px 0px', '0px', { x: 0, y: 0, reach: 10 });
		expect(frames).toHaveLength(13);
		expect(frames[0].clipPath).toBe('polygon(0px 0px, 0px 0px, 0px 0px, 0px 0px)');
	});

	it('gives no keyframes without geometry', () => {
		expect(starReveal.keyframes(read, '0px 0px', '0px')).toEqual([]);
	});
});

describe('settleParams', () => {
	it('is transparent until the settle offset, then opaque, over the preset time', () => {
		const params = settleParams(starReveal);
		expect(params.keyframes(read)).toEqual([
			{ opacity: 0 },
			{ opacity: 0, offset: 0.75 },
			{ opacity: 1 }
		]);
		expect(params.durationToken).toBe('--paint-star-duration');
		expect(params.easing).toBe('linear');
		expect(params.fill).toBe('backwards');
	});
});

describe('paint with the star', () => {
	it('passes the geometry to a single layer: the first frame sits on the origin', () => {
		reducedMotion(false);
		const { layer, box } = setup(true);
		paint(layer, { preset: starReveal, ink: 'dark' });
		const call = (layer.animate as ReturnType<typeof vi.fn>).mock.calls[0] as unknown as [
			Keyframe[],
			KeyframeAnimationOptions
		];
		expect(call[0]).toHaveLength(13);
		expect(points(call[0][0].clipPath)[0]).toEqual([250, 100]);
		expect(call[1].duration).toBe(900);
		expect(call[1].easing).toBe(CURVE);
		const boxCall = (box.animate as ReturnType<typeof vi.fn>).mock.calls[0] as unknown as [
			Keyframe[],
			KeyframeAnimationOptions
		];
		expect(boxCall[1].duration).toBe(900);
		expect(boxCall[1].easing).toBe(CURVE);
	});

	it('plays only opacity on a settle layer, with no ink on the box', () => {
		reducedMotion(false);
		const { layer, box } = setup(true);
		paint(layer, { preset: starReveal, ink: 'dark', layer: 'settle' });
		const call = (layer.animate as ReturnType<typeof vi.fn>).mock.calls[0] as unknown as [
			Keyframe[],
			KeyframeAnimationOptions
		];
		expect(call[0]).toEqual([{ opacity: 0 }, { opacity: 0, offset: 0.75 }, { opacity: 1 }]);
		expect(box.animate).not.toHaveBeenCalled();
	});
});

describe('paint with data-paint-clear', () => {
	function withClear() {
		const parts = setup(false);
		const bar = document.createElement('div');
		bar.setAttribute('data-paint-clear', '');
		const cancelBar = vi.fn();
		Object.assign(bar, { animate: vi.fn(() => ({ cancel: cancelBar })) });
		parts.box.append(bar);
		return { ...parts, bar, cancelBar };
	}

	it('holds the element see-through for the preset time and cancels it on destroy', () => {
		reducedMotion(false);
		const { layer, bar, cancelBar } = withClear();
		const handle = paint(layer, { preset: starReveal, ink: 'dark' });
		const call = (bar.animate as ReturnType<typeof vi.fn>).mock.calls[0] as unknown as [
			Keyframe[],
			KeyframeAnimationOptions
		];
		expect(call[0][0]).toEqual({ backgroundColor: 'transparent', backdropFilter: 'none' });
		expect(call[0][1]).toEqual({ backgroundColor: 'transparent', backdropFilter: 'none' });
		expect(call[1].duration).toBe(900);
		expect(call[1].fill).toBe('backwards');
		handle.destroy();
		expect(cancelBar).toHaveBeenCalledTimes(1);
	});

	it('waits for the lead on a main layer', () => {
		reducedMotion(false);
		const { layer, bar } = withClear();
		paint(layer, { preset: curtainReveal, ink: 'dark', layer: 'main' });
		const call = (bar.animate as ReturnType<typeof vi.fn>).mock.calls[0] as unknown as [
			Keyframe[],
			KeyframeAnimationOptions
		];
		expect(call[1].delay).toBe(140);
	});

	it('leaves it alone on an edge or a settle layer', () => {
		reducedMotion(false);
		const { layer, bar } = withClear();
		paint(layer, { preset: curtainReveal, ink: 'dark', layer: 'edge' });
		paint(layer, { preset: starReveal, ink: 'dark', layer: 'settle' });
		expect(bar.animate).not.toHaveBeenCalled();
	});

	it('plays nothing under reduced motion', () => {
		reducedMotion(true);
		const { layer, bar } = withClear();
		paint(layer, { preset: starReveal, ink: 'dark' });
		expect(bar.animate).not.toHaveBeenCalled();
	});

	it('plays what it played before on a box with none', () => {
		reducedMotion(false);
		const { layer, box } = setup(false);
		paint(layer, { preset: circleReveal, ink: 'dark' });
		expect((layer.animate as ReturnType<typeof vi.fn>).mock.calls).toHaveLength(1);
		expect((box.animate as ReturnType<typeof vi.fn>).mock.calls).toHaveLength(1);
	});
});
