import {
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useMemo } from "react";

const rootRoute = createRootRoute();
const storyRoutes = [
	"/",
	"/accounts",
	"/mailbox",
	"/mailbox/$accountId",
	"/about",
	"/auth/login",
].map((path) =>
	createRoute({
		getParentRoute: () => rootRoute,
		path,
		component: () => null,
	}),
);
const routeTree = rootRoute.addChildren(storyRoutes);

export function createStoryRouter(currentPath = "/") {
	return createRouter({
		routeTree,
		history: createMemoryHistory({ initialEntries: [currentPath] }),
	});
}

export function MemoryRouter({
	children,
	currentPath = "/",
}: {
	children: ReactNode;
	currentPath?: string;
}) {
	const router = useMemo(() => createStoryRouter(currentPath), [currentPath]);

	return (
		<RouterContextProvider router={router}>{children}</RouterContextProvider>
	);
}
