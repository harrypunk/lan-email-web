import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test } from "vitest";
import { MessageBodyView } from "#/components/webmail/MessageBodyView";

describe("MessageBodyView", () => {
	test("renders plain text without interpreting HTML-like content", () => {
		const text = "First line.\n<strong>Second line.</strong>";
		const { container } = render(
			<MessageBodyView messageKey={42} text={text} />,
		);

		expect(container.firstElementChild?.textContent).toBe(text);
		expect(container.firstElementChild).toHaveClass("whitespace-pre-wrap");
		expect(container.querySelector("strong")).toBeNull();
	});

	test("renders allowed formatting and secures external links", () => {
		render(
			<MessageBodyView
				messageKey={42}
				text="Fallback"
				html={`<h2>Hello</h2><p><strong>Formatted</strong> content.</p><a href="https://example.test/docs">Documentation</a>`}
			/>,
		);

		expect(screen.getByRole("heading", { name: "Hello" })).toBeInTheDocument();
		expect(screen.getByText("Formatted").tagName).toBe("STRONG");
		const link = screen.getByRole("link", { name: "Documentation" });
		expect(link).toHaveAttribute("href", "https://example.test/docs");
		expect(link).toHaveAttribute("target", "_blank");
		expect(link).toHaveAttribute("rel", "noopener noreferrer nofollow");
	});

	test("removes active content, inline CSS, and unsafe links", () => {
		const { container } = render(
			<MessageBodyView
				messageKey={42}
				text="Fallback"
				html={`<div onclick="alert('click')"><script>alert('script')</script><p style="position:fixed;inset:0">Safe text</p><form><input></form><iframe src="https://example.test"></iframe><a href="javascript:alert('unsafe')">Unsafe link</a></div>`}
			/>,
		);

		expect(screen.getByText("Safe text")).not.toHaveAttribute("style");
		expect(screen.getByText("Unsafe link").tagName).not.toBe("A");
		for (const selector of ["script", "form", "input", "iframe", "[onclick]"]) {
			expect(container.querySelector(selector)).toBeNull();
		}
	});

	test("does not render a remote image until its explicit button is clicked", async () => {
		const { container } = render(
			<MessageBodyView
				messageKey={42}
				text="Fallback"
				html={`<img src="https://example.test/status.png" alt="Status diagram" onerror="alert('unsafe')">`}
			/>,
		);

		expect(container.querySelector("img")).toBeNull();
		await userEvent.click(
			screen.getByRole("button", { name: "Load image: Status diagram" }),
		);
		const image = screen.getByRole("img", { name: "Status diagram" });
		expect(image).toHaveAttribute("src", "https://example.test/status.png");
		expect(image).toHaveAttribute("referrerpolicy", "no-referrer");
		expect(image).not.toHaveAttribute("onerror");
	});

	test("discards unsupported, relative, and credentialed image sources", () => {
		const { container } = render(
			<MessageBodyView
				messageKey={42}
				text="Fallback"
				html={`<img src="data:image/png;base64,AA=="><img src="/api/messages"><img src="cid:attachment"><img src="https://user:pass@example.test/private.png">`}
			/>,
		);

		expect(container.querySelector("img")).toBeNull();
		expect(screen.queryByRole("button", { name: /Load/ })).toBeNull();
	});

	test("blocks images again when the message changes", async () => {
		const html = `<img src="https://example.test/status.png" alt="Status diagram">`;
		const { container, rerender } = render(
			<MessageBodyView messageKey={42} text="First" html={html} />,
		);
		await userEvent.click(
			screen.getByRole("button", { name: "Load image: Status diagram" }),
		);
		expect(container.querySelector("img")).not.toBeNull();

		rerender(<MessageBodyView messageKey={43} text="Second" html={html} />);
		expect(container.querySelector("img")).toBeNull();
		expect(
			screen.getByRole("button", { name: "Load image: Status diagram" }),
		).toBeInTheDocument();
	});

	test("falls back to plain text when all HTML is removed", () => {
		render(
			<MessageBodyView
				messageKey={42}
				text="Readable fallback"
				html={`<script>alert('removed')</script><style>body{display:none}</style>`}
			/>,
		);

		expect(screen.getByText("Readable fallback")).toHaveClass(
			"whitespace-pre-wrap",
		);
	});
});
