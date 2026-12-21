// web/tests/lib/components/CupHeader.test.ts
//
// Tests for the CupHeader component.
//
// Tested:
// - The year tag (or the past season tag in its place), the state line and the h1 with the four-step timeline
// - The decoration and the team row: the champion when complete, the defending champion before; the label, the outline, the logo, the bar and the accent; no links in the decoration
// - No decoration and no team row without a team; the rest of the header stays
// - The timeline: complete and in-progress classes, status texts, dates with their notes
// - The mobile layout class
// - The title block clipped at the 48px gap above it; the decoration column clipped below the nav row (stylesheet source)
// - The nav with Cup current
// - Only the nav and the h1 without a header; bones and aria-busy while loading
// - The decoration in the right column below the select on desktop, inside the title text before the tag row on mobile; the champion's city and name
// - The season tag when the header has one; the select on desktop (beside the first line) and mobile (full), its onChange; none without the prop
// - Spanish copy
// - The champion paint (ADR 0089): with a fill the layer is first in the header with the color, the header holds the ink roles, the nav is inked, no glow and no outline, the logo sits in the champion disc (ADR 0090) and its box is the reveal origin on both layouts, both bar halves are drawn (the primary one in the ground color), the nav row and the first line are lifted on desktop only, the painted title size, the tags, title block and timeline are inked; exactly as today without a fill; the reveal plays once and not again on an update; no animation under reduced motion
// - Mobile: the tag row, logo, h1 and team row in flow (tag row first), only the outline and glow absolute, the header clips the glow at the sides, no min-height on either layout, the title block on the first line (also the title with no header), the champion name on its own line (stylesheet source)
//
// What is covered:
// - Each state the header shows, drawn from props with no fetch
//
// Run with: cd web && pnpm exec vitest run tests/lib/components/CupHeader.test.ts
//
// SEE: web/src/lib/components/CupHeader.svelte
import type { ResolvedPathname } from '$app/types';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CupFeed } from '../../../src/lib/contract/cup';
import { toCupView } from '../../../src/lib/feed/cup-props';
import { preferLanguages } from '../../prefer-languages';
import CupHeader from '../../../src/lib/components/CupHeader.svelte';
import type { CupHeaderView } from '../../../src/lib/cup/types';

const HOME = '/' as ResolvedPathname;
const STANDINGS = '/standings' as ResolvedPathname;
const teamHref = (code: string) => `/team/${code.toLowerCase()}` as ResolvedPathname;

const feed = (): CupFeed =>
	JSON.parse(
		readFileSync(join(__dirname, '..', 'feed', 'fixtures', 'cup.json'), 'utf8')
	) as CupFeed;
const view = (source: CupFeed = feed()) => toCupView(source);

afterEach(() => {
	vi.restoreAllMocks();
});

const props = (extra: Record<string, unknown> = {}) => ({
	header: view().header as CupHeaderView | null,
	allGamesHref: HOME,
	standingsHref: STANDINGS,
	layout: 'desktop' as const,
	teamHref,
	...extra
});

const club = (change: Record<string, unknown> = {}) => ({
	code: 'QXA',
	name: 'Herons',
	city: 'Alderton',
	guest: false,
	seasonCode: null,
	historical: false,
	logo: null,
	colors: null,
	...change
});

const complete = (champion: CupFeed['champion'], accent: string | null = null) => {
	const source = feed();
	source.stage = 'complete';
	source.champion = champion;
	source.championAccent = accent;
	return view(source).header;
};

const defending = (team: CupFeed['defendingChampion'], accent: string | null = null) => {
	const source = feed();
	source.defendingChampion = team;
	source.defendingChampionAccent = accent;
	return view(source).header;
};

const seasonSelectProp = () => ({
	seasons: [{ season: 2027, seasonLabel: '2026-27' }],
	value: 2027,
	onChange: vi.fn()
});

