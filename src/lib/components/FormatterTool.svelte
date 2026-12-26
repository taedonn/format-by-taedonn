<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Extension } from '@codemirror/state';
	import type { Indent } from '#lib/formatters/json.js';
	import { FormatError } from '#lib/formatters/error.js';
	import { icons } from '#lib/icons.js';
	import Editor from './Editor.svelte';
	import Icon from './Icon.svelte';
	import ResizeHandle from './ResizeHandle.svelte';
	import Select from './Select.svelte';
	import { editorHeight } from '#lib/preferences.svelte.js';
	import { siteName } from '#lib/site.js';

	const indents = [
		{ value: '2', label: '2 spaces' },
		{ value: '4', label: '4 spaces' },
		{ value: 'tab', label: 'Tab' }
	] as const;
	const privacy = 'Your input is never sent to a server.';

	interface Props {
		name: string;
		/** Path data from icons.ts */
		icon: string;
		description: string;
		/** File types offered by the file picker */
		accept: string;
		language: Extension;
		indent: Indent;
		format: (text: string) => string;
		minify?: (text: string) => string;
		/** Extra options for a specific tool */
		options?: Snippet;
	}

	let {
		name,
		icon,
		description,
		accept,
		language,
		indent = $bindable(),
		format,
		minify,
		options
	}: Props = $props();

	let editor = $state<{ scrollTo: (position: number) => void }>();
	let editorArea = $state<HTMLElement>();
	let fileInput = $state<HTMLInputElement>();
	let text = $state('');
	let error = $state('');
	let notice = $state('');
	const empty = $derived(text.trim() === '');
	const title = $derived(`${name} Formatter · ${siteName}`);
	const summary = $derived(`${description} ${privacy}`);

	/** The action that just succeeded. Format and Copy show a check mark for a moment. */
	let done = $state<keyof typeof doneMessages>();
	let doneTimer: ReturnType<typeof setTimeout> | undefined;
	const doneMessages = { format: 'Formatted.', minify: 'Minified.', copy: 'Copied.' };

	function clearMessages() {
		error = '';
		notice = '';
	}

	function succeed(action: keyof typeof doneMessages) {
		clearMessages();
		done = action;
		clearTimeout(doneTimer);
		doneTimer = setTimeout(() => (done = undefined), 800);
	}

	function fail(message: string) {
		clearMessages();
		done = undefined;
		error = message;
	}

	function run(action: 'format' | 'minify', transform: (text: string) => string) {
		try {
			text = transform(text);
			succeed(action);
		} catch (cause) {
			fail(cause instanceof Error ? cause.message : String(cause));
			if (cause instanceof FormatError) editor?.scrollTo(cause.from);
		}
	}

	async function copy() {
		try {
			await navigator.clipboard.writeText(text);
			succeed('copy');
		} catch {
			fail('Could not copy to the clipboard.');
		}
	}

	async function openFile(event: Event & { currentTarget: HTMLInputElement }) {
		const input = event.currentTarget;
		const file = input.files?.[0];
		if (!file) return;
		try {
			text = await file.text();
			clearMessages();
			notice = `Opened ${file.name}.`;
		} catch {
			fail('Could not read the file.');
		}
		input.value = ''; // Allow the same file to be selected again.
	}

	function clear() {
		text = '';
		clearMessages();
	}
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={summary} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={summary} />
</svelte:head>

<div class="intro">
	<span class="tile"><Icon path={icon} size={24} /></span>
	<div>
		<h1>{name} Formatter</h1>
		<p>
			{description}
			<span class="privacy"><Icon path={icons.lock} size={14} />{privacy}</span>
		</p>
	</div>
</div>

