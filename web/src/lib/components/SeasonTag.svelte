<script lang="ts">
	import Tag from '#lib/components/Tag.svelte';

	type Props = {
		text: string; // "Season 2004-05"
		borderColor?: string; // a token reference that replaces the accent border (the ink of a painted header)
		color?: string; // a token reference that replaces the accent text color
	};

	let { text, borderColor, color }: Props = $props();
</script>

<Tag
	{text}
	variant="accent"
	heading
	size="var(--past-tag-size)"
	tracking="var(--past-tag-letter-spacing)"
	wrap="nowrap"
	{borderColor}
	{color}
/>
