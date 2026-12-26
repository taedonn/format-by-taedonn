import { icons } from './icons';

/** Each path is a page in src/routes. List it in static/sitemap.xml too. */
export const tools = [
	{ type: 'json', path: '/', label: 'JSON', icon: icons.json },
	{ type: 'sql', path: '/sql', label: 'SQL', icon: icons.sql }
] as const;

export type ToolType = (typeof tools)[number]['type'];
