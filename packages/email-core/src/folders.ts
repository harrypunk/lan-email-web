export interface MailFolder {
	path: string;
	name: string;
	delimiter: string;
	subscribed: boolean;
	specialUse?: string;
}
