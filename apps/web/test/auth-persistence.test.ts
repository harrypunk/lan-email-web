import { describe, expect, test } from "bun:test";
import {
	MysqlSessionRepository,
	MysqlUserRepository,
	SqliteSessionRepository,
	SqliteUserRepository,
} from "@lan-mail/email-core/server";
import { createAuthPersistence } from "#/server/auth-persistence";

describe("auth persistence selection", () => {
	test("uses embedded SQLite when no MySQL URL is configured", () => {
		const persistence = createAuthPersistence({
			LAN_MAIL_SQLITE_PATH: ":memory:",
		});

		expect(persistence.users).toBeInstanceOf(SqliteUserRepository);
		expect(persistence.sessions).toBeInstanceOf(SqliteSessionRepository);
	});

	test("uses MySQL-compatible repositories when a URL is configured", () => {
		const persistence = createAuthPersistence({
			LAN_MAIL_MYSQL_URL: "mysql://127.0.0.1:3306/lan_mail",
		});

		expect(persistence.users).toBeInstanceOf(MysqlUserRepository);
		expect(persistence.sessions).toBeInstanceOf(MysqlSessionRepository);
	});
});
