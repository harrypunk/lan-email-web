import { createFileRoute } from "@tanstack/react-router";
import HomeHero from "../components/HomeHero";

export const Route = createFileRoute("/")({ component: App });

const workspaces = [
	{
		path: "packages/email-core",
		description: "Shared account contracts, with no UI dependencies.",
	},
	{
		path: "apps/web",
		description: "TanStack Start server and responsive React interface.",
	},
	{
		path: "apps/tui",
		description: "Reserved for a future OpenTUI terminal client.",
	},
];

function App() {
	return (
		<main className="page-wrap px-4 pb-8 pt-14">
			<HomeHero />
			<section className="island-shell mt-8 rounded-2xl p-6 sm:p-8">
				<p className="island-kicker mb-2">Workspace boundaries</p>
				<div className="grid gap-5 md:grid-cols-3">
					{workspaces.map((workspace) => (
						<article key={workspace.path}>
							<h3 className="mb-2 text-sm font-semibold text-[var(--sea-ink)]">
								<code>{workspace.path}</code>
							</h3>
							<p className="m-0 text-sm leading-6 text-[var(--sea-ink-soft)]">
								{workspace.description}
							</p>
						</article>
					))}
				</div>
			</section>
		</main>
	);
}
