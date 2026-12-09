import type { MouseEventHandler, ReactNode } from "react";
import { Button } from "./button";

export interface RetryButtonProps {
	onRetry: MouseEventHandler<HTMLButtonElement>;
	children?: ReactNode;
	disabled?: boolean;
	className?: string;
}

export function RetryButton({
	onRetry,
	children = "Retry",
	disabled,
	className,
}: RetryButtonProps) {
	return (
		<Button
			type="button"
			variant="outline"
			size="sm"
			onClick={onRetry}
			disabled={disabled}
			className={className}
		>
			{children}
		</Button>
	);
}
