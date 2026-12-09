import preview from "../../.storybook/preview";
import { HomeHeroView } from "./HomeHeroView";

const meta = preview.meta({
	title: "Home/HomeHero",
	component: HomeHeroView,
	parameters: { layout: "fullscreen" },
});

export const Loading = meta.story({
	args: { status: "loading" },
});

export const Unavailable = meta.story({
	args: { status: "unavailable" },
});

export const SignedOut = meta.story({
	args: { status: "signed-out" },
});

export const SignedIn = meta.story({
	args: {
		status: "signed-in",
		user: {
			id: "user-1",
			email: "person@example.test",
			displayName: "Example Person",
		},
	},
});
