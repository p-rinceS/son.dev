// /stats: visit statistics behind the ADMIN_PASSWORD secret.

import { env } from 'cloudflare:workers';
import { fail, redirect } from '@sveltejs/kit';
import {
	AUTH_COOKIE,
	RANGES,
	authToken,
	isSignedIn,
	readStats,
	safeEqual,
	type Range
} from '#lib/server/stats.ts';
import type { Actions, PageServerLoad } from './$types';

const COOKIE_DAYS = 30;

export const load: PageServerLoad = async ({ cookies, url, setHeaders }) => {
	setHeaders({ 'cache-control': 'no-store', 'x-robots-tag': 'noindex' });

	const password = env.ADMIN_PASSWORD;
	if (!password) return { state: 'no-password' as const };
	if (!(await isSignedIn(cookies.get(AUTH_COOKIE), password))) {
		return { state: 'signed-out' as const };
	}
	if (!env.DB) return { state: 'no-database' as const };

	const param = url.searchParams.get('range');
	const range: Range = param && param in RANGES ? (param as Range) : '30d';
	const days = RANGES[range];
	const since = days === null ? 0 : Date.now() - days * 86_400_000;

	return { state: 'ok' as const, range, since, stats: await readStats(env.DB, since) };
};

export const actions: Actions = {
	login: async ({ request, cookies, url }) => {
		const password = env.ADMIN_PASSWORD;
		const given = (await request.formData()).get('password');
		if (!password || typeof given !== 'string' || !(await safeEqual(given, password))) {
			// Slows down guessing.
			await new Promise((resolve) => setTimeout(resolve, 800));
			return fail(401, { wrong: true });
		}
		cookies.set(AUTH_COOKIE, await authToken(password), {
			path: '/',
			httpOnly: true,
			secure: url.protocol === 'https:',
			sameSite: 'strict',
			maxAge: COOKIE_DAYS * 86_400
		});
		redirect(303, '/stats');
	},

	logout: async ({ cookies }) => {
		cookies.delete(AUTH_COOKIE, { path: '/' });
		redirect(303, '/stats');
	}
};
