// web/tests/routes/preview/Preview.test.ts
//
// Tests for the development-only component preview content.
//
// Tested:
// - Shows every base component in each of its variants
// - Shows the hero in its three states, with three games and its position, and the footer
// - Shows the delayed, postponed and canceled statuses on both rows and in the tag
// - Shows the day strip, every game card state on both rows, and the schedule on a day with no games showing its message and one recently updated
// - Shows an expanded card for a scheduled, a live, a final and an overtime game
// - Shows a final game with highlights, one with exactly one highlight video
//   and one with highlights pending, and plays a placeholder
// - Shows final cards with spoiler-free mode on next to the rows with it off
// - The hero toggle turns the mode on for the schedule
// - Shows the game header in every status on both rows, the section tabs for each layout and every game page state
// - Shows every pre-game, live and final section for a pre-game, a live, a final and an overtime game, with the win probability gridlines and period labels, and the first meeting sample
// - The win probability marker pulses on the live page sample and is still on the final and overtime samples
// - Shows the season series with "This game" and the dimmed loser on the pre-game and final pages
// - Keeps each game page sample consistent: header score, mini score, line score totals, box
//   score totals, the win probability meta and the end of its curve, and the current game arena
// - Shows the team page in each state: full, partial data, mobile, loading, feed unavailable and unknown team
// - Shows the player page in each state and both live card cases
// - Shows the page catalog inside the preview
// - Uses no external URL for images, players or links
//
// What is covered:
// - Static sample content, plus interaction: playing a placeholder highlight,
//   revealing a spoiler-free card and the hero toggle
//
// Run with: cd web && pnpm exec vitest run tests/routes/preview/Preview.test.ts
//
// SEE: web/src/routes/preview/Preview.svelte
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';

import Preview from '../../../src/routes/preview/Preview.svelte';

afterEach(() => localStorage.clear());

function sectionOf(name: string): HTMLElement {
	// Only the sample titles: a page sample holds h2 headings of its own, such as "Schedule".
	// Not a role query: the accessible name of every h2 in the catalog takes more memory than the
	// test process has.
	const heading = [...document.querySelectorAll('main > section > h2')].find(
		(h) => h.textContent?.trim() === name
	);
	const section = heading?.closest('section');
	if (!section) throw new Error(`No section for ${name}`);
	return section;
}

// The four hero samples whose toggle is wired to the schedule.
const heroSections = ['Hero: Tonight', 'Hero: Live now', 'Hero: Final', 'Hero: three games'];

