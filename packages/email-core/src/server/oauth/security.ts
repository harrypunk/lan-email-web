export interface OAuthSecurity {
	createState(): string;
	createCodeVerifier(): string;
	createCodeChallenge(codeVerifier: string): Promise<string>;
	hashState(state: string): Promise<string>;
}

export class WebCryptoOAuthSecurity implements OAuthSecurity {
	createState(): string {
		return randomBase64Url(32);
	}

	createCodeVerifier(): string {
		// 32 random bytes produce a 43-character verifier, within RFC 7636 limits.
		return randomBase64Url(32);
	}

	async createCodeChallenge(codeVerifier: string): Promise<string> {
		return sha256Base64Url(codeVerifier);
	}

	async hashState(state: string): Promise<string> {
		// Only this digest belongs in a persistent transaction record.
		return sha256Base64Url(state);
	}
}

function randomBase64Url(byteLength: number): string {
	const bytes = crypto.getRandomValues(new Uint8Array(byteLength));
	return Buffer.from(bytes).toString("base64url");
}

async function sha256Base64Url(value: string): Promise<string> {
	const input = new TextEncoder().encode(value);
	const digest = await crypto.subtle.digest("SHA-256", input);
	return Buffer.from(digest).toString("base64url");
}
