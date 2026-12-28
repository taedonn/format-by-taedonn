/** A syntax error and where it is in the input. */
export class FormatError extends Error {
	override name = 'FormatError';
	readonly from: number;
	readonly to: number;

	constructor(message: string, from: number, to: number, options?: ErrorOptions) {
		super(message, options);
		this.from = from;
		this.to = to;
	}
}

/** Describes a position in the text. Lines and columns start at 1. */
export function describePosition(text: string, position: number): string {
	const before = text.slice(0, position).split('\n');
	return `Line ${before.length}, column ${(before.at(-1) ?? '').length + 1}`;
}