// Each test renders the whole Preview, which grew with the team and player page samples.
describe('component preview', { timeout: 30_000 }, () => {
	it('shows every base component in each of its variants', () => {
		render(Preview);
		for (const name of [
			'BlueprintFrame',
			'Button',
			'LiveBadge',
			'StatusTag',
			'Kicker',
			'TeamMonogram'
		]) {
			expect(screen.getByRole('heading', { level: 2, name })).toBeTruthy();
		}
		expect(screen.getByRole('button', { name: 'Primary action' })).toBeTruthy();
		expect(screen.getByRole('link', { name: 'Secondary link' })).toBeTruthy();
		expect(within(sectionOf('LiveBadge')).getByText('LIVE')).toBeTruthy();
		for (const label of ['Tonight', 'Live now', 'Final']) {
			expect(screen.getAllByText(label).length).toBeGreaterThanOrEqual(1);
		}
		expect(screen.getAllByText('10:30 PM · Chase Center').length).toBeTruthy();
		const monograms = sectionOf('TeamMonogram');
		expect(monograms.querySelectorAll('.team-monogram.large')).toHaveLength(1);
		expect(monograms.querySelectorAll('.team-monogram.small')).toHaveLength(1);
	});

	it('shows every game card state on the desktop and mobile rows', () => {
		render(Preview);
		for (const [name, row] of [
			['GameCard: desktop row', '.row.desktop'],
			['GameCard: mobile row', '.row.mobile']
		] as const) {
			const section = sectionOf(name);
			expect(section.querySelectorAll(row)).toHaveLength(6);
			expect(within(section).getByText('LIVE')).toBeTruthy();
			expect(within(section).getByText('Final')).toBeTruthy();
			expect(section.textContent).toContain('9:00');
		}
	});

	it('shows the schedule and a day with no games', () => {
		render(Preview);
		const schedule = sectionOf('Schedule');
		expect(schedule.querySelectorAll('.games > li')).toHaveLength(3);
		const empty = sectionOf('Schedule: day with no games');
		expect(within(empty).getAllByText('0 games').length).toBeGreaterThanOrEqual(1);
		expect(empty.querySelectorAll('.games > li')).toHaveLength(0);
		expect(within(empty).getByText('No games scheduled for this day.')).toBeTruthy();
		expect(within(schedule).queryByText('No games scheduled for this day.')).toBeNull();
	});

	it('shows the schedule recently updated', () => {
		render(Preview);
		expect(
			within(sectionOf('Schedule: recently updated')).getByText('Recently updated')
		).toBeTruthy();
	});

	it('shows an expanded card for a scheduled, a live, a final and an overtime game', () => {
		render(Preview);
		const sections = [
			'GameCard: expanded scheduled',
			'GameCard: expanded live',
			'GameCard: expanded final',
			'GameCard: expanded overtime'
		].map(sectionOf);
		for (const section of sections) {
			expect(section.querySelector('[aria-expanded="true"]')).not.toBeNull();
		}
		const [scheduled, live, final, overtime] = sections;
		expect(within(scheduled).getByText('Players to watch')).toBeTruthy();
		expect(
			within(live).getByText('Highlights will appear here after the final buzzer.')
		).toBeTruthy();
		expect(
			within(final).queryByText('Highlights will appear here after the final buzzer.')
		).toBeNull();
		expect(within(overtime).getByText('OT')).toBeTruthy();
		expect(within(overtime).getByText('2OT')).toBeTruthy();
	});

	it('shows the day strip on desktop and compact', () => {
		render(Preview);
		const strips = sectionOf('DayStrip').querySelectorAll('.day-strip');
		expect(strips).toHaveLength(2);
		expect(strips[0].querySelector('.count')?.textContent?.trim()).toBe('1 game');
		expect(strips[1].querySelector('.count')?.textContent?.trim()).toBe('1');
	});

	it('shows the hero in its Tonight, Live now and Final states', () => {
		render(Preview);
		for (const name of ['Hero: Tonight', 'Hero: Live now', 'Hero: Final']) {
			expect(screen.getByRole('heading', { level: 2, name })).toBeTruthy();
		}
		for (const name of heroSections) {
			expect(sectionOf(name).querySelectorAll('.hero')).toHaveLength(1);
		}
	});

	it('shows the hero with several games and its position', () => {
		render(Preview);
		const hero = sectionOf('Hero: three games');
		expect(hero.querySelector('.position')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
			'01 / 03'
		);
	});

	it('shows the three new statuses on both rows', () => {
		render(Preview);
		for (const name of ['GameCard: desktop row', 'GameCard: mobile row']) {
			const section = sectionOf(name);
			for (const label of ['Delayed', 'Postponed', 'Canceled']) {
				expect(within(section).getByText(label)).toBeTruthy();
			}
		}
		const tags = sectionOf('StatusTag');
		for (const label of ['Delayed', 'Postponed', 'Canceled']) {
			expect(within(tags).getByText(label)).toBeTruthy();
		}
	});

	it('shows the footer', () => {
		render(Preview);
		expect(screen.getByRole('heading', { level: 2, name: 'SiteFooter' })).toBeTruthy();
		expect(
			within(sectionOf('SiteFooter')).getByText(
				'Unofficial site, not affiliated with the NBA or its teams. Names and logos belong to their owners.'
			)
		).toBeTruthy();
	});

	it('shows a final game with highlights and one with highlights pending', () => {
		render(Preview);
		const final = sectionOf('GameCard: expanded final');
		expect(within(final).getByText('Highlights')).toBeTruthy();
		expect(within(final).getByText('Video platform')).toBeTruthy();
		expect(within(final).getByText('Nuggets at Suns: full game highlights')).toBeTruthy();
		expect(within(final).getByText('Every three from the fourth quarter')).toBeTruthy();
		const pending = sectionOf('GameCard: expanded final, highlights pending');
		expect(
			within(pending).getByText("Highlights aren't in yet. They'll appear here automatically.")
		).toBeTruthy();
		expect(
			within(pending).getByRole('link', { name: 'Search highlights on Video platform' })
		).toBeTruthy();
	});

	it('shows a final game with exactly one highlight video', () => {
		render(Preview);
		const section = sectionOf('GameCard: expanded final, one highlight');
		expect(section.querySelector('[aria-expanded="true"]')).not.toBeNull();
		expect(section.querySelectorAll('.highlights .grid > li')).toHaveLength(1);
		expect(within(section).getAllByRole('button', { name: /^Play / })).toHaveLength(1);
		expect(within(section).getByText('Nuggets at Suns: full game highlights')).toBeTruthy();
	});

	it('plays the placeholder player in place when a preview highlight is clicked', async () => {
		render(Preview);
		const final = sectionOf('GameCard: expanded final');
		expect(final.querySelector('iframe')).toBeNull();
		await fireEvent.click(
			within(final).getByRole('button', { name: 'Play Nuggets at Suns: full game highlights' })
		);
		expect(final.querySelectorAll('iframe')).toHaveLength(1);
	});

	it('shows the game header in every status on both rows', () => {
		render(Preview);
		const status = (title: string) => within(sectionOf(title));
		expect(sectionOf('GameHeader: scheduled').querySelector('.broadcast')?.textContent).toBe(
			'Network One'
		);
		expect(status('GameHeader: delayed').getByText('Delayed')).toBeTruthy();
		expect(status('GameHeader: delayed').getByText('Scheduled')).toBeTruthy();
		expect(status('GameHeader: postponed').getByText('Postponed')).toBeTruthy();
		expect(status('GameHeader: canceled').getByText('Canceled')).toBeTruthy();
		expect(status('GameHeader: live').getByText('LIVE')).toBeTruthy();
		expect(status('GameHeader: halftime').getByText('Halftime · Chase Center')).toBeTruthy();
		expect(status('GameHeader: overtime').getByText('OT1 · 2:30 · Chase Center')).toBeTruthy();
		const final = sectionOf('GameHeader: final');
		expect(final.querySelectorAll('.dimmed').length).toBeGreaterThan(0);
		const mobile = sectionOf('GameHeader: mobile');
		expect(mobile.querySelectorAll('header')).toHaveLength(3);
		expect(mobile.querySelectorAll('.row')).toHaveLength(6);
		expect(mobile.querySelector('.scoreboard')).toBeNull();
		const bare = sectionOf('GameHeader: no venue photo');
		expect(bare.querySelector('.photo-box .caption .arena')).not.toBeNull();
		expect(bare.querySelector('.photo-box img')).toBeNull();
	});

	it('shows the section tabs for each layout', () => {
		render(Preview);
		const links = (title: string) =>
			[...sectionOf(title).querySelectorAll('nav:not(.nav-row) a')].map((a) => a.textContent);
		expect(links('SectionTabs: pre-game')).toHaveLength(5);
		expect(links('SectionTabs: live')).toEqual(['Score', 'Win prob.', 'Box score', 'Injuries']);
		expect(links('SectionTabs: final')).toHaveLength(6);
		expect(sectionOf('SectionTabs: pre-game').querySelector('.mini-score')).toBeNull();
		expect(sectionOf('SectionTabs: live').querySelector('.mini-score')).not.toBeNull();
	});

	it('shows every game page state', () => {
		render(Preview);
		const loading = sectionOf('GamePage: loading');
		expect(loading.querySelector('header')?.getAttribute('aria-busy')).toBe('true');
		expect(loading.querySelector('.section-skeleton')).not.toBeNull();
		expect(
			within(sectionOf('GamePage: feed unavailable')).getByText(
				"Data isn't available right now. Check back later."
			)
		).toBeTruthy();
		expect(within(sectionOf('GamePage: unknown game')).getByText('Game not found.')).toBeTruthy();
		const postponed = sectionOf('GamePage: postponed');
		expect(postponed.querySelector('.tag')?.textContent).toBe('Postponed');
		expect(postponed.querySelector('.tip-time')).toBeNull();
	});

	it('shows every live and final section for a live, a final and an overtime game', () => {
		render(Preview);
		const ids = (title: string) =>
			[...sectionOf(title).querySelectorAll('.sections > section')].map((s) => s.id);
		expect(ids('GamePage: pre-game sections')).toEqual([
			'players',
			'injuries',
			'last-games',
			'standings',
			'season-series'
		]);
		expect(ids('GamePage: live sections')).toEqual([
			'score',
			'win-probability',
			'box-score',
			'injuries'
		]);
		expect(ids('GamePage: final sections')).toEqual([
			'highlights',
			'score',
			'win-probability',
			'box-score',
			'injuries',
			'season-series'
		]);
		expect(ids('GamePage: overtime sections')).toEqual(['score', 'win-probability', 'box-score']);
		const overtime = sectionOf('GamePage: overtime sections');
		const header = [...(overtime.querySelector('.line.head')?.children ?? [])].map(
			(c) => c.textContent
		);
		expect(header).toContain('OT1');
		expect(header).toContain('OT2');
		expect(overtime.querySelector('.win-probability svg')?.getAttribute('viewBox')).toBe(
			'0 0 1000 200'
		);
		expect(sectionOf('GamePage: final sections').querySelector('.meta.emphasis')?.textContent).toBe(
			'GSW win'
		);
		const marker = (title: string) =>
			sectionOf(title).querySelector('.win-probability .marker')?.classList.contains('live');
		expect(marker('GamePage: live sections')).toBe(true);
		expect(marker('GamePage: final sections')).toBe(false);
		expect(marker('GamePage: overtime sections')).toBe(false);
		const chartOf = (title: string) => {
			const section = sectionOf(title);
			return {
				lines: section.querySelectorAll('.win-probability line.gridline').length,
				labels: [...section.querySelectorAll('.win-probability .periods span')].map(
					(e) => e.textContent
				)
			};
		};
		expect(chartOf('GamePage: final sections')).toEqual({
			lines: 3,
			labels: ['Q1', 'Q2', 'Q3', 'Q4']
		});
		expect(chartOf('GamePage: overtime sections')).toEqual({
			lines: 5,
			labels: ['Q1', 'Q2', 'Q3', 'Q4', 'OT1', 'OT2']
		});
	});

	it('shows the first meeting series', () => {
		render(Preview);
		const first = sectionOf('SeasonSeries: first meeting');
		expect(within(first).getByText('First meeting')).toBeTruthy();
		expect(first.querySelectorAll('.game')).toHaveLength(0);
	});

	it('shows the season series with "This game" on the pre-game and final pages', () => {
		render(Preview);
		for (const title of ['GamePage: pre-game sections', 'GamePage: final sections']) {
			const series = sectionOf(title).querySelector('#season-series')!;
			expect(within(series as HTMLElement).getByText('This game')).toBeTruthy();
			expect(series.querySelectorAll('.dimmed').length).toBeGreaterThan(0);
		}
		const tonight = sectionOf('GamePage: pre-game sections').querySelector('.date.current')!;
		expect(tonight.closest('.game')?.querySelector('.dimmed')).toBeNull();
	});

	it('keeps each game page sample consistent with its score and its curve', async () => {
		render(Preview);
		const samples = [
			['GamePage: live sections', [63, 62], 'LAL 68%'],
			['GamePage: final sections', [112, 104], 'GSW win'],
			['GamePage: overtime sections', [132, 130], 'GSW win']
		] as const;
		for (const [title, [away, home], meta] of samples) {
			const section = sectionOf(title);
			const points = [...section.querySelectorAll('.points')]
				.filter((e) => e.closest('header'))
				.map((e) => e.textContent);
			expect(points).toEqual([String(away), String(home)]);
			const totals = [...section.querySelectorAll('.cell.total')].map((e) => e.textContent);
			expect(totals).toEqual([String(away), String(home)]);
			const mini = section.querySelector('.mini-score')?.textContent?.replace(/\s+/g, ' ');
			expect(mini).toContain(`${away} – ${home}`);
			const boxPoints = () => {
				const rows = section.querySelectorAll('.box-score .row.group');
				return rows[rows.length - 1].querySelector('.cell.points')?.textContent;
			};
			expect(boxPoints()).toBe(String(away));
			const sides = section.querySelectorAll<HTMLElement>('.box-score .toggle .side');
			await fireEvent.click(sides[1]);
			expect(boxPoints()).toBe(String(home));
			expect(section.querySelector('.meta.emphasis')?.textContent).toBe(meta);
			const top = section.querySelector<HTMLElement>('.win-probability .marker')?.style.top;
			if (meta === 'GSW win') expect(top).toBe('100%');
			else expect(parseFloat(top ?? '100')).toBeLessThan(50);
		}
		for (const title of ['GamePage: pre-game sections', 'GamePage: final sections']) {
			const current = sectionOf(title).querySelector('.date.current')!;
			expect(current.closest('.game')?.querySelector('.arena')?.textContent).toBe('Chase Center');
		}
	});

	it('shows the team page in each state', () => {
		render(Preview);
		const tabs = (title: string) =>
			[...sectionOf(title).querySelectorAll('nav:not(.nav-row) a')].map((a) => a.textContent);
		expect(tabs('TeamPage: full')).toEqual([
			'Overview',
			'Record',
			'Leaders',
			'Roster',
			'Injuries',
			'Schedule'
		]);
		expect(tabs('TeamPage: mobile')).toHaveLength(6);
		expect(sectionOf('TeamPage: mobile').querySelector('.table.mobile')).not.toBeNull();
		expect(sectionOf('TeamPage: full').querySelector('.table.mobile')).toBeNull();

		const partial = sectionOf('TeamPage: partial data');
		expect(within(partial).getByText('Season over.')).toBeTruthy();
		expect(within(partial).getByText('No injuries reported.')).toBeTruthy();
		expect(tabs('TeamPage: partial data')).not.toContain('Schedule');
		expect(partial.querySelector('#schedule')).toBeNull();
		expect(partial.querySelector('.photo-box')).toBeNull();

		const loading = sectionOf('TeamPage: loading');
		expect(loading.querySelector('header')?.getAttribute('aria-busy')).toBe('true');
		expect(loading.querySelector('.section-skeleton')).not.toBeNull();
		expect(
			within(sectionOf('TeamPage: feed unavailable')).getByText(
				"Data isn't available right now. Check back later."
			)
		).toBeTruthy();
		expect(within(sectionOf('TeamPage: unknown team')).getByText('Team not found.')).toBeTruthy();
	});

	it('shows the player page in each state and both live card cases', () => {
		render(Preview);
		const tabs = (title: string) =>
			[...sectionOf(title).querySelectorAll('nav:not(.nav-row) a')].map((a) => a.textContent);
		expect(tabs('PlayerPage: full')).toEqual([
			'Profile',
			'Averages',
			'Seasons',
			'Milestones',
			'Game log',
			'Awards'
		]);

		const live = sectionOf("PlayerPage: live, with the player's line");
		expect(within(live).getByText('LIVE')).toBeTruthy();
		for (const text of ['Q3 · 4:12', '@ DEN', '78–74', '24:10', '7–15']) {
			expect(within(live).getByText(text)).toBeTruthy();
		}
		expect(within(live).queryByText('Next game')).toBeNull();

		const idle = sectionOf('PlayerPage: live, not in the game yet');
		expect(within(idle).getByText('Not in the game yet.')).toBeTruthy();

		const partial = sectionOf('PlayerPage: partial data');
		expect(within(partial).getByText('Season over.')).toBeTruthy();
		expect(partial.querySelector('.photo')).toBeNull();
		expect(tabs('PlayerPage: partial data').length).toBeLessThan(6);

		expect(sectionOf('PlayerPage: mobile').querySelector('.cells.fixed')).not.toBeNull();
		expect(sectionOf('PlayerPage: full').querySelector('.cells.fixed')).toBeNull();

		const loading = sectionOf('PlayerPage: loading');
		expect(loading.querySelector('header')?.getAttribute('aria-busy')).toBe('true');
		expect(loading.querySelector('.section-skeleton')).not.toBeNull();
		expect(
			within(sectionOf('PlayerPage: feed unavailable')).getByText(
				"Data isn't available right now. Check back later."
			)
		).toBeTruthy();
		expect(
			within(sectionOf('PlayerPage: unknown player')).getByText('Player not found.')
		).toBeTruthy();
	});

	it('uses no external URL for images, players or links', async () => {
		const { container } = render(Preview);
		await fireEvent.click(
			within(sectionOf('GameCard: expanded final')).getByRole('button', {
				name: 'Play Nuggets at Suns: full game highlights'
			})
		);
		const images = container.querySelectorAll('img');
		const frames = container.querySelectorAll('iframe');
		expect(images.length).toBeGreaterThan(0);
		expect(frames.length).toBeGreaterThan(0);
		for (const el of container.querySelectorAll('img[src], iframe[src], a[href]')) {
			expect(el.getAttribute('src') ?? el.getAttribute('href') ?? '').not.toMatch(
				/^(https?:)?\/\//
			);
		}
	});

	it('shows final cards with spoiler-free mode on, next to the rows with it off', () => {
		render(Preview);
		const on = sectionOf('GameCard: spoiler-free');
		expect(within(on).getAllByText('Tap to reveal')).toHaveLength(2);
		expect(on.querySelector('button.toggle')?.textContent).not.toContain('112');
		expect(sectionOf('GameCard: desktop row').textContent).toContain('112');
	});

	it('reveals a spoiler-free preview card when it is clicked', async () => {
		render(Preview);
		const on = sectionOf('GameCard: spoiler-free');
		await fireEvent.click(on.querySelector('button.toggle') as HTMLElement);
		expect(on.querySelector('button.toggle')?.textContent).toContain('112');
		expect(within(on).getAllByText('Tap to reveal')).toHaveLength(1);
	});

	it('turns spoiler-free mode on for the schedule from the hero toggle', async () => {
		render(Preview);
		// The page catalog has heroes of its own, which keep the mode off.
		const toggles = heroSections.flatMap((name) =>
			within(sectionOf(name)).getAllByRole('button', { name: 'Spoiler-free' })
		);
		expect(toggles).toHaveLength(4);
		await fireEvent.click(toggles[0]);
		for (const t of heroSections.flatMap((name) =>
			within(sectionOf(name)).getAllByRole('button', { name: 'Spoiler-free' })
		)) {
			expect(t.getAttribute('aria-pressed')).toBe('true');
		}
		expect(within(sectionOf('Schedule')).getAllByText('Tap to reveal').length).toBeGreaterThan(0);
	});

	it('shows the page catalog inside the preview', () => {
		const { container } = render(Preview);
		for (const id of ['standings-desktop', 'all-star-live-mobile']) {
			const entry = container.querySelector(`#${id}`);
			expect(entry).toBeTruthy();
			expect(entry?.parentElement?.matches('main')).toBe(true);
		}
	});
});
