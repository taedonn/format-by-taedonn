<script lang="ts" generics="T extends string">
	import { icons } from '#lib/icons.js';
	import Icon from './Icon.svelte';

	interface Props {
		label: string;
		/** Path data from icons.ts */
		icon: string;
		options: readonly { value: T; label: string }[];
		value: T;
	}

	let { label, icon, options, value = $bindable() }: Props = $props();

	const id = $props.id();
	let open = $state(false);
	/** Index of the highlighted option. Focus itself stays on the control. */
	let active = $state(0);
	const selected = $derived(options.findIndex((option) => option.value === value));

	function show() {
		active = Math.max(selected, 0);
		open = true;
	}

	function choose(index: number) {
		value = options[index].value;
		open = false;
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.ctrlKey || event.metaKey || event.altKey) return;
		const { key } = event;

		if (!open) {
			if (!['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(key)) return;
			show();
		} else if (key === 'ArrowDown') active = Math.min(active + 1, options.length - 1);
		else if (key === 'ArrowUp') active = Math.max(active - 1, 0);
		else if (key === 'Home') active = 0;
		else if (key === 'End') active = options.length - 1;
		else if (key === 'Enter' || key === ' ') choose(active);
		else if (key === 'Escape') open = false;
		else if (key.length === 1) {
			// Jump to the next option that starts with the typed letter.
			const next = options
				.map((_, i) => (active + 1 + i) % options.length)
				.find((i) => options[i].label.toLowerCase().startsWith(key.toLowerCase()));
			if (next !== undefined) active = next;
		} else return;

		event.preventDefault();
	}
</script>

<div class="select">
	<div
		class="control"
		role="combobox"
		tabindex="0"
		aria-label={label}
		aria-haspopup="listbox"
		aria-expanded={open}
		aria-controls="{id}-list"
		aria-activedescendant={open ? `${id}-${active}` : undefined}
		onclick={() => (open ? (open = false) : show())}
		onblur={() => (open = false)}
		{onkeydown}
	>
		<span class="label" aria-hidden="true"><Icon path={icon} size={15} />{label}</span>
		<span class="value">
			<!-- Invisible copies keep the control as wide as its longest option. app.html reads them to
			     show the saved option before hydration, so they come first. -->
			{#each options as option (option.value)}
				<span class="sizer" data-value={option.value} aria-hidden="true">{option.label}</span>
			{/each}
			<span class="current">{options[selected]?.label}</span>
		</span>
		<span class={['chevron', open && 'open']}><Icon path={icons.chevron} size={14} /></span>
	</div>

	<ul id="{id}-list" role="listbox" aria-label={label} hidden={!open}>
		{#each options as option, index (option.value)}
			<!-- The control handles the keyboard. mousedown must not take focus away from it. -->
			<!-- svelte-ignore a11y_click_events_have_key_events -->
			<li
				id="{id}-{index}"
				role="option"
				aria-selected={index === selected}
				class={{ active: index === active }}
				onmousedown={(event) => event.preventDefault()}
				onpointermove={() => (active = index)}
				onclick={() => choose(index)}
			>
				{option.label}
				{#if index === selected}<Icon path={icons.success} size={14} />{/if}
			</li>
		{/each}
	</ul>
</div>

<style>
	.select {
		position: relative;
	}

	.control {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.35rem 0.5rem 0.35rem 0.625rem;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--bg);
		white-space: nowrap;
		cursor: pointer;
		user-select: none;
	}

	.control:hover,
	.control[aria-expanded='true'] {
		border-color: var(--accent);
	}

	.label {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		color: var(--muted);
	}

	.value {
		display: grid;
		font-weight: 500;
	}

	.value > span {
		grid-area: 1 / 1;
	}

	.sizer {
		visibility: hidden;
	}

	.chevron {
		display: grid;
		color: var(--muted);
		transition: rotate 0.15s;
	}

	.chevron.open {
		rotate: 180deg;
	}

	ul {
		position: absolute;
		z-index: 10;
		top: calc(100% + 0.375rem);
		right: 0;
		min-width: 100%;
		margin: 0;
		padding: 0.25rem;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--bg);
		box-shadow: 0 8px 24px light-dark(#1f232826, #00000080);
		list-style: none;
	}

	li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 0.35rem 0.5rem;
		border-radius: 5px;
		white-space: nowrap;
		cursor: pointer;
		user-select: none;
	}

	li.active {
		background: var(--accent-soft);
	}

	li[aria-selected='true'] {
		color: var(--on-accent-soft);
		font-weight: 600;
	}
</style>
