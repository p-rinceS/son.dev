// Visit tracking for /stats, stored in the D1 database bound as DB.
//
// One row in `sessions` per visit (a browser tab's session), holding where it came
// from and the device. One row in `events` per thing done during it: the first view,
// each tab switch and each outbound link click.
//
// No IP addresses are stored. `visitor` is a hash of IP + browser + the day, so one
// person counts once per day and can't be followed from one day to the next.

export const TABS = ['work', 'projects', 'academics', 'about'] as const;
export type EventKind = 'view' | 'tab' | 'link' | 'leave';

/** The time ranges /stats offers, in days (null = everything kept). */
export const RANGES = { '7d': 7, '30d': 30, '90d': 90, all: null } as const;
export type Range = keyof typeof RANGES;

/** Events older than this are deleted when /stats is opened. */
const RETENTION_DAYS = 400;

let schemaReady: Promise<unknown> | undefined;

/** Creates the tables on first use, once per Worker instance. */
export function ensureSchema(db: D1Database) {
	schemaReady ??= db
		.batch([
			db.prepare(
				`CREATE TABLE IF NOT EXISTS sessions (
					id TEXT PRIMARY KEY,
					visitor TEXT NOT NULL,
					started INTEGER NOT NULL,
					last INTEGER NOT NULL,
					landing TEXT,
					source TEXT,
					country TEXT,
					region TEXT,
					city TEXT,
					device TEXT,
					browser TEXT,
					os TEXT
				)`
			),
			db.prepare('CREATE INDEX IF NOT EXISTS sessions_started ON sessions(started)'),
			db.prepare(
				`CREATE TABLE IF NOT EXISTS events (
					id INTEGER PRIMARY KEY AUTOINCREMENT,
					session TEXT NOT NULL,
					ts INTEGER NOT NULL,
					kind TEXT NOT NULL,
					target TEXT
				)`
			),
			db.prepare('CREATE INDEX IF NOT EXISTS events_session ON events(session)'),
			db.prepare('CREATE INDEX IF NOT EXISTS events_ts ON events(ts)')
		])
		.catch((error) => {
			schemaReady = undefined; // retry on the next request
			throw error;
		});
	return schemaReady;
}

// ---------------------------------------------------------------- recording

export interface Visit {
	session: string;
	kind: EventKind;
	target: string | null;
	/** Only for 'view': where the visitor came from. */
	source?: string;
	visitor: string;
	country: string | null;
	region: string | null;
	city: string | null;
	userAgent: string;
}

export async function recordEvent(db: D1Database, v: Visit) {
	await ensureSchema(db);
	const now = Date.now();

	if (v.kind === 'leave') {
		await db.prepare('UPDATE sessions SET last = ? WHERE id = ?').bind(now, v.session).run();
		return;
	}

	const statements: D1PreparedStatement[] = [];
	if (v.kind === 'view') {
		const ua = parseUserAgent(v.userAgent);
		statements.push(
			db
				.prepare(
					`INSERT INTO sessions (id, visitor, started, last, landing, source, country, region, city, device, browser, os)
					 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
					 ON CONFLICT(id) DO UPDATE SET last = excluded.last`
				)
				.bind(
					v.session,
					v.visitor,
					now,
					now,
					v.target,
					v.source ?? 'direct',
					v.country,
					v.region,
					v.city,
					ua.device,
					ua.browser,
					ua.os
				)
		);
	} else {
		statements.push(db.prepare('UPDATE sessions SET last = ? WHERE id = ?').bind(now, v.session));
	}
	// Only log events for sessions that began with a view.
	statements.push(
		db
			.prepare(
				`INSERT INTO events (session, ts, kind, target)
				 SELECT ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM sessions WHERE id = ?)`
			)
			.bind(v.session, now, v.kind, v.target, v.session)
	);
	await db.batch(statements);
}

/** A per-day anonymous id: the same person gets a new one each day (UTC). */
export async function visitorId(ip: string, userAgent: string, salt: string) {
	const day = new Date().toISOString().slice(0, 10);
	return (await sha256(`${day}|${ip}|${userAgent}|${salt}`)).slice(0, 16);
}

