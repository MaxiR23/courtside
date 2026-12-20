// web/tests/lib/components/AllStarPlate.test.ts
//
// Tests for the AllStarPlate component.
//
// Tested:
// - The MVP plate: pearl, no corner marks, headshot, watermark, labels, dark solid MVP tag; initials without a photo
// - The plate is the paint origin and carries the inked class only when inked; inked score and year plates take the pearl tone; the live plate stays
// - The score plate with the winner first
// - The live plate: header, format line, two rows with the leader in ink, clock, status and Next
// - The live clock is re-read from the feed on each tick
// - The tip-off plate and the year plate, with "—" without a year
// - The headshot sits in the cover box under a scrim (pearl tone when inked), behind the name, on both layouts
// - Mobile: the full MVP plate links to #mvp, and the live scoreboard is a button that calls onLive
//
// What is covered:
// - Each plate kind on both layouts, drawn from the recorded feeds
//
// Run with: cd web && pnpm exec vitest run tests/lib/components/AllStarPlate.test.ts
//
// SEE: web/src/lib/components/AllStarPlate.svelte
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { fireEvent, render, screen } from '@testing-library/svelte';
import { tick as flush } from 'svelte';
import { describe, expect, it, vi } from 'vitest';

import { LiveTick } from '../../../src/lib/all-star/live-tick.svelte';
import type { PlateView } from '../../../src/lib/all-star/types';
import AllStarPlate from '../../../src/lib/components/AllStarPlate.svelte';
import { viewOf } from '../all-star/views';

const source = readFileSync(
	join(__dirname, '..', '..', '..', 'src', 'lib', 'components', 'AllStarPlate.svelte'),
	'utf8'
);

function rule(selector: RegExp): string {
	return selector.exec(source)?.[1] ?? '';
}

const plateOf = (name: 'before' | 'live' | 'after') => viewOf(name).header.plate;
const show = (
	plate: PlateView,
	layout: 'desktop' | 'mobile' = 'desktop',
	onLive = () => {},
	tick = new LiveTick()
) => render(AllStarPlate, { props: { plate, layout, tick, onLive } });

