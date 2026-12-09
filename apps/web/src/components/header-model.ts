export type HeaderPath = "/" | "/accounts" | "/about";

export const headerNavigation: Array<{ path: HeaderPath; label: string }> = [
	{ path: "/", label: "Overview" },
	{ path: "/accounts", label: "Accounts" },
	{ path: "/about", label: "Architecture" },
];
