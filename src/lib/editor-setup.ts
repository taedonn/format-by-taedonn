import {
	autocompletion,
	closeBrackets,
	closeBracketsKeymap,
	completionKeymap
} from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import {
	bracketMatching,
	foldGutter,
	foldKeymap,
	HighlightStyle,
	indentOnInput,
	syntaxHighlighting
} from '@codemirror/language';
import { lintKeymap } from '@codemirror/lint';
import { highlightSelectionMatches, searchKeymap } from '@codemirror/search';
import { EditorState, type Extension } from '@codemirror/state';
import {
	crosshairCursor,
	drawSelection,
	dropCursor,
	EditorView,
	highlightActiveLine,
	highlightActiveLineGutter,
	highlightSpecialChars,
	keymap,
	lineNumbers,
	rectangularSelection
} from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { bracketPairColors, indentGuides } from './editor-decorations';
import { editorSearch } from './editor-search';

// Colors follow VS Code's Light Modern and Dark Modern themes. light-dark() picks the right one
// from the page's color-scheme.
const vscodeHighlight = HighlightStyle.define([
	{
		tag: [tags.keyword, tags.typeName, tags.bool, tags.null],
		color: 'light-dark(#0000ff, #569cd6)'
	},
	{ tag: tags.propertyName, color: 'light-dark(#0451a5, #9cdcfe)' },
	{ tag: [tags.string, tags.special(tags.string)], color: 'light-dark(#a31515, #ce9178)' },
	{ tag: tags.tagName, color: 'light-dark(#800000, #569cd6)' },
	{ tag: tags.attributeName, color: 'light-dark(#e50000, #9cdcfe)' },
	{ tag: tags.attributeValue, color: 'light-dark(#0000ff, #ce9178)' },
	{ tag: [tags.angleBracket, tags.processingInstruction], color: 'light-dark(#800000, #808080)' },
	{ tag: tags.number, color: 'light-dark(#098658, #b5cea8)' },
	{ tag: tags.comment, color: 'light-dark(#008000, #6a9955)' },
	{ tag: tags.standard(tags.name), color: 'light-dark(#795e26, #dcdcaa)' },
	{
		tag: [tags.function(tags.variableName), tags.function(tags.propertyName)],
		color: 'light-dark(#795e26, #dcdcaa)'
	},
	{ tag: tags.className, color: 'light-dark(#267f99, #4ec9b0)' },
	{ tag: tags.special(tags.name), color: 'light-dark(#001080, #9cdcfe)' }
]);

