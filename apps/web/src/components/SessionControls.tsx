import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { HttpRequestError } from "../lib/http";
import { SESSION_QUERY_KEY, useSession } from "../lib/session";
import type { SessionControlsViewProps } from "./SessionControlsView";
import { SessionControlsView } from "./SessionControlsView";

export function useSessionControlsProps(): SessionControlsViewProps {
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
		return { state: "loading" };
	}
	if (session.isError) {
		return {
			state: "error",
			onRetry: () => void session.refetch(),
		};
	}
	if (session.data === null) {
		return { state: "signed-out" };
	}
	return {
		state: "signed-in",
		user: session.data,
		isLoggingOut: logout.isPending,
		hasLogoutError: logout.isError,
		onLogout: () => logout.mutate(),
	};
}

export default function SessionControls() {
	return <SessionControlsView {...useSessionControlsProps()} />;
}
