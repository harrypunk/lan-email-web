import { LogIn } from "lucide-react";
import { fn } from "storybook/test";
import preview from "../../../.storybook/preview";
import { Button } from "./button";

const meta = preview.meta({
	title: "UI/Button",
	component: Button,
	args: {
		children: "Continue",
		variant: "primary",
		size: "default",
		onClick: fn(),
	},
});

export const Primary = meta.story();

export const Outline = meta.story({
	args: { variant: "outline" },
});

export const WithIcon = meta.story({
	args: {
		children: (
			<>
				<LogIn className="h-4 w-4" aria-hidden="true" />
				Sign in
			</>
		),
	},
});

export const Disabled = meta.story({
	args: { disabled: true, children: "Unavailable" },
});
