<script lang="ts">
	import type { Artist, Hobby } from '#lib/data/profile.ts';

	let { bio, hobbies, music }: { bio: string[]; hobbies: Hobby[]; music: Artist[] } = $props();
</script>

<section class="block">
	<h2>About Me</h2>
	{#each bio as paragraph, i (i)}
		<p>{paragraph}</p>
	{/each}
	{#if hobbies.length}
		<p class="lead-in">some stuff i love talking about:</p>
		<ul class="hobby-list">
			{#each hobbies as hobby (hobby.name)}
				<li>{hobby.name.toLowerCase()}</li>
			{/each}
		</ul>
	{/if}
</section>

{#if music.length}
	<section class="block">
		<h2>what im listening to</h2>
		<!-- Photo cards: 6 across on wide screens, 3 on phones. -->
		<ul class="artists">
			{#each music as artist (artist.name)}
				<li class="artist">
					{#if artist.image}
						<img src={artist.image} alt="" loading="lazy" />
					{:else}
						<span class="photo-placeholder" aria-hidden="true">{artist.name[0]}</span>
					{/if}
					<span class="artist-name">{artist.name}</span>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	.block + .block {
		margin-top: 2rem;
	}

	/* Small uppercase labels, matching the semester labels on Academics. */
	h2 {
		margin: 0 0 0.6rem;
		font-size: 0.75rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--text-muted);
	}

	p {
		margin: 0 0 1rem;
		font-size: 0.95rem;
		line-height: 1.7;
		color: var(--text-body);
	}

	p:last-child {
		margin-bottom: 0;
	}

	/* The line right above the hobby list sits close to it. */
	p.lead-in {
		margin-bottom: 0.25rem;
	}

	.hobby-list {
		margin: 0;
		padding-left: 1.25rem;
		font-size: 0.95rem;
		line-height: 1.7;
		color: var(--text-body);
	}

	.hobby-list li::marker {
		color: var(--text-muted);
	}

	.artists {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(6, 1fr);
		gap: 0.75rem;
	}

	.artist {
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
		padding: 0.5rem 0.5rem 0.6rem;
		border: 1px solid var(--border);
		border-radius: 12px;
		background: var(--surface);
		transition: transform 0.18s ease;
	}

	.artist:hover {
		transform: translateY(-2px);
	}

	.artist img,
	.photo-placeholder {
		width: 100%;
		aspect-ratio: 1;
		border-radius: 8px;
		object-fit: cover;
		display: block;
	}

	.photo-placeholder {
		display: grid;
		place-items: center;
		background: var(--hover-bg);
		font-size: 1.5rem;
		font-weight: 600;
		color: var(--text-muted);
	}

	.artist-name {
		font-size: 0.8rem;
		font-weight: 500;
		line-height: 1.3;
		text-align: center;
		color: var(--text-strong);
	}

	@media (max-width: 560px) {
		.artists {
			grid-template-columns: repeat(3, 1fr);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.artist {
			transition: none;
		}

		.artist:hover {
			transform: none;
		}
	}
</style>
