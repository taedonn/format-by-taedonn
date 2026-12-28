import { describePosition, FormatError } from './error';
import type { Indent } from './json';

interface Token {
	type: 'open' | 'close' | 'text' | 'other';
	from: number;
	to: number;
	/** What to print. Whitespace inside tags is normalized, everything else is as written. */
	content: string;
}

interface OpenTag extends Token {
	type: 'open';
	name: string;
	/** Whether whitespace in this element can matter, so that it has to stay as written. */
	verbatim: boolean;
	hasChildren: boolean;
	/** Index of the matching closing tag */
	end: number;
}

const nameSource = String.raw`[\p{L}_:][\p{L}\p{M}\p{N}_:.\-\u00B7]*`;
// The alternatives never overlap, so an unclosed declaration fails quickly.
const doctype =
	/<!DOCTYPE(?:[^"'[\]<>]|"[^"]*"|'[^']*'|\[(?:[^"'\]<]|"[^"]*"|'[^']*'|<!--(?:(?!-->)[^])*-->|<(?!!--))*\])*>/y;
const closingTag = new RegExp(String.raw`</(${nameSource})\s*>`, 'uy');
const tagStart = new RegExp(`<(${nameSource})`, 'uy');
const attributeName = new RegExp(String.raw`\s+(${nameSource})`, 'uy');
const equals = /\s*=\s*/y;
const attributeValue = /"[^"<]*"|'[^'<]*'/y;
const tagEnd = /\s*(\/?)>/y;
const invalidReference = new RegExp(`&(?!(?:#\\d+|#x[\\da-fA-F]+|${nameSource});)`, 'u');

/**
 * Splits XML into tokens. Throws a FormatError at the first syntax error.
 *
 * Several root elements are allowed, although a complete document has only one, so that a part of
 * a file can be formatted too.
 */
