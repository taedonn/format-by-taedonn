import { browser } from '$app/env';
import type { Indent } from './formatters/json';
import type { ToolType } from './tools';

const oneYear = 60 * 60 * 24 * 365;

/** Saves a cookie, or deletes it when there is no value, which brings back the default. */
function saveCookie(name: string, value: string | undefined) {
	document.cookie = `${name}=${value ?? ''}; path=/; max-age=${value ? oneYear : 0}; samesite=lax`;
}

function readCookie(name: string): string | undefined {
	return browser ? new RegExp(`(?:^|; )${name}=(\\w+)`).exec(document.cookie)?.[1] : undefined;
}

/**
 * A setting with a fixed list of values, kept in a cookie. Unknown saved values are ignored.
 * Prefix the name with the tool, such as `sql-db`, so that each tool keeps its own options.
 */
export function choice<T extends string>(name: string, values: readonly T[], fallback: T) {
	const saved = readCookie(name);
	let current = $state<T>(values.find((value) => value === saved) ?? fallback);

	return {
		get value() {
			return current;
		},
		set value(next: T) {
			current = next;
			saveCookie(name, next === fallback ? undefined : next);
		}
	};
}

export function indentChoice(tool: ToolType) {
	return choice<Indent>(`${tool}-indent`, ['2', '4', 'tab'], '2');
}

/**
 * An on/off setting kept as a data attribute on <html>, for CSS, and in a cookie. The inline script
 * in app.html restores the attribute from the cookie before the first paint.
 */
function preference(name: 'theme' | 'width', value: string) {
	let on = $state(browser && document.documentElement.dataset[name] === value);

	return {
		get on() {
			return on;
		},
		toggle() {
			on = !on;
			if (on) document.documentElement.dataset[name] = value;
			else delete document.documentElement.dataset[name];
			saveCookie(name, on ? value : undefined);
		}
	};
}

export const darkMode = preference('theme', 'dark');
export const fullWidth = preference('width', 'full');

let height = $state(
	browser ? Number(document.documentElement.dataset.height) || undefined : undefined
);

/** Editor height in pixels, or undefined to fill the available space. Applied by FormatterTool. */
export const editorHeight = {
	get value() {
		return height;
	},
	set value(next: number | undefined) {
		height = next;
		const { dataset, style } = document.documentElement;
		if (next) {
			dataset.height = String(next);
			style.setProperty('--editor-height', `${next}px`);
		} else {
			delete dataset.height;
			style.removeProperty('--editor-height');
		}
		saveCookie('height', next?.toString());
	}
};
