import { hasNonBlankText } from "@email-core/server/validation";
import type { Configuration, IDToken } from "openid-client";
import {
	authorizationCodeGrant,
	buildAuthorizationUrl,
	calculatePKCECodeChallenge,
	customFetch,
	discovery,
	randomNonce,
	randomPKCECodeVerifier,
	randomState,
} from "openid-client";

const LOGIN_TTL_MS = 10 * 60 * 1000;

export interface OidcIdentityConfig {
	issuer: string;
	clientId: string;
	clientSecret?: string;
	redirectUri: string;
}

export interface OidcIdentityDependencies {
	fetch?: typeof fetch;
	now?: () => Date;
}

export interface LoginTransaction {
	state: string;
	nonce: string;
	codeVerifier: string;
	expiresAt: Date;
}

export interface IdentityLogin {
	authorizationUrl: string;
	transaction: LoginTransaction;
}

export interface IdentityClaims {
	subject: string;
	email: string | null;
	name: string | null;
}

export interface IdentityProvider {
	readonly issuer: string;
	beginLogin(): Promise<IdentityLogin>;
	completeLogin(
		callbackUrl: string,
		transaction: LoginTransaction,
	): Promise<IdentityClaims>;
}

export enum IdentityProviderErrorCode {
	InvalidConfiguration = 1,
	DiscoveryFailed = 2,
	LoginExpired = 3,
	LoginFailed = 4,
}

export class IdentityProviderError extends Error {
	constructor(readonly code: IdentityProviderErrorCode) {
		super();
		this.name = "IdentityProviderError";
	}
}

export class OidcIdentityProvider implements IdentityProvider {
	private constructor(
		private readonly config: OidcIdentityConfig,
		private readonly configuration: Configuration,
		private readonly now: () => Date,
	) {}

	get issuer(): string {
		return this.config.issuer;
	}

	static discover(
		config: OidcIdentityConfig,
		dependencies: OidcIdentityDependencies = {},
	): Promise<OidcIdentityProvider> {
		return isValidConfiguration(config)
			? discoverConfiguration(config, dependencies)
					.then(
						(configuration) =>
							new OidcIdentityProvider(
								config,
								configuration,
								dependencies.now ?? (() => new Date()),
							),
					)
					.catch(() =>
						rejectIdentity(IdentityProviderErrorCode.DiscoveryFailed),
					)
			: rejectIdentity(IdentityProviderErrorCode.InvalidConfiguration);
	}

	async beginLogin(): Promise<IdentityLogin> {
		const codeVerifier = randomPKCECodeVerifier();
		const codeChallenge = await calculatePKCECodeChallenge(codeVerifier);
		const state = randomState();
		const nonce = randomNonce();
		const authorizationUrl = buildAuthorizationUrl(this.configuration, {
			redirect_uri: this.config.redirectUri,
			scope: "openid profile email",
			state,
			nonce,
			code_challenge: codeChallenge,
			code_challenge_method: "S256",
		}).href;
		return {
			authorizationUrl,
			transaction: {
				state,
				nonce,
				codeVerifier,
				expiresAt: new Date(this.now().getTime() + LOGIN_TTL_MS),
			},
		};
	}

	completeLogin(
		callbackUrl: string,
		transaction: LoginTransaction,
	): Promise<IdentityClaims> {
		return transaction.expiresAt.getTime() > this.now().getTime()
			? Promise.resolve()
					.then(() =>
						authorizationCodeGrant(this.configuration, new URL(callbackUrl), {
							expectedState: transaction.state,
							expectedNonce: transaction.nonce,
							pkceCodeVerifier: transaction.codeVerifier,
							idTokenExpected: true,
						}),
					)
					.then(
						(tokens) =>
							tokens.claims() ??
							rejectIdentity(IdentityProviderErrorCode.LoginFailed),
					)
					.then(toIdentityClaims)
					.catch(() => rejectIdentity(IdentityProviderErrorCode.LoginFailed))
			: rejectIdentity(IdentityProviderErrorCode.LoginExpired);
	}
}

async function discoverConfiguration(
	config: OidcIdentityConfig,
	dependencies: OidcIdentityDependencies,
): Promise<Configuration> {
	const fetchImplementation = dependencies.fetch ?? globalThis.fetch;
	const configuration = await discovery(
		new URL(config.issuer),
		config.clientId,
		config.clientSecret,
		undefined,
		{
			timeout: 15,
			[customFetch]: (url, request) =>
				fetchImplementation(url, {
					...request,
					body: request.body as BunFetchRequestInit["body"],
				}),
		},
	);
	return configuration;
}

function toIdentityClaims(claims: IDToken): IdentityClaims {
	return {
		subject: claims.sub,
		email: stringClaim(claims.email),
		name: stringClaim(claims.name),
	};
}

function stringClaim(value: unknown): string | null {
	return typeof value === "string" ? value : null;
}

function isValidConfiguration(config: OidcIdentityConfig): boolean {
	return (
		URL.canParse(config.issuer) &&
		URL.canParse(config.redirectUri) &&
		hasNonBlankText(config.clientId)
	);
}

function rejectIdentity(code: IdentityProviderErrorCode): Promise<never> {
	return Promise.reject(new IdentityProviderError(code));
}
