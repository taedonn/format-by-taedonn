import {
	bigquery,
	formatDialect,
	mariadb,
	mysql,
	plsql,
	postgresql,
	sql,
	sqlite,
	transactsql,
	type SqlLanguage
} from 'sql-formatter';
import { FormatError } from './error';
import type { Indent } from './json';

export const sqlLanguages = [
	{ value: 'sql', label: 'Standard SQL' },
	{ value: 'mysql', label: 'MySQL' },
	{ value: 'mariadb', label: 'MariaDB' },
	{ value: 'postgresql', label: 'PostgreSQL' },
	{ value: 'sqlite', label: 'SQLite' },
	{ value: 'transactsql', label: 'SQL Server (T-SQL)' },
	{ value: 'plsql', label: 'Oracle (PL/SQL)' },
	{ value: 'bigquery', label: 'BigQuery' }
] as const satisfies readonly { value: SqlLanguage; label: string }[];

export type SqlLanguageOption = (typeof sqlLanguages)[number]['value'];

// Passing the dialects in, instead of their names, keeps the unused ones out of the bundle.
const dialects = { sql, mysql, mariadb, postgresql, sqlite, transactsql, plsql, bigquery };

export interface SqlOptions {
	language: SqlLanguageOption;
	indent: Indent;
	keywordCase: 'preserve' | 'upper' | 'lower';
}

/**
 * Shortens a sql-formatter error to one line, in the same style as the JSON errors. The original
 * can run to tens of thousands of characters because it lists every grammar rule it tried.
 */
function describeError(error: unknown, text: string): Error {
	const message = error instanceof Error ? error.message : String(error);
	// The token can contain line breaks, for example in an unclosed string.
	const match =
		/^Parse error(?: at token)?: (?:Unexpected )?([^]+?) at line (\d+) column (\d+)(?:\.?\n|\.?$)/.exec(
			message
		);
	if (!match) return new Error(message.split('\n')[0], { cause: error });

	const token = match[1].replace(/^"([^]*)"$/, '$1');
	const hint = message.includes('more specific dialect') ? '. Try selecting a specific DB' : '';

	let from: number;
	let to: number;
	let found: string;
	if (token === '«EOF»') {
		// Point to the end of the last line with text, not to blank lines after it.
		from = to = text.trimEnd().length;
		found = 'end of input';
	} else {
		const linesBefore = text.split('\n').slice(0, Number(match[2]) - 1);
		from = linesBefore.reduce((sum, line) => sum + line.length + 1, 0) + Number(match[3]) - 1;
		from = Math.min(from, text.length);
		to = Math.min(from + token.length, text.length);
		found = `"${token.replace(/\s+/g, ' ')}"`;
	}

	const before = text.slice(0, from).split('\n');
	const column = (before.at(-1) ?? '').length + 1;
	return new FormatError(
		`Line ${before.length}, column ${column}: Unexpected ${found}${hint}`,
		from,
		to,
		{ cause: error }
	);
}

/** Formats SQL. Throws a FormatError if the input cannot be parsed. */
export function formatSql(text: string, { language, indent, keywordCase }: SqlOptions): string {
	try {
		return formatDialect(text, {
			dialect: dialects[language],
			keywordCase,
			useTabs: indent === 'tab',
			tabWidth: indent === 'tab' ? 4 : Number(indent)
		});
	} catch (error) {
		throw describeError(error, text);
	}
}
