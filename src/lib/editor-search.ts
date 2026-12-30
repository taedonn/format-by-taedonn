import { openSearchPanel, search } from '@codemirror/search';
import type { Extension } from '@codemirror/state';
import { type EditorView, keymap, type Panel } from '@codemirror/view';
import { mount, unmount } from 'svelte';
import SearchPanel from './components/SearchPanel.svelte';
import { showReplace } from './search';

function createPanel(view: EditorView): Panel {
	const dom = document.createElement('div');
	const panel = mount(SearchPanel, { target: dom, props: { view } }) as Required<
		Pick<Panel, 'update'>
	>;
	return {
		dom,
		top: true,
		mount() {
			const input = dom.querySelector<HTMLInputElement>('[main-field]');
			input?.focus();
			input?.select();
		},
		update: panel.update,
		destroy: () => void unmount(panel)
	};
}

function openReplace(view: EditorView): boolean {
	openSearchPanel(view);
	view.dispatch({ effects: showReplace.of(null) });
	return true;
}

/** Find and replace at the top of the editor. The other shortcuts come from searchKeymap. */
export const editorSearch: Extension = [
	// Literal, because backslashes are common in the text and should be found as typed.
	search({ top: true, literal: true, createPanel }),
	keymap.of([{ key: 'Ctrl-h', mac: 'Cmd-Alt-f', run: openReplace, scope: 'editor search-panel' }])
];
