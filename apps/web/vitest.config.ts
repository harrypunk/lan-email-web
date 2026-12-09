import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		environment: "happy-dom",
		include: ["test/components/**/*.test.tsx"],
		setupFiles: ["test/components/setup.ts"],
		restoreMocks: true,
	},
});
