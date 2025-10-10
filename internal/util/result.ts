// deno-lint-ignore-file no-explicit-any
export type Result<T = undefined> = {
	value: T
} | {
	error: Error
}

export const safe = <R>(
	func: () => R,
): R extends Promise<infer T> ? Promise<Result<T>> : Result<R> => {
	try {
		const value = func()

		if (value instanceof Promise) {
			return value.then((v) => ({value: v}))
				.catch((e) => ({
					error: e instanceof Error ? e : new Error(String(e)),
				})) as any
		}

		return {value} as any
	} catch (e) {
		return {error: e instanceof Error ? e : new Error(String(e))} as any
	}
}
