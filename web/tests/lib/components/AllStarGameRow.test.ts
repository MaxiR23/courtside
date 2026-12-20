// web/tests/lib/components/AllStarGameRow.test.ts
//
// Tests for the AllStarGameRow component.
//
// Tested:
// - Desktop: the label, the winner name and score, the dash (aria-hidden), the loser score and name, in that order; the loser side is muted and the winner's is not
// - The Championship label is accent and another round's is muted
// - Mobile: the label, then one row per team with the loser muted, and no dash
// - aria-pressed follows selected; the selected class; a click calls onSelect with the game id
// - A game with no winner shows no muted side; a to-be-determined slot shows its name
// - The selected and loser rules read the tokens
//
// What is covered:
// - Each state the row shows, drawn from the recorded feeds
//
// Run with: cd web && pnpm exec vitest run tests/lib/components/AllStarGameRow.test.ts
//
// SEE: web/src/lib/components/AllStarGameRow.svelte
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { fireEvent, render } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';

import type { GameCardView } from '../../../src/lib/all-star/types';
import AllStarGameRow from '../../../src/lib/components/AllStarGameRow.svelte';
import { viewOf } from '../all-star/views';

const source = readFileSync(
	join(import.meta.dirname, '../../../src/lib/components/AllStarGameRow.svelte'),
	'utf8'
);
const rule = (selector: string) =>
	source.match(new RegExp(`${selector.replace(/[.]/g, '\\.')}\\s*\\{([^}]*)\\}`))?.[1] ?? '';

const card = (name: 'live' | 'after', id: string) =>
	viewOf(name).games.find((entry) => entry.id === id)!;

const show = (
	game: GameCardView,
	layout: 'desktop' | 'mobile' = 'desktop',
	selected = false,
	onSelect = () => {}
) => render(AllStarGameRow, { props: { card: game, selected, layout, onSelect } });

describe('AllStarGameRow desktop', () => {
	it('draws the label, the winner, the dash and the loser in order', () => {
		const { container } = show(card('after', 'g1'));
		const row = container.querySelector('.game-row')!;
		expect(row.children[0].textContent).toBe('Round Robin');
		const [winner, dash, loser] = [...row.children].slice(1);
		expect(winner.classList.contains('winner')).toBe(true);
		expect(winner.classList.contains('loser')).toBe(false);
		expect([...winner.children].map((c) => c.textContent?.trim())).toEqual(['Team Stripes', '21']);
		expect(dash.classList.contains('dash')).toBe(true);
		expect(dash.getAttribute('aria-hidden')).toBe('true');
		expect(loser.classList.contains('loser')).toBe(true);
		expect([...loser.children].map((c) => c.textContent?.trim())).toEqual(['18', 'Team Waves']);
	});

	it('draws the winner first when the feed has the home side winning', () => {
		const { container } = show(card('after', 'g2'));
		expect(container.querySelector('.side.winner .name')?.textContent?.trim()).toBe('Team Stripes');
		expect(container.querySelector('.label, .kicker')?.textContent).toBe('Round Robin · OT');
	});

	it('draws the Championship label accent and another round muted', () => {
		const final = show(card('after', 'g4')).container.querySelector('.kicker');
		expect(final?.classList.contains('accent')).toBe(true);
		const robin = show(card('after', 'g1')).container.querySelector('.kicker');
		expect(robin?.classList.contains('muted')).toBe(true);
	});

	it('mutes no side of a game with no winner', () => {
		const bare = {
			...card('after', 'g1'),
			line: {
				label: '',
				rows: card('after', 'g1').line.rows.map((r) => ({ ...r, winner: false, loser: false }))
			}
		};
		const { container } = show(bare);
		expect(container.querySelector('.loser')).toBeNull();
	});

	it('shows the text of a slot still to be determined', () => {
		const { container } = show(viewOf('live').games[2]);
		expect(container.textContent).toContain('To be determined');
	});
});

describe('AllStarGameRow mobile', () => {
	it('draws the label then one row per team, the loser muted, with no dash', () => {
		const { container } = show(card('after', 'g1'), 'mobile');
		const row = container.querySelector('.game-row.mobile')!;
		expect(row.children[0].textContent).toBe('Round Robin');
		const teams = row.querySelectorAll('.team-row');
		expect(teams).toHaveLength(2);
		expect([...teams].map((t) => t.classList.contains('loser'))).toEqual([false, true]);
		expect(teams[0].textContent?.replace(/\s+/g, ' ').trim()).toBe('Team Stripes 21');
		expect(container.querySelector('.dash')).toBeNull();
	});
});

describe('AllStarGameRow selection', () => {
	it('follows selected in aria-pressed and the class', () => {
		const off = show(card('after', 'g1')).container.querySelector('.game-row')!;
		expect(off.getAttribute('aria-pressed')).toBe('false');
		expect(off.classList.contains('selected')).toBe(false);
		const on = show(card('after', 'g1'), 'desktop', true).container.querySelector('.game-row')!;
		expect(on.getAttribute('aria-pressed')).toBe('true');
		expect(on.classList.contains('selected')).toBe(true);
	});

	it('calls onSelect with the game id on a click', async () => {
		const onSelect = vi.fn();
		const { container } = show(card('after', 'g2'), 'desktop', false, onSelect);
		await fireEvent.click(container.querySelector('button')!);
		expect(onSelect).toHaveBeenCalledWith('g2');
	});
});

describe('AllStarGameRow rules', () => {
	it('reads the selected look and the loser opacity from tokens', () => {
		expect(rule('.game-row.selected::before')).toContain('box-shadow: var(--allstar-selected-bar)');
		expect(rule('.game-row.mobile.selected::before')).toContain(
			'box-shadow: var(--allstar-selected-ring)'
		);
		expect(rule('.game-row::before')).toContain('calc(-1 * var(--allstar-games-row-inset))');
		expect(rule('.loser')).toContain('opacity: var(--allstar-games-loser-opacity)');
		expect(rule('.dash')).toContain('color: var(--allstar-games-dash)');
	});
});
