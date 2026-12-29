<script lang="ts">
	import { untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { dev } from '$app/env';
	import { adClient } from '#lib/site.js';

	interface Props {
		/** Ad unit ID from AdSense */
		slot: string;
	}

	let { slot }: Props = $props();

	/** Time to wait for a slow ad before showing it anyway, in milliseconds */
	const maxLoadTime = 3000;

	/** Whether there is an ad to see. The space stays closed without one. */
	let shown = $state(false);

	const requestAd: Attachment<HTMLElement> = (element) => {
		let loaded = false;
		let timer: ReturnType<typeof setTimeout> | undefined;

		// AdSense sets the status once it knows whether there is an ad, which can be before the ad has
		// loaded. Showing it only after that avoids a flash of an empty frame.
		const update = () => {
			const filled = element.dataset.adStatus === 'filled';
			shown = filled && (shown || loaded);
			clearTimeout(timer);
			if (filled && !shown) timer = setTimeout(() => (shown = true), maxLoadTime);
		};
		const onload = () => {
			loaded = true;
			update();
		};
		const observer = new MutationObserver(update);
		observer.observe(element, { attributeFilter: ['data-ad-status'] });
		element.addEventListener('load', onload, true); // Load events of iframes do not bubble.

		// +layout.svelte loads the AdSense script. Until it is ready, requests wait in this array.
		// Untracked, because an ad that loads right away would make this attachment run again.
		try {
			untrack(() => (window.adsbygoogle ??= []).push({}));
		} catch (error) {
			// A failed ad must not break the page.
			console.warn(error);
		}

		return () => {
			observer.disconnect();
			element.removeEventListener('load', onload, true);
			clearTimeout(timer);
		};
	};
</script>

<div class={['ad', shown && 'shown']}>
	<!-- Test ads during development, because views of real ads by the site owner are not allowed. -->
	<ins
		class="adsbygoogle"
		data-ad-client={adClient}
		data-ad-slot={slot}
		data-adtest={dev ? 'on' : undefined}
		{@attach requestAd}
	></ins>
</div>

<style>
	/* Closed without display: none, because AdSense needs the width to pick an ad. */
	.ad {
		flex: none;
		height: 0;
		overflow: hidden;
		visibility: hidden;
	}

	.ad.shown {
		height: auto;
		margin-bottom: 1rem;
		visibility: visible;
	}

	/* AdSense picks an ad that fits this size. data-ad-format would let it choose taller ads. */
	ins {
		display: block;
		height: 90px;
		text-decoration: none;
	}

	ins,
	ins :global(*) {
		background: transparent !important;
	}

	/* Ads are light pages. In dark mode, browsers put a white background behind an iframe whose color
	   scheme differs from its page, so match the ad to keep it transparent. */
	ins :global(iframe) {
		color-scheme: light !important;
	}
</style>
