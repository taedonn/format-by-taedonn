import { SearchQuery } from '@codemirror/search';
import { EditorState } from '@codemirror/state';
import { describe, expect, it } from 'vitest';
import { findMatches, findMatchFrom } from './search';

const state = EditorState.create({ doc: 'name Name\nrename' });

describe('findMatches', () => {
	it.each([
		['ignores case by default', { search: 'name' }, 3],
		['matches case', { search: 'name', caseSensitive: true }, 2],
		['matches whole words', { search: 'name', wholeWord: true }, 2],
		['supports regular expressions', { search: '^\\w', regexp: true }, 2],
		['handles an invalid regular expression', { search: '(', regexp: true }, 0],
		['handles an empty query', { search: '' }, 0]
	])('%s', (_, config, count) => {
		expect(findMatches(state, new SearchQuery(config))).toHaveLength(count);
	});

	it('stops one past the limit', () => {
		expect(findMatches(state, new SearchQuery({ search: 'name' }), 1)).toHaveLength(2);
	});
});

describe('findMatchFrom', () => {
	const query = new SearchQuery({ search: 'name' });

	it('includes a match at the position', () => {
		expect(findMatchFrom(state, query, 5)).toEqual({ from: 5, to: 9 });
	});

	it('continues from the top', () => {
		expect(findMatchFrom(state, query, 13)).toEqual({ from: 0, to: 4 });
	});

	it('returns nothing without a match', () => {
		expect(findMatchFrom(state, new SearchQuery({ search: 'x' }), 0)).toBeUndefined();
	});
});
