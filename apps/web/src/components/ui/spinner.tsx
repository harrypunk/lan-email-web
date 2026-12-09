import { LoaderCircle } from "lucide-react";
import { cn } from "../../lib/utils";

export function Spinner({
	label = "Loading",
	className,
}: {
	label?: string;
	className?: string;
}) {
	return (
		<output className="inline-flex items-center">
			<LoaderCircle
				className={cn("h-4 w-4 animate-spin", className)}
				aria-hidden="true"
			/>
			<span className="sr-only">{label}</span>
		</output>
	);
}
