import { enhancedImages } from '@sveltejs/enhanced-img';
import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		enhancedImages(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// Builds a Cloudflare Worker: `npm run build` writes it to
			// .cloudflare/output, and /api/stock runs inside the Worker.
			// `npm run preview` runs it locally; `npm run deploy` ships it
			// (settings in wrangler.deploy.jsonc).
			adapter: adapter()
		})
	]
});
