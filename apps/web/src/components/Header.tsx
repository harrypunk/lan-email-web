import { useNavigate, useRouterState } from "@tanstack/react-router";
import { HeaderView } from "./HeaderView";
import SessionControls from "./SessionControls";
import ThemeToggle from "./ThemeToggle";

export default function Header() {
	const currentPath = useRouterState({
		select: (state) => state.location.pathname,
	});
	const navigate = useNavigate();

	return (
		<HeaderView
			currentPath={currentPath}
			onNavigate={(path) => void navigate({ to: path })}
			sessionControls={<SessionControls />}
			themeToggle={<ThemeToggle />}
		/>
	);
}
