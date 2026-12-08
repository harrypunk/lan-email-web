import type {
	SessionRepository,
	StoredSession,
} from "@email-core/server/persistence/session-repository";

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const TOKEN_BYTES = 32;

export interface IssuedSession {
	token: string;
	session: StoredSession;
}

export interface SessionServiceOptions {
	repository: SessionRepository;
	now?: () => Date;
	ttlMs?: number;
}

export enum SessionServiceErrorCode {
	InvalidInput = 1,
}

export class SessionServiceError extends Error {
	constructor(readonly code: SessionServiceErrorCode) {
		super();
		this.name = "SessionServiceError";
	}
}

export class SessionService {
	constructor(private readonly options: SessionServiceOptions) {}

	create(userId: string): Promise<IssuedSession> {
		const ttlMs = this.options.ttlMs ?? SESSION_TTL_MS;
		return hasText(userId) && Number.isFinite(ttlMs) && ttlMs > 0
			? this.issue(userId, ttlMs)
			: rejectService(SessionServiceErrorCode.InvalidInput);
	}

	findActive(token: string): Promise<StoredSession | null> {
		return isValidToken(token)
			? hashToken(token).then((tokenHash) =>
					this.options.repository.findActiveByTokenHash(
						tokenHash,
						this.currentTime(),
					),
				)
			: rejectService(SessionServiceErrorCode.InvalidInput);
	}

	delete(token: string): Promise<void> {
		return isValidToken(token)
			? hashToken(token).then((tokenHash) =>
					this.options.repository.deleteByTokenHash(tokenHash),
				)
			: rejectService(SessionServiceErrorCode.InvalidInput);
	}

	private async issue(userId: string, ttlMs: number): Promise<IssuedSession> {
		const token = createToken();
		const tokenHash = await hashToken(token);
		const createdAt = this.currentTime();
		const session = await this.options.repository.create({
			id: crypto.randomUUID(),
			userId,
			tokenHash,
			createdAt,
			expiresAt: new Date(createdAt.getTime() + ttlMs),
		});
		return { token, session };
	}

	private currentTime(): Date {
		return this.options.now?.() ?? new Date();
	}
}

function createToken(): string {
	return Buffer.from(
		crypto.getRandomValues(new Uint8Array(TOKEN_BYTES)),
	).toString("base64url");
}

async function hashToken(token: string): Promise<string> {
	const digest = await crypto.subtle.digest(
		"SHA-256",
		new TextEncoder().encode(token),
	);
	return Buffer.from(digest).toString("hex");
}

function isValidToken(token: string): boolean {
	return /^[A-Za-z0-9_-]{43}$/.test(token);
}

function hasText(value: string): boolean {
	return value.trim().length > 0;
}

function rejectService(code: SessionServiceErrorCode): Promise<never> {
	return Promise.reject(new SessionServiceError(code));
}
