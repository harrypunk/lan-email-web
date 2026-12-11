import type { ReactNode } from "react";

export const composeFieldClassName =
	"w-full rounded-xl border border-[var(--line)] bg-[var(--chip-bg)] px-3 py-2 text-sm text-[var(--sea-ink)] outline-none focus:ring-2 focus:ring-[var(--lagoon)] disabled:opacity-60";

export function ComposeFieldView({
	id,
	label,
	children,
}: {
	id: string;
	label: string;
	children: ReactNode;
}) {
	return (
		<div className="space-y-1">
			<label htmlFor={id} className="text-sm font-semibold">
				{label}
			</label>
			{children}
		</div>
	);
}
