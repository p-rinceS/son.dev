<script lang="ts">
	import { fade, fly } from 'svelte/transition';
	import Coursework from '#lib/components/Coursework.svelte';
	import StockChart from '#lib/components/StockChart.svelte';
	import Projects from '#lib/components/Projects.svelte';
	import Timeline from '#lib/components/Timeline.svelte';
	import { academics, bio, companyLogos, jobs, profile, projects } from '#lib/data/profile.ts';

	type Tab = 'about' | 'work' | 'projects' | 'academics';

	const tabs: { id: Tab; label: string }[] = [
		{ id: 'about', label: 'home' },
		{ id: 'work', label: 'work' },
		{ id: 'projects', label: 'projects' },
		{ id: 'academics', label: 'academics' }
	];

	let active = $state<Tab>('about');
	let content: HTMLDivElement;

	// True while the old tab fades out and the new one slides in. During that
	// moment both overlap and the new one sits a few px lower, which can make
	// the content look taller than it is, so scrolling is turned off until it settles.
	let switching = $state(false);

	function select(tab: Tab) {
		if (tab === active) return;
		switching = true;
		active = tab;
		content.scrollTo({ top: 0 });
	}
</script>

<svelte:head>
	<title>{profile.name}</title>
</svelte:head>

<main class="page">
	<div class="column">
		<header class="header">
			<img class="avatar" src="/avatar.jpg" alt={profile.name} />

			<div class="intro">
				<h1>{profile.name}</h1>
				<p class="quip">{profile.quip}</p>

				<nav class="tabs" aria-label="Sections">
					{#each tabs as tab (tab.id)}
						<button
							class={['tab', active === tab.id && 'active']}
							data-label={tab.label}
							aria-pressed={active === tab.id}
							onclick={() => select(tab.id)}
						>
							{tab.label}
						</button>
					{/each}
				</nav>
			</div>
		</header>

		<!-- Only this area scrolls, and only if a tab's content is taller than the screen. -->
		<div class={['content', switching && 'switching']} bind:this={content}>
			{#key active}
				<section
					in:fly={{ y: 8, duration: 250, delay: 150 }}
					out:fade={{ duration: 150 }}
					onintroend={() => (switching = false)}
				>
					{#if active === 'about'}
						{#each bio as paragraph, i (i)}
							<p>{paragraph}</p>
						{/each}
						<p>
							You can find my code on <a href={profile.links[0].href}>{profile.links[0].label}</a>, or
							say hello on <a href={profile.links[1].href}>{profile.links[1].label}</a>.
						</p>
					{:else if active === 'work'}
						<StockChart />
						<div class="spacer"></div>
						<Timeline {jobs} logos={companyLogos} />
					{:else if active === 'projects'}
						<Projects {projects} />
					{:else}
						<Coursework school={academics.school} degree={academics.degree} terms={academics.terms} />
					{/if}
				</section>
			{/key}
		</div>
	</div>
</main>

<style>
	:global(body) {
		overflow: hidden;
	}

	.page {
		height: 100dvh;
		display: flex;
		justify-content: center;
		padding: 3rem 1.5rem 0;
	}

	.column {
		width: min(768px, 100%);
		height: 100%;
		display: flex;
		flex-direction: column;
	}

	/* Photo on the left, name, quip and tabs to its right. */
	.header {
		display: flex;
		align-items: center;
		gap: 1.25rem;
		flex-shrink: 0;
		margin-bottom: 2rem;
	}

	.avatar {
		width: 112px;
		height: 112px;
		flex-shrink: 0;
		border-radius: 50%;
		object-fit: cover;
		border: 1px solid var(--border);
		display: block;
	}

	.intro {
		min-width: 0;
	}

	h1 {
		margin: 0;
		font-size: 1.35rem;
		font-weight: 600;
		letter-spacing: -0.01em;
		color: var(--text-strong);
	}

	.quip {
		margin: 0.1rem 0 0;
		font-size: 0.9rem;
		line-height: 1.5;
		color: var(--text-muted);
	}

	.tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
		margin: 0.5rem 0 0 -0.5rem; /* pull left so the first label lines up with the name */
	}

	/* A hidden bold copy of the label (::after) sets each tab's width to its
	   bold width, so switching the bold tab doesn't change any tab's size. */
	.tab {
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		padding: 0.25rem 0.5rem;
		border: none;
		border-radius: 6px;
		background: transparent;
		color: var(--text-muted);
		font: inherit;
		font-size: 0.875rem;
		font-weight: 500;
		text-transform: lowercase;
		cursor: pointer;
		transition:
			background 0.18s ease,
			color 0.18s ease;
	}

	.tab::after {
		content: attr(data-label);
		font-weight: 700;
		height: 0;
		overflow: hidden;
		visibility: hidden;
		pointer-events: none;
		user-select: none;
	}

	.tab:hover {
		background: var(--hover-bg);
		color: var(--text-strong);
	}

	.tab.active {
		font-weight: 700;
		color: var(--text-strong);
	}

	/* Takes the rest of the screen. Old and new sections share one grid cell,
	   so during a tab switch they overlap instead of stacking. */
	.content {
		flex: 1;
		min-height: 0;
		display: grid;
		align-content: start;
		overflow-y: auto;
		padding-bottom: 3rem;
		scrollbar-width: thin;
		scrollbar-color: rgba(9, 9, 11, 0.15) transparent;
	}

	.content.switching {
		overflow-y: hidden;
	}

	section {
		grid-area: 1 / 1;
		min-width: 0;
	}

	p {
		margin: 0 0 1rem;
		font-size: 0.95rem;
		line-height: 1.7;
		color: var(--text-body);
	}

	a {
		font-weight: 500;
		color: var(--text-strong);
		text-decoration: none;
	}

	a:hover {
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.spacer {
		height: 1.75rem;
	}

	@media (max-width: 480px) {
		.page {
			padding-top: 1.5rem;
		}

		.avatar {
			width: 80px;
			height: 80px;
		}
	}
</style>
