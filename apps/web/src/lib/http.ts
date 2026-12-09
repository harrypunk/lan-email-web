export type FetchImplementation = (
	...args: Parameters<typeof fetch>
) => ReturnType<typeof fetch>;

export class HttpRequestError extends Error {
	constructor(readonly status: number) {
		super();
		this.name = "HttpRequestError";
	}
}
