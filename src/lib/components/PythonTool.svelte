<script lang="ts">
	import { onMount } from 'svelte';
	import { python } from '@codemirror/lang-python';
	import { indentUnit } from '@codemirror/language';
	import { icons } from '#lib/icons.js';
	import { indentChoice } from '#lib/preferences.svelte.js';
	import FormatterTool from './FormatterTool.svelte';
	import { formatPython, loadPythonFormatter } from '#lib/formatters/python.js';

	const indent = indentChoice('python', '4');
	// New lines after a colon are indented automatically, so match the selected indent.
	const language = $derived([
		python(),
		indentUnit.of(indent.value === 'tab' ? '\t' : ' '.repeat(Number(indent.value)))
	]);

	// Start the download early, so the first Format does not have to wait. If it fails, Format tries
	// again and shows the error.
	onMount(() => {
		loadPythonFormatter().catch(() => {});
	});
</script>

<FormatterTool
	name="Python"
	icon={icons.python}
	description="Format Python code with Ruff."
	accept=".py,.pyi"
	{language}
	bind:indent={indent.value}
	format={(text: string) => formatPython(text, indent.value)}
/>
