<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import AdUnit from './AdUnit.svelte';
	import Icon from './Icon.svelte';
	import { siteUrl } from '#lib/site.js';
	import { tools } from '#lib/tools.js';

	const url = $derived(siteUrl + page.url.pathname);
</script>

<svelte:head>
	<link rel="canonical" href={url} />
	<meta property="og:url" content={url} />
</svelte:head>

<nav aria-label="Tools">
	{#each tools as { path, label, icon } (path)}
		<a href={resolve(path)} aria-current={page.url.pathname === path ? 'page' : undefined}>
			<Icon path={icon} />
			{label}
		</a>
	{/each}
</nav>

<AdUnit slot="9445471407" />

<style>
	nav {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-bottom: 1rem;
	}

	a {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		padding: 0.35rem 0.75rem;
		border: 1px solid var(--border);
		border-radius: 6px;
		font-size: 0.875rem;
		font-weight: 500;
		text-decoration: none;
	}

	a:hover {
		border-color: var(--accent);
	}

	[aria-current='page'] {
		border-color: transparent;
		background: var(--accent-soft);
		color: var(--on-accent-soft);
		font-weight: 600;
	}
</style>
