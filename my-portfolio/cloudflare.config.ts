// Cloudflare settings for `npm run dev` and `npm run preview`. The deployed
// Worker reads wrangler.deploy.jsonc instead, so keep the bindings in sync.
import { bindings, defineConfig } from '@cloudflare/config';

export default defineConfig({
	worker: {
		name: 'son-dev',
		compatibilityDate: '2026-12-16',
		compatibilityFlags: ['nodejs_compat'],
		env: {
			// Visit log for /stats.
			DB: bindings.d1({ name: 'son-dev-stats' }),
			// Password for /stats (locally from .env).
			ADMIN_PASSWORD: bindings.secret()
		}
	}
});