describe('CupHeader', () => {
	it('renders the year tag, the state line, the h1 and the timeline', () => {
		const { container } = render(CupHeader, { props: props() });
		expect(container.querySelector('.tag:not(.heading)')?.textContent).toBe('2026-27');
		expect(screen.getByText('Group play · 16 of 60 games played')).toBeTruthy();
		expect(screen.getByRole('heading', { level: 1, name: 'NBA Cup' })).toBeTruthy();
		expect(container.querySelectorAll('ol.cup-timeline li')).toHaveLength(4);
	});

	it('marks Cup current in the nav', async () => {
		render(CupHeader, { props: props() });
		await fireEvent.click(screen.getByRole('button', { name: 'Tournaments' }));
		expect(screen.getByRole('link', { name: 'Cup' }).getAttribute('aria-current')).toBe('page');
		expect(screen.getByRole('link', { name: 'All games' }).getAttribute('href')).toBe('/');
		expect(screen.getByRole('link', { name: 'Standings' }).getAttribute('href')).toBe('/standings');
	});

	it('shows the champion decoration and team row when the Cup is complete', () => {
		const colors = { primary: '#111111', secondary: '#222222' };
		const header = complete(club({ colors }), '#abcdef');
		const { container } = render(CupHeader, { props: props({ header }) });
		expect(container.querySelector('.decor')?.getAttribute('aria-hidden')).toBe('true');
		expect(container.querySelector('.outline')?.textContent).toBe('QXA');
		expect(container.querySelector('.team-label')?.textContent).toBe('Champion');
		expect(container.querySelector('.team-name a')?.getAttribute('href')).toBe('/team/qxa');
		const halves = [...container.querySelectorAll<HTMLElement>('.bar .half')];
		expect(halves.map((half) => half.style.backgroundColor)).toEqual([
			'rgb(17, 17, 17)',
			'rgb(34, 34, 34)'
		]);
		expect(
			container.querySelector<HTMLElement>('.decor')?.style.getPropertyValue('--side-accent')
		).toBe('#abcdef');
		expect(container.querySelectorAll('.decor a')).toHaveLength(0);
	});

	it('uses the neutral accent and no bar when the feed has no color', () => {
		const { container } = render(CupHeader, { props: props({ header: complete(club()) }) });
		expect(
			container.querySelector<HTMLElement>('.decor')?.style.getPropertyValue('--side-accent')
		).toBe('var(--identity-neutral-accent)');
		expect(container.querySelector('.bar')).toBeNull();
	});

	it('writes the champion city and name, linking the team page', () => {
		const { container } = render(CupHeader, { props: props({ header: complete(club()) }) });
		expect(container.querySelector('.team-name')?.textContent?.trim()).toBe('Alderton Herons');
		expect(container.querySelector('.team-name a')?.getAttribute('href')).toBe('/team/qxa');
	});

	it('writes only the name when the team has no city', () => {
		const header = complete(club({ city: null }));
		const { container } = render(CupHeader, { props: props({ header }) });
		expect(container.querySelector('.team-name')?.textContent?.trim()).toBe('Herons');
	});

	it('places the decoration in the right column below the select on desktop, not in the title text', () => {
		const { container } = render(CupHeader, {
			props: props({ header: complete(club()), seasonSelect: seasonSelectProp() })
		});
		expect(container.querySelector('.side > .aside > .decor-column > .decor')).not.toBeNull();
		expect(container.querySelector('.title-text .decor')).toBeNull();
		expect(container.querySelector('.first-line .decor')).toBeNull();
		expect(container.querySelector('.title-block > .title-text > .tag-row')).not.toBeNull();
		expect(container.querySelector('.title-block > .title-text > h1')).not.toBeNull();
		expect(container.querySelector('.title-block > .title-text > .team-row')).not.toBeNull();
		expect(container.querySelector('.decor .glow')).not.toBeNull();
		expect(container.querySelector('.decor .outline')).not.toBeNull();
		expect(container.querySelector('.title-block ol.cup-timeline')).toBeNull();
		expect(container.querySelector('.main-inner > ol.cup-timeline')).not.toBeNull();
		const side = container.querySelector('.side')!;
		expect(
			side
				.querySelector('.season-select')!
				.compareDocumentPosition(side.querySelector('.decor-column')!)
		).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
		expect(container.querySelector('.season-row')).toBeNull();
	});

	it('clips the decoration below the nav row, with the select height in the reach', () => {
		const source = readFileSync(
			join(__dirname, '..', '..', '..', 'src', 'lib', 'components', 'CupHeader.svelte'),
			'utf8'
		);
		const ruleOfSource = (selector: string) =>
			(
				new RegExp('\\n\\t' + selector.replace('.', '\\.') + ' \\{([^}]*)\\}').exec(source)?.[1] ??
				''
			).replace(/\s+/g, ' ');
		expect(ruleOfSource('.decor-column')).toContain(
			'clip-path: inset( calc(-1 * var(--cup-decor-reach))'
		);
		expect(ruleOfSource('.title-block')).toContain(
			'clip-path: inset( calc(-1 * var(--cup-header-gap))'
		);
		const withSelect = render(CupHeader, {
			props: props({ header: complete(club()), seasonSelect: seasonSelectProp() })
		});
		expect(
			withSelect.container
				.querySelector<HTMLElement>('.decor-column')
				?.style.getPropertyValue('--cup-decor-reach')
		).toBe(
			'calc(var(--past-select-height) + var(--game-list-gap) + var(--header-first-line-offset))'
		);
		withSelect.unmount();
		const plain = render(CupHeader, { props: props({ header: complete(club()) }) });
		expect(
			plain.container
				.querySelector<HTMLElement>('.decor-column')
				?.style.getPropertyValue('--cup-decor-reach')
		).toBe('var(--header-first-line-offset)');
	});

	it('places the decoration inside the title text, before the tag row, on mobile', () => {
		const { container } = render(CupHeader, {
			props: props({ header: complete(club()), layout: 'mobile' })
		});
		expect(container.querySelector('.title-block > .title-text > .decor')).not.toBeNull();
		expect(container.querySelector('.decor-column')).toBeNull();
		expect(container.querySelector('.aside')).toBeNull();
	});

	it('does not link a guest champion', () => {
		const header = complete(club({ code: null, name: 'Visitors', city: 'Faraway', guest: true }));
		const { container } = render(CupHeader, { props: props({ header }) });
		expect(container.querySelector('.team-name')?.textContent?.trim()).toBe('Faraway Visitors');
		expect(container.querySelectorAll('.team-name a')).toHaveLength(0);
	});

	it('shows the defending champion during group play', () => {
		const header = defending(club(), '#123456');
		const { container } = render(CupHeader, { props: props({ header }) });
		expect(container.querySelector('.team-label')?.textContent).toBe('Defending champion');
		expect(screen.getByText('Group play · 16 of 60 games played')).toBeTruthy();
		expect(container.querySelector('.decor')).not.toBeNull();
		expect(
			container.querySelector<HTMLElement>('.decor')?.style.getPropertyValue('--side-accent')
		).toBe('#123456');
	});

	it('draws no decoration and no team row without a defending champion', () => {
		const { container } = render(CupHeader, { props: props() });
		expect(container.querySelector('.decor')).toBeNull();
		expect(container.querySelector('.first-line .title-block')).not.toBeNull();
		expect(container.querySelector('.main-box > .main-inner > ol.cup-timeline')).not.toBeNull();
		expect(container.querySelector('.team-row')).toBeNull();
		expect(container.querySelector('.decor-column')).toBeNull();
		expect(container.querySelector('[style*="--side-accent"]')).toBeNull();
		expect(container.querySelector('.tag:not(.heading)')?.textContent).toBe('2026-27');
		expect(screen.getByText('Group play · 16 of 60 games played')).toBeTruthy();
		expect(screen.getByRole('heading', { level: 1, name: 'NBA Cup' })).toBeTruthy();
		expect(container.querySelectorAll('ol.cup-timeline li')).toHaveLength(4);
	});

	it('marks the timeline steps and writes their status and dates', () => {
		const { container } = render(CupHeader, { props: props() });
		const steps = [...container.querySelectorAll('ol.cup-timeline li')];
		expect(steps.map((step) => step.classList.contains('complete'))).toEqual([
			false,
			false,
			false,
			false
		]);
		expect(steps.map((step) => step.classList.contains('in-progress'))).toEqual([
			true,
			false,
			false,
			false
		]);
		expect(steps.map((step) => step.querySelector('.status')?.textContent)).toEqual([
			'In progress',
			'Next',
			'Upcoming',
			'Upcoming'
		]);
		expect(steps.map((step) => step.querySelector('.dates')?.textContent)).toEqual([
			'Nov 4 – Dec 2 · 4 games per team',
			'Dec 8 · Higher seed hosts',
			'TBD',
			'Dec 16'
		]);
	});

	it('marks a complete step', () => {
		const source = feed();
		source.stages[0].status = 'complete';
		const { container } = render(CupHeader, { props: props({ header: view(source).header }) });
		const steps = container.querySelectorAll('ol.cup-timeline li');
		expect(steps[0]?.classList.contains('complete')).toBe(true);
		expect(steps[0]?.classList.contains('in-progress')).toBe(false);
		expect(steps[0]?.querySelector('.status')?.textContent).toBe('Complete');
	});

	it('draws the mobile layout', () => {
		const { container } = render(CupHeader, { props: props({ layout: 'mobile' }) });
		expect(container.querySelector('header')?.classList.contains('mobile')).toBe(true);
		expect(container.querySelector('header')?.classList.contains('desktop')).toBe(false);
	});

	it('marks Cup current in the nav', async () => {
		render(CupHeader, { props: props() });
		await fireEvent.click(screen.getByRole('button', { name: 'Tournaments' }));
		expect(screen.getByRole('link', { name: 'Cup' }).getAttribute('aria-current')).toBe('page');
		expect(screen.getByRole('link', { name: 'All games' }).getAttribute('href')).toBe('/');
		expect(screen.getByRole('link', { name: 'Standings' }).getAttribute('href')).toBe('/standings');
	});

	it('renders only the nav and the h1 without a header', () => {
		const { container } = render(CupHeader, { props: props({ header: null }) });
		expect(screen.getByRole('heading', { level: 1, name: 'NBA Cup' })).toBeTruthy();
		expect(screen.getByRole('link', { name: 'All games' })).toBeTruthy();
		expect(container.querySelector('ol')).toBeNull();
		expect(container.querySelector('.bones')).toBeNull();
	});

	it('shows bones and aria-busy while loading', () => {
		const { container } = render(CupHeader, { props: props({ header: null, loading: true }) });
		expect(container.querySelector('header')?.getAttribute('aria-busy')).toBe('true');
		expect(container.querySelector('.bones')?.getAttribute('aria-hidden')).toBe('true');
	});

	it('shows Spanish copy', async () => {
		preferLanguages(['es-ES']);
		render(CupHeader, { props: props() });
		expect(screen.getByRole('heading', { level: 1, name: 'Copa NBA' })).toBeTruthy();
		await fireEvent.click(screen.getByRole('button', { name: 'Torneos' }));
		expect(screen.getByRole('link', { name: 'Copa' }).getAttribute('aria-current')).toBe('page');
	});

	it('shows the Spanish defending champion label and note', () => {
		preferLanguages(['es-ES']);
		const source = feed();
		source.defendingChampion = club() as CupFeed['defendingChampion'];
		const { container } = render(CupHeader, { props: props({ header: view(source).header }) });
		expect(container.querySelector('.team-label')?.textContent).toBe('Campeón vigente');
		expect(container.querySelector('.dates')?.textContent).toContain('4 partidos por equipo');
	});
});

