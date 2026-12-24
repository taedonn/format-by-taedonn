<script lang="ts">
	interface Props {
		/** Height in pixels, or undefined to fill the available space */
		height: number | undefined;
		/** The element being resized */
		target: HTMLElement | undefined;
		min?: number;
	}

	let { height = $bindable(), target, min = 160 }: Props = $props();

	let start: { y: number; height: number } | undefined;

	function resize(next: number) {
		height = Math.max(min, Math.round(next));
	}

	function onpointerdown(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (event.button !== 0 || !target) return;
		event.currentTarget.setPointerCapture(event.pointerId);
		// pageY, unlike clientY, stays correct if the page scrolls during the drag.
		start = { y: event.pageY, height: target.offsetHeight };
	}

	function onpointermove(event: PointerEvent) {
		if (start) resize(start.height + event.pageY - start.y);
	}

	function onkeydown(event: KeyboardEvent) {
		const step = { ArrowUp: -24, ArrowDown: 24 }[event.key];
		if (!step || !target) return;
		event.preventDefault();
		resize(target.offsetHeight + step);
	}
</script>

<button
	type="button"
	aria-label="Resize editor"
	title="Drag to resize, double-click to reset"
	{onpointerdown}
	{onpointermove}
	onlostpointercapture={() => (start = undefined)}
	ondblclick={() => (height = undefined)}
	{onkeydown}
></button>

<style>
	button {
		display: grid;
		flex: none;
		place-items: center;
		width: 100%;
		height: 1rem;
		padding: 0;
		border: none;
		background: none;
		touch-action: none;
	}

	button:not(:disabled) {
		cursor: ns-resize;
	}

	button::before {
		width: 2.5rem;
		height: 4px;
		border-radius: 2px;
		background: var(--border);
		content: '';
	}

	button:hover::before,
	button:active::before {
		background: var(--accent);
	}
</style>
