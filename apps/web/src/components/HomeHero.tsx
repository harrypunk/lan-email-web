import { useSession } from "../lib/session";
import { HomeHeroView } from "./HomeHeroView";

export default function HomeHero() {
	const session = useSession();

	if (session.isPending) {
		return <HomeHeroView status="loading" />;
	}
	if (session.isError) {
		return <HomeHeroView status="unavailable" />;
	}
	if (session.data === null) {
		return <HomeHeroView status="signed-out" />;
	}
	return <HomeHeroView status="signed-in" user={session.data} />;
}
