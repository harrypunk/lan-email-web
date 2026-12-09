import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { AccountFormView } from "#/components/accounts/AccountFormView";

const fields = [
	["Email", "person@example.test"],
	["Username", "person@example.test"],
	["Password", "test-password"],
	["IMAP host", "imap.example.test"],
	["IMAP port", "993"],
	["SMTP host", "smtp.example.test"],
	["SMTP port", "465"],
] as const;

describe("AccountFormView", () => {
	test("emits complete account input without persistence", async () => {
		const onSubmit = vi.fn();
		render(
			<AccountFormView
				status="ready"
				onSubmit={onSubmit}
				onCancel={() => {}}
			/>,
		);

		for (const [label, value] of fields) {
			fireEvent.change(screen.getByLabelText(label), { target: { value } });
		}
		await userEvent.click(screen.getByLabelText("SMTP uses implicit TLS"));
		await userEvent.click(screen.getByRole("button", { name: "Add account" }));

		expect(onSubmit).toHaveBeenCalledWith({
			email: "person@example.test",
			username: "person@example.test",
			password: "test-password",
			imapHost: "imap.example.test",
			imapPort: 993,
			imapSecure: true,
			smtpHost: "smtp.example.test",
			smtpPort: 465,
			smtpSecure: false,
		});
	});

	test("prevents duplicate submission while saving", () => {
		const onSubmit = vi.fn();
		render(
			<AccountFormView
				status="saving"
				onSubmit={onSubmit}
				onCancel={() => {}}
			/>,
		);

		fireEvent.submit(screen.getByRole("form", { name: "Add account" }));
		expect(screen.getByRole("button", { name: /Adding/ })).toBeDisabled();
		expect(onSubmit).not.toHaveBeenCalled();
	});

	test("shows a safe provisioning error", () => {
		render(
			<AccountFormView
				status="error"
				onSubmit={() => {}}
				onCancel={() => {}}
			/>,
		);
		expect(screen.getByRole("alert")).toHaveTextContent(
			"The account could not be added. Check the settings and try again.",
		);
	});

	test("invokes cancel without submitting", async () => {
		const onSubmit = vi.fn();
		const onCancel = vi.fn();
		render(
			<AccountFormView
				status="ready"
				onSubmit={onSubmit}
				onCancel={onCancel}
			/>,
		);

		await userEvent.click(
			screen.getByRole("button", { name: "Cancel account setup" }),
		);
		expect(onCancel).toHaveBeenCalledTimes(1);
		expect(onSubmit).not.toHaveBeenCalled();
	});
});
