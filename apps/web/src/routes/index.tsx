import { mailProviders } from "@lan-mail/email-core";
import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/")({ component: App });

const workspaces = [
	{
		path: "packages/email-core",
		description:
			"Shared account contracts and provider metadata, with no UI dependencies.",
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
			<section className="island-shell rise-in relative overflow-hidden rounded-[2rem] px-6 py-10 sm:px-10 sm:py-14">
				<div className="pointer-events-none absolute -left-20 -top-24 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(79,184,178,0.32),transparent_66%)]" />
				<div className="pointer-events-none absolute -bottom-20 -right-20 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(47,106,74,0.18),transparent_66%)]" />
				<p className="island-kicker mb-3">Lightweight self-hosted webmail</p>
				<h1 className="display-title mb-5 max-w-3xl text-4xl leading-[1.02] font-bold tracking-tight text-[var(--sea-ink)] sm:text-6xl">
					Your mailboxes, at home on your LAN.
				</h1>
				<p className="mb-8 max-w-2xl text-base text-[var(--sea-ink-soft)] sm:text-lg">
					LAN Mail is a small foundation for independent users, multiple mail
					accounts, and secure provider connections—without a background sync
					platform or a heavyweight mail server.
				</p>
				<div className="flex flex-wrap gap-3">
					<Link
						to="/about"
						className="rounded-full border border-[rgba(50,143,151,0.3)] bg-[rgba(79,184,178,0.14)] px-5 py-2.5 text-sm font-semibold text-[var(--lagoon-deep)] no-underline transition hover:-translate-y-0.5 hover:bg-[rgba(79,184,178,0.24)]"
					>
						Explore the architecture
					</Link>
					<a
						href="https://tanstack.com/start/latest"
						target="_blank"
						rel="noopener noreferrer"
						className="rounded-full border border-[rgba(23,58,64,0.2)] bg-white/50 px-5 py-2.5 text-sm font-semibold text-[var(--sea-ink)] no-underline transition hover:-translate-y-0.5 hover:border-[rgba(23,58,64,0.35)]"
					>
						TanStack Start docs
					</a>
				</div>
			</section>

			<section className="mt-10" aria-labelledby="provider-heading">
				<p className="island-kicker mb-2">Shared provider definitions</p>
				<h2
					id="provider-heading"
					className="display-title mb-5 text-3xl font-bold"
				>
					One core, ready for every client
				</h2>
				<div className="grid gap-4 md:grid-cols-2">
					{mailProviders.map((provider, index) => (
						<article
							key={provider.id}
							className="island-shell feature-card rise-in rounded-2xl p-5"
							style={{ animationDelay: `${index * 90 + 80}ms` }}
						>
							<div className="mb-3 flex items-center justify-between gap-3">
								<h3 className="m-0 text-lg font-semibold text-[var(--sea-ink)]">
									{provider.name}
								</h3>
								<span className="demo-pill">Planned</span>
							</div>
							<p className="m-0 text-sm leading-6 text-[var(--sea-ink-soft)]">
								{provider.setupNote}
							</p>
							<div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold text-[var(--sea-ink-soft)]">
								<span className="demo-pill">OAuth2 + PKCE</span>
								<span className="demo-pill">IMAP</span>
								<span className="demo-pill">SMTP</span>
							</div>
						</article>
					))}
				</div>
			</section>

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
