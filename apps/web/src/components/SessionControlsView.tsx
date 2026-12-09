import type { LocalUser } from "@lan-mail/email-core";
import { LogIn, LogOut } from "lucide-react";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { RetryButton } from "./ui/retry-button";
import { Spinner } from "./ui/spinner";

export type SessionControlsViewProps =
	| { state: "loading" }
	| { state: "error"; onRetry: () => void }
	| { state: "signed-out" }
	| {
			state: "signed-in";
			user: LocalUser;
			onLogout: () => void;
			isLoggingOut?: boolean;
			hasLogoutError?: boolean;
	  };

export function SessionControlsView(props: SessionControlsViewProps) {
	if (props.state === "loading") {
		return <Spinner label="Checking local session" />;
	}

	if (props.state === "error") {
		return <RetryButton onRetry={props.onRetry}>Retry session</RetryButton>;
	}

	if (props.state === "signed-out") {
		return (
			<Button asChild size="sm">
				<a href="/auth/login" data-storybook-navigation="login">
					<LogIn className="h-4 w-4" aria-hidden="true" />
					Sign in
				</a>
			</Button>
		);
	}

	const userName = props.user.displayName ?? props.user.email ?? "Local user";
	const logoutLabel = props.hasLogoutError ? "Retry sign out" : "Sign out";
	const logoutTitle = props.hasLogoutError
		? "Sign out failed. Try again."
		: "Sign out";

	return (
		<div className="flex items-center gap-2">
			<Badge
				className="hidden max-w-44 truncate font-medium text-[var(--sea-ink-soft)] lg:inline-flex"
				title={props.user.email ?? undefined}
			>
				{userName}
			</Badge>
			<Button
				variant="outline"
				size="sm"
				onClick={props.onLogout}
				disabled={props.isLoggingOut}
				title={logoutTitle}
			>
				{props.isLoggingOut && <Spinner label="Signing out" />}
				{!props.isLoggingOut && (
					<LogOut className="h-4 w-4" aria-hidden="true" />
				)}
				<span className="hidden sm:inline">{logoutLabel}</span>
			</Button>
		</div>
	);
}
