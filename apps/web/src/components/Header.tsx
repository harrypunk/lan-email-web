import { useRouterState } from "@tanstack/react-router";
import { HeaderView } from "./HeaderView";
import SessionControls from "./SessionControls";
import ThemeToggle from "./ThemeToggle";

export default function Header() {
	const currentPath = useRouterState({
		select: (state) => state.location.pathname,
	});

	return (
		<HeaderView
			currentPath={currentPath}
			sessionControls={<SessionControls />}
			themeToggle={<ThemeToggle />}
		/>
	);
}
