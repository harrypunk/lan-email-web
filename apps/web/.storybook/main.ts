import { defineMain } from "storybook-react-rsbuild/node";

export default defineMain({
	stories: ["../src/**/*.stories.@(ts|tsx)"],
	framework: {
		name: "storybook-react-rsbuild",
		options: {
			builder: { rsbuildConfigPath: ".storybook/rsbuild.config.ts" },
		},
	},
	addons: [],
});
