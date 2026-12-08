import { index, mysqlTable, timestamp, varchar } from "drizzle-orm/mysql-core";

/** MySQL/TiDB persistence schema; not part of the browser-safe core export. */
export const mysqlMailAccounts = mysqlTable(
	"mail_accounts",
	{
		id: varchar("id", { length: 36 }).primaryKey(),
		userId: varchar("user_id", { length: 64 }).notNull(),
		email: varchar("email", { length: 320 }).notNull(),
		createdAt: timestamp("created_at", { mode: "date", fsp: 3 }).notNull(),
		updatedAt: timestamp("updated_at", { mode: "date", fsp: 3 }).notNull(),
	},
	(table) => [index("mail_accounts_user_id_index").on(table.userId)],
);
