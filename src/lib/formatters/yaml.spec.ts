import { describe, expect, it } from 'vitest';
import { FormatError } from './error';
import { findYamlError, formatYaml } from './yaml';

describe('formatYaml', () => {
	it('applies the indent', async () => {
		const input = 'a:\n   b:   1\n   c:\n   - x: 1\n     y: 2\n';
		expect(await formatYaml(input)).toBe('a:\n  b: 1\n  c:\n    - x: 1\n      y: 2\n');
		expect(await formatYaml(input, '4')).toBe(
			'a:\n    b: 1\n    c:\n        - x: 1\n          y: 2\n'
		);
	});

	it.each([
		['values', 'a: 012\nb: yes\nc: 12345678901234567890\nd: 1.0\ne: ~\n'],
		['comments', '# top\na: # side\n  - 1\n\n# end\n'],
		['several documents', 'a: 1\n---\nb: 2\n'],
		['block text', 'a: |+\n  x\n\n   y\n\nb: >-\n  long\n  text\n'],
		['anchors and tags', 'a: &x\n  k: !Ref v\nb:\n  <<: *x\n'],
		['long lines', `a: ${'word '.repeat(40)}end\n`],
		['private use characters', 'a: "\uE07B {{ b }}"\n'],
		['only a comment', '# note\n']
	])('keeps %s as written', async (_, input) => {
		expect(await formatYaml(input)).toBe(input);
	});

	it.each([
		'{{ .Values.name }}',
		'{{ x | default "a: b" }}',
		'"{{ x }}"',
		'\'{{ "x" }}\'',
		'pre-{{ a }}-{{ b # c }}',
		'[{{ a }}, "{{ b }}"]'
	])('keeps the template in %s', async (value) => {
		expect(await formatYaml(`a:   ${value}\n`)).toBe(`a: ${value}\n`);
	});

	it('rejects invalid YAML', async () => {
		await expect(formatYaml('a: [1')).rejects.toThrow(FormatError);
	});
});

describe('findYamlError', () => {
	it.each([
		'',
		'a: 1',
		'a: !Custom b',
		'a:\n  <<: *x\n  <<: *y',
		'12345678901234567890: a\n12345678901234567891: b'
	])('accepts %j', (input) => {
		expect(findYamlError(input)).toBe(undefined);
	});

	it.each([
		['a:\n\t- 1', 'Line 2, column 1: Tabs are not allowed as indentation'],
		['a: 1\nb: 2\na: 3', 'Line 3, column 1: Map keys must be unique'],
		['a: 1\n---\nb: c: d', 'Line 3, column 4: Nested mappings are not allowed']
	])('describes the error in %j', (input, message) => {
		expect(findYamlError(input)?.message).toContain(message);
	});

	it('handles a map with thousands of keys', () => {
		const keys = Array.from({ length: 10_000 }, (_, i) => `key${i}: 1\n`).join('');
		expect(findYamlError(keys)).toBe(undefined);
		expect(findYamlError(`${keys}key0: 2`)?.message).toContain('Line 10001, column 1: ');
	});

	it('keeps the position inside the text', () => {
		const error = findYamlError('a: [1, 2');
		expect(error).toMatchObject({ from: 8, to: 8 });
	});
});
