<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import type uPlot from 'uplot';
	import 'uplot/dist/uPlot.min.css';
	import { RANGES, type StockPoint, type StockRange, type StockResponse } from '#lib/stock.ts';
	import { theme } from '#lib/theme.svelte.ts';

	const REFRESH_MS = 60_000;
	const HEIGHT = 200;
	const FONT = '11px "Inter Variable", ui-sans-serif, system-ui, sans-serif';

	// The chart draws on a canvas, so it needs real color values, not CSS variables.
	// Light uses Motorola Solutions' dark blue (#005eb8); dark uses their light
	// blue (#00a3e0), which stands out better on a dark card.
	const PALETTES = {
		light: {
			accent: '#005eb8',
			fillTop: 'rgba(0, 94, 184, 0.14)',
			fillBottom: 'rgba(0, 94, 184, 0)',
			muted: '#71717a',
			grid: 'rgba(9, 9, 11, 0.06)',
			surface: '#ffffff'
		},
		dark: {
			accent: '#00a3e0',
			fillTop: 'rgba(0, 163, 224, 0.2)',
			fillBottom: 'rgba(0, 163, 224, 0)',
			muted: '#8e8e97',
			grid: 'rgba(255, 255, 255, 0.07)',
			surface: '#141416'
		}
	};

	let container: HTMLDivElement;
	let range = $state<StockRange>('max');
	let data = $state<StockResponse | null>(null);
	let loading = $state(false);
	let failed = $state(false);
	let hovered = $state<StockPoint | null>(null);
	// The all-time high comes from the MAX data, so it stays the same on every range.
	let ath = $state<StockPoint | null>(null);

	// Set in onMount; switches the chart to another range.
	let show: (r: StockRange) => void = () => {};
	// Set in onMount; redraws the chart in the current theme's colors.
	let redraw: () => void = () => {};

	$effect(() => {
		void theme.dark; // re-run whenever the theme flips
		untrack(() => redraw());
	});

	const phrase = $derived(RANGES.find((r) => r.id === range)?.phrase ?? '');

	// Change from the first price in the range to the latest one.
	const change = $derived.by(() => {
		const first = data?.points[0];
		if (!data || !first) return null;
		const diff = data.price - first.close;
		return { diff, pct: (diff / first.close) * 100 };
	});

	// About a dozen evenly spaced points for the screen-reader table.
	const sample = $derived.by(() => {
		const pts = data?.points ?? [];
		const step = Math.max(1, Math.floor(pts.length / 12));
		return pts.filter((_, i) => i % step === 0 || i === pts.length - 1);
	});

	const money = (n: number) =>
		n.toLocaleString('en-US', { style: 'currency', currency: data?.currency ?? 'USD' });
	const signed = (n: number) => `${n >= 0 ? '+' : '−'}${money(Math.abs(n))}`;
	const compact = (n: number) =>
		n.toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 1 });
	const fmt = (t: number, opts: Intl.DateTimeFormatOptions, tz = 'UTC') =>
		new Date(t * 1000).toLocaleString('en-US', { ...opts, timeZone: tz });

	/** Label for a hovered point: time of day for intraday, the date otherwise. */
	function when(p: StockPoint, d: StockResponse) {
		if (d.interval === '15m' || d.interval === '1h')
			return `${fmt(p.time, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }, d.timezone)} ET`;
		const date = fmt(p.time, { month: 'short', day: 'numeric', year: 'numeric' });
		return d.interval === '1wk' ? `Week of ${date}` : date;
	}

	/** X-axis label: the day for short ranges, the month for 3M, the year for long ones. */
	function axisLabel(t: number, d: StockResponse) {
		switch (d.range) {
			case '1w':
				return fmt(t, { weekday: 'short' }, d.timezone);
			case '1m':
				return fmt(t, { month: 'short', day: 'numeric' }, d.timezone);
			case '3m':
				return fmt(t, { month: 'short' });
			default:
				return fmt(t, { year: 'numeric' });
		}
	}

	onMount(() => {
		let chart: uPlot | null = null;
		let UPlotClass: typeof uPlot | null = null;
		let current: StockResponse | null = null;
		let disposed = false;
		const cache = new Map<StockRange, { at: number; data: StockResponse }>();

		// Points are plotted by position, not by time, so nights and weekends
		// don't leave flat gaps in the intraday ranges.
		const toColumns = (pts: StockPoint[]): uPlot.AlignedData => [
			pts.map((_, i) => i),
			pts.map((p) => p.close)
		];

		// Ticks go where the label changes (new day, month or year), thinned
		// out to a round step so labels don't crowd.
		function splits(u: uPlot) {
			if (!current) return [];
			const d = current;
			const marks: number[] = [];
			let prev = '';
			d.points.forEach((p, i) => {
				const label = axisLabel(p.time, d);
				if (label !== prev && i > 0) marks.push(i);
				prev = label;
			});
			const fit = Math.max(1, Math.floor(u.bbox.width / devicePixelRatio / 64));
			const step = [1, 2, 3, 5, 10, 20, 25, 50].find((s) => marks.length / s <= fit) ?? 100;
			return marks.filter((_, k) => k % step === 0);
		}

		function build(UPlot: typeof uPlot, d: StockResponse) {
			const c = theme.dark ? PALETTES.dark : PALETTES.light;
			const opts: uPlot.Options = {
				width: container.clientWidth,
				height: HEIGHT,
				padding: [12, 4, 0, 4],
				legend: { show: false },
				// Hover: a vertical hairline that snaps to the nearest point, plus a dot.
				cursor: {
					y: false,
					drag: { x: false, y: false, setScale: false },
					points: { size: 8, width: 2, fill: c.accent, stroke: c.surface }
				},
				scales: { x: { time: false } },
				axes: [
					{
						stroke: c.muted,
						font: FONT,
						grid: { show: false },
						ticks: { show: false },
						splits,
						values: (_u, ticks) =>
							ticks.map((i) => (current?.points[i] ? axisLabel(current.points[i].time, current) : ''))
					},
					{
						side: 1,
						stroke: c.muted,
						font: FONT,
						size: 56,
						grid: { stroke: c.grid, width: 1 },
						ticks: { show: false },
						values: (_u, vals) => vals.map((v) => `$${Math.round(v)}`)
					}
				],
				series: [
					{},
					{
						stroke: c.accent,
						width: 2,
						points: { show: false },
						// Soft blue fade under the line, fading to nothing at the bottom.
						fill: (u) => {
							const g = u.ctx.createLinearGradient(0, u.bbox.top, 0, u.bbox.top + u.bbox.height);
							g.addColorStop(0, c.fillTop);
							g.addColorStop(1, c.fillBottom);
							return g;
						}
					}
				],
				hooks: {
					setCursor: [
						(u) => {
							const i = u.cursor.idx;
							hovered = i == null ? null : (current?.points[i] ?? null);
						}
					]
				}
			};
			chart = new UPlot(opts, toColumns(d.points), container);
		}

		async function fetchRange(r: StockRange, fresh = false): Promise<StockResponse> {
			const hit = cache.get(r);
			if (hit && !fresh && Date.now() - hit.at < REFRESH_MS) return hit.data;
			const res = await fetch(`/api/stock?range=${r}`);
			if (!res.ok) throw new Error(String(res.status));
			const d: StockResponse = await res.json();
			cache.set(r, { at: Date.now(), data: d });
			if (r === 'max' && d.points.length) {
				ath = d.points.reduce((a, b) => (b.high > a.high ? b : a));
			}
			return d;
		}

		async function load(r: StockRange, fresh = false) {
			loading = true;
			try {
				const d = await fetchRange(r, fresh);
				if (disposed || r !== range) return; // another range was picked meanwhile
				current = d;
				if (chart) {
					chart.setData(toColumns(d.points));
				} else {
					// uPlot touches `window` when loaded, so load it only in the browser.
					UPlotClass ??= (await import('uplot')).default;
					if (disposed) return;
					build(UPlotClass, d);
				}
				data = d;
				failed = false;
			} catch {
				// Keep showing the last good chart; only show an error if we never loaded.
				if (!data) failed = true;
			} finally {
				if (r === range) loading = false;
			}
		}

		show = (r) => {
			range = r;
			hovered = null;
			load(r);
		};

		// uPlot can't change colors in place, so rebuild it with the same data.
		redraw = () => {
			if (!chart || !current || !UPlotClass) return;
			chart.destroy();
			chart = null;
			build(UPlotClass, current);
		};

		const resize = new ResizeObserver(() => {
			chart?.setSize({ width: container.clientWidth, height: HEIGHT });
		});
		resize.observe(container);

		load(range);
		const timer = setInterval(() => load(range, true), REFRESH_MS);

		return () => {
			disposed = true;
			clearInterval(timer);
			resize.disconnect();
			chart?.destroy();
		};
	});
