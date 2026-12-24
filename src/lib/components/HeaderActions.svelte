<script lang="ts">
	import { icons } from '#lib/icons.js';
	import { darkMode, fullWidth } from '#lib/preferences.svelte.js';
	import Icon from './Icon.svelte';
</script>

<!-- CSS picks each icon from the attributes on <html>, so it is correct before hydration. -->
<div class="actions">
	<button
		class="width"
		type="button"
		aria-label="Full width"
		title="Toggle full width"
		aria-pressed={fullWidth.on}
		onclick={() => fullWidth.toggle()}
	>
		<span class="when-off"><Icon path={icons.expand} /></span>
		<span class="when-on"><Icon path={icons.shrink} /></span>
	</button>
	<button
		class="theme"
		type="button"
		aria-label="Dark mode"
		title="Toggle dark mode"
		aria-pressed={darkMode.on}
		onclick={() => darkMode.toggle()}
	>
		<span class="when-off"><Icon path={icons.moon} /></span>
		<span class="when-on"><Icon path={icons.sun} /></span>
	</button>
</div>

<style>
	.actions {
		display: flex;
		gap: 0.375rem;
	}

	button {
		display: grid;
		place-items: center;
		width: 2rem;
		height: 2rem;
		padding: 0;
		color: var(--muted);
	}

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
