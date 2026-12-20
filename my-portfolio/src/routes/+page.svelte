<script lang="ts">
	import { onMount } from 'svelte';
	import { fade, fly } from 'svelte/transition';
	import { initTheme, theme, toggleTheme } from '#lib/theme.svelte.ts';
	import { startTracking, trackTab } from '#lib/track.ts';
	import AboutMe from '#lib/components/AboutMe.svelte';
	import Coursework from '#lib/components/Coursework.svelte';
	import StockChart from '#lib/components/StockChart.svelte';
	import Projects from '#lib/components/Projects.svelte';
	import QuipBubble from '#lib/components/QuipBubble.svelte';
	import Timeline from '#lib/components/Timeline.svelte';
	import {
		academics,
		bio,
		companyLogos,
		hobbies,
		jobs,
		music,
		profile,
		projects
	} from '#lib/data/profile.ts';

	type Tab = 'about' | 'work' | 'projects' | 'academics';

	const tabs: { id: Tab; label: string }[] = [
		{ id: 'work', label: 'work' },
		{ id: 'projects', label: 'projects' },
		{ id: 'academics', label: 'academics' },
		{ id: 'about', label: 'about me' }
	];

	// 24×24 icon paths (Simple Icons), keyed by the link label in profile.ts.
	const icons: Record<string, string> = {
		GitHub:
			'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12',
		LinkedIn:
			'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 4.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z'
	};

	onMount(initTheme);

	let active = $state<Tab>('work');

	// Visit stats for /stats: the first view here, then each tab switch.
	onMount(() => startTracking(active));

	function select(tab: Tab) {
		if (tab === active) return;
		active = tab;
		trackTab(tab);
	}

	// While a tab fades out, take it out of the layout so only the incoming tab
	// sets the page height. Otherwise both count for a moment and the page
	// briefly grows, which can flash a scrollbar.
	function leaving(e: Event) {
		(e.currentTarget as HTMLElement).classList.add('leaving');
	}
</script>

<svelte:head>
	<title>{profile.name}</title>
</svelte:head>

<div class="sky" aria-hidden="true"></div>

<button
	class="theme-toggle"
	onclick={toggleTheme}
	aria-label={theme.dark ? 'Switch to light mode' : 'Switch to dark mode'}
	title={theme.dark ? 'Light mode' : 'Dark mode'}
