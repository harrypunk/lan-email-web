import type { ReactNode } from "react";
import { cn } from "../lib/utils";

export type HeaderPath = "/" | "/about";

const navigation: Array<{ path: HeaderPath; label: string }> = [
	{ path: "/", label: "Overview" },
	{ path: "/about", label: "Architecture" },
];

export function HeaderView({
	currentPath,
	onNavigate,
	sessionControls,
	themeToggle,
}: {
	currentPath: string;
	onNavigate: (path: HeaderPath) => void;
	sessionControls: ReactNode;
	themeToggle: ReactNode;
}) {
	return (
		<header className="sticky top-0 z-50 border-b border-[var(--line)] bg-[var(--header-bg)] px-4 backdrop-blur-lg">
			<nav className="page-wrap flex flex-wrap items-center gap-x-3 gap-y-2 py-3 sm:py-4">
				<h2 className="m-0 flex-shrink-0 text-base font-semibold tracking-tight">
					<button
						type="button"
						onClick={() => onNavigate("/")}
						className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--chip-line)] bg-[var(--chip-bg)] px-3 py-1.5 text-sm text-[var(--sea-ink)] no-underline shadow-[0_8px_24px_rgba(30,90,72,0.08)] sm:px-4 sm:py-2"
					>
						<span className="h-2 w-2 rounded-full bg-[linear-gradient(90deg,#56c6be,#7ed3bf)]" />
						LAN Mail
					</button>
				</h2>

				<div className="order-3 flex w-full flex-wrap items-center gap-x-4 gap-y-1 pb-1 text-sm font-semibold sm:order-none sm:w-auto sm:flex-nowrap sm:pb-0">
					{navigation.map((link) => {
						const isActive = currentPath === link.path;
						return (
							<button
								type="button"
								key={link.path}
								onClick={() => onNavigate(link.path)}
								className={cn(
									"nav-link cursor-pointer border-0 bg-transparent p-0 font-semibold",
									isActive && "is-active",
								)}
								aria-current={isActive ? "page" : undefined}
							>
								{link.label}
							</button>
						);
					})}
				</div>

				<div className="ml-auto flex items-center gap-2">
					{sessionControls}
					{themeToggle}
				</div>
			</nav>
		</header>
	);
}
