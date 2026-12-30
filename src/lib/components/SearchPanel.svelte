<script lang="ts">
	import { untrack } from 'svelte';
	import {
		closeSearchPanel,
		findNext,
		findPrevious,
		getSearchQuery,
		replaceAll,
		replaceNext,
		SearchQuery,
		selectMatches,
		setSearchQuery
	} from '@codemirror/search';
	import type { StateEffect } from '@codemirror/state';
	import { EditorView, runScopeHandlers, type ViewUpdate } from '@codemirror/view';
	import { icons } from '#lib/icons.js';
	import { findMatches, findMatchFrom, matchLimit, showReplace } from '#lib/search.js';
	import Icon from './Icon.svelte';
	import Tooltip from './Tooltip.svelte';

	interface Props {
		view: EditorView;
	}

	let { view }: Props = $props();

	const initial = untrack(() => view.state);
	const readOnly = initial.readOnly;
	let query = $state.raw(getSearchQuery(initial));
	let matches = $state.raw(findMatches(initial, getSearchQuery(initial)));
	let selection = $state.raw(initial.selection.main);
	let replacing = $state(!readOnly && getSearchQuery(initial).replace !== '');

	const current = $derived(
		matches.findIndex(({ from, to }) => from === selection.from && to === selection.to)
	);
	const failed = $derived(query.search !== '' && matches.length === 0);
	const status = $derived.by(() => {
		if (query.search === '') return '';
		if (!query.valid) return 'Invalid regex';
		if (matches.length === 0) return 'No results';
		const total = matches.length > matchLimit ? `${matchLimit}+` : matches.length;
		return `${current < 0 ? '?' : current + 1} of ${total}`;
	});

	const toggles = [
		{ option: 'caseSensitive', text: 'Aa', label: 'Match case', code: 'KeyC', key: 'Alt+C' },
		{ option: 'wholeWord', text: 'W', label: 'Match whole word', code: 'KeyW', key: 'Alt+W' },
		{ option: 'regexp', text: '.*', label: 'Use regex', code: 'KeyR', key: 'Alt+R' }
	] as const;

	/** Called by the editor after every change. */
	export function update(change: ViewUpdate) {
		// The change can come from an effect, which must not start to depend on this state.
		untrack(() => {
			const next = getSearchQuery(change.state);
			if (next !== query || change.docChanged) matches = findMatches(change.state, next);
			query = next;
			selection = change.state.selection.main;
			if (
				!readOnly &&
				change.transactions.some((tr) => tr.effects.some((effect) => effect.is(showReplace)))
			) {
				replacing = true;
			}
		});
	}

	$effect(() => {
		// The replace row changes the space above the code, which the editor has to measure again.
		void replacing;
		view.requestMeasure();
	});

	type Options = Partial<
		Pick<SearchQuery, 'search' | 'replace' | 'caseSensitive' | 'wholeWord' | 'regexp'>
	>;

	function changeQuery(options: Options) {
		const { search, replace, caseSensitive, wholeWord, regexp } = query;
		const config = { search, replace, caseSensitive, wholeWord, regexp, ...options };
		// Only regular expressions support escapes, such as \n in the replacement.
		const next = new SearchQuery({ ...config, literal: !config.regexp });
		const effects: StateEffect<unknown>[] = [setSearchQuery.of(next)];

		// Go to the first match while typing. findNext would select the text in the search field.
		const match =
			options.replace === undefined
				? findMatchFrom(view.state, next, view.state.selection.main.from)
				: undefined;
		if (match) effects.push(EditorView.scrollIntoView(match.from));
		view.dispatch({
			effects,
			selection: match && { anchor: match.from, head: match.to },
			userEvent: 'select.search'
		});
	}

	function selectAll() {
		if (selectMatches(view)) view.focus();
	}

	function onkeydown(event: KeyboardEvent) {
		// Enter also confirms text from an input method, such as Korean.
		if (event.isComposing) return;

		const toggle =
			event.altKey && !event.ctrlKey && toggles.find(({ code }) => code === event.code);
		const field = event.target instanceof HTMLInputElement && event.target.name;

		if (toggle) changeQuery({ [toggle.option]: !query[toggle.option] });
		else if (runScopeHandlers(view, event, 'search-panel')) {
			// Handled by the editor's shortcuts.
		} else if (event.key === 'Enter' && field === 'search') {
			if (event.altKey) selectAll();
			else if (event.shiftKey) findPrevious(view);
			else findNext(view);
		} else if (event.key === 'Enter' && field === 'replace') {
			if (event.ctrlKey && event.altKey) replaceAll(view);
			else replaceNext(view);
		} else return;

		event.preventDefault();
	}

	/** Keeps the focus in the text field when a button is clicked. */
	function keepFocus(event: MouseEvent) {
		if (!(event.target instanceof HTMLInputElement)) event.preventDefault();
	}
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
	class={['search-panel', replacing && 'replacing']}
	role="search"
	aria-label="Find and replace"
	{onkeydown}
	onmousedown={keepFocus}
