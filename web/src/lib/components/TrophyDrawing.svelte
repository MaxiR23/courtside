<script lang="ts">
	// An original line drawing: a ball on a tapered column over a square base. Lines only: no
	// fill, no text, no name, no dimensions and no materials.
	type Props = {
		title: string;
		stroke?: string; // a token reference that replaces the accent stroke (the ink of a painted hero)
	};

	let { title, stroke }: Props = $props();
</script>

<svg
	class="trophy"
	viewBox="0 0 20 41"
	role="img"
	preserveAspectRatio="xMidYMid meet"
	style:--trophy-stroke={stroke}
>
	<title>{title}</title>
	<!-- ball -->
	<path
		d="M 4.25 6.5 A 5.75 5.75 0 1 0 15.75 6.5 A 5.75 5.75 0 1 0 4.25 6.5"
		vector-effect="non-scaling-stroke"
	/>
	<!-- column -->
	<polyline
		points="5.75 12.25 14.25 12.25 13.25 30.75 6.75 30.75 5.75 12.25"
		vector-effect="non-scaling-stroke"
	/>
	<!-- base -->
	<polyline
		points="4.75 30.75 15.25 30.75 15.25 39.75 4.75 39.75 4.75 30.75"
		vector-effect="non-scaling-stroke"
	/>
</svg>

<style>
	.trophy {
		display: block;
		width: 100%;
		height: 100%;
	}

	path,
	polyline {
		fill: none;
		stroke: var(--trophy-stroke, var(--color-accent-light));
		stroke-width: var(--playoffs-trophy-stroke);
		vector-effect: non-scaling-stroke;
	}
</style>
