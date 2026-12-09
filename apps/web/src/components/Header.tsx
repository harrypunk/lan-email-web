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
	const activePath = currentPath.startsWith("/mailbox/")
		? "/accounts"
		: currentPath;

	return (
		<HeaderView
			currentPath={activePath}
			session={session}
			themeMode={theme.mode}
			onThemeToggle={theme.onToggle}
		/>
	);
}
