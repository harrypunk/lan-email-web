import type { Configuration } from "openid-client";
import {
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

export interface IdentityProvider {
	beginLogin(): Promise<IdentityLogin>;
}

export enum IdentityProviderErrorCode {
	InvalidConfiguration = 1,
	DiscoveryFailed = 2,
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

	static discover(
		config: OidcIdentityConfig,
		dependencies: OidcIdentityDependencies = {},
	): Promise<OidcIdentityProvider> {
		return isValidConfiguration(config)
			? Promise.resolve()
					.then(() =>
						discovery(
							new URL(config.issuer),
							config.clientId,
							config.clientSecret,
							undefined,
							{
								timeout: 15,
								[customFetch]: (url, request) =>
									(dependencies.fetch ?? globalThis.fetch)(url, {
										...request,
										body: request.body as BunFetchRequestInit["body"],
									}),
							},
						),
					)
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
}

function isValidConfiguration(config: OidcIdentityConfig): boolean {
	return (
		URL.canParse(config.issuer) &&
		URL.canParse(config.redirectUri) &&
		config.clientId.trim().length > 0
	);
}

function rejectIdentity(code: IdentityProviderErrorCode): Promise<never> {
	return Promise.reject(new IdentityProviderError(code));
}
