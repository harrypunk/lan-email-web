import { fn } from "storybook/test";
import preview from "#storybook/preview";
import { RefreshButton } from "./refresh-button";

const meta = preview.meta({
	title: "UI/RefreshButton",
	component: RefreshButton,
	args: { label: "Refresh messages", onRefresh: fn() },
});

export const Default = meta.story();

export const Disabled = meta.story({ args: { disabled: true } });