>
	{#if !readOnly}<button
			class="icon expand"
			type="button"
			aria-label="Toggle replace"
			aria-expanded={replacing}
			onclick={() => (replacing = !replacing)}
		>
			<span class={['chevron', replacing && 'open']}><Icon path={icons.chevron} /></span>
			<Tooltip text="Toggle replace" align="start" />
		</button>{/if}

	<div class="row">
		<div class={['field', failed && 'failed']}>
			<input
				name="search"
				type="text"
				placeholder="Find"
				aria-label="Find"
				aria-invalid={failed}
				autocomplete="off"
				autocapitalize="off"
				spellcheck="false"
				{...{ 'main-field': 'true' }}
				value={query.search}
				oninput={(event) => changeQuery({ search: event.currentTarget.value })}
			/>
			{#each toggles as { option, text, label, key } (option)}
				<button
					class="toggle"
					type="button"
					aria-label={label}
					aria-pressed={query[option]}
					onclick={() => changeQuery({ [option]: !query[option] })}
				>
					{text}
					<Tooltip text="{label} ({key})" />
				</button>
			{/each}
		</div>
		<span class={['count', failed && 'failed']} role="status">{status}</span>
		<button
			class="icon"
			type="button"
			aria-label="Previous match"
			disabled={matches.length === 0}
			onclick={() => findPrevious(view)}
		>
			<Icon path={icons.up} />
			<Tooltip text="Previous match (Shift+Enter)" />
		</button>
		<button
			class="icon"
			type="button"
			aria-label="Next match"
			disabled={matches.length === 0}
			onclick={() => findNext(view)}
		>
			<Icon path={icons.down} />
			<Tooltip text="Next match (Enter)" />
		</button>
		<button
			class="icon select-all"
			type="button"
			aria-label="Select all matches"
			disabled={matches.length === 0}
			onclick={selectAll}
		>
			<Icon path={icons.selectAll} />
			<Tooltip text="Select all matches (Alt+Enter)" />
		</button>
		<button
			class="icon close"
			type="button"
			aria-label="Close"
			onclick={() => closeSearchPanel(view)}
		>
			<Icon path={icons.close} />
			<Tooltip text="Close (Esc)" align="end" />
		</button>
	</div>

	{#if replacing}
		<div class="row">
			<div class="field">
				<input
					name="replace"
					type="text"
					placeholder="Replace"
					aria-label="Replace"
					autocomplete="off"
					autocapitalize="off"
					spellcheck="false"
					value={query.replace}
					oninput={(event) => changeQuery({ replace: event.currentTarget.value })}
				/>
			</div>
			<button
				class="action"
				type="button"
				disabled={matches.length === 0}
				onclick={() => replaceNext(view)}
			>
				Replace
			</button>
			<button
				class="action"
				type="button"
				disabled={matches.length === 0}
				onclick={() => replaceAll(view)}
			>
				Replace all
			</button>
		</div>
	{/if}
</div>

<style>
	/* FormatterTool.svelte keeps space for the height of this panel. */
	.search-panel {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 0.375rem;
		padding: 0.375rem 0.5rem;
		container-type: inline-size;
		font-size: 0.8125rem;
		line-height: 1.25;
	}

	.row {
		display: flex;
		grid-column: 2;
		align-items: center;
		gap: 0.25rem;
		height: 1.875rem;
	}

	.field {
		display: flex;
		flex: 0 1 15rem;
		align-items: center;
		gap: 0.125rem;
		min-width: 0;
		height: 100%;
		padding-right: 0.1875rem;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--bg);
	}

	.field:focus-within {
		border-color: var(--accent);
	}

	.field.failed {
		border-color: var(--error);
	}

	input {
		flex: 1;
		min-width: 0;
		height: 100%;
		padding: 0 0.5rem;
		border: none;
		outline: none;
		background: none;
		color: var(--text);
		font: inherit;
		letter-spacing: inherit;
	}

	input::placeholder {
		color: var(--muted);
		opacity: 1;
	}

	button {
		position: relative;
		flex: none;
	}

	.icon,
	.toggle {
		display: grid;
		place-items: center;
		padding: 0;
		border-color: transparent;
		background: none;
		color: var(--muted);
	}

	.icon {
		width: 1.75rem;
		height: 1.75rem;
	}

	.toggle {
		width: 1.5rem;
		height: 1.375rem;
		border-radius: 4px;
		font-size: 0.75rem;
		font-weight: 600;
	}

	.icon:not(:disabled):hover,
	.toggle:hover {
		background: color-mix(in srgb, var(--muted) 15%, transparent);
		color: var(--text);
	}

	.toggle[aria-pressed='true'] {
		border-color: var(--accent);
		background: var(--accent-soft);
		color: var(--on-accent-soft);
	}

	.expand {
		width: 1.25rem;
		height: auto;
	}

	.replacing .expand {
		grid-row: span 2;
	}

	.chevron {
		display: grid;
		rotate: -90deg;
	}

	.chevron.open {
		rotate: none;
	}

	.count {
		min-width: 5.5rem;
		padding-inline: 0.375rem;
		color: var(--muted);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.count.failed {
		color: var(--error);
	}

	.close {
		margin-left: auto;
	}

	.action {
		height: 100%;
		padding: 0 0.625rem;
		font-weight: 500;
	}

	.action:not(:disabled):hover {
		border-color: var(--accent);
	}

	/* Keep room for typing on phones. A failed search still turns the field red. */
	@container (max-width: 26rem) {
		.field {
			flex-grow: 1;
		}

		.count,
		.select-all {
			display: none;
		}
	}
</style>