describe('AllStarPlate, MVP', () => {
	it('draws the pearl plate with no corner marks', () => {
		const { container } = show(plateOf('after'));
		expect(container.querySelector('.blueprint-frame')).toBeNull();
		expect(rule(/\.plate\.mvp\s*\{([^}]*)\}/)).toContain('background: var(--allstar-pearl-plate)');
	});

	it('shows the headshot, the watermark, the labels and the dark solid MVP tag', () => {
		const { container } = show(plateOf('after'));
		expect(screen.getByRole('img', { name: 'Ada Example' }).getAttribute('src')).toBe(
			'https://example.com/photos/1001.png'
		);
		expect(container.querySelector('.watermark')?.textContent).toBe('7');
		expect(screen.getByText('All-Star MVP')).toBeTruthy();
		expect(screen.getByText('41 PTS · 3 games')).toBeTruthy();
		const tag = container.querySelector<HTMLElement>('.tag.solid');
		expect(tag?.textContent).toBe('MVP');
		expect(tag?.style.getPropertyValue('--tag-fill')).toBe('var(--ink-text)');
		expect(tag?.style.getPropertyValue('--tag-color')).toBe('var(--paint-ink-light)');
		expect(container.querySelector('.plate-name')?.textContent).toBe('Ada Example');
	});

	it('shows initials without a photo and no watermark without a jersey', () => {
		const plate = { ...plateOf('after'), photo: null, jersey: null } as PlateView;
		const { container } = show(plate);
		expect(screen.getByRole('img', { name: 'Ada Example' }).textContent).toBe('AE');
		expect(container.querySelector('.watermark')).toBeNull();
	});

	it('draws the full plate inside a link to #mvp on mobile', () => {
		const { container } = show(plateOf('after'), 'mobile');
		const link = container.querySelector('a.mvp-link');
		expect(link?.getAttribute('href')).toBe('#mvp');
		expect(link?.querySelector('.plate.mvp .tag.solid')?.textContent).toBe('MVP');
		expect(link?.querySelector('.plate.mvp .photo .avatar.allstar-plate-cover')).not.toBeNull();
		expect(container.querySelector('.mvp-thumb')).toBeNull();
		expect(container.querySelector('.plate-wrap.thumb')).toBeNull();
	});

	it('draws no link on desktop', () => {
		expect(show(plateOf('after')).container.querySelector('a.mvp-link')).toBeNull();
	});

	it('is the paint origin and carries the inked class only when inked', () => {
		const inked = render(AllStarPlate, {
			props: {
				plate: plateOf('after'),
				layout: 'desktop',
				tick: new LiveTick(),
				onLive: () => {},
				inked: true
			}
		});
		const wrap = inked.container.querySelector('.plate-wrap');
		expect(wrap?.hasAttribute('data-paint-origin')).toBe(true);
		expect(wrap?.classList.contains('inked')).toBe(true);
		const plain = show(plateOf('after')).container.querySelector('.plate-wrap');
		expect(plain?.hasAttribute('data-paint-origin')).toBe(false);
		expect(plain?.classList.contains('inked')).toBe(false);
	});

	it('uses the painted tokens for the watermark, the labels and the name', () => {
		const watermark = rule(/\.watermark\s*\{([^}]*)\}/);
		expect(watermark).toContain('font-size: var(--allstar-plate-watermark-size-painted)');
		expect(watermark).toContain('color: var(--allstar-watermark-ink-painted)');
		expect(watermark).toContain('top: var(--allstar-plate-watermark-top-painted)');
		expect(rule(/\.plate-name\s*\{([^}]*)\}/)).toContain(
			'font-size: var(--allstar-mvp-name-size-painted)'
		);
		expect(rule(/\.plate-name\s*\{([^}]*)\}/)).toContain('color: var(--ink-text)');
		expect(rule(/\.label\s*\{([^}]*)\}/)).toContain('top: var(--allstar-plate-label-top-painted)');
		expect(rule(/\.label\s*\{([^}]*)\}/)).toContain('color: var(--ink-text)');
	});

	it('leaves the desktop plate photo bottom-anchored', () => {
		const box = rule(/\.photo :global\(\.avatar\)\s*\{([^}]*)\}/);
		expect(box).toContain('bottom: 0');
		expect(box).not.toContain('height');
		expect(source).not.toContain('.photo :global(.avatar img)');
	});
});

describe('AllStarPlate, MVP hero cover', () => {
	it('draws the headshot in the cover box under a scrim, behind the name, on both layouts', () => {
		for (const layout of ['desktop', 'mobile'] as const) {
			const { container } = show(plateOf('after'), layout);
			expect(
				container.querySelector('.plate.mvp .photo .avatar.allstar-plate-cover')
			).not.toBeNull();
			const scrim = container.querySelector('.plate.mvp > .scrim');
			expect(scrim?.getAttribute('aria-hidden')).toBe('true');
			const bottom = container.querySelector('.plate.mvp > .bottom');
			expect(
				scrim!.compareDocumentPosition(bottom!) & Node.DOCUMENT_POSITION_FOLLOWING
			).toBeTruthy();
		}
		const css = rule(/\.scrim\s*\{([^}]*)\}/);
		expect(css).toContain('height: var(--allstar-plate-scrim-height)');
		expect(css).toContain('background: var(--allstar-plate-scrim)');
	});

	it('takes the pearl plate tone when inked', () => {
		expect(rule(/\.inked \.scrim\s*\{([^}]*)\}/)).toContain(
			'background: var(--allstar-plate-scrim-painted)'
		);
	});
});

describe('AllStarPlate, inked score and year', () => {
	it('carries the inked class on the score and year plates, and takes the pearl tone', () => {
		const view = viewOf('after');
		const score = { ...view.header.plate, kind: 'score', rows: view.scoreline!.rows } as PlateView;
		for (const plate of [score, { kind: 'year', year: '2027' } as PlateView]) {
			const { container } = render(AllStarPlate, {
				props: { plate, layout: 'desktop', tick: new LiveTick(), onLive: () => {}, inked: true }
			});
			expect(container.querySelector('.plate-wrap.inked')).not.toBeNull();
		}
		expect(rule(/\.inked \.plate\.score\s*\{([^}]*)\}/)).toContain(
			'background: var(--allstar-pearl-plate)'
		);
		expect(rule(/\.inked \.score-row\.loser\s*\{([^}]*)\}/)).toContain('color: var(--ink-muted)');
	});

	it('leaves the live plate as it is', () => {
		const { container } = show(plateOf('live'));
		expect(container.querySelector('.plate-wrap.inked')).toBeNull();
		expect(container.querySelector('.blueprint-frame.marks-allstar')).not.toBeNull();
	});
});

