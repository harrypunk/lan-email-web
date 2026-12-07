const DEFAULT_REQUEST_TIMEOUT_MS = 15_000;

export interface HttpRequest {
	method: "POST";
	url: string;
	headers: Readonly<Record<string, string>>;
	body: URLSearchParams;
	signal?: AbortSignal;
}

export interface HttpResponse {
	status: number;
	body: unknown;
}

/** Minimal transport port shared by provider adapters and straightforward to fake. */
export interface HttpClient {
	send(request: HttpRequest): Promise<HttpResponse>;
}

export class FetchHttpClient implements HttpClient {
	constructor(
		private readonly fetchImplementation: typeof fetch = globalThis.fetch,
		private readonly requestTimeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
	) {
		if (!Number.isFinite(requestTimeoutMs) || requestTimeoutMs <= 0) {
			throw new Error("HTTP request timeout must be a positive duration.");
		}
	}

	async send(request: HttpRequest): Promise<HttpResponse> {
		const deadline = AbortSignal.timeout(this.requestTimeoutMs);
		const signal = request.signal
			? AbortSignal.any([request.signal, deadline])
			: deadline;
		const response = await this.fetchImplementation(request.url, {
			method: request.method,
			headers: request.headers,
			body: request.body,
			signal,
		});
		const body: unknown = await response.json().catch(() => {
			if (signal.aborted) {
				throw signal.reason;
			}
			return null;
		});

		return { status: response.status, body };
	}
}
