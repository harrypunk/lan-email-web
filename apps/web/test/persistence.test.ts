import { describe, expect, test } from "bun:test";
import {
	MysqlMailAccountConnectionRepository,
	MysqlMailAccountRepository,
	MysqlSessionRepository,
	MysqlUserRepository,
	SqliteMailAccountConnectionRepository,
	SqliteMailAccountRepository,
	SqliteSessionRepository,
	SqliteUserRepository,
} from "@lan-mail/email-core/server";
import { createPersistence } from "#/server/persistence";

describe("application persistence selection", () => {
	test("uses embedded SQLite from a sqlite URL", async () => {
		const persistence = createPersistence({
			LAN_MAIL_DATABASE_URL: "sqlite::memory:",
		});

		expect(persistence.users).toBeInstanceOf(SqliteUserRepository);
		expect(persistence.sessions).toBeInstanceOf(SqliteSessionRepository);
		expect(persistence.accounts).toBeInstanceOf(SqliteMailAccountRepository);
		expect(persistence.connections).toBeInstanceOf(
			SqliteMailAccountConnectionRepository,
		);
		await persistence.dispose();
	});

	test("uses MySQL-compatible repositories from a mysql URL", async () => {
		const persistence = createPersistence({
			LAN_MAIL_DATABASE_URL: "mysql://127.0.0.1:3306/lan_mail?tls=true",
		});

		expect(persistence.users).toBeInstanceOf(MysqlUserRepository);
		expect(persistence.sessions).toBeInstanceOf(MysqlSessionRepository);
		expect(persistence.accounts).toBeInstanceOf(MysqlMailAccountRepository);
		expect(persistence.connections).toBeInstanceOf(
			MysqlMailAccountConnectionRepository,
		);
		await persistence.dispose();
	});

	test("rejects unsupported schemes without exposing URL credentials", () => {
		expect(() =>
			createPersistence({
				LAN_MAIL_DATABASE_URL: "mongodb://user:secret@example.test/mail",
			}),
		).toThrow("Unsupported database URL scheme.");
	});

	test("rejects malformed URLs with a safe configuration error", () => {
		expect(() =>
			createPersistence({ LAN_MAIL_DATABASE_URL: "://secret@" }),
		).toThrow("LAN_MAIL_DATABASE_URL must be a valid database URL.");
	});
});
