import { Text } from '@codemirror/state';
import { describe, expect, it } from 'vitest';
import { detectIndentUnit } from './editor-decorations';

describe('detectIndentUnit', () => {
	it.each([
		['2 spaces', ['{', '  "a": {', '    "b": 1', '  }', '}'], 2],
		['4 spaces', ['{', '    "a": {', '        "b": 1', '    }', '}'], 4],
		['tabs', ['{', '\t"a": {', '\t\t"b": 1', '\t}', '}'], 4],
		['no indentation', ['{}', '', '   '], 4]
	])('handles %s', (_, lines, unit) => {
		expect(detectIndentUnit(Text.of(lines), 4)).toBe(unit);
	});
});
