import { error, json } from '@sveltejs/kit';
import {
	RANGES,
	type StockInterval,
	type StockPoint,
	type StockRange,
	type StockResponse
} from '#lib/stock.ts';
import type { RequestHandler } from './$types';

/**
 * Price history for Motorola Solutions (MSI) from Yahoo Finance, for one of
 * the chart's ranges (?range=1w|1m|3m|5y|max, default max). Fetched on the
 * server because Yahoo blocks browser requests from other sites (CORS), and
 * cached for a minute per range so every visitor doesn't trigger a new request.
 */

const SYMBOL = 'MSI';
const CACHE_MS = 60_000;

// Shorter ranges use finer prices so they still have plenty of points.
const QUERIES: Record<StockRange, { interval: StockInterval; query: () => string }> = {
	'1w': { interval: '15m', query: () => 'range=5d&interval=15m' },
	'1m': { interval: '1h', query: () => 'range=1mo&interval=1h' },
	'3m': { interval: '1d', query: () => 'range=3mo&interval=1d' },
	'5y': { interval: '1d', query: () => 'range=5y&interval=1d' },
	max: {
		interval: '1wk',
		query: () => `period1=0&period2=${Math.floor(Date.now() / 1000)}&interval=1wk`
	}
};

const cache = new Map<StockRange, { at: number; data: StockResponse }>();

const round = (n: number) => Math.round(n * 100) / 100;

async function load(fetchFn: typeof fetch, range: StockRange): Promise<StockResponse> {
	const { interval, query } = QUERIES[range];
	const url = `https://query1.finance.yahoo.com/v8/finance/chart/${SYMBOL}?${query()}`;
	const res = await fetchFn(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
	if (!res.ok) throw new Error(`Yahoo Finance responded ${res.status}`);

	const body = await res.json();
	const result = body?.chart?.result?.[0];
	if (!result) throw new Error('Unexpected Yahoo Finance response');

	const { meta, timestamp = [], indicators } = result;
	const quote = indicators?.quote?.[0] ?? {};

	const points: StockPoint[] = [];
	for (let i = 0; i < timestamp.length; i++) {
		const close = quote.close?.[i];
		if (close == null) continue;
		const point = {
			time: timestamp[i],
			open: round(quote.open?.[i] ?? close),
			high: round(quote.high?.[i] ?? close),
			low: round(quote.low?.[i] ?? close),
			close: round(close),
			volume: quote.volume?.[i] ?? 0
		};
		// The chart needs strictly increasing times; Yahoo sometimes repeats the
		// latest period as an extra row, so keep the later one.
		if (points.length && point.time <= points[points.length - 1].time) {
			points[points.length - 1] = { ...point, time: points[points.length - 1].time };
		} else {
			points.push(point);
		}
	}

	return {
		symbol: meta.symbol ?? SYMBOL,
		name: meta.longName ?? 'Motorola Solutions, Inc.',
		currency: meta.currency ?? 'USD',
		price: round(meta.regularMarketPrice ?? points[points.length - 1]?.close ?? 0),
		marketTime: meta.regularMarketTime ?? Math.floor(Date.now() / 1000),
		timezone: meta.exchangeTimezoneName ?? 'America/New_York',
		range,
		interval,
		points
	};
}

export const GET: RequestHandler = async ({ fetch, setHeaders, url }) => {
	const param = url.searchParams.get('range') ?? 'max';
	if (!RANGES.some((r) => r.id === param)) error(400, `Unknown range "${param}"`);
	const range = param as StockRange;

	let entry = cache.get(range);
	if (!entry || Date.now() - entry.at > CACHE_MS) {
		try {
			entry = { at: Date.now(), data: await load(fetch, range) };
			cache.set(range, entry);
		} catch (e) {
			// Serve the last good copy rather than nothing, if we have one.
			if (!entry) error(502, e instanceof Error ? e.message : 'Could not load stock data');
		}
	}
	setHeaders({ 'cache-control': 'public, max-age=60' });
	return json(entry.data);
};
