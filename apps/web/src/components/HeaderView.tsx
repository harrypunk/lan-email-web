import type { ReactNode } from "react";
import { HeaderBrand } from "./HeaderBrand";
import { HeaderNavigation } from "./HeaderNavigation";

export function HeaderView({
	currentPath,
	sessionControls,
	themeToggle,
}: {
	currentPath: string;
	sessionControls: ReactNode;
	themeToggle: ReactNode;
}) {
	return (
		<header className="sticky top-0 z-50 border-b border-[var(--line)] bg-[var(--header-bg)] px-4 backdrop-blur-lg">
			<nav className="page-wrap flex flex-wrap items-center gap-x-3 gap-y-2 py-3 sm:py-4">
				<HeaderBrand />
				<HeaderNavigation currentPath={currentPath} />
				<div className="ml-auto flex items-center gap-2">
					{sessionControls}
					{themeToggle}
				</div>
			</nav>
		</header>
	);
}
