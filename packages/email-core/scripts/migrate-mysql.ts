import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import { createPool } from "mysql2/promise";

const mysqlUrl = Bun.env.LAN_MAIL_MYSQL_URL?.trim() ?? "";
if (mysqlUrl.length === 0) {
	throw new Error("LAN_MAIL_MYSQL_URL is required.");
}

const pool = createPool({
	uri: mysqlUrl,
	timezone: "Z",
	ssl:
		Bun.env.LAN_MAIL_MYSQL_TLS === "true"
			? { rejectUnauthorized: true }
			: undefined,
});
try {
	await migrate(drizzle(pool), { migrationsFolder: "./drizzle/mysql" });
	console.log("MySQL migrations applied.");
} finally {
	await pool.end();
}
