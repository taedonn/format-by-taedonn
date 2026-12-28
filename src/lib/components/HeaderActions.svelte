<script lang="ts">
	import { icons } from '#lib/icons.js';
	import { darkMode, fullWidth } from '#lib/preferences.svelte.js';
	import { repoUrl } from '#lib/site.js';
	import Icon from './Icon.svelte';
	import Tooltip from './Tooltip.svelte';
</script>

<!-- CSS picks each icon from the attributes on <html>, so it is correct before hydration. -->
<div class="actions">
	<!-- Links open a new tab because leaving the page would lose the text in the editor. -->
	<a href={repoUrl} target="_blank" rel="external noopener" aria-label="GitHub repository">
		<Icon path={icons.github} />
		<Tooltip text="GitHub repository" />
	</a>
	<a href="{repoUrl}/issues" target="_blank" rel="external noopener" aria-label="Report a bug">
		<Icon path={icons.bug} />
		<Tooltip text="Report a bug" />
	</a>
	<button
		class="width"
		type="button"
		aria-label="Full width"
		aria-pressed={fullWidth.on}
		onclick={() => fullWidth.toggle()}
	>
		<span class="when-off"><Icon path={icons.expand} /></span>
		<span class="when-on"><Icon path={icons.shrink} /></span>
		<Tooltip text={fullWidth.on ? 'Default width' : 'Full width'} />
	</button>
	<button
		class="theme"
		type="button"
		aria-label="Dark mode"
		aria-pressed={darkMode.on}
		onclick={() => darkMode.toggle()}
	>
		<span class="when-off"><Icon path={icons.moon} /></span>
		<span class="when-on"><Icon path={icons.sun} /></span>
		<Tooltip text={darkMode.on ? 'Light mode' : 'Dark mode'} />
	</button>
</div>

<style>
	.actions {
		display: flex;
		gap: 0.375rem;
	}

	a,
	button {
		position: relative;
		display: grid;
		place-items: center;
		width: 2rem;
		height: 2rem;
		padding: 0;
		color: var(--muted);
	}

	/* Matches the shared button style in app.css. */
	a {
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--bg);
	}

	a:hover,
	button:hover {
		border-color: var(--accent);
		color: var(--text);
	}

	span {
		display: grid;
	}

	.when-on,
	:global([data-width='full']) .width .when-off,
	:global([data-theme='dark']) .theme .when-off {
		display: none;
	}

	:global([data-width='full']) .width .when-on,
	:global([data-theme='dark']) .theme .when-on {
		display: grid;
	}

	/* Below this the content already fills the screen (64rem plus the side padding). */
	@media (max-width: 67rem) {
		.width {
			display: none;
		}
	}
</style>
