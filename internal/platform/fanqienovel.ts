import {Book, BookStatus, Chapter, Part, Platform} from "./_.ts"
import {BrowserContext} from "playwright"
import {encodeBase64Url} from "@std/encoding"
import {buffer} from "node:stream/consumers"
import {safe} from "../util/result.ts"
import {createLogger} from "../util/logger.ts"

const logger = createLogger("fanqienovel")

interface FanqiePageData {
	author: string
	authorId: string
	bookId: string
	bookName: string
	status: number
	abstract: string
	thumbUri: string
	wordNumber: number
	description: string
	avatarUri: string
	lastPublishTime: string
	lastChapterItemId: string
	lastChapterTitle: string
	chapterTotal: number
	chapterList: Array<{
		volumeName: string
		itemId: string
		title: string
		needPay: number
		order: number
	}>
	chapterListWithVolume?: Array<{
		volumeName: string
		itemId: string
		title: string
		needPay: number
		order: number
	}>
}

export class Fanqienovel implements Platform {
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

		// Wait for the page content to load
		await page.waitForLoadState("networkidle")
		logger.debug("Page content loaded")

		// Try to load all chapters by clicking "查看更多" button if it exists
		const loadMore = await safe(async () => {
			const moreButton = page.locator(".page-directory-more")
			const isVisible = await moreButton.isVisible()

			if (isVisible) {
				logger.debug("Found '查看更多' button, loading all chapters")
				await moreButton.click()
				await page.waitForTimeout(2000) // Wait for chapters to load
				return true
			}
			return false
		})
		if ("error" in loadMore) {
			logger.warn(
				{error: loadMore.error},
				"Failed to check for '查看更多' button",
			)
		} else if (loadMore.value) {
			logger.debug("Successfully loaded additional chapters")
		}

		// Extract data from window.__INITIAL_STATE__
		const pageData = await safe(async () => {
			const result = await page.evaluate(() => {
				const state = (window as any).__INITIAL_STATE__
				if (!state || !state.page) {
					throw new Error("Initial state data not found")
				}
				return state.page as FanqiePageData
			})
			return result
		})
		if ("error" in pageData) {
			logger.error({error: pageData.error}, "Failed to extract page data")
			return pageData
		}
		logger.debug({
			title: pageData.value.bookName,
			author: pageData.value.author,
			chapterCount: pageData.value.chapterTotal,
		}, "Extracted page data")

		const data = pageData.value

		// Extract title
		const title = data.bookName.trim()

		// Extract and encode cover
		const cover = await safe(async () => {
			if (!data.thumbUri) {
				throw new Error("Cover URL not found")
			}
			const response = await fetch(data.thumbUri)
			if (!response.ok) {
				throw new Error(`Failed to fetch cover: ${response.statusText}`)
			}
			const imageBuffer = await buffer(response.body!)
			return encodeBase64Url(imageBuffer)
		})
		if ("error" in cover) {
			logger.error(
				{error: cover.error},
				"Failed to download and encode cover",
			)
			return cover
		}
		logger.debug("Cover image downloaded and encoded")

		// Extract description
		const description = data.abstract.trim()

		// Extract author
		const author = data.author.trim()

		// Parse status
		const status = safe(() => {
			let result: BookStatus
			if (data.status === 1) {
				result = "Finished"
			} else {
				result = "Serializing"
			}
			return result
		})
		if ("error" in status) {
			logger.error(
				{error: status.error, rawStatus: data.status},
				"Failed to parse book status",
			)
			return status
		}
		logger.debug({status: status.value}, "Parsed book status")

		// Parse chapters and organize into parts
		const parts = safe(() => {
			logger.debug("Processing chapter list")
			const chapters = data.chapterListWithVolume || data.chapterList
			logger.debug({totalChapters: chapters.length}, "Found chapters")

			// Group chapters by volume
			const volumeMap = new Map<string, typeof chapters>()
			for (const chapter of chapters) {
				const volumeName = chapter.volumeName || "正文"
				if (!volumeMap.has(volumeName)) {
					volumeMap.set(volumeName, [])
				}
				volumeMap.get(volumeName)!.push(chapter)
			}

			const result: Part[] = []

			// Sort volumes by their first chapter order
			const sortedVolumes = Array.from(volumeMap.entries())
				.sort(([, a], [, b]) => a[0]?.order - b[0]?.order)

			for (const [volumeName, volumeChapters] of sortedVolumes) {
				// Sort chapters within the volume
				volumeChapters.sort((a: any, b: any) => b.order - a.order)

				const part: Part = {
					title: volumeName,
					chapters: [],
				}

				for (const chapter of volumeChapters) {
					if (!chapter.title) {
						continue
					}
					const chapterTitle = chapter.title.trim()
					if (chapterTitle === "") {
						continue
					}

					const chapterObj: Chapter = {
						title: chapterTitle,
						sections: [],
					}

					part.chapters.push(chapterObj)
				}

				if (part.chapters.length > 0) {
					logger.debug({
						partTitle: volumeName,
						chaptersCount: part.chapters.length,
					}, "Processed volume")
					result.push(part)
				}
			}

			return result
		})
		if ("error" in parts) {
			logger.error({error: parts.error}, "Failed to process chapter list")
			return parts
		}
		logger.debug({
			totalParts: parts.value.length,
			totalChapters: parts.value.reduce(
				(sum, p) => sum + p.chapters.length,
				0,
			),
		}, "Chapter list processed successfully")

		const book: Book = {
			title,
			cover: cover.value,
			description,
			status: status.value,
			author,
			parts: parts.value,
		}

		await page.close()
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

		await page.waitForLoadState("networkidle")

		// Look for book links on the page
		const links = await safe(() => page.locator(`a[href*="/page/"]`).all())
		if ("error" in links) {
			logger.error({error: links.error}, "Failed to find book links")
			return links
		}
		logger.debug({count: links.value.length}, "Found potential book links")

		let processedCount = 0
		const seenUrls = new Set<string>()

		for (const link of links.value) {
			if (processedCount >= limit) {
				break
			}

			const href = await safe(() => link.getAttribute("href"))
			if ("error" in href) {
				logger.error({error: href.error}, "Failed to extract book href")
				continue
			}

			if (href.value === null || !href.value.includes("/page/")) {
				continue
			}

			// Construct full URL if needed
			const fullUrl = href.value.startsWith("http")
				? href.value
				: `https://fanqienovel.com${href.value}`

			if (seenUrls.has(fullUrl)) {
				continue
			}
			seenUrls.add(fullUrl)

			logger.debug({url: fullUrl}, "Processing book link")

			const result = await this.url(fullUrl)
			if ("error" in result) {
				logger.error(
					{error: result.error, href: fullUrl},
					"Failed to fetch book detail",
				)
			} else {
				logger.info({
					title: result.value.title,
					author: result.value.author,
				}, "Fetched book detail successfully")
			}
			yield result
			processedCount++
		}

		await page.close()
		logger.info(
			{totalBooks: processedCount},
			"Completed list page processing",
		)
	}
}
