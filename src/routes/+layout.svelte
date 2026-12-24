<script lang="ts">
	import '@fontsource-variable/inter';
	import inter from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url';
	import '../app.css';
	import { onMount } from 'svelte';
	import { asset, resolve } from '$app/paths';
	import HeaderActions from '#lib/components/HeaderActions.svelte';
	import { siteName, siteUrl } from '#lib/site.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// Social previews do not run scripts, so these describe the whole site instead of one tool.
	const shareTitle = `JSON & SQL Formatter · ${siteName}`;
	const shareDescription =
		'Format JSON and SQL in your browser. Your input is never sent to a server.';

	// The requested tool is in place now. See app.html.
	onMount(() => {
		delete document.documentElement.dataset.pending;
	});
</script>

<svelte:head>
	<link rel="preload" href={inter} as="font" type="font/woff2" crossorigin="anonymous" />
	<link rel="icon" href={asset('favicon.ico')} sizes="32x32" />
	<link rel="icon" href={asset('favicon.svg')} type="image/svg+xml" />
	<link rel="apple-touch-icon" href={asset('apple-touch-icon.png')} />
	<link rel="manifest" href={asset('manifest.webmanifest')} />

	<!-- No og:url: it would turn shared links to /?type=sql into links to the JSON tool. -->
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content={siteName} />
	<meta property="og:title" content={shareTitle} />
	<meta property="og:description" content={shareDescription} />
	<meta property="og:image" content="{siteUrl}/og.png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content={shareTitle} />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<header>
	<a class="brand" href={resolve('/')}>
		<img src={asset('favicon.svg')} alt="" width="28" height="28" />
		<span class="wordmark">
			<span class="name">FORMAT</span>
			<span class="byline">BY TAEDONN</span>
		</span>
	</a>
	<HeaderActions />
</header>

<main>{@render children()}</main>

<style>
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0.75rem var(--gutter);
		border-bottom: 1px solid var(--border);
	}

	.brand {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		color: inherit;
		text-decoration: none;
	}

	.wordmark {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.name {
		color: var(--accent);
		font-size: 1.125rem;
		font-weight: 700;
		letter-spacing: -0.02em;
	}

	.byline {
		padding: 5px 7px;
		border-radius: 5px;
		background: var(--accent-soft);
		color: var(--on-accent-soft);
		font-size: 0.625rem;
		font-weight: 700;
		line-height: 1;
		letter-spacing: 0.04em;
	}

	main {
		flex: 1;
		display: flex;
		flex-direction: column;
		min-height: 0;
		padding: 1rem var(--gutter) 0;
	}
</style>