const SOURCES: [RegExp, string][] = [
	[/(^|\.)google\./, 'Google'],
	[/(^|\.)(linkedin\.com|lnkd\.in)$/, 'LinkedIn'],
	[/(^|\.)github\.com$/, 'GitHub'],
	[/(^|\.)(t\.co|x\.com|twitter\.com)$/, 'X'],
	[/(^|\.)bing\.com$/, 'Bing'],
	[/(^|\.)duckduckgo\.com$/, 'DuckDuckGo'],
	[/(^|\.)reddit\.com$/, 'Reddit'],
	[/(^|\.)instagram\.com$/, 'Instagram'],
	[/(^|\.)facebook\.com$/, 'Facebook'],
	[/(^|\.)discord(app)?\.com$/, 'Discord']
];

/**
 * Names where a visit came from: a `?ref=` tag in the link if there is one,
 * otherwise the referring site. Visits from this site itself count as direct.
 */
export function sourceOf(ref: string | null, referrer: string | null, ownHost: string) {
	if (ref)
		return (
			ref
				.toLowerCase()
				.replace(/[^a-z0-9._-]/g, '')
				.slice(0, 40) || 'direct'
		);
	if (!referrer) return 'direct';
	let host: string;
	try {
		host = new URL(referrer).hostname.replace(/^www\./, '');
	} catch {
		return 'direct';
	}
	if (!host || host === ownHost.replace(/^www\./, '')) return 'direct';
	for (const [pattern, name] of SOURCES) if (pattern.test(host)) return name;
	return host.slice(0, 60);
}

export function isBot(userAgent: string) {
	return (
		!userAgent ||
		/bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|embedly|curl|wget|python|node-fetch/i.test(
			userAgent
		)
	);
}

function parseUserAgent(ua: string) {
	const device = /iPad|Tablet/i.test(ua)
		? 'tablet'
		: /Mobi|Android|iPhone/i.test(ua)
			? 'mobile'
			: 'desktop';
	const browser = /Edg\//.test(ua)
		? 'Edge'
		: /OPR\/|Opera/.test(ua)
			? 'Opera'
			: /Firefox|FxiOS/.test(ua)
				? 'Firefox'
				: /Chrome|CriOS/.test(ua)
					? 'Chrome'
					: /Safari/.test(ua)
						? 'Safari'
						: 'Other';
	const os = /iPhone|iPad|iPod/.test(ua)
		? 'iOS'
		: /Android/.test(ua)
			? 'Android'
			: /Windows/.test(ua)
				? 'Windows'
				: /Mac OS X|Macintosh/.test(ua)
					? 'macOS'
					: /CrOS/.test(ua)
						? 'ChromeOS'
						: /Linux/.test(ua)
							? 'Linux'
							: 'Other';
	return { device, browser, os };
}

// ---------------------------------------------------------------- sign-in

export const AUTH_COOKIE = 'stats_auth';

/** The cookie value for a signed-in owner: derived from the password, not the password. */
export async function authToken(password: string) {
	const key = await crypto.subtle.importKey(
		'raw',
		new TextEncoder().encode(password),
		{ name: 'HMAC', hash: 'SHA-256' },
		false,
		['sign']
	);
	const signature = await crypto.subtle.sign(
		'HMAC',
		key,
		new TextEncoder().encode('son.dev /stats v1')
	);
	return toHex(signature);
}

export async function isSignedIn(cookie: string | undefined, password: string | undefined) {
	if (!cookie || !password) return false;
	return safeEqual(cookie, await authToken(password));
}

/** Compares two strings in time that doesn't depend on where they differ. */
export async function safeEqual(a: string, b: string) {
	// Hashing first makes both sides the same length.
	const [x, y] = await Promise.all([sha256(a), sha256(b)]);
	let diff = 0;
	for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
	return diff === 0;
}

async function sha256(text: string) {
	return toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
}

