import { describe, expect, it } from 'vitest';
import { FormatError } from './error';
import { findJsonError, formatJson, minifyJson } from './json';

describe('formatJson', () => {
	it('formats single-line JSON', () => {
		const input = '{"a":1,"b":[true,null],"c":{}}';
		expect(formatJson(input)).toBe(JSON.stringify(JSON.parse(input), null, 2));
		expect(formatJson(input, '4')).toBe(JSON.stringify(JSON.parse(input), null, 4));
		expect(formatJson(input, 'tab')).toBe(JSON.stringify(JSON.parse(input), null, '\t'));
	});

	it('formats input with messy indentation and line breaks', () => {
		const input = '\r\n  {\r\n\r\n "a" :1,\r\n      "b":\n[1,\n\n2]}\n\n';
		expect(formatJson(input)).toBe(JSON.stringify(JSON.parse(input), null, 2));
	});

	it('preserves large integers, duplicate keys and escapes', () => {
		const input = '{"id":12345678901234567890,"x":1.0,"x":"\\u00e9"}';
		expect(formatJson(input)).toBe(
			'{\n  "id": 12345678901234567890,\n  "x": 1.0,\n  "x": "\\u00e9"\n}'
		);
	});

	it.each(['{"a":1,}', '{a:1}', '// comment\n{}', ''])('rejects invalid JSON %j', (input) => {
		expect(() => formatJson(input)).toThrow(FormatError);
	});
});

describe('minifyJson', () => {
	it('removes whitespace but preserves strings and large integers', () => {
		expect(
			minifyJson('{\n  "a b": "c  d",\n  "id": 12345678901234567890,\n  "n": [ -1, 2 ]\n}\n')
		).toBe('{"a b":"c  d","id":12345678901234567890,"n":[-1,2]}');
	});

	it('rejects invalid JSON', () => {
		expect(() => minifyJson('[1,]')).toThrow(FormatError);
	});
});

describe('findJsonError', () => {
	it.each([
		['missing value', '{"a":1,\n"b":}', 2, 5],
		['missing comma', '{\n  "a": 1\n  "b": 2\n}', 3, 3],
		['missing colon', '{\n  "a" 1\n}', 2, 7],
		['trailing comma in an object', '{\n  "a": 1,\n}', 3, 1],
		['trailing comma in an array', '[\n  1,\n]', 3, 1],
		['unquoted key', '{\n  a: 1\n}', 2, 3],
		['single quotes', '{\n  "a": \'x\'\n}', 2, 8],
		['unknown word', '[\n  1,\n  nope\n]', 3, 3],
		['unclosed string', '{\n  "a": "x\n}', 2, 8],
		['comment', '{\n  // note\n  "a": 1\n}', 2, 3],
		['text after the end', '{}\n{}', 2, 1]
	])('locates a %s', (_, text, line, column) => {
		expect(findJsonError(text)?.message).toContain(`Line ${line}, column ${column}: `);
	});

	it('reports a missing closing brace on the last line', () => {
		expect(findJsonError('{\n  "a": 1')?.message).toMatch(/^Line 2, .*Close brace expected$/);
	});

	it.each(['{"a":[1,null]}', ' "x" ', '-1.5e3'])('accepts %j', (text) => {
		expect(findJsonError(text)).toBeUndefined();
	});
});
