<script lang="ts">
	// The one disc of a painted champion header (ADR 0090): the team logo centered in a round
	// disc of the paint color, with a ring in the ink and a soft drop shadow. It fills its
	// parent, which the page sizes.
	// SEE: docs/design-team-identity.md ("Champion paint"), docs/adr/0090-champion-logo-disc.md
	import TeamMark from '#lib/components/TeamMark.svelte';
	import type { RowLayout } from '#lib/schedule/types.ts';
	import type { TeamMarkTeam } from '#lib/team/mark.ts';

	type Props = {
		team: TeamMarkTeam; // the champion; its logo is drawn inside
		color: string; // the disc fill: the paint color, from the feed
		layout: RowLayout; // the ring width: desktop or mobile
	};

	let { team, color, layout }: Props = $props();

	const mobile = $derived(layout === 'mobile');
</script>

<span class="disc" class:mobile style:background-color={color}
	><span class="mark"><TeamMark {team} part="tile" size="fill" logo={team.logo} /></span></span
>

<style>
	.disc {
		display: grid;
		place-items: center;
		width: 100%;
		height: 100%;
		border-radius: 50%;
		box-shadow:
			0 0 0 var(--paint-ring-width) var(--ink-ring),
			var(--paint-disc-shadow);
	}

	.disc.mobile {
		box-shadow:
			0 0 0 var(--paint-ring-width-mobile) var(--ink-ring),
			var(--paint-disc-shadow);
	}

	.mark {
		display: block;
		width: var(--paint-disc-logo-size);
		height: var(--paint-disc-logo-size);
	}
</style>
