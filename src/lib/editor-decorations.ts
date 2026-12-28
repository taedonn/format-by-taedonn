import { syntaxTree } from '@codemirror/language';
import { countColumn, type Range, type Text } from '@codemirror/state';
import {
	Decoration,
	type DecorationSet,
	EditorView,
	ViewPlugin,
	type ViewUpdate
} from '@codemirror/view';

/** Syntax nodes that wrap a pair of brackets. */
const bracketPairs = new Set([
	// JSON and SQL
	...['Object', 'Array', 'Parens', 'Brackets', 'Braces'],
	// YAML
	...['FlowSequence', 'FlowMapping'],
	// Python
	...['ArgList', 'ParamList', 'ParenthesizedExpression', 'TupleExpression', 'ArrayExpression'],
	...['DictionaryExpression', 'SetExpression', 'ComprehensionExpression', 'FormatReplacement'],
	...['ArrayComprehensionExpression', 'DictionaryComprehensionExpression'],
	...['SetComprehensionExpression']
]);
const bracket = /^[()[\]{}]$/;
const bracketColors = [0, 1, 2].map((level) => Decoration.mark({ class: `cm-bracket-${level}` }));

/** Colors each visible bracket by how deeply its pair is nested. */
function colorBrackets(view: EditorView): DecorationSet {
	const marks: Range<Decoration>[] = [];
	for (const { from, to } of view.visibleRanges) {
		let depth = 0;
		syntaxTree(view.state).iterate({
			from,
			to,
			// Pairs that start above the visible range are entered too, so the depth is always right.
			enter: (node) => {
				if (bracketPairs.has(node.name)) depth++;
				else if (depth > 0 && bracket.test(node.name)) {
					marks.push(bracketColors[(depth - 1) % 3].range(node.from, node.to));
				}
			},
			leave: (node) => {
				if (bracketPairs.has(node.name)) depth--;
			}
		});
	}
	return Decoration.set(marks, true);
}

function indentColumns(line: string, tabSize: number): number {
	const end = line.search(/\S/);
	return end <= 0 ? 0 : countColumn(line, tabSize, end);
}

/** Guesses the width of one indent level: the smallest indent in the first lines. */
export function detectIndentUnit(doc: Text, tabSize: number): number {
	let unit = Infinity;
	for (let n = 1; n <= Math.min(doc.lines, 200); n++) {
		const columns = indentColumns(doc.line(n).text, tabSize);
		if (columns >= 2) unit = Math.min(unit, columns);
	}
	return unit === Infinity ? tabSize : unit;
}

function drawIndentGuides(view: EditorView): DecorationSet {
	const { doc, tabSize } = view.state;
	const unit = detectIndentUnit(doc, tabSize);
	const guides: Range<Decoration>[] = [];
	let last = -1;
	for (const { from, to } of view.visibleRanges) {
		for (let pos = from; pos <= to;) {
			const line = doc.lineAt(pos);
			const columns = indentColumns(line.text, tabSize);
			if (columns > 0 && line.from > last) {
				const style = `--indent: ${columns}ch; --indent-unit: ${unit}ch`;
				guides.push(
					Decoration.line({ class: 'cm-indent-guides', attributes: { style } }).range(line.from)
				);
				last = line.from;
			}
			pos = line.to + 1;
		}
	}
	return Decoration.set(guides);
}

function decorationPlugin(build: (view: EditorView) => DecorationSet) {
	return ViewPlugin.fromClass(
		class {
			decorations: DecorationSet;

			constructor(view: EditorView) {
				this.decorations = build(view);
			}

			update(update: ViewUpdate) {
				if (
					update.docChanged ||
					update.viewportChanged ||
					syntaxTree(update.startState) !== syntaxTree(update.state)
				) {
					this.decorations = build(update.view);
				}
			}
		},
		{ decorations: (plugin) => plugin.decorations }
	);
}

export const bracketPairColors = decorationPlugin(colorBrackets);
export const indentGuides = decorationPlugin(drawIndentGuides);