describe('CupHeader season selector and tag', () => {
	const seasonSelect = (onChange = vi.fn()) => ({
		seasons: [
			{ season: 2027, seasonLabel: '2026-27' },
			{ season: 2025, seasonLabel: '2024-25' }
		],
		value: 2027,
		onChange
	});

	it('draws only the past season tag on a past season', () => {
		const tagged = { ...view().header, tag: 'Season 2024-25' };
		const { container, unmount } = render(CupHeader, { props: props({ header: tagged }) });
		expect(screen.getByText('Season 2024-25')).toBeTruthy();
		expect(container.querySelector('.tag:not(.heading)')).toBeNull();
		expect(screen.getByText('Group play · 16 of 60 games played')).toBeTruthy();
		unmount();
		const plain = render(CupHeader, { props: props() });
		expect(screen.queryByText('Season 2024-25')).toBeNull();
		expect(plain.container.querySelector('.tag:not(.heading)')?.textContent).toBe('2026-27');
	});

	it('draws only the past season tag from a past feed', () => {
		const header = toCupView(feed(), { past: true }).header;
		const { container } = render(CupHeader, { props: props({ header }) });
		expect(screen.getAllByText('Season 2026-27')).toHaveLength(1);
		expect(container.querySelector('.tag:not(.heading)')).toBeNull();
	});

	it('draws the select on desktop and calls onChange with the end year', () => {
		const onChange = vi.fn();
		render(CupHeader, { props: props({ seasonSelect: seasonSelect(onChange) }) });
		const select = screen.getByRole('combobox', { name: 'Season' }) as HTMLSelectElement;
		expect([...select.options].map((option) => option.textContent)).toEqual(['2026-27', '2024-25']);
		expect(select.classList.contains('full')).toBe(false);
		select.value = '2025';
		select.dispatchEvent(new Event('change', { bubbles: true }));
		expect(onChange).toHaveBeenCalledWith(2025);
	});

	it('draws the select full width on mobile', () => {
		render(CupHeader, { props: props({ layout: 'mobile', seasonSelect: seasonSelect() }) });
		expect(screen.getByRole('combobox', { name: 'Season' }).classList.contains('full')).toBe(true);
	});

	it('draws no select without the prop', () => {
		render(CupHeader, { props: props() });
		expect(screen.queryByRole('combobox')).toBeNull();
	});
});