function parseXml(text: string): (Token | OpenTag)[] {
	const tokens: (Token | OpenTag)[] = [];
	const open: OpenTag[] = [];
	let position = 0;
	let hasElement = false;

	function fail(reason: string, from: number, to = from + 1): never {
		throw new FormatError(
			`${describePosition(text, from)}: ${reason}`,
			from,
			Math.min(to, text.length)
		);
	}

	/** Matches at the current position and moves past the match. */
	function read(pattern: RegExp): RegExpExecArray | null {
		pattern.lastIndex = position;
		const match = pattern.exec(text);
		if (match) position = pattern.lastIndex;
		return match;
	}

	/** Moves past the next occurrence of the end mark. */
	function readUntil(end: string, start: string, what: string) {
		const index = text.indexOf(end, position + start.length);
		if (index === -1) fail(`${what} is not closed`, position, position + start.length);
		position = index + end.length;
	}

	function checkReferences(from: number, to: number) {
		const index = text.slice(from, to).search(invalidReference);
		if (index !== -1) fail('"&" must be written as &amp;', from + index);
	}

	function readTag(from: number) {
		const name = read(tagStart)?.[1];
		if (!name) fail('"<" must be written as &lt; unless it starts a tag', from);
		let content = `<${name}`;
		let verbatim = false;
		const names = new Set<string>();

		for (;;) {
			const end = read(tagEnd);
			if (end) {
				content += `${end[1]}>`;
				if (end[1]) tokens.push({ type: 'other', from, to: position, content });
				else {
					const tag: OpenTag = {
						type: 'open',
						from,
						to: position,
						content,
						name,
						verbatim,
						hasChildren: false,
						end: -1
					};
					tokens.push(tag);
					open.push(tag);
				}
				return;
			}

			const attribute = read(attributeName)?.[1];
			if (!attribute) {
				const next = position + text.slice(position).search(/\S|$/);
				if (next === text.length || text[next] === '<') {
					fail(`Tag <${name}> is not closed`, from, from + name.length + 1);
				}
				fail(`Unexpected "${text[next]}" in tag <${name}>`, next);
			}
			const start = position - attribute.length;
			if (names.has(attribute)) fail(`Duplicate attribute "${attribute}"`, start, position);
			names.add(attribute);
			if (!read(equals)) fail(`Attribute "${attribute}" has no value`, start, position);
			const valueStart = position;
			const value = read(attributeValue)?.[0];
			if (!value) {
				const quote = text[valueStart];
				const quoted = quote === '"' || quote === "'";
				const bracket = quoted ? text.indexOf('<', valueStart) : -1;
				if (bracket !== -1 && text.includes(quote, valueStart + 1)) {
					fail('"<" must be written as &lt; in an attribute value', bracket);
				}
				const problem = quoted ? 'is not closed' : 'must be in quotes';
				fail(`Value of attribute "${attribute}" ${problem}`, valueStart);
			}
			checkReferences(valueStart, position);
			content += ` ${attribute}=${value}`;
			if (attribute === 'xml:space' && value.slice(1, -1) === 'preserve') verbatim = true;
		}
	}

	while (position < text.length) {
		const from = position;
		const parent = open.at(-1);

		if (text[position] !== '<') {
			const next = text.indexOf('<', position);
			position = next === -1 ? text.length : next;
			const content = text.slice(from, position);
			if (content.trim() !== '') {
				if (!parent) {
					const start = from + content.search(/\S/);
					fail('Text outside of an element', start, from + content.trimEnd().length);
				}
				checkReferences(from, position);
				parent.verbatim = true;
			}
			tokens.push({ type: 'text', from, to: position, content });
			continue;
		}

		if (text.startsWith('</', position)) {
			const name = read(closingTag)?.[1];
			if (!name) fail('Invalid closing tag', from, from + 2);
			if (!parent) fail(`</${name}> has no opening tag`, from, position);
			if (parent.name !== name) {
				fail(`Expected </${parent.name}> but found </${name}>`, from, position);
			}
			open.pop();
			// Whitespace on its own can be the value of the element.
			if (!parent.hasChildren) parent.verbatim = true;
			parent.end = tokens.length;
			tokens.push({ type: 'close', from, to: position, content: `</${name}>` });
			continue;
		}

		if (parent) parent.hasChildren = true;
		if (text.startsWith('<!--', position)) {
			readUntil('-->', '<!--', 'Comment');
		} else if (text.startsWith('<![CDATA[', position)) {
			if (!parent) fail('CDATA outside of an element', from, from + 9);
			readUntil(']]>', '<![CDATA[', 'CDATA section');
			parent.verbatim = true;
		} else if (text.startsWith('<?', position)) {
			if (/^<\?xml\s/.test(text.slice(from, from + 6)) && tokens.some((t) => t.type !== 'text')) {
				fail('The XML declaration must come first', from, from + 5);
			}
			readUntil('?>', '<?', 'Processing instruction');
		} else if (text.startsWith('<!', position)) {
			if (!read(doctype)) fail('Invalid or unclosed declaration', from, from + 2);
		} else {
			readTag(from);
			hasElement = true;
			continue;
		}
		tokens.push({ type: 'other', from, to: position, content: text.slice(from, position) });
	}

	const unclosed = open.at(-1);
	if (unclosed) {
		fail(`<${unclosed.name}> has no closing tag`, unclosed.from, unclosed.to);
	}
	if (!hasElement) fail('No element found', text.trimEnd().length);
	return tokens;
}

/** Finds the first syntax error, or returns undefined for valid XML. */
export function findXmlError(text: string): FormatError | undefined {
	try {
		parseXml(text);
		return undefined;
	} catch (error) {
		if (error instanceof FormatError) return error;
		throw error;
	}
}

/** Prints each tag on its own line, or everything on one line when there is no indent. */
function printXml(text: string, indent?: string): string {
	const tokens = parseXml(text);
	const lines: string[] = [];
	let depth = 0;
	const add = (content: string) => lines.push((indent ?? '').repeat(depth) + content);

	for (let i = 0; i < tokens.length; i++) {
		const token = tokens[i];
		if (token.type === 'text') continue; // Whitespace. Other text is inside a verbatim element.
		if (token.type === 'close') depth--;

		if ('verbatim' in token && token.verbatim) {
			const end = tokens[token.end];
			add(token.content + text.slice(token.to, end.from) + end.content);
			i = token.end;
		} else {
			add(token.content);
			if (token.type === 'open') depth++;
		}
	}
	return lines.join(indent === undefined ? '' : '\n');
}

/**
 * Formats XML. Throws a FormatError if the input is invalid.
 *
 * Only whitespace between tags and between attributes changes. An element that contains text stays
 * exactly as written, because whitespace can be part of its value.
 */
export function formatXml(text: string, indent: Indent = '2'): string {
	return printXml(text, indent === 'tab' ? '\t' : ' '.repeat(Number(indent)));
}

/** Removes whitespace between tags. Throws a FormatError if the input is invalid. */
export function minifyXml(text: string): string {
	return printXml(text);
}
