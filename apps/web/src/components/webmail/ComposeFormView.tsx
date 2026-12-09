import type { MailComposition } from "@lan-mail/email-core";
import { Send, X } from "lucide-react";
import type { SubmitEvent } from "react";
import { Button } from "#/components/ui/button";
import { Spinner } from "#/components/ui/spinner";
import { cn } from "#/lib/utils";

export type ComposeStatus = "ready" | "sending" | "error";

export interface ComposeFormViewProps {
	status: ComposeStatus;
	onSubmit: (composition: MailComposition) => void;
	onCancel: () => void;
	className?: string;
}

const fieldClassName =
	"w-full rounded-xl border border-[var(--line)] bg-[var(--chip-bg)] px-3 py-2 text-sm text-[var(--sea-ink)] outline-none focus:ring-2 focus:ring-[var(--lagoon)] disabled:opacity-60";

export function ComposeFormView(props: ComposeFormViewProps) {
	const isSending = props.status === "sending";

	function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
		event.preventDefault();
		if (isSending) {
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
			<div className="flex items-center justify-between gap-3">
				<h2 id="compose-title" className="m-0 text-base font-semibold">
					New message
				</h2>
				<Button
					type="button"
					variant="ghost"
					size="icon"
					onClick={props.onCancel}
					disabled={isSending}
					aria-label="Cancel compose"
					title="Cancel compose"
				>
					<X className="h-4 w-4" aria-hidden="true" />
				</Button>
			</div>

			<div className="space-y-1">
				<label htmlFor="compose-to" className="text-sm font-semibold">
					To
				</label>
				<input
					id="compose-to"
					name="to"
					type="text"
					inputMode="email"
					required
					disabled={isSending}
					className={fieldClassName}
					placeholder="person@example.test"
				/>
			</div>

			<div className="space-y-1">
				<label htmlFor="compose-subject" className="text-sm font-semibold">
					Subject
				</label>
				<input
					id="compose-subject"
					name="subject"
					disabled={isSending}
					className={fieldClassName}
				/>
			</div>

			<div className="space-y-1">
				<label htmlFor="compose-text" className="text-sm font-semibold">
					Message
				</label>
				<textarea
					id="compose-text"
					name="text"
					required
					disabled={isSending}
					rows={8}
					className={fieldClassName}
				/>
			</div>

			{props.status === "error" && (
				<p role="alert" className="m-0 text-sm text-[var(--sea-ink-soft)]">
					The message could not be sent. Try again.
				</p>
			)}

			<div className="flex justify-end">
				<Button type="submit" disabled={isSending}>
					{isSending && <Spinner label="Sending message" />}
					{!isSending && <Send className="h-4 w-4" aria-hidden="true" />}
					{isSending ? "Sending…" : "Send message"}
				</Button>
			</div>
		</form>
	);
}

function readRecipients(value: FormDataEntryValue | null): string[] {
	return String(value ?? "")
		.split(",")
		.map((recipient) => recipient.trim())
		.filter((recipient) => recipient.length > 0);
}
