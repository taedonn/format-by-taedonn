<script lang="ts">
	import { onMount } from 'svelte';
	import { dev } from '$app/env';
	import { adClient } from '#lib/site.js';

	interface Props {
		/** Ad unit ID from AdSense */
		slot: string;
	}

	let { slot }: Props = $props();

	// +layout.svelte loads the AdSense script. Until it is ready, requests wait in this array.
	onMount(() => {
		try {
			(window.adsbygoogle ??= []).push({});
		} catch (error) {
			// A failed ad must not break the page.
			console.warn(error);
		}
	});
</script>

<!-- Test ads during development, because views of real ads by the site owner are not allowed. -->
<ins
	class={['adsbygoogle', dev && 'dev']}
	data-ad-client={adClient}
	data-ad-slot={slot}
	data-adtest={dev ? 'on' : undefined}
></ins>

<style>
	/* AdSense picks an ad that fits this size. data-ad-format would let it choose taller ads. */
	ins {
		display: block;
		flex: none;
		height: 90px;
		margin-bottom: 1rem;
		text-decoration: none;
	}

	/* Ads are light pages. In dark mode, browsers put a white background behind an iframe whose color
	   scheme differs from its page, so match the ad to keep it transparent. */
	ins :global(iframe) {
		color-scheme: light;
	}

	/* Leave no gap without an ad. AdSense sets the status, +layout.svelte marks a blocked script. */
	ins:not(.dev):global([data-ad-status='unfilled']),
	:global([data-ads='blocked']) ins:not(.dev) {
		display: none !important;
	}

	/* Shows where the ad goes during development, even if there is no ad. */
	.dev {
		min-height: 90px;
		background: var(--accent-soft);
	}
</style>