<div class="toolbar">
	<button class="primary" disabled={empty} onclick={() => run('format', format)}>
		<Icon path={done === 'format' ? icons.success : icons.format} size={15} />Format
	</button>
	{#if minify}
		<button disabled={empty} onclick={() => run('minify', minify)}>
			<Icon path={icons.minify} size={15} />Minify
		</button>
	{/if}
	<button class="minor" disabled={text === ''} onclick={() => clear()}>
		<Icon path={icons.clear} size={15} />Clear
	</button>
	<button class="minor" onclick={() => fileInput?.click()}>
		<Icon path={icons.open} size={15} />Open file
	</button>
	<input bind:this={fileInput} type="file" {accept} onchange={openFile} hidden />
	<Select label="Indent" icon={icons.indent} options={indents} bind:value={indent} />
	{@render options?.()}
</div>

{#if error}
	<div class="error" role="alert">
		<Icon path={icons.error} />
		<span>{error}</span>
		<button aria-label="Dismiss error" title="Dismiss" onclick={() => (error = '')}>
			<Icon path={icons.close} />
		</button>
	</div>
{/if}

<div class="editor-area" bind:this={editorArea}>
	<button
		class={['copy', done === 'copy' && 'done']}
		aria-label="Copy"
		title="Copy"
		disabled={empty}
		onclick={copy}
	>
		<Icon path={done === 'copy' ? icons.success : icons.copy} size={20} />
	</button>
	<Editor bind:this={editor} bind:value={text} {language} label={`${name} input`} />
</div>

<ResizeHandle bind:height={editorHeight.value} target={editorArea} />

<p class="status" role="status">
	{#if notice}
		<Icon path={icons.success} />
		<span>{notice}</span>
	{/if}
</p>

<!-- Success is only shown visually, so announce it to screen readers. -->
<span class="visually-hidden" role="status">{done && doneMessages[done]}</span>

<style>
	.intro {
		display: flex;
		align-items: center;
		gap: 0.875rem;
		margin: 0.25rem 0 1.25rem;
	}

	.tile {
		display: grid;
		flex: none;
		place-items: center;
		width: 3rem;
		height: 3rem;
		border-radius: 11px;
		background: var(--accent);
		color: var(--on-accent);
	}

	h1 {
		margin: 0;
		font-size: 1.5rem;
		line-height: 1.25;
		letter-spacing: -0.025em;
	}

	.intro p {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.125rem 0.75rem;
		margin: 0.125rem 0 0;
		color: var(--muted);
		font-size: 0.9375rem;
	}

	.privacy {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		color: var(--on-accent-soft);
		font-size: 0.8125rem;
		font-weight: 500;
	}

	.toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 0.375rem;
		margin-bottom: 0.75rem;
		font-size: 0.875rem;
	}

	button {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		padding-inline: 0.625rem;
		font-weight: 500;
	}

	button:not(:disabled):hover {
		border-color: var(--accent);
	}

	.primary {
		font-weight: 600;
		background: var(--accent);
		border-color: var(--accent);
		color: var(--on-accent);
	}

	.minor {
		color: var(--muted);
		font-weight: 400;
	}

	.error {
		display: flex;
		align-items: flex-start;
		gap: 0.5rem;
		margin-bottom: 0.75rem;
		padding: 0.5rem 0.5rem 0.5rem 0.75rem;
		border: 1px solid color-mix(in srgb, var(--error) 35%, transparent);
		border-radius: 8px;
		background: var(--error-soft);
		color: var(--error);
		font-size: 0.875rem;
		font-weight: 500;
		line-height: 1.5rem;
	}

	.error > :global(svg) {
		flex: none;
		margin-top: 0.25rem;
	}

	.error span {
		flex: 1;
		min-width: 0;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}

	.error button {
		flex: none;
		justify-content: center;
		width: 1.5rem;
		height: 1.5rem;
		padding: 0;
		border-color: transparent;
		background: none;
		color: inherit;
	}

	.error button:hover {
		border-color: transparent;
		background: color-mix(in srgb, var(--error) 15%, transparent);
	}

	.editor-area {
		position: relative;
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 20rem;
	}

	:global([data-height]) .editor-area {
		flex: none;
		height: var(--editor-height);
		min-height: 0;
	}

	/* Clear of the scrollbar. editor-setup.ts keeps the code from running underneath. */
	.copy {
		position: absolute;
		z-index: 1;
		top: 0.5rem;
		right: 1.25rem;
		justify-content: center;
		width: 2.5rem;
		height: 2.5rem;
		padding: 0;
		color: var(--muted);
	}

	.copy:not(:disabled):hover {
		color: var(--text);
	}

	.copy.done,
	.copy.done:hover {
		color: var(--accent);
	}

	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	.status {
		display: flex;
		align-items: flex-start;
		gap: 0.4rem;
		/* One line plus the padding, so the editor does not shift when a message appears. */
		min-height: calc(1.5em + 1rem);
		margin: 0;
		padding-bottom: 1rem;
		color: var(--on-accent-soft);
		font-size: 0.875rem;
		font-weight: 500;
	}

	.status :global(svg) {
		margin-top: 0.15em;
	}

	.status span {
		min-width: 0;
		overflow-wrap: anywhere;
	}
</style>
