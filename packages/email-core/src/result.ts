export type Result<Value, Failure> =
	| { readonly ok: true; readonly value: Value }
	| { readonly ok: false; readonly error: Failure };

export function ok<Value>(value: Value): Result<Value, never> {
	return { ok: true, value };
}

export function err<Failure>(error: Failure): Result<never, Failure> {
	return { ok: false, error };
}

/** Compose a synchronous or asynchronous fallible step without control-flow guards. */
export async function andThen<Value, Next, Failure>(
	result: Result<Value, Failure>,
	next: (
		value: Value,
	) => Result<Next, Failure> | Promise<Result<Next, Failure>>,
): Promise<Result<Next, Failure>> {
	return result.ok ? next(result.value) : result;
}
