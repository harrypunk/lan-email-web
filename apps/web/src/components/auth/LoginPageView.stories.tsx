import preview from "#storybook/preview";
import { LoginPageView } from "./LoginPageView";

const meta = preview.meta({
	title: "Auth/LoginPage",
	component: LoginPageView,
	parameters: { layout: "fullscreen" },
});

export const SignedOut = meta.story({
	args: { loginUrl: "/auth/login" },
});
