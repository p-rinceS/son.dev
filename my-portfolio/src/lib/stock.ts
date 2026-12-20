/** Shapes shared by the /api/stock endpoint and the StockChart component. */

/** The range buttons above the chart, in display order. */
export const RANGES = [
	{ id: '1w', label: '1W', phrase: 'past week' },
	{ id: '1m', label: '1M', phrase: 'past month' },
	{ id: '3m', label: '3M', phrase: 'past 3 months' },
	{ id: '5y', label: '5Y', phrase: 'past 5 years' },
	{ id: 'max', label: 'MAX', phrase: 'all time' }
] as const;

export type StockRange = (typeof RANGES)[number]['id'];

/** How far apart the points are: short ranges use intraday prices. */
export type StockInterval = '15m' | '1h' | '1d' | '1wk';

export type StockPoint = {
	time: number; // unix seconds, start of the 15 min / hour / day / week
	open: number;
	high: number;
	low: number;
	close: number;
	volume: number;
};

export type StockResponse = {
	symbol: string;
	name: string;
	currency: string;
	price: number;
	marketTime: number; // unix seconds of the latest price
	timezone: string; // the exchange's time zone, for intraday labels
	range: StockRange;
	interval: StockInterval;
	points: StockPoint[];
};
