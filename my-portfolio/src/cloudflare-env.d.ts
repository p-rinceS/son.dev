// Types for the bindings in cloudflare.config.ts, read through `cloudflare:workers`.
// Only the parts of the D1 API this site uses are declared.

interface D1Result<T = Record<string, unknown>> {
	results: T[];
}

interface D1PreparedStatement {
	bind(...values: unknown[]): D1PreparedStatement;
	all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
	first<T = Record<string, unknown>>(): Promise<T | null>;
	run(): Promise<unknown>;
}

interface D1Database {
	prepare(query: string): D1PreparedStatement;
	batch(statements: D1PreparedStatement[]): Promise<unknown[]>;
	exec(query: string): Promise<unknown>;
}

declare module 'cloudflare:workers' {
	export const env: {
		DB?: D1Database;
		ADMIN_PASSWORD?: string;
	};
}