describe('AllStarPlate, score', () => {
	it('shows the Championship score with the winner first', () => {
		const view = viewOf('after');
		const feed = { ...view.header.plate, kind: 'score', rows: view.scoreline!.rows } as PlateView;
		const { container } = show(feed);
		const rows = [...container.querySelectorAll('.score-row')];
		expect(rows.map((r) => r.querySelector('.score-name')?.textContent?.trim())).toEqual([
			'Team Stripes',
			'Team Waves'
		]);
		expect(rows.map((r) => r.querySelector('.score-value')?.textContent)).toEqual(['25', '23']);
	});
});

describe('AllStarPlate, live', () => {
	it('shows the header, the format line, both rows with the leader in ink, the clock and Next', () => {
		const { container } = show(plateOf('live'));
		expect(screen.getByText('Live · Semifinals')).toBeTruthy();
		expect(screen.getByText('1 period · 12 min')).toBeTruthy();
		const rows = [...container.querySelectorAll('.live-row')];
		expect(rows.map((r) => r.classList.contains('loser'))).toEqual([false, true]);
		expect(rows.map((r) => r.querySelector('.live-score')?.textContent)).toEqual(['30', '12']);
		expect(container.querySelector('.clock')?.textContent).toBe('5:12');
		expect(screen.getByText('Q1')).toBeTruthy();
		expect(screen.getByText('Next: Championship')).toBeTruthy();
		expect(container.querySelector('.live-dot')).not.toBeNull();
	});

	it('omits the status and Next when the feed has none', () => {
		const plate = { ...plateOf('live'), status: null, next: null } as PlateView;
		const { container } = show(plate);
		expect(container.querySelector('.status')).toBeNull();
		expect(container.querySelector('.next')).toBeNull();
	});

	it('re-reads the clock of the latest feed on each tick', async () => {
		const tick = new LiveTick();
		const { container, rerender } = show(plateOf('live'), 'desktop', () => {}, tick);
		expect(container.querySelector('.clock')?.textContent).toBe('5:12');
		await rerender({
			plate: { ...plateOf('live'), clock: '4:58' } as PlateView,
			layout: 'desktop',
			tick,
			onLive: () => {}
		});
		expect(container.querySelector('.clock')?.textContent).toBe('4:58');
		tick.tick += 1;
		await flush();
		expect(container.querySelector('.clock')?.textContent).toBe('4:58');
	});

	it('is one tappable scoreboard on mobile that calls onLive with the game', async () => {
		const onLive = vi.fn();
		const { container } = show(plateOf('live'), 'mobile', onLive);
		await fireEvent.click(container.querySelector('button.live-block')!);
		expect(onLive).toHaveBeenCalledWith('s2');
	});
});

describe('AllStarPlate, tip-off and year', () => {
	it('shows the tip-off text', () => {
		const plate = { kind: 'tipoff', gameId: 'c1', text: 'Tip-off · 8:20 PM' } as PlateView;
		show(plate);
		expect(screen.getByText('Tip-off · 8:20 PM')).toBeTruthy();
	});

	it('shows the outlined year over the dashed circles', () => {
		const { container } = show(plateOf('before'));
		expect(container.querySelector('.numeral')?.textContent).toBe('2027');
		expect(container.querySelectorAll('.circle')).toHaveLength(2);
	});

	it('shows a dash when the year is unknown', () => {
		const { container } = show({ kind: 'year', year: null });
		expect(container.querySelector('.numeral')?.textContent).toBe('—');
		expect(container.querySelectorAll('.circle')).toHaveLength(2);
	});
});
