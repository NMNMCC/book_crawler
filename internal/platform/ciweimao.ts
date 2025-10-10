import {BookStatus, Chapter, Platform} from "./_.ts"
import {BrowserContext} from "playwright"
import {encodeBase64Url} from "@std/encoding"
import {buffer} from "node:stream/consumers"
import {safe} from "../util/result.ts"

export class Ciweimao implements Platform {
	ctx: BrowserContext

	constructor(ctx: BrowserContext) {
		this.ctx = ctx
	}

	async url(url: string) {
		const pageResult = await safe(() => this.ctx.newPage())
		if ("error" in pageResult) {
			return pageResult
		}
		const page = pageResult.value

		const gotoResult = await safe(() =>
			page.goto(url, {waitUntil: "networkidle"})
		)
		if ("error" in gotoResult) {
			return gotoResult
		}

		const title = await safe(() =>
			page.locator(`.book-info h1`).first()
				.textContent().then((v) => v?.trim() || "")
		)
		if ("error" in title) {
			return title
		}

		const coverUrl = await safe(() =>
			page.locator(`.cover`).first().locator(`img`)
				.first()
				.getAttribute("src").then((v) => v || "")
		)
		if ("error" in coverUrl) {
			return coverUrl
		}

		const cover = await safe(() =>
			fetch(coverUrl.value)
				.then((r) => buffer(r.body!))
				.then((b) => encodeBase64Url(b))
		)
		if ("error" in cover) {
			return cover
		}

		const description = await safe(() =>
			page.locator(`.book-desc`).first()
				.textContent().then((v) => v?.trim() || "")
		)
		if ("error" in description) {
			return description
		}

		const author = await safe(() =>
			page.locator(`h1 span [target="_blank"]`).last()
				.textContent().then((v) => v?.trim() || "")
		)
		if ("error" in author) {
			return author
		}

		const raw = await safe(() =>
			page.locator(`.update-state`).first()
				.textContent().then((v) => v?.trim() || "")
		)
		if ("error" in raw) {
			return raw
		}

		const status = safe(() => {
			let result: BookStatus
			if (raw.value.includes("连载")) {
				result = "Serializing"
			} else if (raw.value.includes("完结")) {
				result = "Finished"
			} else if (raw.value.includes("暂停")) {
				result = "Paused"
			} else {
				throw new Error(`Unknown status: ${raw.value}`)
			}
			return result
		})
		if ("error" in status) {
			return status
		}

		const chapter: Chapter[] = []

		return {
			value: {
				title: title.value,
				cover: cover.value,
				description: description.value,
				status: status.value,
				author: author.value,
				chapter: chapter,
			},
		}
	}

	async *keyword(_keyword: string) {
		// TODO: Implement keyword search
		yield* (async function* () {
			throw new Error("Keyword search not implemented")
		})()
	}
}
