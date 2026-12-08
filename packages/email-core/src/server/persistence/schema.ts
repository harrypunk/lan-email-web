import {
	index,
	integer,
	sqliteTable,
	text,
	uniqueIndex,
} from "drizzle-orm/sqlite-core";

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

export const users = sqliteTable(
	"users",
	{
		id: text("id").primaryKey(),
		identityIssuer: text("identity_issuer").notNull(),
		identitySubject: text("identity_subject").notNull(),
		email: text("email"),
		displayName: text("display_name"),
		createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
		updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
	},
	(table) => [
		uniqueIndex("users_identity_unique").on(
			table.identityIssuer,
			table.identitySubject,
		),
	],
);

export const sessions = sqliteTable(
	"sessions",
	{
		id: text("id").primaryKey(),
		userId: text("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		tokenHash: text("token_hash").notNull().unique(),
		expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
		createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
	},
	(table) => [index("sessions_user_id_index").on(table.userId)],
);
