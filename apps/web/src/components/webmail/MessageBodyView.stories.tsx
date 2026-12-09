import preview from "#storybook/preview";
import { MessageBodyView } from "./MessageBodyView";

const meta = preview.meta({
	title: "Webmail/MessageBody",
	component: MessageBodyView,
	parameters: { layout: "fullscreen" },
	args: {
		messageKey: 42,
		text: "Plain-text fallback.",
	},
});

export const PlainText = meta.story({
	args: {
		text: "Hello from your home network.\n\nWhitespace and <HTML-like text> stay as text.",
	},
});

export const FormattedHtml = meta.story({
	args: {
		html: `<h2>Homelab update</h2><p>Your <strong>mail server</strong> is ready.</p><blockquote>A quoted response.</blockquote><ul><li>Standard IMAP</li><li>Standard SMTP</li></ul><p><a href="https://example.test/documentation">Open documentation</a></p>`,
	},
});

export const RemoteImage = meta.story({
	args: {
		html: `<p>The image below is not requested until you approve it.</p><img src="https://example.test/status.png" alt="Server status diagram">`,
	},
});

export const Sanitized = meta.story({
	args: {
		text: "Plain-text fallback.",
		html: `<div onclick="alert('click')"><script>alert('script')</script><p style="position:fixed;inset:0">Safe text remains.</p><form><input value="not allowed"></form><a href="javascript:alert('link')">Unsafe link becomes text</a><img src="https://example.test/pixel.png" onerror="alert('image')" alt="Tracking pixel"></div>`,
	},
});
