const noStoreHeaders = { "cache-control": "no-store" };

export function noStoreJson(value: unknown): Response {
	return Response.json(value, { headers: noStoreHeaders });
}

export function noStoreEmpty(status: number): Response {
	return new Response(null, { status, headers: noStoreHeaders });
}
