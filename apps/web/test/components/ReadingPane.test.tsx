import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { ReadingPane } from "#/components/webmail/ReadingPane";
import type { MessageReaderViewProps } from "#/components/webmail/webmail-model";

const message = {
	uid: 42,
	subject: "Welcome to LAN Mail",
	from: [{ name: "Example Person", address: "person@example.test" }],
	receivedAt: "2026-12-09T12:00:00.000Z",
	flags: [],
	size: 512,
	text: "<strong>This remains text, not HTML.</strong>",
	html: null,
};

function renderReader(reader: MessageReaderViewProps) {
	return render(
		<ReadingPane
			reader={reader}
			readerOpen={reader.status !== "ready" || reader.message !== null}
		/>,
	);
}

describe("ReadingPane", () => {
	test("announces loading", () => {
		renderReader({ status: "loading", onClose: () => {} });
		expect(screen.getByRole("status")).toHaveTextContent("Loading message");
	});

	test("invokes retry after a read error", async () => {
		const onRetry = vi.fn();
		renderReader({ status: "error", onClose: () => {}, onRetry });
		await userEvent.click(screen.getByRole("button", { name: "Retry" }));
		expect(onRetry).toHaveBeenCalledTimes(1);
	});

	test("shows an empty reader when no message is selected", () => {
		renderReader({ status: "ready", message: null, onClose: () => {} });
		expect(screen.getByText("Select a message to read.")).toBeInTheDocument();
	});

	test("renders text without creating HTML and invokes close", async () => {
		const onClose = vi.fn();
		const { container } = renderReader({ status: "ready", message, onClose });

		expect(screen.getByText(message.text)).toBeInTheDocument();
		expect(container.querySelector("strong")).toBeNull();
		await userEvent.click(
			screen.getByRole("button", { name: "Close message" }),
		);
		expect(onClose).toHaveBeenCalledTimes(1);
	});
});
