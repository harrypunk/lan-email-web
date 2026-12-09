import type { LocalUser } from "@lan-mail/email-core";
import { queryOptions, useQuery } from "@tanstack/react-query";
import * as v from "valibot";
import type { FetchImplementation } from "./http";
import { HttpRequestError } from "./http";

export const SESSION_QUERY_KEY = ["auth", "session"] as const;
const SESSION_STALE_MS = 15_000;

const localUserSchema = v.object({
	id: v.string(),
	email: v.nullable(v.string()),
	displayName: v.nullable(v.string()),
}) satisfies v.GenericSchema<LocalUser>;
const sessionResponseSchema = v.object({ user: localUserSchema });

export function sessionQueryOptions() {
	return queryOptions({
		queryKey: SESSION_QUERY_KEY,
		queryFn: () => readSession(),
		staleTime: SESSION_STALE_MS,
		retry: false,
	});
}

export function useSession() {
	return useQuery(sessionQueryOptions());
}

export async function readSession(
	requestFetch: FetchImplementation = globalThis.fetch,
): Promise<LocalUser | null> {
	const response = await requestFetch("/auth/session", {
		headers: { accept: "application/json" },
		credentials: "same-origin",
	});
	if (response.status === 401) {
		return null;
	}
	if (!response.ok) {
		throw new HttpRequestError(response.status);
	}

	const body: unknown = await response.json();
	const session = v.safeParse(sessionResponseSchema, body);
	if (!session.success) {
		throw new Error("Invalid session response.");
	}
	return session.output.user;
}
