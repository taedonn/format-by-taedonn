import type { SearchQuery } from '@codemirror/search';
import { type EditorState, StateEffect } from '@codemirror/state';

/** Expands the replace row of an open search panel. */
export const showReplace = StateEffect.define<null>();

export interface Match {
	from: number;
	to: number;
}

/** Counting stops here, so that a short query in a large file stays fast. */
export const matchLimit = 9999;

/** Lists the matches in the document, up to one more than the limit. */
export function findMatches(state: EditorState, query: SearchQuery, limit = matchLimit): Match[] {
	const matches: Match[] = [];
	if (!query.valid) return matches;
	const cursor = query.getCursor(state);
	for (let next = cursor.next(); !next.done && matches.length <= limit; next = cursor.next()) {
		matches.push({ from: next.value.from, to: next.value.to });
	}
	return matches;
}

/** Finds the first match at or after a position, continuing from the top of the document. */
export function findMatchFrom(
	state: EditorState,
	query: SearchQuery,
	position: number
): Match | undefined {
	if (!query.valid) return undefined;
	for (const start of [position, 0]) {
		const next = query.getCursor(state, start).next();
		if (!next.done) return { from: next.value.from, to: next.value.to };
	}
	return undefined;
}
