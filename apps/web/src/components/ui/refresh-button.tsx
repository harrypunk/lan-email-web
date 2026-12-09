import { RefreshCw } from "lucide-react";
import type { MouseEventHandler } from "react";
import { Button } from "./button";

export interface RefreshButtonProps {
	label: string;
	onRefresh: MouseEventHandler<HTMLButtonElement>;
	disabled?: boolean;
	className?: string;
}

export function RefreshButton({
	label,
	onRefresh,
	disabled,
	className,
}: RefreshButtonProps) {
	return (
		<Button
			type="button"
			variant="ghost"
			size="icon"
			onClick={onRefresh}
			disabled={disabled}
			className={className}
			aria-label={label}
			title={label}
		>
			<RefreshCw className="h-4 w-4" aria-hidden="true" />
		</Button>
	);
}
