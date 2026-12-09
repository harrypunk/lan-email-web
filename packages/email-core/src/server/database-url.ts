export interface ParsedDatabaseUrl {
	driver: string;
	url: URL;
	useTls: boolean;
}

export function parseDatabaseUrl(source: string): ParsedDatabaseUrl {
	if (!URL.canParse(source)) {
		throw new Error("Database URL must be valid.");
	}
	const url = new URL(source);
	return {
		driver: url.protocol.slice(0, -1),
		url,
		useTls: readTlsSetting(url),
	};
}

export function sqliteDatabasePath(url: URL): string {
	if (url.host || url.username || url.password || url.search || url.hash) {
		throw new Error("SQLite database URLs must contain only a file path.");
	}
	if (url.pathname.length === 0) {
		throw new Error("SQLite database URL must include a file path.");
	}
	return url.pathname;
}

export function databaseConnectionUrl(url: URL): URL {
	const connectionUrl = new URL(url.href);
	connectionUrl.searchParams.delete("tls");
	return connectionUrl;
}

function readTlsSetting(url: URL): boolean {
	const value = url.searchParams.get("tls");
	if (value === null || value === "false") {
		return false;
	}
	if (value === "true") {
		return true;
	}
	throw new Error("Database URL tls must be true or false.");
}
