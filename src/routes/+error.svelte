<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { siteName } from '#lib/site.js';

	const title = $derived(page.status === 404 ? 'Page not found' : 'Something went wrong');
</script>

<svelte:head>
	<title>{title} · {siteName}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<h1>{title}</h1>
<p>
	{page.status === 404 ? 'There is nothing at this address.' : 'Please try again.'}
	<a href={resolve('/')}>Go to the formatter</a>
</p>
