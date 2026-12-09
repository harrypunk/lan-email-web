import { HeaderBrand } from "./HeaderBrand";
import { HeaderNavigation } from "./HeaderNavigation";
import type { SessionControlsViewProps } from "./SessionControlsView";
import { SessionControlsView } from "./SessionControlsView";
import type { ThemeMode } from "./ThemeToggleView";
import { ThemeToggleView } from "./ThemeToggleView";

export interface HeaderViewProps {
	currentPath: string;
	session: SessionControlsViewProps;
	themeMode: ThemeMode;
	onThemeToggle: () => void;
}

export function HeaderView({
	currentPath,
	session,
	themeMode,
	onThemeToggle,
}: HeaderViewProps) {
	return (
		<header className="sticky top-0 z-50 border-b border-[var(--line)] bg-[var(--header-bg)] px-4 backdrop-blur-lg">
			<nav className="page-wrap flex flex-wrap items-center gap-x-3 gap-y-2 py-3 sm:py-4">
				<HeaderBrand />
				<HeaderNavigation currentPath={currentPath} />
				<div className="ml-auto flex items-center gap-2">
					<SessionControlsView {...session} />
					<ThemeToggleView mode={themeMode} onToggle={onThemeToggle} />
				</div>
			</nav>
		</header>
	);
}
