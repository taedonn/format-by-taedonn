import { browser } from '$app/env';
import { parseToolType } from '#lib/tools.js';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ url }) => {
	// The query string is unavailable during prerendering, so render the default tool.
	const type = parseToolType(browser ? url.searchParams.get('type') : null);
	// The SQL parser is large, so only load it when needed. Links preload it on hover.
	const SqlTool =
		type === 'sql' ? (await import('#lib/components/SqlTool.svelte')).default : undefined;
	return { type, SqlTool };
};
