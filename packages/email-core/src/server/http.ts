export interface HttpRequest {
	method: "POST";
	url: string;
	headers: Readonly<Record<string, string>>;
	body: URLSearchParams;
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
	) {}

	async send(request: HttpRequest): Promise<HttpResponse> {
		const response = await this.fetchImplementation(request.url, {
			method: request.method,
			headers: request.headers,
			body: request.body,
		});
		const body: unknown = await response.json().catch(() => null);

		return { status: response.status, body };
	}
}
