export type HeaderPath = "/" | "/about";

export const headerNavigation: Array<{ path: HeaderPath; label: string }> = [
	{ path: "/", label: "Overview" },
	{ path: "/about", label: "Architecture" },
];
