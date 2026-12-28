import * as yamlPlugin from 'prettier/plugins/yaml';
import { format } from 'prettier/standalone';
import { isScalar, parseAllDocuments, visit, type Document } from 'yaml';
import { describePosition, FormatError } from './error';
import type { Indent } from './json';

/**
 * Replaces the characters of {{ templates }}, as used by Helm, Ansible and others, because YAML
 * would read the braces as nested mappings and Prettier would add spaces between them. Quotes stay,
 * since they matter if the template is inside a quoted string. The length does not change, so error
 * positions stay correct.
 */
function hideTemplates(text: string): string {
	if (/[\uE000-\uE07F]/.test(text)) return text; // Could not be told apart when restoring.
	return text.replace(/\{\{[^\n]*?\}\}/g, (template) =>
		template.replace(/[ -~]/g, (character) =>
			/["'\\]/.test(character) ? character : String.fromCharCode(0xe000 + character.charCodeAt(0))
		)
	);
}

function restoreTemplates(text: string, original: string): string {
	if (/[\uE000-\uE07F]/.test(original)) return text;
	return text.replace(/[\uE000-\uE07F]/g, (character) =>
		String.fromCharCode(character.charCodeAt(0) - 0xe000)
	);
}

interface Problem {
	message: string;
	from: number;
	to: number;
}

/**
 * Finds the first repeated key. The check in the yaml package compares every key with every other
 * one, which takes seconds for a map with thousands of keys.
 */
function findDuplicateKey(document: Document.Parsed): Problem | undefined {
	let duplicate: Problem | undefined;
	visit(document, {
		Map(_, map) {
			const keys = new Set<string>();
			for (const { key } of map.items) {
				// Repeating the merge key << is common and most parsers allow it.
				if (!isScalar(key) || key.value === '<<') continue;
				const id = `${typeof key.value} ${String(key.value)}`;
				if (keys.has(id) && key.range && (!duplicate || key.range[0] < duplicate.from)) {
					duplicate = {
						message: 'Map keys must be unique',
						from: key.range[0],
						to: key.range[1]
					};
				}
				keys.add(id);
			}
		}
	});
	return duplicate;
}

/** Finds the first error in any of the documents, or returns undefined for valid YAML. */
export function findYamlError(text: string): FormatError | undefined {
	const documents = parseAllDocuments(hideTemplates(text), {
		prettyErrors: false,
		// Otherwise two different large numbers could count as the same key.
		intAsBigInt: true,
		uniqueKeys: false
	});
	if (!Array.isArray(documents)) return undefined; // No documents

	for (const document of documents) {
		const error = document.errors.at(0);
		const problem = error
			? { message: error.message, from: error.pos[0], to: error.pos[1] }
			: findDuplicateKey(document);
		if (!problem) continue;
		const from = Math.min(problem.from, text.length);
		const to = Math.min(problem.to, text.length);
		return new FormatError(`${describePosition(text, from)}: ${problem.message}`, from, to);
	}
	return undefined;
}

/**
 * Formats YAML. Throws a FormatError if the input is invalid. Comments and values stay as written,
 * except that quotes become double quotes where possible. YAML does not allow tabs.
 */
export async function formatYaml(text: string, indent: Indent = '2'): Promise<string> {
	const error = findYamlError(text);
	if (error) throw error;

	const formatted = await format(hideTemplates(text), {
		parser: 'yaml',
		plugins: [yamlPlugin],
		tabWidth: indent === '4' ? 4 : 2
	});
	return restoreTemplates(formatted, text);
}
