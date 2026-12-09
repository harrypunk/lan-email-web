import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../../lib/utils";

const badgeVariants = cva(
	"inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold",
	{
		variants: {
			variant: {
				outline:
					"border border-[var(--chip-line)] bg-[var(--chip-bg)] text-[var(--sea-ink)]",
				success:
					"border border-[var(--chip-line)] bg-[var(--chip-bg)] text-[var(--palm)]",
			},
		},
		defaultVariants: { variant: "outline" },
	},
);

export type BadgeProps = ComponentProps<"span"> &
	VariantProps<typeof badgeVariants>;

export function Badge({ className, variant, ...props }: BadgeProps) {
	return (
		<span className={cn(badgeVariants({ variant }), className)} {...props} />
	);
}
