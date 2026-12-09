import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { LoginPageView } from "#/components/auth/LoginPageView";

describe("LoginPageView", () => {
	test("renders only the OpenID login link", () => {
		render(<LoginPageView loginUrl="/auth/login" />);

		const login = screen.getByRole("link", { name: "OpenID login" });
		expect(login).toHaveAttribute("href", "/auth/login");
		expect(screen.getAllByRole("link")).toHaveLength(1);
		expect(screen.queryByRole("button")).toBeNull();
		expect(screen.queryByRole("heading")).toBeNull();
		expect(screen.queryByRole("navigation")).toBeNull();
	});

	test("accepts the login destination as data", () => {
		render(<LoginPageView loginUrl="/identity/login" />);

		expect(screen.getByRole("link", { name: "OpenID login" })).toHaveAttribute(
			"href",
			"/identity/login",
		);
	});
});
