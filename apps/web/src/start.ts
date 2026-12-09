import { OidcIdentityProvider } from "@lan-mail/email-core/server";
import { createMiddleware, createStart } from "@tanstack/react-start";
import { createApplication } from "./server/application";

const application = createApplicationAtEntry();

const applicationMiddleware = createMiddleware().server(async ({ next }) => {
	return next({ context: { application: await application } });
});

export const startInstance = createStart(() => ({
	requestMiddleware: [applicationMiddleware],
}));

async function createApplicationAtEntry() {
	const identityProvider = await OidcIdentityProvider.discover({
		issuer: Bun.env.OIDC_ISSUER ?? "",
		clientId: Bun.env.OIDC_CLIENT_ID ?? "",
		clientSecret: Bun.env.OIDC_CLIENT_SECRET,
		redirectUri: Bun.env.OIDC_REDIRECT_URI ?? "",
	});
	return createApplication(Bun.env, identityProvider);
}
