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
	import { linter, lintGutter } from '@codemirror/lint';
	import { Prec } from '@codemirror/state';
	import { icons } from '#lib/icons.js';
	import { choice, indentChoice } from '#lib/preferences.svelte.js';
	import FormatterTool from './FormatterTool.svelte';
	import Select from './Select.svelte';
	import { FormatError } from '#lib/formatters/error.js';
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
	const highlighting = $derived(sql({ dialect: editorDialects[dialect.value] }));

	/** The last input that could not be formatted. */
	let failure = $state.raw<{ text: string; error: FormatError }>();

	// Parsing a large query takes seconds, so mark the error found by Format instead of parsing again
	// after every edit. The mark goes away as soon as the text changes.
	const errorMark = $derived.by(() => {
		const failed = failure;
		return linter(
			(view) => {
				if (failed?.text !== view.state.doc.toString()) return [];
				const { from, to, message } = failed.error;
				return [{ from, to, message, severity: 'error' }];
			},
			{ delay: 0 }
		);
	});
	const language = $derived([
		highlighting,
		Prec.high(lintGutter()), // Left of the line numbers
		errorMark
	]);

	function format(text: string) {
		failure = undefined;
		try {
			return formatSql(text, {
				language: dialect.value,
				indent: indent.value,
				keywordCase: keywordCase.value
			});
		} catch (error) {
			if (error instanceof FormatError) failure = { text, error };
			throw error;
		}
	}
</script>

<FormatterTool
	name="SQL"
	icon={icons.sql}
	description="Format SQL queries."
	accept=".sql"
	{language}
	bind:indent={indent.value}
	{format}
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
