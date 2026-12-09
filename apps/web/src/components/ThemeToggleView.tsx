import { Button } from "./ui/button";

export const themeModes = ["light", "dark", "auto"] as const;
export type ThemeMode = (typeof themeModes)[number];

export const nextThemeModes: Record<ThemeMode, ThemeMode> = {
	light: "dark",
	dark: "auto",
	auto: "light",
};

const modeLabels: Record<ThemeMode, string> = {
	light: "Light",
	dark: "Dark",
	auto: "Auto",
};

export function ThemeToggleView({
	mode,
	onToggle,
}: {
	mode: ThemeMode;
	onToggle: () => void;
}) {
	const nextMode = nextThemeModes[mode];
	const label = `Theme mode: ${mode}. Click to switch to ${nextMode} mode.`;

	return (
		<Button
			type="button"
			variant="outline"
			size="sm"
			onClick={onToggle}
			aria-label={label}
			title={label}
		>
			{modeLabels[mode]}
		</Button>
	);
}
