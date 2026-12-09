import * as v from "valibot";

export function parseWith<T>(
	schema: v.GenericSchema<unknown, T>,
	body: unknown,
	message: string,
): T {
	const result = v.safeParse(schema, body);
	if (!result.success) {
		throw new Error(message);
	}
	return result.output;
}
