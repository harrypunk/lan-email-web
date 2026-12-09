import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { ComposeFormView } from "#/components/webmail/ComposeFormView";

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
});
