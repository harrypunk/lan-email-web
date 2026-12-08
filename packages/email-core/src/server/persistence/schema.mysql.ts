import {
	boolean,
	index,
	int,
	mysqlTable,
	text,
	timestamp,
	varchar,
} from "drizzle-orm/mysql-core";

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

export const mysqlMailAccountConnections = mysqlTable(
	"mail_account_connections",
	{
		accountId: varchar("account_id", { length: 36 })
			.primaryKey()
			.references(() => mysqlMailAccounts.id, { onDelete: "cascade" }),
		imapHost: varchar("imap_host", { length: 253 }).notNull(),
		imapPort: int("imap_port").notNull(),
		imapSecure: boolean("imap_secure").notNull(),
		smtpHost: varchar("smtp_host", { length: 253 }).notNull(),
		smtpPort: int("smtp_port").notNull(),
		smtpSecure: boolean("smtp_secure").notNull(),
		username: varchar("username", { length: 320 }).notNull(),
		encryptedCredential: text("encrypted_credential").notNull(),
		createdAt: timestamp("created_at", { mode: "date", fsp: 3 }).notNull(),
		updatedAt: timestamp("updated_at", { mode: "date", fsp: 3 }).notNull(),
	},
);