describe('CupHeader decoration logo', () => {
	it('draws the logo as a decoration, and none for a null logo', () => {
		const withLogo = complete(
			club({
				logo: { light: 'https://example.com/x-light.svg', dark: 'https://example.com/x-dark.svg' }
			})
		);
		const first = render(CupHeader, { props: props({ header: withLogo }) });
		expect(first.container.querySelector('.decor .logo img')?.getAttribute('src')).toBe(
			'https://example.com/x-dark.svg'
		);
		expect(first.container.querySelectorAll('.decor a')).toHaveLength(0);
		first.unmount();
		const second = render(CupHeader, { props: props({ header: complete(club()) }) });
		expect(second.container.querySelector('.decor .logo')).toBeNull();
		expect(second.container.querySelector('.outline')?.textContent).toBe('QXA');
	});
});

describe('CupHeader mobile layout', () => {
	const source = readFileSync(
		join(__dirname, '..', '..', '..', 'src', 'lib', 'components', 'CupHeader.svelte'),
		'utf8'
	);
	const style = source.slice(source.indexOf('<style>'));
	const rule = (selector: string) =>
		(
			new RegExp(
				'\\n\\t' + selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \\{([^}]*)\\}'
			).exec(style)?.[1] ?? ''
		).replace(/\s+/g, ' ');
	const mobile = () =>
		render(CupHeader, {
			props: props({
				header: complete(club({ colors: { primary: '#111111', secondary: '#222222' } })),
				layout: 'mobile'
			})
		});

	it('stacks the tag row, the logo, the h1 and the team row in flow', () => {
		const { container } = mobile();
		const kids = Array.from(container.querySelector('.title-text')?.children ?? []).map((el) =>
			el.classList.contains('decor')
				? 'decor'
				: el.classList.contains('tag-row')
					? 'tag-row'
					: el.tagName
		);
		expect(kids).toEqual(['decor', 'tag-row', 'H1', 'DIV']);
		expect(
			container.querySelector('.team-row')?.parentElement?.classList.contains('title-text')
		).toBe(true);
		const block = container.querySelector('.title-block');
		const timeline = container.querySelector('.main-inner > ol.cup-timeline');
		expect(block && timeline && block.compareDocumentPosition(timeline)).toBe(
			Node.DOCUMENT_POSITION_FOLLOWING
		);
		expect(rule('.tag-row.mobile')).toContain('order: -1');
		const base = rule('.decor');
		expect(base).toContain('position: relative');
		expect(base).toContain('align-self: flex-end');
		expect(base).not.toContain('transform');
		expect(rule('.decor.mobile')).toContain('right: var(--cup-header-logo-right-mobile)');
	});

	it('keeps only the outline and the glow absolute on mobile', () => {
		expect(style).not.toMatch(/\.mobile[^{]*\{[^}]*position: absolute/);
		expect(style).not.toContain('.mobile .title-text');
		expect(rule('.decor.mobile .logo')).toContain('position: relative');
		expect(rule('.glow')).toContain('position: absolute');
		expect(rule('.outline')).toContain('position: absolute');
	});

	it('clips the glow at the sides so it never widens the page', () => {
		const { container } = mobile();
		expect(container.querySelector('header')?.classList.contains('clip')).toBe(true);
	});

	it('has no min-height on either layout', () => {
		expect(rule('.title-block')).not.toContain('min-height');
		expect(style).not.toContain('.mobile .title-block');
		expect(source).not.toContain('--cup-header-title-min-height');
	});

	it('puts the title block on the first line, at the first-line offset under the nav', () => {
		const withHeader = render(CupHeader, { props: props({ layout: 'mobile' }) });
		expect(withHeader.container.querySelector('header .first-line .title-block')).not.toBeNull();
		withHeader.unmount();
		const bare = render(CupHeader, { props: props({ layout: 'mobile', header: null }) });
		expect(bare.container.querySelector('.first-line h1')).not.toBeNull();
		bare.unmount();
		const tagged = render(CupHeader, {
			props: props({ layout: 'mobile', header: null, seasonTag: '2025-26' })
		});
		expect(tagged.container.querySelector('.first-line h1')).not.toBeNull();
		const line = tagged.container.querySelector('.season-line');
		expect(line).not.toBeNull();
		expect(line?.closest('.first-line')).toBeNull();
	});

	it('puts the champion name on its own line', () => {
		const { container } = mobile();
		const kids = Array.from(
			container.querySelectorAll('.team-row > :not(.contents), .team-row > .contents > *')
		).map((el) => ['bar', 'team-label', 'team-name'].find((c) => el.classList.contains(c)));
		expect(kids).toEqual(['bar', 'team-label', 'team-name']);
		expect(rule('.team-name.mobile')).toContain('flex-basis: 100%');
	});

	it('keeps the long state line in the tag row', () => {
		preferLanguages(['es-ES']);
		const source = feed();
		source.groupGamesPlayed = 60;
		const { container } = render(CupHeader, {
			props: props({ layout: 'mobile', header: view(source).header })
		});
		expect(container.querySelector('.tag-row .state-line')?.textContent?.trim()).toBe(
			'Fase de grupos · 60 de 60 partidos jugados'
		);
		expect(rule('.tag-row,\n\t.season-line')).not.toBe('');
		expect(style).toMatch(/\.tag-row,\s*\.season-line \{[^}]*flex-wrap: wrap/);
	});
});

