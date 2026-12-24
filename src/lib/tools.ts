import { icons } from './icons';

export const tools = [
	{ type: 'json', label: 'JSON', icon: icons.json },
	{ type: 'sql', label: 'SQL', icon: icons.sql }
] as const;

export type ToolType = (typeof tools)[number]['type'];

/** Shown at `/`, without a query string. */
export const defaultTool: ToolType = 'json';

/** Maps the `type` query parameter to a tool. Missing or unknown values use the default tool. */
export function parseToolType(value: string | null): ToolType {
	return tools.find(({ type }) => type === value)?.type ?? defaultTool;
}
