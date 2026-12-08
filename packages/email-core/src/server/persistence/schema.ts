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

export const mailAccountConnections = sqliteTable("mail_account_connections", {
	accountId: text("account_id")
		.primaryKey()
		.references(() => mailAccounts.id, { onDelete: "cascade" }),
	imapHost: text("imap_host").notNull(),
	imapPort: integer("imap_port").notNull(),
	imapSecure: integer("imap_secure", { mode: "boolean" }).notNull(),
	smtpHost: text("smtp_host").notNull(),
	smtpPort: integer("smtp_port").notNull(),
	smtpSecure: integer("smtp_secure", { mode: "boolean" }).notNull(),
	username: text("username").notNull(),
	encryptedCredential: text("encrypted_credential").notNull(),
	createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
	updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});