>
	{#if theme.dark}
		<!-- Sun -->
		<svg viewBox="0 0 24 24" aria-hidden="true">
			<circle cx="12" cy="12" r="4" />
			<path
				d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
			/>
		</svg>
	{:else}
		<!-- Moon -->
		<svg viewBox="0 0 24 24" aria-hidden="true">
			<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z" />
		</svg>
	{/if}
</button>

<main class="page">
	<div class="column">
		<header class="header">
			<img class="avatar" src="/avatar.jpg" alt={profile.name} />

			<div class="intro">
				<div class="name-row">
					<h1>{profile.name}</h1>
					<QuipBubble quips={profile.quips} />
				</div>

				<div class="links">
					{#each profile.links as link (link.href)}
						<a
							href={link.href}
							target="_blank"
							rel="noopener noreferrer"
							aria-label={link.label}
							title={link.label}
						>
							<svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[link.label]} /></svg>
						</a>
					{/each}
				</div>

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

		<div class="content">
			{#key active}
				<section
					in:fly={{ y: 8, duration: 250, delay: 150 }}
					out:fade={{ duration: 150 }}
					onoutrostart={leaving}
				>
					{#if active === 'about'}
						<AboutMe {bio} {hobbies} {music} />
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
	/* The page scrolls (wheel, trackpad, touch, keyboard) but shows no scrollbar.
	   With no scrollbar taking up width, the centered column also can't jump
	   sideways between tabs that need scrolling and tabs that don't. */
	:global(html) {
		scrollbar-width: none; /* Firefox, and Chrome/Edge 121+ */
	}

	:global(html::-webkit-scrollbar) {
		display: none; /* older Chrome, Safari */
	}

	/* Sky band across the top of the page; it scrolls away with the header.
	   Fully visible for the first quarter, then fades out by about the middle
	   of the header, so the content below sits on plain background. */
	.sky {
		position: absolute;
		inset: 0 0 auto 0;
		height: 240px;
		z-index: 0;
		background: url('/sky.webp') center 30% / cover no-repeat;
		--fade: linear-gradient(to bottom, #000 0%, #000 25%, rgba(0, 0, 0, 0.35) 65%, transparent 100%);
		-webkit-mask-image: var(--fade);
		mask-image: var(--fade);
		pointer-events: none;
		transition: filter 0.3s ease;
	}

	/* Dim the sky at night so it doesn't glare against the dark page. */
	:global([data-theme='dark']) .sky {
		filter: brightness(0.45) saturate(0.85);
	}

	.page {
		position: relative;
		z-index: 1;
		min-height: 100dvh;
		display: flex;
		justify-content: center;
		padding: 7.5rem 1.5rem 0;
		/* Safety net: nothing should ever make the page scroll sideways. */
		overflow-x: clip;
	}

	/* Round button fixed in the top-right corner, over the sky. */
	.theme-toggle {
		position: fixed;
		top: 1rem;
		right: 1rem;
		z-index: 2;
		width: 36px;
		height: 36px;
		display: grid;
		place-items: center;
		border: 1px solid var(--border);
		border-radius: 50%;
		background: color-mix(in srgb, var(--surface) 70%, transparent);
		backdrop-filter: blur(8px);
		color: var(--text-strong);
		cursor: pointer;
		transition: background 0.18s ease;
	}

	.theme-toggle:hover {
		background: var(--surface);
	}

	.theme-toggle svg {
		width: 18px;
		height: 18px;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.75;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.column {
		width: min(768px, 100%);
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
		font-size: 1.75rem;
		font-weight: 800;
		line-height: 1.15;
		letter-spacing: -0.025em;
		color: var(--text-strong);
	}

	/* Name with the quip bubble beside it; the bubble drops below on narrow screens. */
	.name-row {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.4rem 0.85rem;
	}

	/* GitHub / LinkedIn icons under the name. */
	.links {
		display: flex;
		gap: 0.25rem;
		margin: 0.35rem 0 0 -0.3rem; /* pull left so the first icon lines up with the text */
	}

	.links a {
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		border-radius: 6px;
		color: var(--text-muted);
		transition:
			background 0.18s ease,
			color 0.18s ease;
	}

	.links a:hover {
		background: var(--hover-bg);
		color: var(--text-strong);
		text-decoration: none;
	}

	.links svg {
		width: 17px;
		height: 17px;
		fill: currentColor;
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

	/* The page itself scrolls; this just holds the current tab. clip hides the
	   few px the incoming tab overhangs while it slides up, without adding a
	   scroll area of its own. */
	.content {
		position: relative;
		display: grid;
		align-content: start;
		overflow: clip;
		overflow-clip-margin: 4px; /* don't shave focus rings */
		padding-bottom: 4rem;
	}

	section {
		grid-area: 1 / 1;
		min-width: 0;
	}

	/* The outgoing tab, pinned on top while it fades so it takes no space. */
	section:global(.leaving) {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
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
		.sky {
			height: 180px;
		}

		.page {
			padding-top: 4.5rem;
			padding-inline: 1.25rem;
		}

		/* Photo on top, then name, bubble, icons and tabs, each with the
		   full width of the screen. */
		.header {
			flex-direction: column;
			align-items: flex-start;
			gap: 0.9rem;
			margin-bottom: 1.75rem;
		}

		.avatar {
			width: 76px;
			height: 76px;
		}

		.intro {
			width: 100%;
		}

		/* Tabs centered across the screen instead of lined up with the name. */
		.tabs {
			justify-content: center;
			margin-left: 0;
		}
	}
</style>
