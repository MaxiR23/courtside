// Champion paint reveal (ADR 0089): the one reveal of a painted header. A layer filled with
// the champion's color grows over the header box (a circle from the origin to the box's farthest
// corner on the Cup, a diagonal curtain on the Finals champion hero, a turning star on the
// All-Star header, one preset each), and the texts, tags, rules and nav of that
// box move from their current colors to the ink while it does. The CSS holds the final
// look; the animations only run on mount, and not at all under reduced motion.
//
// SEE: docs/design.md ("Interactions and motion"), docs/design-team-identity.md ("Champion paint")
import type { Ink } from '#lib/contract/cup.ts';
import { play, type PlayParams, type TokenReader } from '#lib/hero/motion.ts';

export type { Ink };

/** The origin point and the reach (the distance to the farthest corner) in px, relative to the box. */
export type RevealGeometry = { x: number; y: number; reach: number };

export type RevealPreset = {
	durationToken: string;
	easing: string; // a token name
	keyframes: (read: TokenReader, at: string, to: string, geo?: RevealGeometry) => Keyframe[];
	leadToken?: string; // a two-layer preset: how long after its edge layer the paint layer starts
	settleToken?: string; // a preset with a settle layer: the token of the fraction of the time where the solid layer starts to fade in
};

export type PaintLayer = 'single' | 'edge' | 'main' | 'settle'; // single: one layer; edge: the leading layer, shape only; main: the paint behind an edge, shape and ink after the lead; settle: a solid layer that fades in over the end of the reveal, opacity only

/** The tag colors on a painted box. */
export const INK_TAG = {
	borderColor: 'var(--ink-accent)',
	color: 'var(--ink-accent-light)'
} as const;

export const circleReveal: RevealPreset = {
	durationToken: '--paint-circle-duration',
	easing: '--paint-circle-ease',
	keyframes: (read, at, to) => [
		{ clipPath: `circle(${read('--paint-circle-from')} at ${at})` },
		{ clipPath: `circle(${to} at ${at})` }
	]
};

export const curtainReveal: RevealPreset = {
	durationToken: '--paint-curtain-duration',
	easing: '--paint-curtain-ease',
	leadToken: '--paint-curtain-lead',
	keyframes: (read) => [
		{ clipPath: read('--paint-curtain-from') },
		{ clipPath: read('--paint-curtain-to') }
	]
};

/**
 * The keyframes of a turning shape that grows from the origin until its farthest point reaches
 * `geo.reach`: `frames` evenly spaced polygons from the `from` scale and `turnFrom` degrees to
 * the full size and `turnTo` degrees, each point scaled and turned around the origin. `shape` is
 * a CSS polygon() of percent pairs. Fewer than 2 frames or no point: no keyframes.
 */
export function starFrames(
	shape: string,
	geo: RevealGeometry,
	from: number,
	turnFrom: number,
	turnTo: number,
	frames: number
): Keyframe[] {
	const points = [...shape.matchAll(/(-?\d*\.?\d+)%\s+(-?\d*\.?\d+)%/g)].map(
		(match) => [Number(match[1]) / 100 - 0.5, Number(match[2]) / 100 - 0.5] as const
	);
	const outer = Math.max(0, ...points.map(([x, y]) => Math.hypot(x, y)));
	if (frames < 2 || points.length === 0 || outer === 0) return [];
	const size = geo.reach / outer;
	const round = (value: number) => Math.round(value * 100) / 100;
	return Array.from({ length: frames }, (_, i) => {
		const t = i / (frames - 1);
		const scale = (from + (1 - from) * t) * size;
		const turn = ((turnFrom + (turnTo - turnFrom) * t) * Math.PI) / 180;
		const cos = Math.cos(turn);
		const sin = Math.sin(turn);
		const list = points.map(([x, y]) => {
			const px = geo.x + (x * cos - y * sin) * scale;
			const py = geo.y + (x * sin + y * cos) * scale;
			return `${round(px)}px ${round(py)}px`;
		});
		return { clipPath: `polygon(${list.join(', ')})` };
	});
}

export const starReveal: RevealPreset = {
	durationToken: '--paint-star-duration',
	easing: '--paint-star-ease',
	settleToken: '--paint-star-settle',
	keyframes: (read, _at, _to, geo) =>
		geo
			? starFrames(
					read('--paint-star-shape'),
					geo,
					Number(read('--paint-star-from')),
					parseFloat(read('--paint-star-turn-from')),
					parseFloat(read('--paint-star-turn-to')),
					Number(read('--paint-star-frames'))
				)
			: []
};

type InkRole = {
	name: string;
	from: string | null; // the token of the color the element has without paint; null: transparent
	light: string; // the token of the role on a light ink
	dark: string;
};

/** The colors a painted box gives its texts. The components draw inked elements with these. */
export const INK_ROLES: readonly InkRole[] = [
	{ name: '--ink-text', from: '--color-ink', light: '--paint-ink-light', dark: '--paint-ink-dark' },
	{
		name: '--ink-muted',
		from: '--color-muted',
		light: '--paint-ink-light-muted',
		dark: '--paint-ink-dark-muted'
	},
	{
		name: '--ink-faint',
		from: '--color-muted',
		light: '--paint-ink-light-faint',
		dark: '--paint-ink-dark-faint'
	},
	{
		name: '--ink-accent',
		from: '--color-accent',
		light: '--paint-ink-light',
		dark: '--paint-ink-dark'
	},
	{
		name: '--ink-accent-light',
		from: '--color-accent-light',
		light: '--paint-ink-light',
		dark: '--paint-ink-dark'
	},
	{
		name: '--ink-rule',
		from: '--color-divider',
		light: '--paint-ink-light-rule',
		dark: '--paint-ink-dark-rule'
	},
	{
		name: '--ink-ring',
		from: null,
		light: '--paint-ink-light-ring',
		dark: '--paint-ink-dark-ring'
	}
];

