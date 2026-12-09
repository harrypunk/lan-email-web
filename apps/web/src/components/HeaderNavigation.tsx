import { Link } from "@tanstack/react-router";
import { cn } from "#/lib/utils";
import type { HeaderPath } from "./header-model";
import { headerNavigation } from "./header-model";

export function HeaderNavigation({ currentPath }: { currentPath: string }) {
	return (
		<div className="flex items-center gap-4 text-sm font-semibold">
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
