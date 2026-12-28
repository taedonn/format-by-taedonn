<script lang="ts">
	import { xml } from '@codemirror/lang-xml';
	import { icons } from '#lib/icons.js';
	import { indentChoice } from '#lib/preferences.svelte.js';
	import FormatterTool from './FormatterTool.svelte';
	import { findXmlError, formatXml, minifyXml } from '#lib/formatters/xml.js';

	const indent = indentChoice('xml');
	const language = xml();
</script>

<FormatterTool
	name="XML"
	icon={icons.xml}
	description="Format XML and find syntax errors."
	accept=".xml,.svg,.xsd,.xsl,.xslt,.wsdl,.rss,.plist,.config,.csproj,application/xml,text/xml"
	{language}
	bind:indent={indent.value}
	format={(text: string) => formatXml(text, indent.value)}
	minify={minifyXml}
	findError={findXmlError}
/>
