/**
 * Interactive OAuth-only Phase 0 smoke test for Microsoft Outlook.
 *
 * Requires a Microsoft Web app registration whose account audience and exact
 * redirect URI include this test. Only the operator registering the application
 * needs Azure/app-registration access; personal Outlook.com mailbox users do not
 * need a business account or tenant administration access.
 *
 * Required environment:
 *   MICROSOFT_CLIENT_ID - Application (client) ID.
 *   MICROSOFT_TENANT    - common, consumers, organizations, or a tenant ID.
 *
 * Optional environment:
 *   MICROSOFT_CLIENT_SECRET - Confidential Web client secret.
 *   MICROSOFT_REDIRECT_URI  - IPv4 loopback callback; defaults below.
 *
 * Discovers Microsoft metadata, starts a loopback callback server, prints an
 * authorization URL, exchanges the returned code, and refreshes once. Only status,
 * scopes, and expiry timestamps are reported. Codes and tokens are never printed
 * or persisted. See docs/microsoft-oauth.md for provider references.
 */
import type { CompleteAuthorizationInput } from "@email-core/server";
import {
	AuthorizationCodeFlow,
	InMemoryOAuthTransactionStore,
	OAuthAuthorizationError,
	OAuthProviderError,
	OAuthTransactionError,
} from "@email-core/server";
import { MicrosoftOpenIdClientProvider } from "@email-core/server/oauth/microsoft-openid-client";

const DEFAULT_REDIRECT_URI = "http://127.0.0.1:8787/oauth/microsoft/callback";
const LOCAL_USER_ID = "microsoft-phase0-user";
const CALLBACK_WAIT_MS = 10 * 60 * 1000;

class CliError extends Error {}

async function main() {
	const redirectUri = Bun.env.MICROSOFT_REDIRECT_URI ?? DEFAULT_REDIRECT_URI;
	const callbackUrl = parseLoopbackRedirect(redirectUri);
	const provider = await MicrosoftOpenIdClientProvider.discover({
		clientId: requiredEnv("MICROSOFT_CLIENT_ID"),
		clientSecret: Bun.env.MICROSOFT_CLIENT_SECRET,
		tenant: requiredEnv("MICROSOFT_TENANT"),
		redirectUri,
	});
	const flow = new AuthorizationCodeFlow({
		provider,
		transactions: new InMemoryOAuthTransactionStore(),
	});

	let receiveCallback!: (url: URL) => void;
	let rejectCallback!: (error: Error) => void;
	const callbackReceived = new Promise<URL>((resolve, reject) => {
		receiveCallback = resolve;
		rejectCallback = reject;
	});
	const server = Bun.serve({
		hostname: callbackUrl.hostname,
		port: Number(callbackUrl.port),
		fetch(request) {
			const url = new URL(request.url);
			if (url.pathname !== callbackUrl.pathname) {
				return new Response("Not found", { status: 404 });
			}
			receiveCallback(url);
			return new Response(
				"Authorization received. Return to the terminal. You can close this window.",
				{ headers: { "content-type": "text/plain; charset=utf-8" } },
			);
		},
	});
	const waitTimeout = setTimeout(
		() =>
			rejectCallback(
				new CliError("Timed out waiting for the Microsoft callback."),
			),
		CALLBACK_WAIT_MS,
	);

	try {
		const pending = await flow.start({ userId: LOCAL_USER_ID });
		console.log(
			`\nOpen this Microsoft authorization URL:\n${pending.authorizationUrl}\n`,
		);
		console.log(`Waiting for a callback at ${redirectUri} ...`);

		const callback = await callbackReceived;
		const result = await flow.complete(callbackInput(callback));
		console.log("✓ Authorization and code exchange succeeded");
		console.log(`Granted scopes: ${result.tokens.scopes.join(" ")}`);
		console.log(
			`Access token expires at: ${result.tokens.expiresAt.toISOString()}`,
		);

		const refreshToken = result.tokens.refreshToken;
		if (!refreshToken) {
			throw new CliError(
				"No refresh token was returned. Check offline_access consent.",
			);
		}
		const refreshed = await provider.refreshAccessToken({
			refreshToken,
			grantedScopes: result.tokens.scopes,
		});
		console.log("✓ Access-token refresh succeeded");
		console.log(
			`Refreshed access token expires at: ${refreshed.expiresAt.toISOString()}`,
		);
		console.log("Tokens were kept in memory only and are now being discarded.");
	} finally {
		clearTimeout(waitTimeout);
		server.stop(true);
	}
}

function callbackInput(callback: URL): CompleteAuthorizationInput {
	const expectedUserId = LOCAL_USER_ID;
	const state = callback.searchParams.get("state") ?? "";
	const error = callback.searchParams.get("error");
	if (error) {
		return { expectedUserId, state, error };
	}
	return {
		expectedUserId,
		state,
		code: callback.searchParams.get("code") ?? "",
	};
}

function requiredEnv(name: string): string {
	const value = Bun.env[name];
	if (!value) {
		throw new CliError(`Missing required environment variable: ${name}`);
	}
	return value;
}

function parseLoopbackRedirect(value: string): URL {
	const url = new URL(value);
	if (url.protocol !== "http:" || url.hostname !== "127.0.0.1" || !url.port) {
		throw new CliError(
			"Use an explicit http://127.0.0.1:<port>/... redirect URI for this CLI proof.",
		);
	}
	return url;
}

function reportError(error: unknown): void {
	if (error instanceof CliError) {
		console.error(`Proof failed: ${error.message}`);
	} else if (
		error instanceof OAuthAuthorizationError ||
		error instanceof OAuthProviderError ||
		error instanceof OAuthTransactionError
	) {
		console.error(`Proof failed: ${error.message}`);
	} else {
		console.error(
			`Proof failed: ${error instanceof Error ? error.name : "Unknown error"}`,
		);
	}
	process.exitCode = 1;
}

try {
	await main();
} catch (error) {
	reportError(error);
}
