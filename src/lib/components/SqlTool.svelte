<script lang="ts">
	import {
		MariaSQL,
		MSSQL,
		MySQL,
		PLSQL,
		PostgreSQL,
		sql,
		SQLite,
		StandardSQL,
		type SQLDialect
	} from '@codemirror/lang-sql';
	import { icons } from '#lib/icons.js';
	import { choice, indentChoice } from '#lib/preferences.svelte.js';
	import FormatterTool from './FormatterTool.svelte';
	import Select from './Select.svelte';
	import {
		formatSql,
		sqlLanguages,
		type SqlLanguageOption,
		type SqlOptions
	} from '#lib/formatters/sql.js';

	const editorDialects: Record<SqlLanguageOption, SQLDialect> = {
		sql: StandardSQL,
		mysql: MySQL,
		mariadb: MariaSQL,
		postgresql: PostgreSQL,
		sqlite: SQLite,
		transactsql: MSSQL,
		plsql: PLSQL,
		bigquery: StandardSQL
	};
	const keywordCases = [
		{ value: 'upper', label: 'UPPERCASE' },
		{ value: 'lower', label: 'lowercase' },
		{ value: 'preserve', label: 'Preserve' }
	] as const;

	const indent = indentChoice('sql');
	const dialect = choice<SqlLanguageOption>(
		'sql-db',
		sqlLanguages.map((option) => option.value),
		'sql'
	);
	const keywordCase = choice<SqlOptions['keywordCase']>(
		'sql-keywords',
		keywordCases.map((option) => option.value),
		'upper'
	);
	const language = $derived(sql({ dialect: editorDialects[dialect.value] }));
</script>

<FormatterTool
	name="SQL"
	icon={icons.sql}
	description="Format SQL queries."
	accept=".sql"
	{language}
	bind:indent={indent.value}
	format={(text: string) =>
		formatSql(text, {
			language: dialect.value,
			indent: indent.value,
			keywordCase: keywordCase.value
		})}
>
	{#snippet options()}
		<Select label="DB" icon={icons.sql} options={sqlLanguages} bind:value={dialect.value} />
		<Select
			label="Keywords"
			icon={icons.letterCase}
			options={keywordCases}
			bind:value={keywordCase.value}
		/>
	{/snippet}
</FormatterTool>
