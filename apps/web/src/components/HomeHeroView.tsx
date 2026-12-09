import type { LocalUser } from "@lan-mail/email-core";
import { Link } from "@tanstack/react-router";
import { LogIn, ShieldCheck } from "lucide-react";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";

export type HomeHeroViewProps =
	| { status: "loading" | "unavailable" }
	| { status: "signed-out" }
	| { status: "signed-in"; user: LocalUser };

export function HomeHeroView(props: HomeHeroViewProps) {
	return (
		<section className="island-shell rise-in relative overflow-hidden rounded-[2rem] px-6 py-10 sm:px-10 sm:py-14">
			<div className="pointer-events-none absolute -left-20 -top-24 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(79,184,178,0.32),transparent_66%)]" />
			<div className="pointer-events-none absolute -bottom-20 -right-20 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(47,106,74,0.18),transparent_66%)]" />
			<p className="island-kicker mb-3">Lightweight self-hosted webmail</p>
			<h1 className="display-title mb-5 max-w-3xl text-4xl leading-[1.02] font-bold tracking-tight text-[var(--sea-ink)] sm:text-6xl">
				{heroTitle(props)}
			</h1>
			<p className="mb-8 max-w-2xl text-base text-[var(--sea-ink-soft)] sm:text-lg">
				LAN Mail is a small foundation for independent users, multiple IMAP/SMTP
				accounts, and safe message reading—without a background sync platform or
				a heavyweight mail server.
			</p>
			<div className="flex flex-wrap gap-3">
				<Button asChild variant="outline">
					<Link to="/about">Explore the architecture</Link>
				</Button>
				{props.status === "signed-out" && (
					<Button asChild>
						<a href="/auth/login" data-storybook-navigation="login">
							<LogIn className="h-4 w-4" aria-hidden="true" />
							Sign in with SSO
						</a>
					</Button>
				)}
				{props.status === "signed-in" && (
					<>
						<Badge variant="success" className="px-4 py-2.5">
							<ShieldCheck className="h-4 w-4" aria-hidden="true" />
							Local session active
						</Badge>
						<Button asChild variant="outline">
							<Link to="/accounts">Open accounts</Link>
						</Button>
					</>
				)}
			</div>
		</section>
	);
}

function heroTitle(props: HomeHeroViewProps): string {
	if (props.status !== "signed-in") {
		return "Your mailboxes, at home on your LAN.";
	}
	const name =
		props.user.displayName ?? props.user.email ?? "your local account";
	return `Welcome back, ${name}.`;
}
