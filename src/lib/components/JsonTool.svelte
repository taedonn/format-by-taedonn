<script lang="ts">
	import { json } from '@codemirror/lang-json';
	import { icons } from '#lib/icons.js';
	import { indentChoice } from '#lib/preferences.svelte.js';
	import FormatterTool from './FormatterTool.svelte';
	import { findJsonError, formatJson, minifyJson } from '#lib/formatters/json.js';

	const indent = indentChoice('json');
	const language = json();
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
	findError={findJsonError}
/>
