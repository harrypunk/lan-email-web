import type { StorybookConfig } from "storybook-react-rsbuild";

const config: StorybookConfig = {
	stories: ["../src/**/*.stories.@(ts|tsx)"],
	framework: {
		name: "storybook-react-rsbuild",
		options: {
			builder: { rsbuildConfigPath: ".storybook/rsbuild.config.ts" },
		},
	},
	addons: [],
};

export default config;
