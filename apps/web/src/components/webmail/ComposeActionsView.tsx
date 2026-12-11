import { Send } from "lucide-react";
import { Button } from "#/components/ui/button";
import { Spinner } from "#/components/ui/spinner";

export function ComposeActionsView({
	isSending,
	sourceUnavailable,
}: {
	isSending: boolean;
	sourceUnavailable: boolean;
}) {
	return (
		<div className="flex justify-end">
			<Button type="submit" disabled={isSending || sourceUnavailable}>
				{isSending ? (
					<Spinner label="Sending message" />
				) : (
					<Send className="h-4 w-4" aria-hidden="true" />
				)}
				{isSending ? "Sending…" : "Send message"}
			</Button>
		</div>
	);
}
