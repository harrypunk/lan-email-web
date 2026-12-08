import { defineConfig } from "@rsbuild/core";
import { pluginReact } from "@rsbuild/plugin-react";
import { pluginTailwindcss } from "@rsbuild/plugin-tailwindcss";
import { tanstackStart } from "@tanstack/react-start/plugin/rsbuild";

export default defineConfig({
	server: {
		port: 3000,
	},
	// Keep Bun built-ins and the server-only database driver as runtime imports.
	tools: {
		rspack: {
			externalsType: "module",
			externals: ["bun:sqlite", "mysql2", "mysql2/promise"],
		},
	},
	plugins: [pluginReact(), pluginTailwindcss(), tanstackStart()],
});
