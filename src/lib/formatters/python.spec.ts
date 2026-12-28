import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { initSync } from '@wasm-fmt/ruff_fmt/web';
import { beforeAll, describe, expect, it } from 'vitest';
import { formatPython } from './python';

// Node cannot fetch the file from the URL that the browser uses.
beforeAll(() => {
	initSync(readFileSync(fileURLToPath(import.meta.resolve('@wasm-fmt/ruff_fmt/wasm'))));
});

describe('formatPython', () => {
	it('applies the indent', async () => {
		const input = "def f( a,b ):\n  return {'a':a}\n";
		const body = 'return {"a": a}\n';
		expect(await formatPython(input)).toBe(`def f(a, b):\n    ${body}`);
		expect(await formatPython(input, '2')).toBe(`def f(a, b):\n  ${body}`);
		expect(await formatPython(input, 'tab')).toBe(`def f(a, b):\n\t${body}`);
	});

	it('keeps comments and non-Latin text', async () => {
		expect(await formatPython('이름="값"   # 메모')).toBe('이름 = "값"  # 메모\n');
	});

	it('locates an error by character, not by byte', async () => {
		await expect(formatPython('한글 = "가😀" +\ny = 1')).rejects.toMatchObject({
			name: 'FormatError',
			message: 'Line 1, column 13: Expected an expression',
			from: 12,
			to: 13
		});
	});

	it('describes an unclosed bracket', async () => {
		await expect(formatPython('x = (1,\n')).rejects.toThrow(
			'Line 2, column 1: Unexpected EOF while parsing'
		);
	});
});
