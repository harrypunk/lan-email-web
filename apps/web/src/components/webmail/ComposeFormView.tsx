import type { MailComposition } from "@lan-mail/email-core";
import type { SubmitEvent } from "react";
import { cn } from "#/lib/utils";
import { ComposeActionsView } from "./ComposeActionsView";
import { ComposeFieldView, composeFieldClassName } from "./ComposeFieldView";
import { ComposeHeaderView } from "./ComposeHeaderView";
import type { ComposeSourceAccountProps } from "./SourceAccountFieldView";
import { SourceAccountFieldView } from "./SourceAccountFieldView";

export type { ComposeSourceAccountProps } from "./SourceAccountFieldView";
export type ComposeStatus = "ready" | "sending" | "error";

export interface ComposeFormViewProps {
	status: ComposeStatus;
	onSubmit: (composition: MailComposition) => void;
	onCancel: () => void;
	sourceAccount?: ComposeSourceAccountProps;
	className?: string;
}

export function ComposeFormView(props: ComposeFormViewProps) {
	const isSending = props.status === "sending";
	const sourceUnavailable = isSourceUnavailable(props.sourceAccount);

	function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
		event.preventDefault();
		if (isSending || sourceUnavailable) {
			return;
		}
		const form = new FormData(event.currentTarget);
		props.onSubmit({
			to: readRecipients(form.get("to")),
			subject: String(form.get("subject") ?? ""),
			text: String(form.get("text") ?? ""),
		});
	}

	return (
		<form
			className={cn("island-shell space-y-4 rounded-2xl p-4", props.className)}
			onSubmit={handleSubmit}
			aria-labelledby="compose-title"
			aria-busy={isSending}
		>
			<ComposeHeaderView isSending={isSending} onCancel={props.onCancel} />

			{props.sourceAccount && (
				<SourceAccountFieldView
					source={props.sourceAccount}
					isSending={isSending}
					unavailable={sourceUnavailable}
				/>
			)}

			<ComposeFieldView id="compose-to" label="To">
				<input
					id="compose-to"
					name="to"
					type="text"
					inputMode="email"
					required
					disabled={isSending}
					className={composeFieldClassName}
					placeholder="person@example.test"
				/>
			</ComposeFieldView>

			<ComposeFieldView id="compose-subject" label="Subject">
				<input
					id="compose-subject"
					name="subject"
					disabled={isSending}
					className={composeFieldClassName}
				/>
			</ComposeFieldView>

			<ComposeFieldView id="compose-text" label="Message">
				<textarea
					id="compose-text"
					name="text"
					required
					disabled={isSending}
					rows={8}
					className={composeFieldClassName}
				/>
			</ComposeFieldView>

			{props.status === "error" && (
				<p role="alert" className="m-0 text-sm text-[var(--sea-ink-soft)]">
					The message could not be sent. Try again.
				</p>
			)}

			<ComposeActionsView
				isSending={isSending}
				sourceUnavailable={sourceUnavailable}
			/>
		</form>
	);
}

function isSourceUnavailable(
	source: ComposeSourceAccountProps | undefined,
): boolean {
	return (
		source !== undefined &&
		!source.accounts.some((account) => account.id === source.accountId)
	);
}

function readRecipients(value: FormDataEntryValue | null): string[] {
	return String(value ?? "")
		.split(",")
		.map((recipient) => recipient.trim())
		.filter((recipient) => recipient.length > 0);
}
