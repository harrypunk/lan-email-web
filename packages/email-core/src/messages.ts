export interface MailComposition {
	to: string[];
	subject: string;
	text: string;
}

export interface MailAddress {
	name?: string;
	address?: string;
}

export interface MailMessageSummary {
	uid: number;
	subject: string;
	from: readonly MailAddress[];
	receivedAt: string | null;
	flags: readonly string[];
	size: number;
}

export interface MailMessageQuery {
	folder: string;
	offset?: number;
	limit?: number;
}

export interface MailMessageDetail extends MailMessageSummary {
	text: string;
	html: string | null;
}

export interface MailMessagePage {
	folder: string;
	total: number;
	offset: number;
	limit: number;
	hasMore: boolean;
	messages: readonly MailMessageSummary[];
}
