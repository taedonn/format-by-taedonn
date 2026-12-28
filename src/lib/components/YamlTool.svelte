<script lang="ts">
	import { yaml } from '@codemirror/lang-yaml';
	import { icons } from '#lib/icons.js';
	import { indentChoice } from '#lib/preferences.svelte.js';
	import FormatterTool from './FormatterTool.svelte';
	import { findYamlError, formatYaml } from '#lib/formatters/yaml.js';

	const indent = indentChoice('yaml');
	const language = yaml();
</script>

<FormatterTool
	name="YAML"
	icon={icons.yaml}
	description="Format YAML and find syntax errors."
	accept=".yaml,.yml"
	{language}
	bind:indent={indent.value}
	tabs={false}
	format={(text: string) => formatYaml(text, indent.value)}
	findError={findYamlError}
/>
