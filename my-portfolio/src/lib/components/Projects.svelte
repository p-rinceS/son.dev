<script lang="ts">
	import type { Project } from '#lib/data/profile.ts';

	let { projects }: { projects: Project[] } = $props();
</script>

<!-- Bordered card with hairline rows, like the projects list on the reference site. -->
<ul class="card">
	{#each projects as project (project.name)}
		<li class="row">
			<div class="main">
				<p class="title">
					<span class="name">{project.name}</span>
					<span class="stack">{project.stack}</span>
				</p>
				<p class="desc">{project.description}</p>
			</div>

			<div class="side">
				<span class="date">{project.date}</span>
				{#if project.source || project.website}
					<span class="links">
						{#if project.source}
							<a href={project.source} target="_blank" rel="noopener noreferrer">
								<svg viewBox="0 0 16 16" aria-hidden="true"
									><path d="M5.5 4 2 8l3.5 4M10.5 4 14 8l-3.5 4M9 3 7 13" /></svg
								>Source
							</a>
						{/if}
						{#if project.website}
							<a href={project.website} target="_blank" rel="noopener noreferrer">
								<svg viewBox="0 0 16 16" aria-hidden="true"
									><path d="M9 3h4v4M13 3 7.5 8.5M11 9.5V13H3V5h3.5" /></svg
								>Website
							</a>
						{/if}
					</span>
				{/if}
			</div>
		</li>
	{/each}
</ul>

<style>
	.card {
		list-style: none;
		margin: 0;
		padding: 0;
		border: 1px solid var(--border);
		border-radius: 12px;
		background: var(--surface);
		overflow: hidden;
	}

	.row {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.85rem 1rem;
	}

	.row + .row {
		border-top: 1px solid var(--border);
	}

	.main {
		min-width: 0;
	}

	.title {
		margin: 0;
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.5rem;
	}

	.name {
		font-size: 0.95rem;
		font-weight: 500;
		color: var(--text-strong);
	}

	.stack {
		font-size: 0.75rem;
		color: var(--text-muted);
	}

	.desc {
		margin: 0.2rem 0 0;
		font-size: 0.8rem;
		line-height: 1.5;
		color: var(--text-body);
	}

	.side {
		flex-shrink: 0;
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 0.35rem;
	}

	.date {
		font-size: 0.75rem;
		color: var(--text-muted);
		font-variant-numeric: tabular-nums;
	}

	.links {
		display: flex;
		gap: 0.25rem;
	}

	a {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		padding: 0.2rem 0.45rem;
		border-radius: 6px;
		font-size: 0.75rem;
		font-weight: 500;
		color: var(--text);
		text-decoration: none;
		transition:
			background 0.18s ease,
			color 0.18s ease;
	}

	a:hover {
		background: var(--hover-bg);
		color: var(--text-strong);
	}

	svg {
		width: 0.85rem;
		height: 0.85rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	@media (max-width: 480px) {
		.row {
			flex-direction: column;
			gap: 0.5rem;
		}

		.side {
			flex-direction: row;
			align-items: center;
			justify-content: space-between;
		}
	}
</style>
