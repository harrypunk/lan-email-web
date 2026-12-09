import { fn } from "storybook/test";
import preview from "#storybook/preview";
import { RetryButton } from "./retry-button";

const meta = preview.meta({
	title: "UI/RetryButton",
	component: RetryButton,
	args: { onRetry: fn() },
});

export const Default = meta.story();

export const TryAgain = meta.story({ args: { children: "Try again" } });

export const Disabled = meta.story({ args: { disabled: true } });
