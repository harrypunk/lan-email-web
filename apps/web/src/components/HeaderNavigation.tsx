import { Link } from "@tanstack/react-router";
import { cn } from "../lib/utils";
import type { HeaderPath } from "./header-model";
import { headerNavigation } from "./header-model";

export function HeaderNavigation({ currentPath }: { currentPath: string }) {
	return (
		<div className="order-3 flex w-full flex-wrap items-center gap-x-4 gap-y-1 pb-1 text-sm font-semibold sm:order-none sm:w-auto sm:flex-nowrap sm:pb-0">
			{headerNavigation.map((link) => (
				<HeaderNavigationLink
					key={link.path}
					path={link.path}
					label={link.label}
					currentPath={currentPath}
				/>
			))}
		</div>
	);
}

function HeaderNavigationLink({
	path,
	label,
	currentPath,
}: {
	path: HeaderPath;
	label: string;
	currentPath: string;
}) {
	const isActive = currentPath === path;

	return (
		<Link
			to={path}
			className={cn("nav-link", isActive && "is-active")}
			aria-current={isActive ? "page" : undefined}
		>
			{label}
		</Link>
	);
}
