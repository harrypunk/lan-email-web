import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, test, vi } from "vitest";
import { ComposeFormView } from "#/components/webmail/ComposeFormView";

const sourceAccounts = [
	{ id: "account-1", userId: "user-1", email: "personal@example.test" },
	{ id: "account-2", userId: "user-1", email: "work@example.test" },
];

describe("ComposeFormView", () => {
	test("emits recipients, subject, and plain text without sending", async () => {
		const onSubmit = vi.fn();
		render(
			<ComposeFormView
				status="ready"
				onSubmit={onSubmit}
				onCancel={() => {}}
			/>,
		);

		await userEvent.type(
			screen.getByLabelText("To"),
			"one@example.test,two@example.test",
		);
		await userEvent.type(screen.getByLabelText("Subject"), "Proof");
		await userEvent.type(screen.getByLabelText("Message"), "Hello");
		await userEvent.click(screen.getByRole("button", { name: "Send message" }));

		expect(onSubmit).toHaveBeenCalledWith({
			to: ["one@example.test", "two@example.test"],
			subject: "Proof",
			text: "Hello",
		});
	});

	test("prevents duplicate submission while sending", () => {
		const onSubmit = vi.fn();
		render(
			<ComposeFormView
				status="sending"
				onSubmit={onSubmit}
				onCancel={() => {}}
			/>,
		);

		fireEvent.submit(screen.getByRole("form", { name: "New message" }));
		expect(screen.getByRole("button", { name: /Sending/ })).toBeDisabled();
		expect(onSubmit).not.toHaveBeenCalled();
	});

	test("shows a safe send-error message", () => {
		render(
			<ComposeFormView
				status="error"
				onSubmit={() => {}}
				onCancel={() => {}}
			/>,
		);
		expect(screen.getByRole("alert")).toHaveTextContent(
			"The message could not be sent. Try again.",
		);
	});

	test("invokes cancel without sending", async () => {
		const onSubmit = vi.fn();
		const onCancel = vi.fn();
		render(
			<ComposeFormView
				status="ready"
				onSubmit={onSubmit}
				onCancel={onCancel}
			/>,
		);

		await userEvent.click(
			screen.getByRole("button", { name: "Cancel compose" }),
		);
		expect(onCancel).toHaveBeenCalledTimes(1);
		expect(onSubmit).not.toHaveBeenCalled();
	});

	test("changes the source account without losing the draft", async () => {
		const onSourceChange = vi.fn();
		const onSubmit = vi.fn();
		function StatefulCompose() {
			const [accountId, setAccountId] = useState("account-1");
			return (
				<ComposeFormView
					status="ready"
					onSubmit={onSubmit}
					onCancel={() => {}}
					sourceAccount={{
						accounts: sourceAccounts,
						accountId,
						onChange: (nextAccount) => {
							setAccountId(nextAccount);
							onSourceChange(nextAccount);
						},
					}}
				/>
			);
		}
		render(<StatefulCompose />);

		expect(screen.getByLabelText("From")).toHaveValue("account-1");
		fireEvent.change(screen.getByLabelText("To"), {
			target: { value: "recipient@example.test" },
		});
		fireEvent.change(screen.getByLabelText("Subject"), {
			target: { value: "Draft subject" },
		});
		fireEvent.change(screen.getByLabelText("Message"), {
			target: { value: "Draft body" },
		});
		await userEvent.selectOptions(screen.getByLabelText("From"), "account-2");

		expect(onSourceChange).toHaveBeenCalledWith("account-2");
		expect(screen.getByLabelText("From")).toHaveValue("account-2");
		expect(screen.getByLabelText("To")).toHaveValue("recipient@example.test");
		expect(screen.getByLabelText("Subject")).toHaveValue("Draft subject");
		expect(screen.getByLabelText("Message")).toHaveValue("Draft body");
		await userEvent.click(screen.getByRole("button", { name: "Send message" }));
		expect(onSubmit).toHaveBeenCalledWith({
			to: ["recipient@example.test"],
			subject: "Draft subject",
			text: "Draft body",
		});
	});

	test("disables source selection while sending", () => {
		render(
			<ComposeFormView
				status="sending"
				onSubmit={() => {}}
				onCancel={() => {}}
				sourceAccount={{
					accounts: sourceAccounts,
					accountId: "account-1",
					onChange: () => {},
				}}
			/>,
		);

		expect(screen.getByLabelText("From")).toBeDisabled();
	});

	test("blocks sending when the selected source account is unavailable", () => {
		const onSubmit = vi.fn();
		render(
			<ComposeFormView
				status="ready"
				onSubmit={onSubmit}
				onCancel={() => {}}
				sourceAccount={{
					accounts: sourceAccounts,
					accountId: "deleted-account",
					onChange: () => {},
				}}
			/>,
		);

		expect(screen.getByLabelText("From")).not.toBeDisabled();
		expect(screen.getByRole("alert")).toHaveTextContent(
			"The selected source account is unavailable.",
		);
		expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();
		fireEvent.submit(screen.getByRole("form", { name: "New message" }));
		expect(onSubmit).not.toHaveBeenCalled();
	});
});
