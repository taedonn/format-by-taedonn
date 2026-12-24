<script lang="ts">
	import { json } from '@codemirror/lang-json';
	import { linter, lintGutter } from '@codemirror/lint';
	import { Prec } from '@codemirror/state';
	import { icons } from '#lib/icons.js';
	import { indentChoice } from '#lib/preferences.svelte.js';
	import FormatterTool from './FormatterTool.svelte';
	import { findJsonError, formatJson, minifyJson } from '#lib/formatters/json.js';

	const indent = indentChoice('json');
	const language = [
		json(),
		Prec.high(lintGutter()), // Left of the line numbers
		// Do not report an empty document as an error.
		linter((view) => {
			const text = view.state.doc.toString();
			const error = text.trim() === '' ? undefined : findJsonError(text);
			return error ? [{ ...error, severity: 'error' }] : [];
		})
	];
</script>

<FormatterTool
	name="JSON"
	icon={icons.json}
	description="Format JSON and find syntax errors."
	accept=".json,application/json"
	{language}
	bind:indent={indent.value}
	format={(text: string) => formatJson(text, indent.value)}
	minify={minifyJson}
/>
