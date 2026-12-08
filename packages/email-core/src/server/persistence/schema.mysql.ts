import {
	boolean,
	index,
	int,
	mysqlTable,
	text,
	timestamp,
	uniqueIndex,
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

export const mysqlUsers = mysqlTable(
	"users",
	{
		id: varchar("id", { length: 36 }).primaryKey(),
		identityIssuer: varchar("identity_issuer", { length: 255 }).notNull(),
		identitySubject: varchar("identity_subject", { length: 255 }).notNull(),
		email: varchar("email", { length: 320 }),
		displayName: varchar("display_name", { length: 255 }),
		createdAt: timestamp("created_at", { mode: "date", fsp: 3 }).notNull(),
		updatedAt: timestamp("updated_at", { mode: "date", fsp: 3 }).notNull(),
	},
	(table) => [
		uniqueIndex("users_identity_unique").on(
			table.identityIssuer,
			table.identitySubject,
		),
	],
);

export const mysqlSessions = mysqlTable(
	"sessions",
	{
		id: varchar("id", { length: 36 }).primaryKey(),
		userId: varchar("user_id", { length: 36 })
			.notNull()
			.references(() => mysqlUsers.id, { onDelete: "cascade" }),
		tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
		expiresAt: timestamp("expires_at", { mode: "date", fsp: 3 }).notNull(),
		createdAt: timestamp("created_at", { mode: "date", fsp: 3 }).notNull(),
	},
	(table) => [index("sessions_user_id_index").on(table.userId)],
);
