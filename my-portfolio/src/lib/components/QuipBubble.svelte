<script lang="ts">
	import { onMount, tick } from 'svelte';

	/**
	 * Chat bubble that cycles through quips. Each quip gets `duration` ms in
	 * total: it types out, stays up, then erases just in time for the next one.
	 * The ring in the corner fills over that same time.
	 */
	let { quips, duration = 10_000 }: { quips: string[]; duration?: number } = $props();

	const TYPE_MS = 45; // per letter while typing
	const ERASE_MS = 22; // per letter while erasing
	const START_DELAY_MS = 400; // let the bubble pop in before typing starts
	const RESIZE_MS = 350; // bubble grows/shrinks to fit the next quip

	let bubble: HTMLParagraphElement;
	let index = $state(0);
	let shown = $state(0); // how many letters of the current quip are visible
	let cycle = $state(0); // bumps every quip, to restart the ring

	const quip = $derived(quips[index] ?? '');

	onMount(() => {
		let stopped = false;
		const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

		/**
		 * Switch to another quip and animate the bubble to its new size.
		 * The bubble's size comes from its text, which CSS can't transition, so:
		 * measure the old size, swap the text, measure the new size, then pin the
		 * bubble at the old size and transition to the new one. Afterwards the
		 * pinned size is removed so the bubble sizes itself naturally again.
		 */
		async function switchTo(next: number) {
			const from = bubble.getBoundingClientRect();
			index = next;
			await tick();
			const to = bubble.getBoundingClientRect();
			if (reduceMotion || (from.width === to.width && from.height === to.height)) return;

			const s = bubble.style;
			s.width = `${from.width}px`;
			s.height = `${from.height}px`;
			void bubble.offsetWidth; // apply the old size before transitioning
			s.transition = `width ${RESIZE_MS}ms ease, height ${RESIZE_MS}ms ease`;
			s.width = `${to.width}px`;
			s.height = `${to.height}px`;
			await sleep(RESIZE_MS);
			s.width = s.height = s.transition = '';
		}

		(async () => {
			await sleep(START_DELAY_MS);
			while (!stopped && quips.length) {
				const text = quips[index];
				const start = performance.now();
				cycle++;

				// Visitors who turn off animations get the whole quip at once.
				if (reduceMotion) shown = text.length;
				else
					for (let i = 1; i <= text.length && !stopped; i++) {
						shown = i;
						await sleep(TYPE_MS);
					}

				const eraseTime = reduceMotion ? 0 : text.length * ERASE_MS;
				await sleep(Math.max(0, duration - (performance.now() - start) - eraseTime));

				if (!reduceMotion)
					for (let i = text.length - 1; i >= 0 && !stopped; i--) {
						shown = i;
						await sleep(ERASE_MS);
					}

				// Resize to fit the next quip before it starts typing.
				if (!stopped) await switchTo((index + 1) % quips.length);
			}
		})();

		return () => {
			stopped = true;
		};
	});
</script>

<p class="bubble" bind:this={bubble}>
	<!-- Screen readers get the whole quip, not the letter-by-letter typing. -->
	<span class="sr-only">{quip}</span>
	<!-- The invisible full quip sets the bubble's size up front, so the bubble
	     (and the page below it) doesn't jump as the typed text wraps lines. -->
	<span class="text" aria-hidden="true">
		<span class="sizer">{quip}<span class="caret"></span></span>
		<span class="typed">{quip.slice(0, shown)}<span class="caret blink"></span></span>
	</span>

	{#key cycle}
		<svg class="ring" viewBox="0 0 16 16" aria-hidden="true">
			<circle class="track" cx="8" cy="8" r="5" />
			<circle
				class="progress"
				cx="8"
				cy="8"
				r="5"
				style:animation-duration="{duration}ms"
				style:animation-play-state={cycle === 0 ? 'paused' : 'running'}
			/>
		</svg>
	{/key}
</p>

<style>
	/* Chat bubble "said" by the name: rounded, with a small tail on the lower
	   left pointing back at it. It's sized to the current quip; a long quip
	   wraps onto more lines (taller, not wider) instead of running off screen. */
	.bubble {
		position: relative;
		min-width: 0;
		max-width: min(22rem, 100%);
		margin: 0;
		padding: 0.3rem 1.05rem 0.3rem 0.8rem; /* extra right room for the ring */
		font-size: 0.85rem;
		line-height: 1.4;
		overflow-wrap: anywhere;
		color: var(--text);
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 16px 16px 16px 6px;
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
		transform: translateY(-4px);
		transform-origin: 0% 100%;
		animation: bubble-pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) 0.35s both;
	}

	/* The tail: a small square turned 45°, showing only its left and bottom
	   edges, tucked behind the bubble's lower-left corner. */
	.bubble::before {
		content: '';
		position: absolute;
		left: -5px;
		bottom: 5px;
		width: 9px;
		height: 9px;
		background: var(--surface);
		border-left: 1px solid var(--border);
		border-bottom: 1px solid var(--border);
		transform: rotate(45deg);
	}

	/* The full quip (invisible) and the typed part share one grid cell, so
	   the box is always the full quip's size and the typing fills it in. */
	.text {
		display: grid;
	}

	.sizer,
	.typed {
		grid-area: 1 / 1;
	}

	.sizer {
		visibility: hidden;
	}

	/* Typing cursor; only the visible one blinks. */
	.caret {
		display: inline-block;
		width: 1px;
		height: 0.95em;
		margin-left: 1px;
		vertical-align: -0.12em;
		background: var(--text-muted);
	}

	.caret.blink {
		animation: blink 1s steps(1) infinite;
	}

	/* Countdown ring on the bottom-right corner, filling clockwise from the top. */
	.ring {
		position: absolute;
		right: -6px;
		bottom: -6px;
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: var(--surface);
		transform: rotate(-90deg);
	}

	.track,
	.progress {
		fill: none;
		stroke-width: 2;
	}

	.track {
		stroke: var(--border);
	}

	.progress {
		stroke: var(--text-muted);
		stroke-linecap: round;
		stroke-dasharray: 31.42; /* 2π × r(5) */
		stroke-dashoffset: 31.42;
		animation-name: fill-ring;
		animation-timing-function: linear;
		animation-fill-mode: forwards;
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		padding: 0;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
		border: 0;
	}

	@keyframes bubble-pop {
		from {
			opacity: 0;
			transform: translateY(-4px) scale(0.6);
		}
		to {
			opacity: 1;
			transform: translateY(-4px) scale(1);
		}
	}

	@keyframes blink {
		50% {
			opacity: 0;
		}
	}

	@keyframes fill-ring {
		to {
			stroke-dashoffset: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.bubble {
			animation: none;
		}

		.caret.blink {
			animation: none;
		}
	}
</style>
