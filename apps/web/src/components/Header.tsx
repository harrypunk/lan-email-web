import { useRouterState } from "@tanstack/react-router";
import { HeaderView } from "./HeaderView";
import { useSessionControlsProps } from "./SessionControls";
import { useThemeToggleProps } from "./ThemeToggle";

export default function Header() {
	const currentPath = useRouterState({
		select: (state) => state.location.pathname,
	});
	const session = useSessionControlsProps();
	const theme = useThemeToggleProps();

	return (
		<HeaderView
			currentPath={currentPath}
			session={session}
			themeMode={theme.mode}
			onThemeToggle={theme.onToggle}
		/>
	);
}
