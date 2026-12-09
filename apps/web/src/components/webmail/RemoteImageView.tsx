import { Image as ImageIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "#/components/ui/button";

export interface RemoteImageViewProps {
	src: string;
	alt: string;
}

export function RemoteImageView({ src, alt }: RemoteImageViewProps) {
	const [loaded, setLoaded] = useState(false);

	if (loaded) {
		return (
			<img
				src={src}
				alt={alt}
				loading="lazy"
				referrerPolicy="no-referrer"
				className="my-3 h-auto max-w-full"
			/>
		);
	}

	return (
		<Button
			type="button"
			variant="outline"
			size="sm"
			onClick={() => setLoaded(true)}
			aria-label={alt ? `Load image: ${alt}` : "Load remote image"}
			className="my-3 h-auto max-w-full flex-col whitespace-normal px-4 py-3 text-center"
		>
			<span className="flex items-center gap-2 font-semibold">
				<ImageIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
				Load remote image
			</span>
			{alt && <span className="break-words text-xs font-normal">{alt}</span>}
			<span className="text-xs font-normal text-[var(--sea-ink-soft)]">
				May notify the sender.
			</span>
		</Button>
	);
}
