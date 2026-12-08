export type Result<Value, Failure> =
	| { readonly ok: true; readonly value: Value }
	| { readonly ok: false; readonly error: Failure };

export function ok<Value>(value: Value): Result<Value, never> {
	return { ok: true, value };
}

export function err<Failure>(error: Failure): Result<never, Failure> {
	return { ok: false, error };
}

/** Convert synchronous throws or promise rejections into a Result at an I/O boundary. */
export function fromPromise<Value, Failure>(
	operation: () => Value | Promise<Value>,
	mapError: (error: unknown) => Failure,
): Promise<Result<Value, Failure>> {
	return Promise.resolve()
		.then(operation)
		.then(ok, (error: unknown) => err(mapError(error)));
}

/** Compose synchronous or asynchronous fallible steps using promise flow. */
export function andThen<Value, Next, Failure>(
	result: Result<Value, Failure> | Promise<Result<Value, Failure>>,
	next: (
		value: Value,
	) => Result<Next, Failure> | Promise<Result<Next, Failure>>,
): Promise<Result<Next, Failure>> {
	return Promise.resolve(result).then((current) =>
		current.ok ? next(current.value) : current,
	);
}
