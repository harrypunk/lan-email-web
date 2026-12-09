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
	test("uses embedded SQLite when no MySQL URL is configured", async () => {
		const persistence = createPersistence({
			LAN_MAIL_SQLITE_PATH: ":memory:",
		});

		expect(persistence.users).toBeInstanceOf(SqliteUserRepository);
		expect(persistence.sessions).toBeInstanceOf(SqliteSessionRepository);
		expect(persistence.accounts).toBeInstanceOf(SqliteMailAccountRepository);
		expect(persistence.connections).toBeInstanceOf(
			SqliteMailAccountConnectionRepository,
		);
		await persistence.dispose();
	});

	test("uses MySQL-compatible repositories when a URL is configured", async () => {
		const persistence = createPersistence({
			LAN_MAIL_MYSQL_URL: "mysql://127.0.0.1:3306/lan_mail",
		});

		expect(persistence.users).toBeInstanceOf(MysqlUserRepository);
		expect(persistence.sessions).toBeInstanceOf(MysqlSessionRepository);
		expect(persistence.accounts).toBeInstanceOf(MysqlMailAccountRepository);
		expect(persistence.connections).toBeInstanceOf(
			MysqlMailAccountConnectionRepository,
		);
		await persistence.dispose();
	});
});