describe('CupHeader champion paint (ADR 0089)', () => {
	const colors = { primary: '#0077c0', secondary: '#c4ced4' };
	const painted = (
		ink: 'light' | 'dark' | null = 'light',
		change: Record<string, unknown> = {}
	) => {
		const source = feed();
		source.stage = 'complete';
		source.champion = club({ colors, ...change }) as CupFeed['champion'];
		source.championInk = ink;
		return view(source).header;
	};
	const logo = {
		light: 'https://example.com/x-light.svg',
		dark: 'https://example.com/x-dark.svg'
	};
	const source = readFileSync(
		join(__dirname, '..', '..', '..', 'src', 'lib', 'components', 'CupHeader.svelte'),
		'utf8'
	);
	const style = source.slice(source.indexOf('<style>'));
	const rule = (selector: string) =>
		(
			new RegExp(
				'\\n\\t' + selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \\{([^}]*)\\}'
			).exec(style)?.[1] ?? ''
		).replace(/\s+/g, ' ');
	const proto = HTMLElement.prototype as { animate?: unknown };

	afterEach(() => {
		delete proto.animate;
		vi.unstubAllGlobals();
	});

	it('paints the header: the layer first with the color, the ink roles and the inked nav', () => {
		const { container } = render(CupHeader, { props: props({ header: painted('dark') }) });
		const header = container.querySelector('header') as HTMLElement;
		const layer = header.firstElementChild as HTMLElement;
		expect(layer.classList.contains('paint')).toBe(true);
		expect(layer.style.backgroundColor).toBe('rgb(0, 119, 192)');
		expect(header.style.getPropertyValue('--ink-text')).toBe('var(--paint-ink-dark)');
		expect(container.querySelector('nav.nav-row.inked')).toBeTruthy();
	});

	it('draws no glow and no outline, puts the logo in the champion disc and marks it the reveal origin', () => {
		const { container } = render(CupHeader, {
			props: props({ header: painted('light', { logo }) })
		});
		expect(container.querySelector('.glow')).toBeNull();
		expect(container.querySelector('.outline')).toBeNull();
		const disc = container.querySelector<HTMLElement>('.decor .logo.in-disc .disc');
		expect(disc?.style.backgroundColor).toBe('rgb(0, 119, 192)');
		expect(container.querySelector('.ringed')).toBeNull();
		expect(container.querySelector('.decor')?.hasAttribute('data-paint-origin')).toBe(true);
		expect(rule('.logo.in-disc')).toContain('filter: none');
		expect(style).not.toContain('--paint-ring)');
		expect(style).not.toContain('--paint-ring-mobile');
		const place = rule('.decor.painted:not(.mobile)');
		expect(place).toContain('var(--cup-header-disc-top)');
		expect(place).toContain('var(--cup-header-disc-bottom)');
		expect(place).toContain('var(--cup-header-disc-right)');
	});

	it('marks the logo box as the reveal origin on mobile too', () => {
		const { container } = render(CupHeader, {
			props: props({ header: painted('light', { logo }), layout: 'mobile' })
		});
		expect(container.querySelector('.decor.mobile[data-paint-origin]')).toBeTruthy();
		expect(container.querySelector('.decor.mobile .disc.mobile')).toBeTruthy();
	});

	it('draws both bar halves on a painted header', () => {
		const { container } = render(CupHeader, { props: props({ header: painted() }) });
		const halves = [...container.querySelectorAll<HTMLElement>('.bar .half')];
		expect(halves[0].classList.contains('ground')).toBe(true);
		expect(halves[0].style.backgroundColor).toBe('');
		expect(rule('.half.ground')).toContain('background-color: var(--paint-bar-primary)');
		expect(halves[1].style.backgroundColor).toBe('rgb(196, 206, 212)');
	});

	it('lifts the nav row and the first line on a painted desktop header', () => {
		const { container } = render(CupHeader, { props: props({ header: painted() }) });
		const header = container.querySelector('header') as HTMLElement;
		expect(header.style.getPropertyValue('--page-header-nav-top')).toBe(
			'var(--cup-header-nav-top)'
		);
		expect(header.style.getPropertyValue('--page-header-first-line-offset')).toBe(
			'var(--cup-header-first-line-offset)'
		);
		expect(
			container
				.querySelector<HTMLElement>('.decor-column')
				?.style.getPropertyValue('--cup-decor-reach')
		).toBe('var(--cup-header-first-line-offset)');
	});

	it('keeps the nav row and the first line on a painted mobile header', () => {
		const { container } = render(CupHeader, {
			props: props({ header: painted(), layout: 'mobile' })
		});
		const header = container.querySelector('header') as HTMLElement;
		expect(header.style.getPropertyValue('--page-header-nav-top')).toBe('');
		expect(header.style.getPropertyValue('--page-header-first-line-offset')).toBe('');
	});

	it('sizes the painted title by the painted token', () => {
		expect(rule('.inked h1:not(.mobile)')).toContain('font-size: var(--cup-title-size-painted)');
	});

	it('inks the year tag, the title block and the timeline, and the rules read the roles', () => {
		const { container } = render(CupHeader, { props: props({ header: painted() }) });
		const tag = container.querySelector<HTMLElement>('.tag:not(.heading)');
		expect(tag?.style.getPropertyValue('--tag-border')).toBe('var(--ink-accent)');
		expect(tag?.style.getPropertyValue('--tag-color')).toBe('var(--ink-accent-light)');
		expect(container.querySelector('.title-block.inked')).toBeTruthy();
		expect(container.querySelector('ol.cup-timeline.inked')).toBeTruthy();
		expect(style).toContain('color: var(--ink-text)');
		expect(rule('.inked .state-line')).toContain('color: var(--ink-muted)');
		expect(rule('.inked .team-label')).toContain('color: var(--ink-accent-light)');
		expect(rule('.inked .step')).toContain('border-top-color: var(--ink-rule)');
		expect(rule('.inked .in-progress .status')).toContain('color: var(--ink-accent-light)');
	});

	it('inks the past season tag', () => {
		const header = { ...painted(), tag: 'Season 2023-24' };
		const { container } = render(CupHeader, { props: props({ header }) });
		const tag = container.querySelector<HTMLElement>('.tag.heading');
		expect(tag?.style.getPropertyValue('--tag-border')).toBe('var(--ink-accent)');
	});

	it.each([
		['no ink', () => painted(null, { logo })],
		['no colors', () => painted('light', { colors: null, logo })],
		['a historical champion', () => painted('light', { historical: true, logo })],
		['group play with a defending champion', () => defending(club({ colors, logo }))]
	])('is exactly as today with %s', (_name, header) => {
		const { container } = render(CupHeader, { props: props({ header: header() }) });
		expect(container.querySelector('.paint')).toBeNull();
		expect(container.querySelector('.inked')).toBeNull();
		expect(container.querySelector('.disc')).toBeNull();
		expect(container.querySelector('.in-disc')).toBeNull();
		expect(container.querySelector('.painted')).toBeNull();
		expect(container.querySelector('.ground')).toBeNull();
		expect(container.querySelector('.decor .logo img')).toBeTruthy();
		expect(container.querySelector('[data-paint-origin]')).toBeNull();
		expect(container.querySelector('.glow')).toBeTruthy();
		expect(container.querySelector('.outline')).toBeTruthy();
		const headerStyle = container.querySelector('header')?.getAttribute('style') ?? '';
		expect(headerStyle).not.toContain('--ink-');
		expect(headerStyle).not.toContain('--page-header-nav-top');
		expect(headerStyle).not.toContain('--page-header-first-line-offset');
		expect(
			container
				.querySelector<HTMLElement>('.decor-column')
				?.style.getPropertyValue('--cup-decor-reach')
		).toBe('var(--header-first-line-offset)');
	});

	it('draws both bar halves colored without a fill', () => {
		const { container } = render(CupHeader, { props: props({ header: painted(null) }) });
		const halves = [...container.querySelectorAll<HTMLElement>('.bar .half')];
		expect(halves.map((half) => half.style.backgroundColor)).toEqual([
			'rgb(0, 119, 192)',
			'rgb(196, 206, 212)'
		]);
	});

	it('plays the reveal once and not again when the header updates', async () => {
		document.documentElement.style.setProperty('--paint-circle-duration', '0.9s');
		const animate = vi.fn(() => ({ cancel: () => {} }));
		proto.animate = animate;
		vi.stubGlobal('matchMedia', () => ({ matches: false }));
		const { rerender } = render(CupHeader, { props: props({ header: painted() }) });
		expect(animate).toHaveBeenCalledTimes(2);
		await rerender(props({ header: { ...painted(), stateLine: 'Updated' } }));
		expect(animate).toHaveBeenCalledTimes(2);
		document.documentElement.removeAttribute('style');
	});

	it('shows the painted header with no animation under reduced motion', () => {
		const animate = vi.fn(() => ({ cancel: () => {} }));
		proto.animate = animate;
		vi.stubGlobal('matchMedia', () => ({ matches: true }));
		const { container } = render(CupHeader, { props: props({ header: painted() }) });
		expect(animate).not.toHaveBeenCalled();
		expect(container.querySelector('.paint')).toBeTruthy();
	});
});
