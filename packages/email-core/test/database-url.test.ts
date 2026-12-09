import { describe, expect, test } from "bun:test";
import {
	databaseConnectionUrl,
	parseDatabaseUrl,
	sqliteDatabasePath,
} from "../src/server";

describe("database URLs", () => {
	test("parses the driver and verified TLS setting", () => {
		const database = parseDatabaseUrl(
			"mysql://user:password@db.example.test:3306/mail?tls=true",
		);

		expect(database.driver).toBe("mysql");
		expect(database.useTls).toBe(true);
		expect(databaseConnectionUrl(database.url).href).toBe(
			"mysql://user:password@db.example.test:3306/mail",
		);
	});

	test("reads SQLite memory and file paths", () => {
		expect(sqliteDatabasePath(parseDatabaseUrl("sqlite::memory:").url)).toBe(
			":memory:",
		);
		expect(
			sqliteDatabasePath(parseDatabaseUrl("sqlite:./lan-mail.db").url),
		).toBe("./lan-mail.db");
	});

	test("rejects malformed URLs without echoing the source", () => {
		expect(() => parseDatabaseUrl("://secret@")).toThrow(
			"Database URL must be valid.",
		);
	});

	test("rejects invalid TLS values", () => {
		expect(() =>
			parseDatabaseUrl("mysql://db.example.test/mail?tls=optional"),
		).toThrow("Database URL tls must be true or false.");
	});
});
