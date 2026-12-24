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
