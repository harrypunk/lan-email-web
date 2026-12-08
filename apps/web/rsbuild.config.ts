import { defineConfig } from "@rsbuild/core";
import { pluginReact } from "@rsbuild/plugin-react";
import { pluginTailwindcss } from "@rsbuild/plugin-tailwindcss";
import { tanstackStart } from "@tanstack/react-start/plugin/rsbuild";

export default defineConfig({
	server: {
		port: 3000,
	},
	// Keep Bun built-ins as runtime imports; Rspack cannot bundle the bun: scheme.
	tools: {
		rspack: {
			externalsType: "module",
			externals: ["bun:sqlite"],
		},
	},
	plugins: [pluginReact(), pluginTailwindcss(), tanstackStart()],
});
