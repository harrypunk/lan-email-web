import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** Internal persistence schema; not part of the browser-safe core export. */
export const mailAccounts = sqliteTable(
	"mail_accounts",
	{
		id: text("id").primaryKey(),
		userId: text("user_id").notNull(),
		email: text("email").notNull(),
		createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
		updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
	},
	(table) => [index("mail_accounts_user_id_index").on(table.userId)],
);
