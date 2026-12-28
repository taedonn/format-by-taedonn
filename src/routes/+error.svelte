<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import { siteName } from '#lib/site.js';
	import { tools } from '#lib/tools.js';

	const notFound = $derived(page.status === 404);
	const title = $derived(notFound ? 'Page not found' : 'Something went wrong');
</script>

<svelte:head>
	<title>{title} · {siteName}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="content">
	<!-- Looks like the editor with an error marked. The heading below says the same in words. -->
	<div class="code" aria-hidden="true">
		<div class="line">&lbrace;</div>
		<div class="line indented">
			<span class="key">"status"</span>: <span class="number">{page.status}</span>,
		</div>
		<div class="line indented">
			<span class="key">"path"</span>:&nbsp;<span class="string">"{page.url.pathname}"</span>
		</div>
		<div class="line">&rbrace;</div>
	</div>

	<h1>{title}</h1>
	<p>
		{notFound
			? 'There is nothing at this address. Try one of the formatters.'
			: 'Please try again, or open another formatter.'}
	</p>

	<nav aria-label="Tools">
		{#each tools as { path, label, icon } (path)}
			<a href={resolve(path)}><Icon path={icon} />{label}</a>
		{/each}
	</nav>
</div>

<style>
	.content {
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
		max-width: 30rem;
		margin: auto;
		padding-bottom: 3rem;
		text-align: center;
	}

	/* Fonts and colors match editor-setup.ts. */
	.code {
		width: 100%;
		margin-bottom: 1.75rem;
		padding: 0.875rem 1rem 0.875rem 0;
		border: 1px solid var(--border);
		border-radius: 11px;
		background: light-dark(#ffffff, #1f1f1f);
		color: light-dark(#3b3b3b, #cccccc);
		font:
			0.875rem/1.5rem Consolas,
			Menlo,
			Monaco,
			'Courier New',
			monospace;
		letter-spacing: normal;
		text-align: left;
		counter-reset: line;
	}

	.line {
		display: flex;
		white-space: pre;
	}

	.line::before {
		flex: none;
		width: 2.5rem;
		margin-right: 1.25rem;
		color: #6e7681;
		text-align: right;
		content: counter(line);
		counter-increment: line;
	}

	.indented::before {
		margin-right: calc(1.25rem + 2ch);
	}

	.key {
		color: light-dark(#0451a5, #9cdcfe);
	}

	.number {
		color: light-dark(#098658, #b5cea8);
	}

	.string {
		overflow: hidden;
		color: light-dark(#a31515, #ce9178);
		text-overflow: ellipsis;
		text-decoration: underline wavy var(--error);
		text-decoration-skip-ink: none;
		text-underline-offset: 3px;
	}

	h1 {
		margin: 0;
		font-size: 1.5rem;
		line-height: 1.25;
		letter-spacing: -0.025em;
	}

	p {
		margin: 0.375rem 0 1.25rem;
		color: var(--muted);
		font-size: 0.9375rem;
	}

	nav {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.5rem;
	}

	/* Matches ToolNav.svelte. */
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
</style>
