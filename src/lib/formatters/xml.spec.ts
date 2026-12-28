import { describe, expect, it } from 'vitest';
import { FormatError } from './error';
import { findXmlError, formatXml, minifyXml } from './xml';

describe('formatXml', () => {
	it('indents nested elements', () => {
		const input = '<?xml version="1.0"?><a><b x="1"/><c><d>text</d></c><!-- note --></a>';
		const expected = (indent: string) =>
			[
				'<?xml version="1.0"?>',
				'<a>',
				`${indent}<b x="1"/>`,
				`${indent}<c>`,
				`${indent}${indent}<d>text</d>`,
				`${indent}</c>`,
				`${indent}<!-- note -->`,
				'</a>'
			].join('\n');
		expect(formatXml(input)).toBe(expected('  '));
		expect(formatXml(input, '4')).toBe(expected('    '));
		expect(formatXml(input, 'tab')).toBe(expected('\t'));
	});

	it('gives the same result when run again', () => {
		const once = formatXml('<a>\n\n<b\n  x = "1"\n  y=\'2\' ><c/></b >   <d> </d></a>\n');
		expect(once).toBe('<a>\n  <b x="1" y=\'2\'>\n    <c/>\n  </b>\n  <d> </d>\n</a>');
		expect(formatXml(once)).toBe(once);
	});

	it.each([
		['text next to elements', '<p>Hello <b>big</b> <i>world</i>\n  !</p>'],
		['whitespace around text', '<a>\n  text\n</a>'],
		['whitespace as a value', '<a>   </a>'],
		['an empty element', '<a></a>'],
		['CDATA', '<a><![CDATA[ <b> && ]]></a>'],
		['xml:space', '<a xml:space="preserve"> <b/> </a>'],
		['references', '<a b="&quot;&#10;">&lt;&#x20;&custom;</a>'],
		['non-Latin names', '<사용자 이름="값">글</사용자>'],
		['> in an attribute', '<a b="1 > 0"/>']
	])('keeps %s as written', (_, input) => {
		expect(formatXml(input)).toBe(input);
		expect(minifyXml(input)).toBe(input);
	});

	it('keeps a DOCTYPE with declarations as written', () => {
		const declaration = '<!DOCTYPE a [\n  <!-- it\'s ]> -->\n  <!ENTITY b "]>">\n]>';
		expect(formatXml(`${declaration}<a>&b;</a>`)).toBe(`${declaration}\n<a>&b;</a>`);
	});

	it('formats a fragment with several root elements', () => {
		expect(formatXml('<a/><b><c/></b>')).toBe('<a/>\n<b>\n  <c/>\n</b>');
	});

	it('handles deeply nested elements', () => {
		const input = '<a>'.repeat(20_000) + '</a>'.repeat(20_000);
		expect(minifyXml(input)).toBe(input);
	});

	it('fails quickly on a long unclosed DOCTYPE', () => {
		expect(findXmlError('<!DOCTYPE a [' + '<!-- x --> "a"'.repeat(1000))?.from).toBe(0);
	});

	it('rejects invalid XML', () => {
		expect(() => formatXml('<a>')).toThrow(FormatError);
		expect(() => minifyXml('<a>')).toThrow(FormatError);
	});
});

describe('minifyXml', () => {
	it('removes whitespace between tags only', () => {
		expect(minifyXml('<a>\n  <b  x="1" />\n  <c> d </c>\n</a>\n')).toBe(
			'<a><b x="1"/><c> d </c></a>'
		);
	});
});

describe('findXmlError', () => {
	it('accepts valid XML', () => {
		expect(findXmlError('\uFEFF<?xml version="1.0"?>\n<?xml-stylesheet href="a"?>\n<a/>')).toBe(
			undefined
		);
	});

	it.each([
		['<a>\n  <b>\n</a>', 'Line 3, column 1: Expected </b> but found </a>'],
		['<a>\n  <b></b>', 'Line 1, column 1: <a> has no closing tag'],
		['<a/>\n</b>', 'Line 2, column 1: </b> has no opening tag'],
		['<a>\n  <b c="1"\n</a>', 'Line 2, column 3: Tag <b> is not closed'],
		['<a b=1/>', 'Line 1, column 6: Value of attribute "b" must be in quotes'],
		['<a b="1/>', 'Line 1, column 6: Value of attribute "b" is not closed'],
		['<a b="<"/>', 'Line 1, column 7: "<" must be written as &lt; in an attribute value'],
		['<a b/>', 'Line 1, column 4: Attribute "b" has no value'],
		['<a b="1" b="2"/>', 'Line 1, column 10: Duplicate attribute "b"'],
		['<a b="1"c="2"/>', 'Line 1, column 9: Unexpected "c" in tag <a>'],
		['<a>x & y</a>', 'Line 1, column 6: "&" must be written as &amp;'],
		['<a>1 < 2</a>', 'Line 1, column 6: "<" must be written as &lt; unless it starts a tag'],
		['<a/>\ntext', 'Line 2, column 1: Text outside of an element'],
		['<a><!-- b</a>', 'Line 1, column 4: Comment is not closed'],
		['<a><![CDATA[ b</a>', 'Line 1, column 4: CDATA section is not closed'],
		['<!DOCTYPE a [<a/>', 'Line 1, column 1: Invalid or unclosed declaration'],
		['<a/><?xml version="1.0"?>', 'Line 1, column 5: The XML declaration must come first'],
		['<!-- only -->', 'Line 1, column 14: No element found'],
		['', 'Line 1, column 1: No element found']
	])('describes the error in %j', (input, message) => {
		expect(findXmlError(input)?.message).toBe(message);
	});
});
