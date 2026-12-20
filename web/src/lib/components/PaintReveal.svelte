<script lang="ts">
	// The painted layer of a champion header (ADR 0089): the first children of the inked box (an
	// optional edge layer, then the paint, then an optional settle layer that fades in over the
	// end of the reveal), which it reveals once, on mount.
	// SEE: web/src/lib/hero/reveal.ts
	import { paint, type Ink, type RevealPreset } from '#lib/hero/reveal.ts';

	type Props = {
		color: string; // the paint, from the feed
		ink: Ink; // the ink of the box's texts
		preset: RevealPreset; // the reveal shape, from reveal.ts
		edge?: string | null; // the leading edge color of a two-layer preset; null: one layer
	};

	let { color, ink, preset, edge = null }: Props = $props();
	const led = $derived(edge != null && preset.leadToken != null);
</script>

{#if led}
	<div
		class="paint"
		aria-hidden="true"
		style:background-color={edge}
		use:paint={{ preset, ink, layer: 'edge' }}
	></div>
{/if}
<div
	class="paint"
	aria-hidden="true"
	style:background-color={color}
	use:paint={{ preset, ink, layer: led ? 'main' : 'single' }}
></div>
{#if preset.settleToken}
	<div
		class="paint"
		aria-hidden="true"
		style:background-color={color}
		use:paint={{ preset, ink, layer: 'settle' }}
	></div>
{/if}

<style>
	.paint {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
</style>
