import {Book, BookStatus, Chapter, Part, Platform} from "./_.ts"
import {BrowserContext} from "playwright"
import {encodeBase64Url} from "@std/encoding"
import {buffer} from "node:stream/consumers"
import {safe} from "../util/result.ts"
import {createLogger} from "../util/logger.ts"

const logger = createLogger("ciweimao")

export class Ciweimao implements Platform {
	ctx: BrowserContext

	constructor(ctx: BrowserContext) {
		this.ctx = ctx
	}

	async url(url: string) {
		logger.info({url}, "Fetching book information")

		const pageResult = await safe(() => this.ctx.newPage())
		if ("error" in pageResult) {
			logger.error({error: pageResult.error}, "Failed to create page")
			return pageResult
		}
		const page = pageResult.value
		logger.debug("Page created successfully")

		const goto = await safe(() => page.goto(url))
		if ("error" in goto) {
			logger.error({error: goto.error, url}, "Failed to navigate to page")
			return goto
		}
		logger.debug({url}, "Page navigation successful")

		const title = await safe(() =>
			page.locator(`.book-info h1`).first()
				.textContent().then((v) => v?.trim() || "")
		)
		if ("error" in title) {
			logger.error({error: title.error}, "Failed to fetch book title")
			return title
		}
		logger.debug({title: title.value}, "Fetched book title")

		const cover_url = await safe(() =>
			page.locator(`.cover`).first().locator(`img`)
				.first()
				.getAttribute("src").then((v) => v || "")
		)
		if ("error" in cover_url) {
			logger.error({error: cover_url.error}, "Failed to fetch cover URL")
			return cover_url
		}
		logger.debug({cover_url: cover_url.value}, "Fetched cover URL")

		const cover = await safe(() =>
			fetch(cover_url.value)
				.then((r) => buffer(r.body!))
				.then((b) => encodeBase64Url(b))
		)
		if ("error" in cover) {
			logger.error({error: cover.error}, "Failed to download cover image")
			return cover
		}
		logger.debug("Cover image downloaded and encoded")

		const description = await safe(() =>
			page.locator(`.book-desc`).first()
				.textContent().then((v) => v?.trim() || "")
		)
		if ("error" in description) {
			logger.error(
				{error: description.error},
				"Failed to fetch book description",
			)
			return description
		}
		logger.debug("Fetched book description")

		const author = await safe(() =>
			page.locator(`h1 span [target="_blank"]`).last()
				.textContent().then((v) => v?.trim() || "")
		)
		if ("error" in author) {
			logger.error(
				{error: author.error},
				"Failed to fetch author information",
			)
			return author
		}
		logger.debug({author: author.value}, "Fetched author information")

		const raw = await safe(() =>
			page.locator(`.update-state`).first()
				.textContent().then((v) => v?.trim() || "")
		)
		if ("error" in raw) {
			logger.error({error: raw.error}, "Failed to fetch book status")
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
			logger.error(
				{error: status.error, rawStatus: raw.value},
				"Failed to parse book status",
			)
			return status
		}
		logger.debug({status: status.value}, "Fetched book status")

		const parts = await safe(async () => {
			logger.debug("Fetching chapter list")
			const expand = page.locator(`.book-chapter-detail [id="J_ReadAll"]`)
				.last()

			await expand.click()
			await expand.waitFor({state: "hidden", timeout: 1000})
			logger.debug("Expanded full chapter list")

			const result = []

			// the first one is not a chapter, drop it
			const [_, ...parts] = await page.locator(`.book-chapter-box`).all()
			logger.debug({partsCount: parts.length}, "Found parts")

			for (const p of parts) {
				const title = await p.locator(`.sub-tit`).first()
					.textContent()
				if (title === null || title === "") {
					continue
				}

				const part: Part = {
					title,
					chapters: [],
				}

				const chapters = await p.locator(`ul`).first()
					.locator(`li`).all()

				for (const c of chapters) {
					const title = await c.textContent()
					if (title === null || title === "") {
						continue
					}

					const chapter: Chapter = {
						title,
						sections: [],
					}

					part.chapters.push(chapter)
				}

				logger.debug({
					partTitle: title,
					chaptersCount: part.chapters.length,
				}, "Processed part")
				result.push(part)
			}

			return result
		})
		if ("error" in parts) {
			logger.error({error: parts.error}, "Failed to fetch chapter list")
			return parts
		}
		logger.debug({
			totalParts: parts.value.length,
			totalChapters: parts.value.reduce(
				(sum, p) => sum + p.chapters.length,
				0,
			),
		}, "Chapter list fetched successfully")

		const book: Book = {
			title: title.value,
			cover: cover.value,
			description: description.value,
			status: status.value,
			author: author.value,
			parts: parts.value,
		}

		return {value: book}
	}

	async *keyword(_keyword: string) {
		// TODO: Implement keyword search
		yield* (async function* () {
			throw new Error("Keyword search not implemented")
		})()
	}
}
