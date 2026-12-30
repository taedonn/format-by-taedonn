<script lang="ts">
	interface Props {
		text: string;
		/** Edge to line up with, for elements at the side of a clipped area */
		align?: 'start' | 'center' | 'end';
	}

	let { text, align = 'center' }: Props = $props();
</script>

<!--
	Place inside a positioned link or button. It appears when that element is hovered or focused with
	the keyboard. Hidden from screen readers because icon buttons already have an aria-label.
-->
<span class={['tooltip', align]} aria-hidden="true">{text}</span>

<style>
	.tooltip {
		position: absolute;
		z-index: 10;
		top: calc(100% + 0.5rem);
		left: 50%;
		padding: 0.3rem 0.5rem;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--bg);
		box-shadow: 0 2px 8px light-dark(rgb(0 0 0 / 0.08), rgb(0 0 0 / 0.35));
		color: var(--text);
		font-size: 0.75rem;
		font-weight: 500;
		line-height: 1.25;
		white-space: nowrap;
		opacity: 0;
		visibility: hidden;
		transform: translate(var(--shift, -50%), -0.25rem);
		pointer-events: none;
	}

	.start {
		--shift: 0;
		left: 0;
	}

	.end {
		--shift: 0;
		right: 0;
		left: auto;
	}

	:global(:is(a, button):focus-visible) > .tooltip {
		opacity: 1;
		visibility: visible;
		transform: translate(var(--shift, -50%), 0);
	}

	/* Touch screens keep the hover state after a tap, which would leave the tooltip open. */
	@media (hover: hover) {
		:global(:is(a, button):not(:disabled):hover) > .tooltip {
			opacity: 1;
			visibility: visible;
			transform: translate(var(--shift, -50%), 0);
			transition:
				opacity 0.12s 0.15s,
				transform 0.12s 0.15s;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.tooltip {
			transition: none !important;
		}
	}
</style>
