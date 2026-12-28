import init, { format } from '@wasm-fmt/ruff_fmt/web';
import wasmUrl from '@wasm-fmt/ruff_fmt/wasm?url';
import { describePosition, FormatError } from './error';
import type { Indent } from './json';

/** Downloads the formatter, about 1 MB. Later calls reuse it, or try again if it failed. */
export async function loadPythonFormatter(): Promise<void> {
	try {
		await init(wasmUrl);
	} catch (error) {
		throw new Error('Could not load the Python formatter. Check your connection and try again.', {
			cause: error
		});
	}
}

/** Adds the line and column to a Ruff error, which only has a range of UTF-8 bytes. */
function describeError(error: unknown, text: string): Error {
	const message = error instanceof Error ? error.message : String(error);
	const match = /^([^]+) at byte range (\d+)\.\.(\d+)$/.exec(message);
	if (!match) return new Error(message.split('\n')[0], { cause: error });

	const bytes = new TextEncoder().encode(text);
	const toIndex = (offset: string) =>
		new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes.subarray(0, Number(offset))).length;
	const from = toIndex(match[2]);
	const reason = match[1][0].toUpperCase() + match[1].slice(1);
	return new FormatError(`${describePosition(text, from)}: ${reason}`, from, toIndex(match[3]), {
		cause: error
	});
}

/** Formats Python with Ruff. Throws a FormatError if the input is invalid. */
export async function formatPython(text: string, indent: Indent = '4'): Promise<string> {
	await loadPythonFormatter();
	try {
		return format(text, 'main.py', {
			indent_style: indent === 'tab' ? 'tab' : 'space',
			indent_width: indent === 'tab' ? 4 : Number(indent)
		});
	} catch (error) {
		throw describeError(error, text);
	}
}
