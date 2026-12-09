/** Public account metadata safe to pass between a server and a UI. */
export interface MailAccount {
	id: string;
	userId: string;
	email: string;
}

/** Account setup values transported between a form and the server boundary. */
export interface ProvisionMailAccountInput {
	email: string;
	password: string;
	imapHost: string;
	imapPort: number;
	imapSecure: boolean;
	smtpHost: string;
	smtpPort: number;
	smtpSecure: boolean;
	username: string;
}
