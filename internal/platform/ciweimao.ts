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

		const _page = await safe(() => this.ctx.newPage())
		if ("error" in _page) {
			logger.error({error: _page.error}, "Failed to create page")
			return _page
		}
		const page = _page.value
		logger.debug("Page created successfully")

		const goto = await safe(() => page.goto(url))
		if ("error" in goto) {
			logger.error({error: goto.error, url}, "Failed to navigate to page")
			return goto
		}
		logger.debug({url}, "Page navigation successful")

		const title = await safe(() =>
			page.locator(`.book-info h1`).first()
				.evaluate((el: HTMLHeadingElement) =>
					el.childNodes[0].textContent!.trim()
				)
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
			await expand.waitFor({state: "hidden"})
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
					.locator(`li`).allTextContents()

				for (const c of chapters) {
					const title = c.trim()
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

		page.close()
		return {value: book}
	}

	async *keyword(url: string, offset = 0, limit = Infinity) {
		logger.info({url, offset, limit}, "Fetching books by list page")

		const _page = await safe(() => this.ctx.newPage())
		if ("error" in _page) {
			logger.error({error: _page.error}, "Failed to create page for list")
			return _page
		}
		const page = _page.value
		logger.debug("List page created successfully")

		const goto = await safe(() => page.goto(url))
		if ("error" in goto) {
			logger.error(
				{error: goto.error, url},
				"Failed to navigate to list page",
			)
			return goto
		}
		logger.debug({url}, "List page navigation successful")

		const _limit = await safe(() =>
			page.locator(`.pageSkip i`).last().textContent().then(Number)
		)
		if ("error" in _limit) {
			logger.error(
				{error: _limit.error},
				"Failed to fetch total page count",
			)
			return _limit
		}

		limit = Math.min(limit, _limit.value)
		logger.debug(
			{totalPages: _limit.value, effectiveLimit: limit, offset},
			"Calculated page range",
		)

		let count = 0
		for (let index = offset; index < limit; index++) {
			logger.debug(
				{index, progress: `${index + 1}/${limit}`},
				"Processing list page",
			)

			const links = await page.locator(`a[href]`).all()
			logger.debug(
				{count: links.length, page: index},
				"Found book entries on list page",
			)

			for (const link of links) {
				const href = await safe(() => link.getAttribute("href"))
				if ("error" in href) {
					logger.error(
						{error: href.error},
						"Failed to extract book href",
					)
					continue
				}
				if (href.value === null) {
					logger.warn(
						"Encountered book entry with missing href, skipping",
					)
					continue
				}
				if (!href.value.startsWith("https://www.ciweimao.com/book/")) {
					continue
				}

				const result = await this.url(href.value)
				if ("error" in result) {
					logger.error(
						{error: result.error, href: href.value},
						"Failed to fetch book detail",
					)
				} else {
					logger.info({
						title: result.value.title,
						author: result.value.author,
					}, "Fetched book detail successfully")
				}
				yield result
				count++
			}
			logger.info({
				page: index,
				booksOnPage: links.length,
				totalProcessed: count,
			}, "Finished processing list page")

			if (index + 2 <= limit) {
				logger.debug({nextPage: index + 2}, "Navigating to next page")
				const nextPage = await safe(() =>
					page.locator(`.pagination a`)
						.getByText(`${index + 2}`).first().click()
				)
				if ("error" in nextPage) {
					logger.error(
						{error: nextPage.error, targetPage: index + 2},
						"Failed to navigate to next page",
					)
					break
				}
				await page.waitForLoadState("networkidle")
				logger.debug({page: index + 2}, "Next page loaded successfully")
			}
		}

		await page.close()
		logger.info(
			{totalBooks: count, pagesProcessed: limit - offset},
			"Completed list page processing",
		)
	}
}
