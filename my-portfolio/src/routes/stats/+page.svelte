<script lang="ts">
	import type { Count, Stats } from '#lib/server/stats.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	/** Times are shown in this time zone. */
	const TIME_ZONE = 'America/Chicago';
	const RANGE_LABELS = [
		['7d', '7 days'],
		['30d', '30 days'],
		['90d', '90 days'],
		['all', 'all time']
	] as const;
	const TAB_LABELS: Record<string, string> = {
		work: 'work',
		projects: 'projects',
		academics: 'academics',
		about: 'about me'
	};

	const dayKey = new Intl.DateTimeFormat('en-CA', {
		timeZone: TIME_ZONE,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit'
	});
	const dayLabel = new Intl.DateTimeFormat('en-US', {
		timeZone: TIME_ZONE,
		month: 'short',
		day: 'numeric'
	});
	const dateTime = new Intl.DateTimeFormat('en-US', {
		timeZone: TIME_ZONE,
		month: 'short',
		day: 'numeric',
		hour: 'numeric',
		minute: '2-digit'
	});
	const countryNames = new Intl.DisplayNames(['en'], { type: 'region' });

	interface Day {
		key: string;
		label: string;
		visits: number;
		visitors: number;
	}

	/** Visits per calendar day (in TIME_ZONE), with empty days filled in. */
	function days(timeline: { started: number; visitor: string }[], since: number): Day[] {
		const start = since || timeline[0]?.started || Date.now();
		const byDay = new Map<string, Day & { seen: Set<string> }>();
		// Step in 6-hour increments so every calendar day is hit despite DST shifts.
		for (let t = start; t <= Date.now() + 3_600_000; t += 6 * 3_600_000) {
			const key = dayKey.format(t);
			if (!byDay.has(key)) {
				byDay.set(key, { key, label: dayLabel.format(t), visits: 0, visitors: 0, seen: new Set() });
			}
		}
		for (const { started, visitor } of timeline) {
			const day = byDay.get(dayKey.format(started));
			if (!day) continue;
			day.visits += 1;
			day.seen.add(visitor);
			day.visitors = day.seen.size;
		}
		return [...byDay.values()].map(({ key, label, visits, visitors }) => ({
			key,
			label,
			visits,
			visitors
		}));
	}

	let chart = $derived(data.state === 'ok' ? days(data.stats.timeline, data.since) : []);
	let peak = $derived(Math.max(1, ...chart.map((d) => d.visits)));
	let hovered = $state<number | null>(null);

	function duration(seconds: number | null) {
		if (seconds == null) return '—';
		if (seconds < 60) return `${seconds}s`;
		const minutes = Math.floor(seconds / 60);
		return minutes < 60
			? `${minutes}m ${seconds % 60}s`
			: `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
	}

	function plural(n: number, word: string) {
		return `${n} ${n === 1 ? word : word + 's'}`;
	}

	function flag(code: string | null) {
		if (!code || !/^[A-Z]{2}$/.test(code)) return '';
		return String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0)));
	}

	function country(code: string | null) {
		if (!code || !/^[A-Z]{2}$/.test(code)) return code ?? 'unknown';
		try {
			return countryNames.of(code) ?? code;
		} catch {
			return code;
		}
	}

	function place(v: { city: string | null; region: string | null; country: string | null }) {
		const parts = [v.city, v.region].filter(Boolean).join(', ');
		return parts || country(v.country);
	}
</script>

<svelte:head>
	<title>stats</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<main class="stats">
	{#if data.state === 'no-password'}
		<h1>stats</h1>
		<p class="note">
			Set the <code>ADMIN_PASSWORD</code> secret to use this page. Locally it goes in
			<code>.env</code>; on Cloudflare, under the Worker's Settings → Variables and Secrets.
		</p>
	{:else if data.state === 'signed-out'}
		<form class="login" method="POST" action="?/login">
			<h1>stats</h1>
			<label>
				<span>password</span>
				<!-- svelte-ignore a11y_autofocus -->
				<input type="password" name="password" autocomplete="current-password" required autofocus />
			</label>
			{#if form?.wrong}<p class="error" role="alert">wrong password</p>{/if}
			<button type="submit">sign in</button>
		</form>
	{:else if data.state === 'no-database'}
		<h1>stats</h1>
		<p class="note">The <code>DB</code> database binding is missing from this Worker.</p>
	{:else}
		{@render dashboard(data.stats, data.range)}
	{/if}
</main>

{#snippet dashboard(stats: Stats, range: string)}
	<header>
		<h1><a href="/">son.dev</a> / stats</h1>
		<nav class="ranges" aria-label="Time range">
			{#each RANGE_LABELS as [id, label] (id)}
				<a
					href="?range={id}"
					class={['range', range === id && 'active']}
					aria-current={range === id ? 'page' : undefined}
				>
					{label}
				</a>
			{/each}
		</nav>
		<form method="POST" action="?/logout">
			<button class="link-button" type="submit">sign out</button>
		</form>
	</header>

	<section class="kpis" aria-label="Summary">
		<div><span class="value">{stats.visits}</span><span class="label">visits</span></div>
		<div><span class="value">{stats.visitors}</span><span class="label">visitors</span></div>
		<div><span class="value">{stats.tabViews}</span><span class="label">tab views</span></div>
		<div>
			<span class="value">{duration(stats.avgSeconds)}</span><span class="label">
				avg. time on site
			</span>
		</div>
	</section>

	<section class="panel">
		<h2>visits per day</h2>
		<div
			class="chart"
			role="img"
			aria-label="Visits per day; exact numbers in the table below the chart"
		>
			<span class="y-max">{peak}</span>
			<div class="bars" role="presentation" onmouseleave={() => (hovered = null)}>
				{#each chart as day, i (day.key)}
					<div class="bar-slot" onmouseenter={() => (hovered = i)} role="presentation">
						<div
							class={['bar', hovered === i && 'hover', day.visits === 0 && 'empty']}
							style:height="{(day.visits / peak) * 100}%"
						></div>
					</div>
				{/each}
				{#if hovered !== null && chart[hovered]}
					<div
						class={['tooltip', hovered > chart.length * 0.7 && 'flip']}
						style:left="{((hovered + 0.5) / chart.length) * 100}%"
					>
						<strong>{chart[hovered].label}</strong>
						<span>{plural(chart[hovered].visits, 'visit')}</span>
						<span>{plural(chart[hovered].visitors, 'visitor')}</span>
					</div>
				{/if}
			</div>
			<div class="x-labels" aria-hidden="true">
				<span>{chart[0]?.label}</span>
				<span>{chart.at(-1)?.label}</span>
			</div>
		</div>
		<details class="table-view">
			<summary>show as table</summary>
			<table>
				<thead><tr><th>day</th><th>visits</th><th>visitors</th></tr></thead>
				<tbody>
					{#each chart.toReversed() as day (day.key)}
						<tr><td>{day.label}</td><td>{day.visits}</td><td>{day.visitors}</td></tr>
					{/each}
				</tbody>
			</table>
		</details>
	</section>

	<div class="grid">
		{@render breakdown('where from', stats.sources)}
		{@render breakdown(
			'tabs viewed',
			stats.tabs.map((c) => ({ ...c, label: TAB_LABELS[c.label] ?? c.label }))
		)}
		{@render breakdown(
			'countries',
			stats.countries.map((c) => ({ ...c, label: `${flag(c.label)} ${country(c.label)}`.trim() }))
		)}
		{@render breakdown('devices', stats.devices)}
		{@render breakdown('browsers', stats.browsers)}
		{@render breakdown('links clicked', stats.links)}
	</div>

	<section class="panel">
		<h2>recent visits</h2>
		{#if stats.recent.length === 0}
			<p class="empty-note">No visits in this range yet.</p>
		{:else}
			<ol class="visits">
				{#each stats.recent as visit (visit.id)}
					<li>
						<div class="visit-head">
							<span class="when">{dateTime.format(visit.started)}</span>
							<span class="where">{flag(visit.country)} {place(visit)}</span>
							<span class="meta">
								from <strong>{visit.source}</strong> · {visit.device} · {visit.browser} on {visit.os}
								·
								{duration(
									visit.last > visit.started
										? Math.round((visit.last - visit.started) / 1000)
										: null
								)}
							</span>
						</div>
						<ol class="path" aria-label="What they did">
							{#each visit.steps as step, i (i)}
								{#if i > 0}<li class="arrow" aria-hidden="true">→</li>{/if}
								<li class={['step', step.kind === 'link' && 'outbound']}>
									{step.kind === 'link'
										? `↗ ${step.target}`
										: (TAB_LABELS[step.target ?? ''] ?? step.target)}
								</li>
							{/each}
						</ol>
					</li>
				{/each}
			</ol>
		{/if}
	</section>
{/snippet}

{#snippet breakdown(title: string, rows: Count[])}
	<section class="panel">
		<h2>{title}</h2>
		{#if rows.length === 0}
			<p class="empty-note">nothing yet</p>
		{:else}
			<ul class="rows">
				{#each rows as row (row.label)}
					<li>
						<span class="row-bar" style:width="{(row.n / Math.max(...rows.map((r) => r.n))) * 100}%"
						></span>
						<span class="row-label">{row.label}</span>
						<span class="row-n">{row.n}</span>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
{/snippet}

<style>
	.stats {
		max-width: 56rem;
		margin: 0 auto;
		padding: 3rem 1.5rem 4rem;
		color: var(--text-body);
		--bar: #52525b;
		--bar-hover: var(--text-strong);
	}

	:global(:root[data-theme='dark']) .stats {
		--bar: #a1a1aa;
	}

	h1 {
		margin: 0;
		font-size: 1.25rem;
		font-weight: 700;
		color: var(--text-strong);
	}

	h1 a {
		color: var(--text-muted);
		text-decoration: none;
	}

	h1 a:hover {
		color: var(--text-strong);
	}

	h2 {
		margin: 0 0 0.75rem;
		font-size: 0.8125rem;
		font-weight: 600;
		color: var(--text-muted);
	}

	code {
		font-size: 0.875em;
		padding: 0.1em 0.3em;
		border-radius: 4px;
		background: var(--hover-bg);
	}

	.note {
		margin-top: 1rem;
		line-height: 1.6;
	}

	/* ---------- sign in ---------- */

	.login {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		max-width: 18rem;
		margin: 6rem auto 0;
	}

	.login label {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		font-size: 0.8125rem;
		color: var(--text-muted);
	}

	.login input {
		font: inherit;
		font-size: 0.9375rem;
		padding: 0.5rem 0.65rem;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
		color: var(--text-strong);
	}

	.login input:focus-visible {
		outline: 2px solid var(--text-muted);
		outline-offset: 1px;
	}

	.login button {
		font: inherit;
		font-weight: 600;
		padding: 0.5rem;
		border: 0;
		border-radius: 8px;
		background: var(--text-strong);
		color: var(--bg);
		cursor: pointer;
	}

	.error {
		margin: 0;
		font-size: 0.8125rem;
		color: var(--down);
	}

	/* ---------- header ---------- */

	header {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.75rem 1.25rem;
		margin-bottom: 1.5rem;
	}

	.ranges {
		display: flex;
		gap: 0.25rem;
		margin-right: auto;
	}

	.range {
		padding: 0.25rem 0.6rem;
		border-radius: 6px;
		font-size: 0.8125rem;
		color: var(--text-muted);
		text-decoration: none;
	}

	.range:hover {
		background: var(--hover-bg);
	}

	.range.active {
		color: var(--text-strong);
		font-weight: 600;
		background: var(--hover-bg);
	}

	.link-button {
		font: inherit;
		font-size: 0.8125rem;
		padding: 0;
		border: 0;
		background: none;
		color: var(--text-muted);
		cursor: pointer;
	}

	.link-button:hover {
		color: var(--text-strong);
		text-decoration: underline;
	}

	/* ---------- summary ---------- */

	.kpis {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 0.75rem;
		margin-bottom: 0.75rem;
	}

	.kpis div,
	.panel {
		border: 1px solid var(--border);
		border-radius: 12px;
		background: var(--surface);
	}

	.kpis div {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		padding: 0.9rem 1rem;
	}

	.value {
		font-size: 1.5rem;
		font-weight: 700;
		color: var(--text-strong);
		font-variant-numeric: tabular-nums;
	}

	.label {
		font-size: 0.75rem;
		color: var(--text-muted);
	}

	.panel {
		padding: 1rem;
		margin-bottom: 0.75rem;
		min-width: 0;
	}

	/* ---------- chart ---------- */

	.chart {
		position: relative;
		padding-left: 2rem;
	}

	.y-max {
		position: absolute;
		left: 0;
		top: -0.4rem;
		font-size: 0.6875rem;
		color: var(--text-muted);
		font-variant-numeric: tabular-nums;
	}

	.bars {
		position: relative;
		display: flex;
		align-items: flex-end;
		height: 9rem;
		border-top: 1px dashed var(--hairline);
		border-bottom: 1px solid var(--border);
	}

	.bar-slot {
		flex: 1;
		height: 100%;
		display: flex;
		align-items: flex-end;
		padding: 0 1px;
		min-width: 0;
	}

	.bar {
		width: 100%;
		max-width: 1.5rem;
		margin: 0 auto;
		border-radius: 4px 4px 0 0;
		background: var(--bar);
		transition: background 0.1s;
	}

	.bar.hover {
		background: var(--bar-hover);
	}

	.bar.empty {
		height: 0 !important;
	}

	.tooltip {
		position: absolute;
		bottom: calc(100% + 0.4rem);
		transform: translateX(-50%);
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
		padding: 0.45rem 0.6rem;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
		box-shadow: 0 4px 14px rgb(0 0 0 / 0.12);
		font-size: 0.75rem;
		white-space: nowrap;
		pointer-events: none;
		z-index: 1;
	}

	.tooltip.flip {
		transform: translateX(-90%);
	}

	.tooltip strong {
		color: var(--text-strong);
	}

	.x-labels {
		display: flex;
		justify-content: space-between;
		margin-top: 0.35rem;
		font-size: 0.6875rem;
		color: var(--text-muted);
	}

	.table-view {
		margin-top: 0.75rem;
		font-size: 0.8125rem;
	}

	.table-view summary {
		cursor: pointer;
		color: var(--text-muted);
	}

	.table-view table {
		margin-top: 0.5rem;
		border-collapse: collapse;
		font-variant-numeric: tabular-nums;
	}

	.table-view th,
	.table-view td {
		padding: 0.2rem 1.25rem 0.2rem 0;
		text-align: left;
	}

	.table-view th {
		font-weight: 600;
		color: var(--text-muted);
	}

	/* ---------- breakdowns ---------- */

	.grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0 0.75rem;
	}

	.rows {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.rows li {
		position: relative;
		display: flex;
		justify-content: space-between;
		gap: 0.5rem;
		padding: 0.25rem 0.45rem;
		font-size: 0.8125rem;
	}

	.row-bar {
		position: absolute;
		inset: 0 auto 0 0;
		border-radius: 4px;
		background: var(--hover-bg);
	}

	.row-label {
		position: relative;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--text-strong);
	}

	.row-n {
		position: relative;
		color: var(--text-muted);
		font-variant-numeric: tabular-nums;
	}

	.empty-note {
		margin: 0;
		font-size: 0.8125rem;
		color: var(--text-muted);
	}

	/* ---------- recent visits ---------- */

	.visits {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.visits > li {
		padding: 0.7rem 0;
		border-top: 1px solid var(--hairline);
	}

	.visits > li:first-child {
		border-top: 0;
		padding-top: 0;
	}

	.visit-head {
		display: flex;
		flex-wrap: wrap;
		gap: 0.15rem 0.75rem;
		font-size: 0.8125rem;
	}

	.when {
		font-weight: 600;
		color: var(--text-strong);
		font-variant-numeric: tabular-nums;
	}

	.meta {
		width: 100%;
		color: var(--text-muted);
	}

	.meta strong {
		font-weight: 600;
		color: var(--text-body);
	}

	.path {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.3rem;
		margin: 0.45rem 0 0;
		padding: 0;
		list-style: none;
	}

	.step {
		padding: 0.1rem 0.5rem;
		border-radius: 999px;
		font-size: 0.75rem;
		background: var(--hover-bg);
		color: var(--text-strong);
	}

	.arrow {
		font-size: 0.75rem;
		color: var(--text-muted);
	}

	.step.outbound {
		background: none;
		border: 1px solid var(--border);
		color: var(--text-body);
	}

	@media (max-width: 720px) {
		.kpis {
			grid-template-columns: repeat(2, 1fr);
		}

		.grid {
			grid-template-columns: 1fr;
		}
	}
</style>
