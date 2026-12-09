import { Button } from "#/components/ui/button";

export interface LoginPageViewProps {
	loginUrl: string;
}

export function LoginPageView({ loginUrl }: LoginPageViewProps) {
	return (
		<main className="flex min-h-dvh w-full items-center justify-center p-4">
			<Button asChild>
				<a href={loginUrl} data-storybook-navigation="login">
					OpenID login
				</a>
			</Button>
		</main>
	);
}
