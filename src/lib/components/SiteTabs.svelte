<script lang="ts">
	import { sites, siteUrl } from '#lib/site.js';
	import Icon from './Icon.svelte';
</script>

<nav aria-label="Taedonn sites">
	{#each sites as { label, url, icon } (url)}
		{#if url === siteUrl}
			<span class="tab" aria-current="true"><Icon path={icon} />{label}</span>
		{:else}
			<a class="tab" href={url} rel="external"><Icon path={icon} />{label}</a>
		{/if}
	{/each}
</nav>

<style>
	/* Spacing matches ToolNav.svelte. Scrolls sideways when the tabs do not fit. */
	nav {
		display: flex;
		flex: none;
		gap: 0.5rem;
		margin: 0.5rem var(--gutter) 0;
		overflow-x: auto;
		scrollbar-width: none;
	}

	.tab {
		display: inline-flex;
		flex: none;
		align-items: center;
		gap: 0.375rem;
		padding: 0.35rem 0.75rem;
		border-radius: 6px;
		color: var(--muted);
		font-size: 0.875rem;
		font-weight: 500;
		text-decoration: none;
	}

	a:hover {
		color: var(--text);
	}

	/* The scrolling area would cut off an outline outside the tab. */
	a:focus-visible {
		outline-offset: -2px;
	}

	/* The current site looks like a disabled button. */
	[aria-current] {
		opacity: 0.5;
		cursor: default;
		user-select: none;
	}
</style>
