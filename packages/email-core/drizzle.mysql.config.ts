import { defineConfig } from "drizzle-kit";

export default defineConfig({
	dialect: "mysql",
	schema: "./src/server/persistence/schema.mysql.ts",
	out: "./drizzle/mysql",
	strict: true,
});
