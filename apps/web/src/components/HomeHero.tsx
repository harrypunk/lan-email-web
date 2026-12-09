import { useNavigate } from "@tanstack/react-router";
import { useSession } from "../lib/session";
import { HomeHeroView } from "./HomeHeroView";

export default function HomeHero() {
	const session = useSession();
	const navigate = useNavigate();
	const onExplore = () => void navigate({ to: "/about" });
	const onLogin = () => window.location.assign("/auth/login");

	if (session.isPending) {
		return <HomeHeroView status="loading" onExplore={onExplore} />;
	}
	if (session.isError) {
		return <HomeHeroView status="unavailable" onExplore={onExplore} />;
	}
	if (session.data === null) {
		return (
			<HomeHeroView
				status="signed-out"
				onExplore={onExplore}
				onLogin={onLogin}
			/>
		);
	}
	return (
		<HomeHeroView
			status="signed-in"
			user={session.data}
			onExplore={onExplore}
		/>
	);
}
