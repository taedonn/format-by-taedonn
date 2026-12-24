import { expect, it } from 'vitest';
import { parseToolType } from './tools';

it.each([
	['json', 'json'],
	['sql', 'sql'],
	['xml', 'json'],
	[null, 'json']
])('maps type=%s to the %s tool', (value, expected) => {
	expect(parseToolType(value)).toBe(expected);
});