function toHex(buffer: ArrayBuffer) {
	return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// ---------------------------------------------------------------- reading

export interface Count {
	label: string;
	n: number;
}

export interface SessionRow {
	id: string;
	visitor: string;
	started: number;
	last: number;
	landing: string | null;
	source: string | null;
	country: string | null;
	region: string | null;
	city: string | null;
	device: string | null;
	browser: string | null;
	os: string | null;
}

export interface RecentVisit extends SessionRow {
	steps: { ts: number; kind: EventKind; target: string | null }[];
}

export interface Stats {
	visits: number;
	visitors: number;
	avgSeconds: number | null;
	tabViews: number;
	/** Start time and visitor of every visit in the range, for the daily chart. */
	timeline: { started: number; visitor: string }[];
	sources: Count[];
	countries: Count[];
	devices: Count[];
	browsers: Count[];
	tabs: Count[];
	links: Count[];
	recent: RecentVisit[];
}

const TOP = 8;
const RECENT = 40;

export async function readStats(db: D1Database, since: number): Promise<Stats> {
	await ensureSchema(db);
	const cutoff = Date.now() - RETENTION_DAYS * 86_400_000;
	await db.batch([
		db.prepare('DELETE FROM events WHERE ts < ?').bind(cutoff),
		db.prepare('DELETE FROM sessions WHERE started < ?').bind(cutoff)
	]);

	const countBy = (column: string) =>
		db
			.prepare(
				`SELECT COALESCE(${column}, 'unknown') AS label, COUNT(*) AS n FROM sessions
				 WHERE started >= ? GROUP BY label ORDER BY n DESC LIMIT ${TOP}`
			)
			.bind(since)
			.all<Count>();

	const eventsBy = (kinds: string) =>
		db
			.prepare(
				`SELECT COALESCE(target, 'unknown') AS label, COUNT(*) AS n FROM events
				 WHERE ts >= ? AND kind IN (${kinds}) GROUP BY label ORDER BY n DESC LIMIT ${TOP}`
			)
			.bind(since)
			.all<Count>();

	const [summary, tabViews, timeline, sources, countries, devices, browsers, tabs, links, recent] =
		await Promise.all([
			db
				.prepare(
					`SELECT COUNT(*) AS visits, COUNT(DISTINCT visitor) AS visitors,
					        AVG(CASE WHEN last > started THEN last - started END) AS avg_ms
					 FROM sessions WHERE started >= ?`
				)
				.bind(since)
				.first<{ visits: number; visitors: number; avg_ms: number | null }>(),
			db
				.prepare(`SELECT COUNT(*) AS n FROM events WHERE ts >= ? AND kind IN ('view', 'tab')`)
				.bind(since)
				.first<{ n: number }>(),
			db
				.prepare('SELECT started, visitor FROM sessions WHERE started >= ? ORDER BY started')
				.bind(since)
				.all<{ started: number; visitor: string }>(),
			countBy('source'),
			countBy('country'),
			countBy('device'),
			countBy('browser'),
			eventsBy(`'view', 'tab'`),
			eventsBy(`'link'`),
			db
				.prepare(`SELECT * FROM sessions WHERE started >= ? ORDER BY started DESC LIMIT ${RECENT}`)
				.bind(since)
				.all<SessionRow>()
		]);

	const ids = recent.results.map((s) => s.id);
	const steps = ids.length
		? await db
				.prepare(
					`SELECT session, ts, kind, target FROM events
					 WHERE session IN (${ids.map(() => '?').join(', ')}) ORDER BY ts`
				)
				.bind(...ids)
				.all<{ session: string; ts: number; kind: EventKind; target: string | null }>()
		: { results: [] };

	return {
		visits: summary?.visits ?? 0,
		visitors: summary?.visitors ?? 0,
		avgSeconds: summary?.avg_ms == null ? null : Math.round(summary.avg_ms / 1000),
		tabViews: tabViews?.n ?? 0,
		timeline: timeline.results,
		sources: sources.results,
		countries: countries.results,
		devices: devices.results,
		browsers: browsers.results,
		tabs: tabs.results,
		links: links.results,
		recent: recent.results.map((s) => ({
			...s,
			steps: steps.results
				.filter((e) => e.session === s.id)
				.map(({ ts, kind, target }) => ({ ts, kind, target }))
		}))
	};
}
