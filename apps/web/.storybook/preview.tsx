import type { MouseEvent } from "react";
import { action } from "storybook/actions";
import { definePreview } from "storybook-react-rsbuild";
import { MemoryRouter } from "../test/router";
import "#/styles.css";

function preventStorybookNavigation(event: MouseEvent<HTMLElement>) {
	const target = event.target;
	const link =
		target instanceof Element
			? target.closest("a[data-storybook-navigation]")
			: null;
	if (link) {
		event.preventDefault();
		action(link.getAttribute("data-storybook-navigation") ?? "navigation")();
	}
}

export default definePreview({
	addons: [],
	parameters: { layout: "centered" },
	decorators: [
		(Story, { args }) => (
			<div style={{ display: "contents" }} onClickCapture={preventStorybookNavigation}>
				<MemoryRouter
					currentPath={
						typeof args.currentPath === "string" ? args.currentPath : "/"
					}
				>
					<Story />
				</MemoryRouter>
			</div>
		),
	],
});
