import sanitizeHtml from "sanitize-html";

const allowedTags = [
	"a",
	"b",
	"blockquote",
	"br",
	"caption",
	"code",
	"col",
	"colgroup",
	"del",
	"div",
	"em",
	"figcaption",
	"figure",
	"h1",
	"h2",
	"h3",
	"h4",
	"h5",
	"h6",
	"hr",
	"i",
	"img",
	"ins",
	"li",
	"ol",
	"p",
	"pre",
	"q",
	"s",
	"span",
	"strong",
	"sub",
	"sup",
	"table",
	"tbody",
	"td",
	"tfoot",
	"th",
	"thead",
	"tr",
	"ul",
] as const;

const allowedAttributes = [
	"align",
	"alt",
	"colspan",
	"dir",
	"height",
	"href",
	"lang",
	"rowspan",
	"src",
	"title",
	"width",
] as const;

export function sanitizeMessageHtml(html: string): string {
	try {
		return sanitizeHtml(html, {
			allowedTags: [...allowedTags],
			allowedAttributes: { "*": [...allowedAttributes] },
			allowedSchemes: ["http", "https", "mailto"],
			allowedSchemesAppliedToAttributes: ["href", "src"],
			allowProtocolRelative: false,
			disallowedTagsMode: "discard",
		});
	} catch {
		return "";
	}
}

export function safeImageUrl(source: string | undefined): string | null {
	return safeAbsoluteUrl(source, ["http:", "https:"]);
}

export function safeLinkUrl(source: string | undefined): string | null {
	return safeAbsoluteUrl(source, ["http:", "https:", "mailto:"]);
}

function safeAbsoluteUrl(
	source: string | undefined,
	protocols: readonly string[],
): string | null {
	if (!source) {
		return null;
	}
	try {
		const url = new URL(source);
		if (
			!protocols.includes(url.protocol) ||
			url.username.length > 0 ||
			url.password.length > 0
		) {
			return null;
		}
		return url.href;
	} catch {
		return null;
	}
}
