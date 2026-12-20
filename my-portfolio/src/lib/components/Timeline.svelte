<script lang="ts">
	import { slide } from 'svelte/transition';
	import type { Job } from '#lib/data/profile.ts';

	let { jobs, logos = {} }: { jobs: Job[]; logos?: Record<string, string> } = $props();

	const key = (job: Job) => `${job.org}|${job.role}|${job.start}`;
	const detailsId = (job: Job) => `role-${key(job).replace(/\W+/g, '-')}`;

	// Back-to-back roles at the same company are grouped under one heading,
	// like LinkedIn. Jobs are newest first, so the group's span runs from the
	// last role's start to the first role's end.
	const companies = $derived.by(() => {
		const groups: { org: string; jobs: Job[] }[] = [];
		for (const job of jobs) {
			const last = groups[groups.length - 1];
			if (last?.org === job.org) last.jobs.push(job);
			else groups.push({ org: job.org, jobs: [job] });
		}
		return groups.map((g) => ({
			...g,
			start: g.jobs[g.jobs.length - 1].start,
			end: g.jobs[0].end ?? 'Present'
		}));
	});

	// Every role starts collapsed; clicking a role toggles its details.
	let open = $state<Record<string, boolean>>({});
	const toggle = (job: Job) => (open[key(job)] = !open[key(job)]);
</script>

<ol class="companies">
	{#each companies as company (company.org + company.start)}
		<li class="company">
			<div class="company-head">
				{#if logos[company.org]}
					<img class="logo" src={logos[company.org]} alt="" />
				{:else}
					<span class="logo placeholder" aria-hidden="true">{company.org[0]}</span>
				{/if}
				<span class="company-name">{company.org}</span>
				<span class="dates">{company.start} – {company.end}</span>
			</div>

			<ol class="roles">
				{#each company.jobs as job, i (key(job))}
					<li class="role">
						<span class={['dot', !job.end && 'current']} aria-hidden="true"></span>
						{#if i < company.jobs.length - 1}<span class="line" aria-hidden="true"></span>{/if}

						<button
							class="role-head"
							aria-expanded={!!open[key(job)]}
							aria-controls={detailsId(job)}
							onclick={() => toggle(job)}
						>
							<span class="role-text">
								<span class="role-name">{job.role}</span>
								<span class="dates">{job.start} – {job.end ?? 'Present'}</span>
							</span>
							<svg class={['chevron', open[key(job)] && 'flipped']} viewBox="0 0 16 16" aria-hidden="true">
								<path d="M6 4l4 4-4 4" />
							</svg>
						</button>

						{#if open[key(job)]}
							<ul class="details" id={detailsId(job)} transition:slide={{ duration: 200 }}>
								{#each job.highlights as highlight, j (j)}
									<li>{highlight}</li>
								{/each}
							</ul>
						{/if}
					</li>
				{/each}
			</ol>
		</li>
	{/each}
</ol>

<style>
	.companies,
	.roles {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.company + .company {
		margin-top: 1.5rem;
	}

	/* Logo size; the role dots and text below are positioned from it. */
	.company {
		--logo: 36px;
	}

	.company-head {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin-bottom: 0.25rem;
	}

	.logo {
		width: var(--logo);
		height: var(--logo);
		flex-shrink: 0;
		border-radius: 8px;
		border: 1px solid var(--border);
		background: #fff;
		object-fit: contain;
	}

	.logo.placeholder {
		display: grid;
		place-items: center;
		font-size: 0.9rem;
		font-weight: 600;
		color: var(--text-muted);
	}

	.company-name {
		flex: 1;
		min-width: 0;
		font-size: 0.95rem;
		font-weight: 600;
		color: var(--text-strong);
	}

	/* Dots sit under the logo's center; role text lines up with the company name. */
	.roles {
		margin-left: calc(var(--logo) / 2 - 4.5px);
	}

	.dates {
		font-size: 0.75rem;
		color: var(--text-muted);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.role {
		position: relative;
		padding: 0 0 0.25rem calc(var(--logo) / 2 + 4.5px + 0.75rem);
	}

	.role:last-child {
		padding-bottom: 0;
	}

	/* Hollow dot for past roles, filled for the current one. */
	.dot {
		position: absolute;
		left: 0;
		top: 0.75rem;
		width: 9px;
		height: 9px;
		border-radius: 50%;
		border: 1.5px solid var(--text-muted);
		background: var(--bg);
	}

	.dot.current {
		border-color: var(--text-strong);
		background: var(--text-strong);
	}

	/* Hairline joining this dot to the next role's dot. */
	.line {
		position: absolute;
		left: 4px;
		top: 1.5rem;
		bottom: -0.75rem;
		width: 1px;
		background: var(--border);
	}

	/* The whole role row is the click target. */
	.role-head {
		width: 100%;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 0.4rem 0.5rem;
		margin-left: -0.5rem;
		border: none;
		border-radius: 8px;
		background: transparent;
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition: background 0.18s ease;
	}

	.role-head:hover {
		background: var(--hover-bg);
	}

	.role-text {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: 0.75rem;
		min-width: 0;
	}

	.role-name {
		font-size: 0.9rem;
		font-weight: 500;
		color: var(--text);
	}

	.chevron {
		flex-shrink: 0;
		width: 0.9rem;
		height: 0.9rem;
		fill: none;
		stroke: var(--text-muted);
		stroke-width: 1.5;
		stroke-linecap: round;
		stroke-linejoin: round;
		transition: transform 0.2s ease;
	}

	.chevron.flipped {
		transform: rotate(90deg);
	}

	.details {
		margin: 0;
		padding: 0.15rem 0 0.6rem 1rem;
		display: grid;
		gap: 0.2rem;
		font-size: 0.875rem;
		line-height: 1.55;
		color: var(--text-muted);
	}

	.details li::marker {
		color: var(--border);
	}

	@media (prefers-reduced-motion: reduce) {
		.chevron {
			transition: none;
		}
	}
</style>
