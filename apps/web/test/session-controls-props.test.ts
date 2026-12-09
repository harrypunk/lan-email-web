import { describe, expect, mock, test } from "bun:test";
import { toSessionControlsProps } from "#/components/SessionControls";

const user = {
	id: "user-1",
	email: "person@example.test",
	displayName: "Example Person",
};

describe("session controls state mapping", () => {
	test("maps pending session state", () => {
		const props = toSessionControlsProps(
			{
				isPending: true,
				isError: false,
				data: undefined,
				refetch: async () => {},
			},
			{ isPending: false, isError: false, mutate: () => {} },
		);
		expect(props).toEqual({ state: "loading" });
	});

	test("treats undefined session data as loading", () => {
		const props = toSessionControlsProps(
			{
				isPending: false,
				isError: false,
				data: undefined,
				refetch: async () => {},
			},
			{ isPending: false, isError: false, mutate: () => {} },
		);
		expect(props).toEqual({ state: "loading" });
	});

	test("maps errors to a retry callback", async () => {
		const refetch = mock(async () => {});
		const props = toSessionControlsProps(
			{ isPending: false, isError: true, data: undefined, refetch },
			{ isPending: false, isError: false, mutate: () => {} },
		);

		if (props.state !== "error") {
			throw new Error("Expected error state.");
		}
		await props.onRetry();
		expect(refetch).toHaveBeenCalledTimes(1);
	});

	test("maps a null user to signed out", () => {
		const props = toSessionControlsProps(
			{ isPending: false, isError: false, data: null, refetch: async () => {} },
			{ isPending: false, isError: false, mutate: () => {} },
		);
		expect(props).toEqual({ state: "signed-out" });
	});

	test("maps user and logout state to signed in", () => {
		const mutate = mock(() => {});
		const props = toSessionControlsProps(
			{ isPending: false, isError: false, data: user, refetch: async () => {} },
			{ isPending: true, isError: true, mutate },
		);

		if (props.state !== "signed-in") {
			throw new Error("Expected signed-in state.");
		}
		expect(props.user).toEqual(user);
		expect(props.isLoggingOut).toBe(true);
		expect(props.hasLogoutError).toBe(true);
		props.onLogout();
		expect(mutate).toHaveBeenCalledTimes(1);
	});
});
