import {Book, BookStatus, Chapter, Platform} from "./_.ts"
import {BrowserContext} from "playwright"
import {Effect} from "effect"
import {encodeBase64Url} from "@std/encoding"
import {buffer} from "node:stream/consumers"

export class Ciweimao implements Platform {
	ctx: BrowserContext

	constructor(ctx: BrowserContext) {
		this.ctx = ctx
	}

	url(url: string): Effect.Effect<Book, Error> {
		return Effect.gen(this, function* (this) {
			const page = yield* Effect.tryPromise(() => this.ctx.newPage())

			yield* Effect.tryPromise(() =>
				page.goto(url, {waitUntil: "networkidle"})
			)

			const title: string = yield* Effect.tryPromise(() =>
				page.locator(`.book-info h1`).first()
					.textContent().then((v) => v?.trim() || "")
			)

			const cover: string = yield* Effect.tryPromise(() =>
				page.locator(`.cover`).first().locator(`img`).first()
					.getAttribute("src").then((v) => v || "")
			).pipe(
				Effect.flatMap((v: string) =>
					Effect.tryPromise(() =>
						fetch(v)
							.then((r) => buffer(r.body!))
							.then((b) => encodeBase64Url(b))
					)
				),
			)

			const description: string = yield* Effect.tryPromise(() =>
				page.locator(`.book-desc`).first()
					.textContent().then((v) => v?.trim() || "")
			)

			const author: string = yield* Effect.tryPromise(() =>
				page.locator(`h1 span [target="_blank"]`).last()
					.textContent().then((v) => v?.trim() || "")
			)

			const status = yield* Effect.tryPromise(
				async (): Promise<BookStatus> => {
					const raw = await page.locator(`.update-state`).first()
						.textContent().then((v) => v?.trim() || "")

					if (raw.includes("连载")) {
						return "Serializing"
					} else if (raw.includes("完结")) {
						return "Finished"
					} else if (raw.includes("暂停")) {
						return "Paused"
					} else {
						throw new Error(`Unknown status: ${raw}`)
					}
				},
			)

			const chapter: Chapter[] = yield* Effect.fail(
				new Error("Not implemented"),
			)

			return {
				title,
				cover,
				description,
				status,
				author,
				chapter,
			}
		})
	}

	async *keyword(_keyword: string) {
		yield Effect.fail(new Error("Not implemented"))
	}
}
