import { createScanner, format, parse, printParseErrorCode, type ParseError } from 'jsonc-parser';
import { FormatError } from './error';

export type Indent = '2' | '4' | 'tab';

export interface JsonError {
	/** Includes the line and column, both starting at 1. */
	message: string;
	from: number;
	to: number;
}

/**
 * Finds the first syntax error, or returns undefined for valid JSON.
 *
 * JSON.parse decides whether the text is valid, but not every browser message says where the error
 * is, so jsonc-parser locates it.
 */
export function findJsonError(text: string): JsonError | undefined {
	try {
		JSON.parse(text);
		return undefined;
	} catch (error) {
		const errors: ParseError[] = [];
		parse(text, errors, { disallowComments: true });
		const first = errors.at(0);
		if (!first) {
			return { message: error instanceof Error ? error.message : String(error), from: 0, to: 0 };
		}

		const from = Math.min(first.offset, text.length);
		const before = text.slice(0, from).split('\n');
		const column = (before.at(-1) ?? '').length + 1;
		// "CommaExpected" -> "Comma expected"
		const reason = printParseErrorCode(first.error).replace(
			/(?<=.)[A-Z]/g,
			(letter) => ` ${letter.toLowerCase()}`
		);
		return {
			message: `Line ${before.length}, column ${column}: ${reason}`,
			from,
			to: Math.min(from + first.length, text.length)
		};
	}
}

/**
 * Formats JSON. Throws a FormatError if the input is invalid.
 *
 * Unlike JSON.stringify, this only changes whitespace, so large integers, duplicate keys
 * and escape sequences stay exactly as written.
 */
export function formatJson(text: string, indent: Indent = '2'): string {
	// Minify first so that existing line breaks and indentation do not affect the result.
	text = minifyJson(text);

	const edits = format(text, undefined, {
		insertSpaces: indent !== 'tab',
		tabSize: indent === 'tab' ? 1 : Number(indent),
		eol: '\n'
	}).sort((a, b) => a.offset - b.offset);

	// jsonc-parser's applyEdits copies the whole string for every edit, which is slow for large files.
	const parts: string[] = [];
	let position = 0;
	for (const edit of edits) {
		parts.push(text.slice(position, edit.offset), edit.content);
		position = edit.offset + edit.length;
	}
	parts.push(text.slice(position));
	return parts.join('');
}

/** Removes all whitespace between tokens. Throws a FormatError if the input is invalid. */
export function minifyJson(text: string): string {
	const error = findJsonError(text);
	if (error) throw new FormatError(error.message, error.from, error.to);

	const scanner = createScanner(text, true);
	const parts: string[] = [];
	while (scanner.getPosition() < text.length) {
		scanner.scan();
		const start = scanner.getTokenOffset();
		parts.push(text.slice(start, start + scanner.getTokenLength()));
	}
	return parts.join('');
}
