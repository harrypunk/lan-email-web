import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { LogIn, LogOut } from "lucide-react";
import { HttpRequestError } from "../lib/http";
import { SESSION_QUERY_KEY, useSession } from "../lib/session";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Spinner } from "./ui/spinner";

export default function SessionControls() {
	const session = useSession();
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const logout = useMutation({
		mutationFn: async () => {
			const response = await fetch("/auth/logout", {
				method: "POST",
				credentials: "same-origin",
			});
			if (!response.ok) {
				throw new HttpRequestError(response.status);
			}
		},
		onSuccess: () => {
			queryClient.clear();
			queryClient.setQueryData(SESSION_QUERY_KEY, null);
			void navigate({ to: "/" });
		},
	});

	if (session.isPending) {
		return <Spinner label="Checking local session" />;
	}

	if (session.isError) {
		return (
			<Button
				variant="outline"
				size="sm"
				onClick={() => void session.refetch()}
			>
				Retry session
			</Button>
		);
	}

	if (session.data === null) {
		return (
			<Button asChild size="sm">
				<a href="/auth/login">
					<LogIn className="h-4 w-4" aria-hidden="true" />
					Sign in
				</a>
			</Button>
		);
	}

	const userName =
		session.data.displayName ?? session.data.email ?? "Local user";
	const logoutLabel = logout.isError ? "Retry sign out" : "Sign out";

	return (
		<div className="flex items-center gap-2">
			<Badge
				className="hidden max-w-44 truncate font-medium text-[var(--sea-ink-soft)] lg:inline-flex"
				title={session.data.email ?? undefined}
			>
				{userName}
			</Badge>
			<Button
				variant="outline"
				size="sm"
				onClick={() => logout.mutate()}
				disabled={logout.isPending}
				title={logout.isError ? "Sign out failed. Try again." : "Sign out"}
			>
				{logout.isPending && <Spinner label="Signing out" />}
				{!logout.isPending && <LogOut className="h-4 w-4" aria-hidden="true" />}
				<span className="hidden sm:inline">{logoutLabel}</span>
			</Button>
		</div>
	);
}
