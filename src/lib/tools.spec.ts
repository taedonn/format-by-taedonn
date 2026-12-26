import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { siteUrl } from './site';
import { tools } from './tools';

it('lists every tool in the sitemap', () => {
	const sitemap = readFileSync('static/sitemap.xml', 'utf8');
	const urls = Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), (match) => match[1]);
	expect(urls).toEqual(tools.map(({ path }) => siteUrl + path));
});
