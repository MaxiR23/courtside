// Champion paint reveal (ADR 0089): the one reveal of a painted header. A layer filled with
// the champion's color grows over the header box (a circle from the origin to the box's farthest
// corner on the Cup, a diagonal curtain on the Finals champion hero, one preset each), and the texts, tags, rules and nav of that
// box move from their current colors to the ink while it does. The CSS holds the final
// look; the animations only run on mount, and not at all under reduced motion.
//
// SEE: docs/design.md ("Interactions and motion"), docs/design-team-identity.md ("Champion paint")
import type { Ink } from '#lib/contract/cup.ts';
import { play, type PlayParams, type TokenReader } from '#lib/hero/motion.ts';

export type { Ink };

export type RevealPreset = {
	durationToken: string;
	easing: string; // a token name
	keyframes: (read: TokenReader, at: string, to: string) => Keyframe[];
	leadToken?: string; // a two-layer preset: how long after its edge layer the paint layer starts
};

export type PaintLayer = 'single' | 'edge' | 'main'; // single: one layer; edge: the leading layer, shape only; main: the paint behind an edge, shape and ink after the lead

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
	delayToken?: string
): PlayParams {
	return {
		keyframes: (read) => preset.keyframes(read, at, to),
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

/**
 * Plays the paint on the layer and the ink on its box (the parent), once, on mount. The origin
 * is the box's `[data-paint-origin]`, else its center. A layer with no parent plays nothing. An `edge` layer plays its shape only; a `main` layer starts after the preset's lead. No `update`: a new prop never replays it.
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
	const to = `${farthestCorner(boxRect, originRect)}px`;
	const delay = layer === 'main' ? preset.leadToken : undefined;
	const shape = play(node, paintParams(preset, at, to, delay));
	const texts = layer !== 'edge' ? play(box, inkParams(preset, ink, delay)) : undefined;
	return {
		destroy() {
			shape?.destroy();
			texts?.destroy();
		}
	};
}
