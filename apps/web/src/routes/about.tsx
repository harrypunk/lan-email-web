import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/about")({
	component: About,
});

const boundaries = [
	[
		"Shared core",
		"Account types and provider capabilities stay independent of React and the terminal. Secrets and server integrations must not leak into browser-safe contracts.",
	],
	[
		"Web application",
		"TanStack Start owns HTTP routes, server functions, sessions, and the responsive mailbox UI. Node-only IMAP, SMTP, OAuth, and database modules stay on the server.",
	],
	[
		"Provider proof first",
		"The next milestone is one Outlook account completing consent, IMAP read, SMTP send, token refresh, and revoked-access handling—not a full sync engine.",
	],
];

function About() {
	return (
		<main className="page-wrap px-4 py-12">
			<section className="island-shell rounded-2xl p-6 sm:p-8">
				<p className="island-kicker mb-2">Architecture</p>
				<h1 className="display-title mb-3 text-4xl font-bold text-[var(--sea-ink)] sm:text-5xl">
					Small surfaces, explicit boundaries.
				</h1>
				<p className="m-0 max-w-3xl text-base leading-8 text-[var(--sea-ink-soft)]">
					The monorepo shares stable mail contracts without sharing UI code. The
					web app is the first implementation; the OpenTUI workspace remains an
					intentional placeholder.
				</p>
				<div className="mt-8 grid gap-4 md:grid-cols-3">
					{boundaries.map(([title, description]) => (
						<article
							key={title}
							className="feature-card rounded-2xl border border-[var(--line)] p-5"
						>
							<h2 className="mb-2 text-base font-semibold text-[var(--sea-ink)]">
								{title}
							</h2>
							<p className="m-0 text-sm leading-6 text-[var(--sea-ink-soft)]">
								{description}
							</p>
						</article>
					))}
				</div>
			</section>
		</main>
	);
}
