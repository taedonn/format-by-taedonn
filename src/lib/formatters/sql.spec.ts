import { describe, expect, it } from 'vitest';
import { FormatError } from './error';
import { formatSql, sqlLanguages } from './sql';

describe('formatSql', () => {
	it('applies the keyword case and indent options', () => {
		expect(
			formatSql('select id, name from users where id = 1', {
				language: 'sql',
				indent: '4',
				keywordCase: 'upper'
			})
		).toBe('SELECT\n    id,\n    name\nFROM\n    users\nWHERE\n    id = 1');
	});

	it.each(sqlLanguages.map(({ value }) => value))('supports the %s dialect', (language) => {
		expect(formatSql('select 1', { language, indent: 'tab', keywordCase: 'preserve' })).toBe(
			'select\n\t1'
		);
	});

	it.each([
		['select (1', 'postgresql', 'Line 1, column 10: Unexpected end of input', ''],
		['select (1\n\n', 'postgresql', 'Line 1, column 10: Unexpected end of input', ''],
		['select 1\nfrom a)', 'mysql', 'Line 2, column 7: Unexpected ")"', ')'],
		["select\n'a\nb", 'mysql', `Line 2, column 1: Unexpected "'a b"`, "'a\nb"],
		[
			'select @ from',
			'sql',
			'Line 1, column 8: Unexpected "@ from". Try selecting a specific DB',
			'@ from'
		]
	] as const)('says where and why it cannot parse %j', (text, language, message, marked) => {
		let error: unknown;
		try {
			formatSql(text, { language, indent: '2', keywordCase: 'preserve' });
		} catch (caught) {
			error = caught;
		}
		if (!(error instanceof FormatError)) throw new Error('Expected a FormatError');
		expect(error.message).toBe(message);
		expect(text.slice(error.from, error.to)).toBe(marked);
	});
});
