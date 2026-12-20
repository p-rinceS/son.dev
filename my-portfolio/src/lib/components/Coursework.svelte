<script lang="ts">
	import type { Term } from '#lib/data/profile.ts';

	let { school, degree, terms }: { school: string; degree: string; terms: Term[] } = $props();

	// A school year starts in the fall: Fall 2021 and Spring 2022 are both "2021–22".
	const yearStart = (t: Term) => (t.season === 'Fall' ? t.year : t.year - 1);

	const years = $derived.by(() => {
		const groups: { label: string; terms: Term[] }[] = [];
		for (const term of terms) {
			const start = yearStart(term);
			const label = `${start}–${String(start + 1).slice(-2)}`;
			const last = groups[groups.length - 1];
			if (last?.label === label) last.terms.push(term);
			else groups.push({ label, terms: [term] });
		}
		return groups;
	});

	const first = $derived(terms[0]);
	const last = $derived(terms[terms.length - 1]);
</script>

<div class="summary">
	<p class="school"><strong>{school}</strong> · {degree}</p>
	{#if first && last}
		<p class="range">{first.season} {first.year} – {last.season} {last.year}</p>
	{/if}
</div>

<div class="card">
	{#each years as year (year.label)}
		<section class="year">
			<h3 class="year-label">{year.label}</h3>
			<div class="terms">
				{#each year.terms as term (term.season + term.year)}
					<div class="term">
						<h4 class="term-label">{term.season} {term.year}</h4>
						<ul>
							{#each term.courses as course (course.code)}
								<li>
									<span class="code">{course.code}</span>
									<span class="name">{course.name}</span>
								</li>
							{/each}
						</ul>
					</div>
				{/each}
			</div>
		</section>
	{/each}
</div>

<style>
	.summary {
		margin-bottom: 0.9rem;
	}

	.school,
	.range {
		margin: 0;
	}

	.school {
		font-size: 0.95rem;
		color: var(--text);
	}

	.school strong {
		color: var(--text-strong);
		font-weight: 600;
	}

	.range {
		font-size: 0.75rem;
		color: var(--text-muted);
		text-transform: uppercase;
		letter-spacing: 0.06em;
		margin-top: 0.15rem;
	}

	/* Bordered rounded card with hairline rows, like the projects list on the reference site. */
	.card {
		border: 1px solid var(--border);
		border-radius: 12px;
		background: var(--surface);
		overflow: hidden;
	}

	.year {
		display: grid;
		grid-template-columns: 4.5rem 1fr;
		gap: 1rem;
		padding: 0.9rem 1rem;
	}

	.year + .year {
		border-top: 1px solid var(--border);
	}

	.year-label {
		margin: 0;
		font-size: 0.8rem;
		font-weight: 600;
		color: var(--text-strong);
		font-variant-numeric: tabular-nums;
	}

	.terms {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
		gap: 0.9rem 1.25rem;
	}

	.term-label {
		margin: 0 0 0.35rem;
		font-size: 0.7rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--text-muted);
	}

	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.25rem;
	}

	li {
		display: flex;
		gap: 0.5rem;
		font-size: 0.85rem;
		line-height: 1.45;
	}

	.code {
		flex-shrink: 0;
		min-width: 4.25rem;
		color: var(--text-muted);
		font-variant-numeric: tabular-nums;
	}

	.name {
		color: var(--text);
	}

	@media (max-width: 480px) {
		.year {
			grid-template-columns: 1fr;
			gap: 0.5rem;
		}
	}
</style>