const vscodeTheme = EditorView.theme({
	'&': {
		height: '100%',
		backgroundColor: 'light-dark(#ffffff, #1f1f1f)',
		color: 'light-dark(#3b3b3b, #cccccc)',
		fontSize: '14px'
	},
	'&.cm-focused': { outline: 'none' },
	'.cm-scroller': {
		fontFamily: "Consolas, Menlo, Monaco, 'Courier New', monospace",
		lineHeight: '19px',
		letterSpacing: 'normal'
	},
	'.cm-content': {
		caretColor: 'light-dark(#000000, #aeafad)',
		// Room above the first line for the search panel. Set in FormatterTool.svelte.
		paddingTop: 'calc(4px + var(--search-space, 0px))'
	},
	// Leaves room for the copy button in the top right corner.
	'.cm-line': { paddingRight: '64px' },
	'.cm-cursor, .cm-dropCursor': {
		borderLeft: '2px solid light-dark(#000000, #aeafad)'
	},
	'.cm-gutters': {
		border: 'none',
		backgroundColor: 'light-dark(#ffffff, #1f1f1f)',
		color: '#6e7681'
	},
	'.cm-lineNumbers .cm-gutterElement': { minWidth: '32px', padding: '0 4px 0 8px' },
	'.cm-activeLineGutter': {
		backgroundColor: 'transparent',
		color: 'light-dark(#171184, #cccccc)'
	},
	// An outline instead of a fill, so the selection underneath stays visible.
	'.cm-activeLine': {
		backgroundColor: 'transparent',
		boxShadow: 'inset 0 1px light-dark(#eeeeee, #303030), inset 0 -1px light-dark(#eeeeee, #303030)'
	},
	'&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground':
		{ backgroundColor: 'light-dark(#add6ff, #264f78)' },
	'.cm-selectionMatch': { backgroundColor: 'light-dark(#add6ff80, #add6ff26)' },
	'.cm-searchMatch': { backgroundColor: '#ea5c0055' },
	'.cm-searchMatch-selected': { backgroundColor: 'light-dark(#a8ac94, #9e6a03)' },
	// The search panel belongs to the page, so it uses the colors from app.css.
	'.cm-panels': { backgroundColor: 'var(--bg)', color: 'var(--text)' },
	// Floats over the code in the top right corner.
	'.cm-panels-top': {
		position: 'absolute',
		top: '0.5rem',
		left: 'auto',
		right: 'clamp(0.5rem, 100% - 33rem, 1.25rem)',
		width: 'min(32rem, 100% - 1rem)',
		border: '1px solid var(--border)',
		borderRadius: '8px',
		boxShadow: '0 8px 24px light-dark(#1f232826, #00000080)'
	},
	'&.cm-focused .cm-matchingBracket': {
		backgroundColor: '#0064001a',
		outline: '1px solid light-dark(#b9b9b9, #888888)'
	},
	'.cm-bracket-0': { color: 'light-dark(#0431fa, #ffd700)' },
	'.cm-bracket-1': { color: 'light-dark(#319331, #da70d6)' },
	'.cm-bracket-2': { color: 'light-dark(#7b3814, #179fff)' },
	'.cm-indent-guides': {
		backgroundImage:
			'repeating-linear-gradient(to right, light-dark(#d3d3d3, #404040) 0 1px, transparent 1px var(--indent-unit))',
		backgroundOrigin: 'content-box',
		backgroundRepeat: 'no-repeat',
		backgroundSize: 'var(--indent) 100%'
	},
	'.cm-foldGutter .cm-gutterElement': { padding: '0 4px 0 0' },
	'.cm-foldMarker': {
		display: 'grid',
		placeItems: 'center',
		width: '18px',
		height: '19px',
		color: 'light-dark(#3b3b3b, #c5c5c5)',
		cursor: 'pointer'
	},
	'.cm-foldPlaceholder': {
		margin: '0 4px',
		padding: '0 4px',
		border: 'none',
		borderRadius: '3px',
		backgroundColor: 'light-dark(#e5e5e5, #3a3a3a)',
		color: 'light-dark(#616161, #cccccc)'
	}
});

function foldMarker(open: boolean): HTMLElement {
	const marker = document.createElement('span');
	marker.className = 'cm-foldMarker';
	marker.title = open ? 'Fold' : 'Unfold';
	marker.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${open ? 'm6 9 6 6 6-6' : 'm9 6 6 6-6 6'}"/></svg>`;
	return marker;
}

export const editorSetup: Extension = [
	lineNumbers(),
	highlightActiveLineGutter(),
	highlightSpecialChars(),
	history(),
	foldGutter({ markerDOM: foldMarker }),
	drawSelection(),
	dropCursor(),
	EditorState.allowMultipleSelections.of(true),
	indentOnInput(),
	syntaxHighlighting(vscodeHighlight),
	bracketMatching(),
	bracketPairColors,
	indentGuides,
	closeBrackets(),
	autocompletion(),
	rectangularSelection(),
	crosshairCursor(),
	highlightActiveLine(),
	highlightSelectionMatches(),
	editorSearch,
	keymap.of([
		...closeBracketsKeymap,
		...defaultKeymap,
		...searchKeymap,
		...historyKeymap,
		...foldKeymap,
		...completionKeymap,
		...lintKeymap
	]),
	vscodeTheme
];
