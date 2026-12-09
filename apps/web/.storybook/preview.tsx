import type { MouseEvent } from "react";
import { action } from "storybook/actions";
import { definePreview } from "storybook-react-rsbuild";
import { MemoryRouter } from "../test/router";
import "../src/styles.css";

function preventSsoNavigation(event: MouseEvent<HTMLElement>) {
	const target = event.target;
	if (
		target instanceof Element &&
		target.closest("a[data-storybook-navigation]")
	) {
		event.preventDefault();
		action("login")();
	}
}

export default definePreview({
	addons: [],
	parameters: { layout: "centered" },
	decorators: [
		(Story, { args }) => (
			<div style={{ display: "contents" }} onClickCapture={preventSsoNavigation}>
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
