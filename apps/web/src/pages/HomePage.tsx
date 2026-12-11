import { Navigate } from "@tanstack/react-router";
import { LoginPageView } from "#/components/auth/LoginPageView";
import { useSession } from "#/lib/session";

export function HomePage() {
	const session = useSession();

	if (session.isPending) {
		return null;
	}
	if (session.isError || session.data === null) {
		return <LoginPageView loginUrl="/auth/login" />;
	}
	return <Navigate to="/mailbox" replace />;
}
