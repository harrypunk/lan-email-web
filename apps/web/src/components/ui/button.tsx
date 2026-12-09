import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../../lib/utils";

const buttonVariants = cva(
	"inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-[var(--lagoon)] disabled:pointer-events-none disabled:opacity-60",
	{
		variants: {
			variant: {
				primary:
					"bg-[var(--sea-ink)] text-[var(--bg-base)] shadow-sm hover:-translate-y-0.5",
				outline:
					"border border-[var(--chip-line)] bg-[var(--chip-bg)] text-[var(--sea-ink)] hover:-translate-y-0.5 hover:bg-[var(--link-bg-hover)]",
				ghost: "text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]",
			},
			size: {
				default: "px-5 py-2.5 text-sm",
				sm: "px-3 py-1.5 text-sm",
				icon: "size-9",
			},
		},
		defaultVariants: { variant: "primary", size: "default" },
	},
);

export type ButtonProps = ComponentProps<"button"> &
	VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({
	asChild = false,
	className,
	variant,
	size,
	...props
}: ButtonProps) {
	const Component = asChild ? Slot : "button";
	return (
		<Component
			className={cn(buttonVariants({ variant, size }), className)}
			{...props}
		/>
	);
}
