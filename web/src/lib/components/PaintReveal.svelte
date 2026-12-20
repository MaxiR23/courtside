<script lang="ts">
	// The painted layer of a champion header (ADR 0089): the first child of the inked box, which
	// it reveals once, on mount.
	// SEE: web/src/lib/hero/reveal.ts
	import { paint, type Ink, type RevealPreset } from '#lib/hero/reveal.ts';

	type Props = {
		color: string; // the paint, from the feed
		ink: Ink; // the ink of the box's texts
		preset: RevealPreset; // the reveal shape, from reveal.ts
	};

	let { color, ink, preset }: Props = $props();
</script>

<div
	class="paint"
	aria-hidden="true"
	style:background-color={color}
	use:paint={{ preset, ink }}
></div>

<style>
	.paint {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
</style>
