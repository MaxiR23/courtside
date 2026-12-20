<script lang="ts">
	// One game of the All-Star Games list after: a selectable row.
	// SEE: docs/design-all-star.md, Games
	import Kicker from '#lib/components/Kicker.svelte';
	import TeamMark from '#lib/components/TeamMark.svelte';
	import type { GameCardView, ScoreRowView } from '#lib/all-star/types.ts';
	import type { RowLayout } from '#lib/schedule/types.ts';

	type Props = {
		card: GameCardView;
		selected: boolean;
		layout: RowLayout;
		onSelect: (id: string) => void;
	};

	let { card, selected, layout, onSelect }: Props = $props();

	const mobile = $derived(layout === 'mobile');
	const [first, second] = $derived(card.line.rows);
</script>

{#snippet name(row: ScoreRowView)}
	<span class="name">
		{#if row.team}<TeamMark team={row.team} part="name" />{:else}{row.name}{/if}
	</span>
{/snippet}

<button
	type="button"
	class="game-row"
	class:selected
	class:mobile
	aria-pressed={selected}
	onclick={() => onSelect(card.id)}
>
	<Kicker text={card.line.label} tone={card.round?.championship ? 'accent' : 'muted'} />
	{#if mobile}
		{#each card.line.rows as row, i (i)}
			<span class="team-row" class:loser={row.loser}>
				{@render name(row)}
				<span class="score">{row.score}</span>
			</span>
		{/each}
	{:else}
		<span class="side winner" class:loser={first.loser}>
			{@render name(first)}
			<span class="score">{first.score}</span>
		</span>
		<span class="dash" aria-hidden="true">–</span>
		<span class="side" class:loser={second.loser}>
			<span class="score">{second.score}</span>
			{@render name(second)}
		</span>
	{/if}
</button>

<style>
	.game-row {
		position: relative;
		isolation: isolate;
		display: grid;
		grid-template-columns: var(--allstar-games-label-column) minmax(0, 1fr) auto minmax(0, 1fr);
		align-items: center;
		gap: var(--game-list-gap);
		min-width: 0;
		padding-block: var(--allstar-games-row-pad);
		padding-inline: 0;
		border: 0;
		border-bottom: var(--hairline) solid var(--color-divider);
		background: none;
		font: inherit;
		color: var(--color-ink);
		text-align: left;
		cursor: pointer;
	}

	.game-row.mobile {
		grid-template-columns: minmax(0, 1fr);
		gap: var(--allstar-games-row-gap-mobile);
		padding-block: var(--allstar-games-row-pad-mobile);
	}

	/* The hover and selected look sits on a layer wider than the row, so the text keeps the row's edges. */
	.game-row::before {
		content: '';
		position: absolute;
		inset: 0 calc(-1 * var(--allstar-games-row-inset));
		z-index: -1;
		pointer-events: none;
	}

	.game-row:hover::before {
		background: var(--allstar-card-hover);
	}

	.game-row.selected::before {
		background: var(--allstar-card-selected);
		box-shadow: var(--allstar-selected-bar);
	}

	.game-row.mobile.selected::before {
		box-shadow: var(--allstar-selected-ring);
	}

	.side {
		display: flex;
		align-items: baseline;
		gap: var(--game-list-gap);
		min-width: 0;
	}

	.side.winner {
		justify-content: flex-end;
	}

	.team-row {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: var(--game-list-gap);
		min-width: 0;
	}

	.name,
	.score {
		font-family: var(--font-heading);
		font-size: var(--allstar-games-name-size);
		font-weight: var(--font-weight-bold);
		line-height: 1;
		text-transform: uppercase;
	}

	.mobile .name,
	.mobile .score {
		font-size: var(--allstar-games-name-size-mobile);
	}

	.score {
		font-variant-numeric: tabular-nums;
	}

	.name {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.loser {
		opacity: var(--allstar-games-loser-opacity);
	}

	.dash {
		font-family: var(--font-heading);
		font-size: var(--allstar-games-name-size);
		line-height: 1;
		color: var(--allstar-games-dash);
	}
</style>
