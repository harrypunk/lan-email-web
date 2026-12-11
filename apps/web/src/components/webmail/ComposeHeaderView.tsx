import { X } from "lucide-react";
import { Button } from "#/components/ui/button";

export function ComposeHeaderView({
	isSending,
	onCancel,
}: {
	isSending: boolean;
	onCancel: () => void;
}) {
	return (
		<div className="flex items-center justify-between gap-3">
			<h2 id="compose-title" className="m-0 text-base font-semibold">
				New message
			</h2>
			<Button
				type="button"
				variant="ghost"
				size="icon"
				onClick={onCancel}
				disabled={isSending}
				aria-label="Cancel compose"
				title="Cancel compose"
			>
				<X className="h-4 w-4" aria-hidden="true" />
			</Button>
		</div>
	);
}
