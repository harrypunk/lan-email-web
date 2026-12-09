import parse, {
	type DOMNode,
	domToReact,
	Element,
	type HTMLReactParserOptions,
} from "html-react-parser";
import { Fragment, useMemo } from "react";
import { cn } from "#/lib/utils";
import { safeImageUrl, safeLinkUrl, sanitizeMessageHtml } from "./message-html";
import { RemoteImageView } from "./RemoteImageView";

export interface MessageBodyViewProps {
	messageKey: string | number;
	text: string;
	html?: string | null;
	className?: string;
}

const parserOptions: HTMLReactParserOptions = {
	replace(node, index) {
		if (!(node instanceof Element)) {
			return;
		}
		if (node.name === "img") {
			const src = safeImageUrl(node.attribs.src);
			if (src === null) {
				return <Fragment key={`removed-image-${index}`} />;
			}
			return (
				<RemoteImageView
					key={`image-${index}-${src}`}
					src={src}
					alt={node.attribs.alt ?? ""}
				/>
			);
		}
		if (node.name === "a") {
			const children = domToReact(node.children as DOMNode[], parserOptions);
			const href = safeLinkUrl(node.attribs.href);
			if (href === null) {
				return <Fragment key={`unlinked-${index}`}>{children}</Fragment>;
			}
			return (
				<a
					key={`link-${index}-${href}`}
					href={href}
					target="_blank"
					rel="noopener noreferrer nofollow"
				>
					{children}
				</a>
			);
		}
	},
};

export function MessageBodyView({
	messageKey,
	text,
	html,
	className,
}: MessageBodyViewProps) {
	const content = useMemo(() => {
		if (!html) {
			return null;
		}
		const sanitized = sanitizeMessageHtml(html);
		return sanitized.trim().length > 0 ? parse(sanitized, parserOptions) : null;
	}, [html]);
	const isHtml = content !== null;

	return (
		<div
			key={messageKey}
			className={cn(
				"w-full break-words px-4 py-5 font-sans text-sm leading-7 text-[var(--sea-ink)] sm:px-6 sm:py-6",
				isHtml
					? "[&_a]:underline [&_blockquote]:my-4 [&_blockquote]:border-l-2 [&_blockquote]:border-[var(--line)] [&_blockquote]:pl-4 [&_h1]:my-4 [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:my-4 [&_h2]:text-xl [&_h2]:font-bold [&_h3]:my-4 [&_h3]:text-lg [&_h3]:font-semibold [&_ol]:my-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-4 [&_pre]:my-4 [&_pre]:overflow-x-auto [&_pre]:whitespace-pre-wrap [&_table]:my-4 [&_table]:max-w-full [&_table]:border-collapse [&_td]:border [&_td]:border-[var(--line)] [&_td]:p-2 [&_th]:border [&_th]:border-[var(--line)] [&_th]:p-2 [&_th]:text-left [&_ul]:my-4 [&_ul]:list-disc [&_ul]:pl-6"
					: "whitespace-pre-wrap",
				className,
			)}
		>
			{content ?? text}
		</div>
	);
}
