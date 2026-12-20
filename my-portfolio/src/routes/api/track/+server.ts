// Receives visit events from the site (see #lib/track.ts) and stores them for /stats.
// Always answers 204, so a failure here never shows up for a visitor.

import { env } from 'cloudflare:workers';
import {
	AUTH_COOKIE,
	TABS,
	isBot,
	isSignedIn,
	recordEvent,
	sourceOf,
	visitorId,
	type EventKind
} from '#lib/server/stats.ts';
import type { RequestHandler } from './$types';

const KINDS: EventKind[] = ['view', 'tab', 'link', 'leave'];
const SESSION = /^[A-Za-z0-9-]{8,64}$/;

/** Location fields Cloudflare adds to each request. */
interface RequestGeo {
	country?: string;
	region?: string;
	city?: string;
}

export const POST: RequestHandler = async ({ request, cookies, getClientAddress, url }) => {
	const done = new Response(null, { status: 204 });
	const db = env.DB;
	if (!db) return done;

	const userAgent = request.headers.get('user-agent') ?? '';
	if (isBot(userAgent)) return done;

	// Your own visits while signed in to /stats aren't counted.
	if (await isSignedIn(cookies.get(AUTH_COOKIE), env.ADMIN_PASSWORD)) return done;

	let body: Record<string, unknown>;
	try {
		body = JSON.parse(await request.text());
	} catch {
		return done;
	}

	const session = typeof body.s === 'string' ? body.s : '';
	const kind = body.k as EventKind;
	if (!SESSION.test(session) || !KINDS.includes(kind)) return done;

	let target: string | null = null;
	if (kind === 'view' || kind === 'tab') {
		if (!TABS.includes(body.t as (typeof TABS)[number])) return done;
		target = body.t as string;
	} else if (kind === 'link') {
		if (typeof body.t !== 'string' || !body.t) return done;
		target = body.t.slice(0, 120);
	}

	const geo = (request as Request & { cf?: RequestGeo }).cf;
	let ip = 'unknown';
	try {
		ip = getClientAddress();
	} catch {
		// not available in every environment
	}

	try {
		await recordEvent(db, {
			session,
			kind,
			target,
			source:
				kind === 'view'
					? sourceOf(
							typeof body.ref === 'string' ? body.ref : null,
							typeof body.r === 'string' ? body.r : null,
							url.hostname
						)
					: undefined,
			visitor: await visitorId(ip, userAgent, env.ADMIN_PASSWORD ?? ''),
			country: geo?.country ?? request.headers.get('cf-ipcountry'),
			region: geo?.region ?? null,
			city: geo?.city ?? null,
			userAgent
		});
	} catch (error) {
		console.error('track: could not record event', error);
	}
	return done;
};
