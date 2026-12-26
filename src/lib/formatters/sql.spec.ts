import { describe, expect, it } from 'vitest';
import { FormatError } from './error';
import { formatSql, sqlLanguages, type SqlLanguageOption } from './sql';

const format = (text: string, language: SqlLanguageOption) =>
	formatSql(text, { language, indent: '2', keywordCase: 'upper' });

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

	describe.each(sqlLanguages.map(({ value }) => value))('library parameters in %s', (language) => {
		it.each([
			[':id', 'select * from t where a=:id and b = 1'],
			[':이름', 'select * from t where a = :이름 and b = 1'],
			['#{id}', 'select * from t where a = #{id} and b = 1'],
			[
				'#{user.id, jdbcType=INTEGER}',
				'select * from t where a = #{user.id, jdbcType=INTEGER} and b = 1'
			],
			['${id}', 'select * from t where a = ${id} and b = 1']
		])('keeps %s as written', (parameter, text) => {
			expect(format(text, language)).toBe(
				`SELECT\n  *\nFROM\n  t\nWHERE\n  a = ${parameter}\n  AND b = 1`
			);
		});

		it('keeps ${name} attached to the name around it', () => {
			expect(format('select 1 from ${db}.log_${year}_${month}_old', language)).toBe(
				'SELECT\n  1\nFROM\n  ${db}.log_${year}_${month}_old'
			);
		});

		it('allows several on one line', () => {
			expect(format('insert into t (a, b) values (#{a}, #{b})', language)).toMatch(
				/\(#\{a\}, #\{b\}\)$/
			);
		});
	});

	it.each([
		['sqlite', 'select $a, @b, ?1, :c', 'SELECT\n  $a,\n  @b,\n  ?1,\n  :c'],
		['postgresql', 'select a::int, b[1:n], $1', 'SELECT\n  a::int,\n  b[1:n],\n  $1'],
		['mysql', 'select 1 # see #{id}\n, 2', 'SELECT\n  1 # see #{id}\n,\n  2'],
		['mysql', "select ':a #{b}'", "SELECT\n  ':a #{b}'"],
		['transactsql', 'select @x from #tmp', 'SELECT\n  @x\nFROM\n  #tmp']
	] as const)('does not break the %s syntax in %j', (language, text, expected) => {
		expect(format(text, language)).toBe(expected);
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
		],
		['select #{a} )', 'mysql', 'Line 1, column 13: Unexpected ")"', ')']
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