</script>

<figure class="card">
	<!-- Readout: current price by default, the hovered point's details on hover. -->
	<figcaption class="readout">
		<div class="top">
			<div class="who">
				<span class="name">Motorola Solutions</span>
				<span class="ticker">{data?.symbol ?? 'MSI'}</span>
			</div>

			<div class="ranges" role="group" aria-label="Time range">
				{#each RANGES as r (r.id)}
					<button
						class={['range', range === r.id && 'active']}
						data-label={r.label}
						aria-pressed={range === r.id}
						onclick={() => show(r.id)}
					>
						{r.label}
					</button>
				{/each}
			</div>
		</div>

		{#if hovered && data}
			<div class="value">{money(hovered.close)}</div>
			<div class="detail">
				<span>{when(hovered, data)}</span>
				<span>O {money(hovered.open)}</span>
				<span>H {money(hovered.high)}</span>
				<span>L {money(hovered.low)}</span>
				<span>Vol {compact(hovered.volume)}</span>
			</div>
		{:else if data}
			<div class="value">
				{money(data.price)}
				<span class="live"><span class="live-dot" aria-hidden="true"></span>Live</span>
			</div>
			<div class="detail">
				{#if change}
					<span class={change.diff >= 0 ? 'up' : 'down'}>
						{signed(change.diff)} ({change.pct >= 0 ? '+' : '−'}{Math.abs(change.pct).toFixed(2)}%)
						<span class="muted">{phrase}</span>
					</span>
				{/if}
				{#if ath}<span>All-time high {money(ath.high)}</span>{/if}
				<span>Updated {fmt(data.marketTime, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }, data.timezone)} ET</span>
			</div>
		{:else}
			<div class="value placeholder">{failed ? '—' : 'Loading…'}</div>
			<div class="detail">
				<span>{failed ? "Couldn't load stock data right now." : '\u00a0'}</span>
			</div>
		{/if}
	</figcaption>

	<div class={['chart', loading && data && 'loading']} bind:this={container} aria-hidden="true"></div>

	{#if data}
		<table class="sr-only">
			<caption>Motorola Solutions closing price, {phrase}</caption>
			<thead><tr><th scope="col">Date</th><th scope="col">Close</th></tr></thead>
			<tbody>
				{#each sample as p (p.time)}
					<tr><th scope="row">{when(p, data)}</th><td>{money(p.close)}</td></tr>
				{/each}
			</tbody>
		</table>
	{/if}
</figure>

<style>
	.card {
		margin: 0;
		border: 1px solid var(--border);
		border-radius: 12px;
		background: var(--surface);
		overflow: hidden;
	}

	.readout {
		padding: 0.9rem 1rem 0.25rem;
		font-variant-numeric: tabular-nums;
	}

	.top {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
	}

	.who {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		font-size: 0.8rem;
	}

	.name {
		font-weight: 600;
		color: var(--text-strong);
	}

	.ticker {
		color: var(--text-muted);
	}

	.ranges {
		display: flex;
		gap: 0.125rem;
		margin-right: -0.4rem; /* line the last label up with the card padding */
	}

	/* Same treatment as the page tabs: bold when selected, a hidden bold copy
	   (::after) keeps every button at its bold width so nothing shifts. */
	.range {
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		padding: 0.2rem 0.4rem;
		border: none;
		border-radius: 6px;
		background: transparent;
		color: var(--text-muted);
		font: inherit;
		font-size: 0.75rem;
		font-weight: 500;
		cursor: pointer;
		transition:
			background 0.18s ease,
			color 0.18s ease;
	}

	.range::after {
		content: attr(data-label);
		font-weight: 700;
		height: 0;
		overflow: hidden;
		visibility: hidden;
		pointer-events: none;
		user-select: none;
	}

	.range:hover {
		background: var(--hover-bg);
		color: var(--text-strong);
	}

	.range.active {
		font-weight: 700;
		color: var(--text-strong);
	}

	.value {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		margin-top: 0.15rem;
		font-size: 1.5rem;
		font-weight: 600;
		letter-spacing: -0.01em;
		color: var(--text-strong);
		line-height: 1.3;
	}

	.value.placeholder {
		color: var(--text-muted);
		font-weight: 500;
	}

	.live {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		font-size: 0.7rem;
		font-weight: 500;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--text-muted);
	}

	.live-dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: #22c55e;
		animation: pulse 2s ease-in-out infinite;
	}

	@keyframes pulse {
		50% {
			opacity: 0.35;
		}
	}

	/* One line, fixed height, so hovering never changes the card's size. */
	.detail {
		display: flex;
		gap: 0.75rem;
		height: 1.2rem;
		overflow: hidden;
		white-space: nowrap;
		font-size: 0.75rem;
		color: var(--text-muted);
	}

	/* Gain or loss over the selected range; the +/− sign carries it too. */
	.up {
		color: var(--up);
		font-weight: 500;
	}

	.down {
		color: var(--down);
		font-weight: 500;
	}

	.muted {
		color: var(--text-muted);
		font-weight: 400;
	}

	.chart {
		height: 200px;
		padding-bottom: 0.25rem;
		transition: opacity 0.2s ease;
	}

	/* While another range loads, the old one stays put, faded. */
	.chart.loading {
		opacity: 0.5;
	}

	/* uPlot's hover hairline. */
	.chart :global(.u-cursor-x) {
		border-right: 1px solid var(--hairline);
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

	@media (prefers-reduced-motion: reduce) {
		.live-dot {
			animation: none;
		}
	}
</style>
