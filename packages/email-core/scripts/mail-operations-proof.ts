/**
 * Non-mutating real-server proof for folders, message pages, and bounded reads.
 * Uses the same MAIL/IMAP environment as mail-auth-proof. No message metadata
 * values or content are printed, and no SMTP operation is performed.
 */
import {
	listImapFolders,
	listImapMessages,
	readImapMessage,
} from "../src/server";

const authentication = {
	host: Bun.env.IMAP_HOST ?? "",
	port: Number(Bun.env.IMAP_PORT ?? "993"),
	secure: Bun.env.IMAP_SECURE !== "false",
	username: Bun.env.MAIL_USERNAME ?? "",
	password: Bun.env.MAIL_PASSWORD ?? "",
};
const folder = Bun.env.MAIL_PROOF_FOLDER ?? "INBOX";

const folders = await listImapFolders(authentication);
console.log(`Folder listing: OK (${folders.length} folders)`);

const page = await listImapMessages({
	...authentication,
	folder,
	offset: 0,
	limit: 5,
});
console.log(`Message page: OK (${page.messages.length} returned)`);

const latest = page.messages[0];
if (latest === undefined) {
	console.log("Bounded read: SKIPPED (folder empty)");
} else {
	await readImapMessage({ ...authentication, folder, uid: latest.uid });
	console.log("Bounded HTML/plain-text read: OK");
}
