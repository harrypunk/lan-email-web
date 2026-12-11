import { TanStackDevtools } from "@tanstack/react-devtools";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	createRootRoute,
	HeadContent,
	Outlet,
	Scripts,
	useRouterState,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { useState } from "react";
import Footer from "#/components/Footer";
import Header from "#/components/Header";

import appCss from "#/styles.css?url";

export const Route = createRootRoute({
	ssr: "data-only",
	head: () => ({
		meta: [
			{
				charSet: "utf-8",
			},
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1",
			},
			{
				title: "LAN Mail",
			},
		],
		links: [
			{
				rel: "stylesheet",
				href: appCss,
			},
		],
	}),
	component: RootComponent,
	shellComponent: RootDocument,
});

function RootComponent() {
	const [queryClient] = useState(() => new QueryClient());
	const currentPath = useRouterState({
		select: (state) => state.location.pathname,
	});
	const isHome = currentPath === "/";
	const isMailbox =
		currentPath === "/mailbox" || currentPath.startsWith("/mailbox/");

	return (
		<QueryClientProvider client={queryClient}>
			<div className={isMailbox ? "flex h-dvh min-h-0 flex-col" : undefined}>
				{!isHome && <Header />}
				<div className={isMailbox ? "min-h-0 flex-1" : "contents"}>
					<Outlet />
				</div>
				{!isHome && !isMailbox && <Footer />}
				<TanStackDevtools
					config={{
						position: "bottom-right",
					}}
					plugins={[
						{
							name: "Tanstack Router",
							render: <TanStackRouterDevtoolsPanel />,
						},
					]}
				/>
			</div>
		</QueryClientProvider>
	);
}

function RootDocument({ children }: { children: React.ReactNode }) {
	return (
		<html lang="en">
			<head>
				<HeadContent />
			</head>
			<body className="font-sans antialiased [overflow-wrap:anywhere] selection:bg-[rgba(79,184,178,0.24)]">
				{children}
				<Scripts />
			</body>
		</html>
	);
}