/** The resting (final) look of the roles, set inline on the painted box. */
export function inkStyle(ink: Ink): string {
	return INK_ROLES.map((r) => `${r.name}: var(${r[ink]})`).join('; ');
}

let registered = false;

/** Registers the roles as colors so they interpolate. Safe to call again. */
export function registerInkRoles(): void {
	if (registered) return;
	if (typeof CSS === 'undefined' || typeof CSS.registerProperty !== 'function') return;
	registered = true;
	for (const role of INK_ROLES) {
		try {
			CSS.registerProperty({
				name: role.name,
				syntax: '<color>',
				inherits: true,
				initialValue: 'transparent'
			});
		} catch {
			// already registered
		}
	}
}

/** The center of the origin relative to the box, as "x y" in px; the box center without an origin. */
export function originAt(box: DOMRectReadOnly, origin: DOMRectReadOnly | null): string {
	if (!origin) return '50% 50%';
	const x = origin.left + origin.width / 2 - box.left;
	const y = origin.top + origin.height / 2 - box.top;
	return `${x}px ${y}px`;
}

/** The origin's center relative to the box in px; the box center without an origin. */
export function originPoint(
	box: DOMRectReadOnly,
	origin: DOMRectReadOnly | null
): { x: number; y: number } {
	if (!origin) return { x: box.width / 2, y: box.height / 2 };
	return {
		x: origin.left + origin.width / 2 - box.left,
		y: origin.top + origin.height / 2 - box.top
	};
}

/** The distance in px from the origin's center (the box center without one) to the farthest corner of the box, rounded up. */
export function farthestCorner(box: DOMRectReadOnly, origin: DOMRectReadOnly | null): number {
	const x = origin ? origin.left + origin.width / 2 - box.left : box.width / 2;
	const y = origin ? origin.top + origin.height / 2 - box.top : box.height / 2;
	return Math.ceil(Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y)));
}

/** The paint shape: the resting look is the CSS one. `to` is the end radius. */
export function paintParams(
	preset: RevealPreset,
	at: string,
	to: string,
	delayToken?: string,
	geo?: RevealGeometry
): PlayParams {
	return {
		keyframes: (read) => preset.keyframes(read, at, to, geo),
		durationToken: preset.durationToken,
		easing: preset.easing,
		fill: 'backwards',
		delayToken
	};
}

/** The ink roles, from their current colors to the ink, over the preset's own time. */
export function inkParams(preset: RevealPreset, ink: Ink, delayToken?: string): PlayParams {
	return {
		keyframes: (read) => [
			Object.fromEntries(INK_ROLES.map((r) => [r.name, r.from ? read(r.from) : 'transparent'])),
			Object.fromEntries(INK_ROLES.map((r) => [r.name, read(r[ink])]))
		],
		durationToken: preset.durationToken,
		easing: preset.easing,
		fill: 'backwards',
		delayToken
	};
}

/** The settle layer: transparent until the preset's settle fraction of the time, then opaque by the end. */
export function settleParams(preset: RevealPreset): PlayParams {
	return {
		keyframes: (read) => [
			{ opacity: 0 },
			{ opacity: 0, offset: Number(read(preset.settleToken ?? '')) },
			{ opacity: 1 }
		],
		durationToken: preset.durationToken,
		easing: 'linear',
		fill: 'backwards'
	};
}

/** A see-through hold: the element keeps no background and no blur for the preset's whole time. */
export function clearParams(preset: RevealPreset, delayToken?: string): PlayParams {
	return {
		keyframes: () => [
			{ backgroundColor: 'transparent', backdropFilter: 'none' },
			{ backgroundColor: 'transparent', backdropFilter: 'none' }
		],
		durationToken: preset.durationToken,
		fill: 'backwards',
		delayToken
	};
}

/**
 * Plays the paint on the layer and the ink on its box (the parent), once, on mount. The origin
 * is the box's `[data-paint-origin]`, else its center. A layer with no parent plays nothing. An `edge` layer plays its shape only; a `main` layer starts after the preset's lead; a `settle` layer plays its opacity only. A single or main layer also holds every `[data-paint-clear]` element of the box see-through while it plays. No `update`: a new prop never replays it.
 */
export function paint(
	node: HTMLElement,
	{ preset, ink, layer = 'single' }: { preset: RevealPreset; ink: Ink; layer?: PaintLayer }
) {
	registerInkRoles();
	const box = node.parentElement;
	if (!box) return { destroy() {} };
	const origin = box.querySelector('[data-paint-origin]');
	const boxRect = box.getBoundingClientRect();
	const originRect = origin?.getBoundingClientRect() ?? null;
	const at = originAt(boxRect, originRect);
	const reach = farthestCorner(boxRect, originRect);
	const to = `${reach}px`;
	const geo = { ...originPoint(boxRect, originRect), reach };
	if (layer === 'settle') {
		const fade = play(node, settleParams(preset));
		return { destroy: () => fade?.destroy() };
	}
	const delay = layer === 'main' ? preset.leadToken : undefined;
	const shape = play(node, paintParams(preset, at, to, delay, geo));
	const texts = layer !== 'edge' ? play(box, inkParams(preset, ink, delay)) : undefined;
	const holds =
		layer === 'edge'
			? []
			: [...box.querySelectorAll<HTMLElement>('[data-paint-clear]')].map((el) =>
					play(el, clearParams(preset, delay))
				);
	return {
		destroy() {
			shape?.destroy();
			texts?.destroy();
			for (const hold of holds) hold?.destroy();
		}
	};
}
