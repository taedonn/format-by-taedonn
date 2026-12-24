<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import JsonTool from '#lib/components/JsonTool.svelte';
	import { siteUrl } from '#lib/site.js';
	import { defaultTool, tools } from '#lib/tools.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// Every tool shares one prerendered file, which cannot name the right canonical URL for all of
	// them. Leave it out there and add it in the browser, where search engines pick it up.
	let mounted = $state(false);
	onMount(() => {
		mounted = true;
	});
	const canonical = $derived(
		data.type === defaultTool ? `${siteUrl}/` : `${siteUrl}/?type=${data.type}`
	);
</script>

<svelte:head>
	{#if mounted}<link rel="canonical" href={canonical} />{/if}
</svelte:head>

<nav aria-label="Tools">
	{#each tools as { type, label, icon } (type)}
		<a
			href={type === defaultTool ? resolve('/') : resolve(`/?type=${type}`)}
			aria-current={data.type === type ? 'page' : undefined}
		>
			<Icon path={icon} />
			{label}
		</a>
	{/each}
</nav>

{#if data.SqlTool}
	<data.SqlTool />
{:else}
	<JsonTool />
{/if}

<style>
	nav {
		display: flex;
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
