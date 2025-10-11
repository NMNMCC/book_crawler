import playwright from "playwright"
import {createLogger} from "../util/logger.ts"
import {FileSystemWriter} from "../writer/filesystem.ts"

const logger = createLogger("init")

export const test_init = async () => {
	logger.info("Initializing browser")

	try {
		const browser = await playwright.chromium.launch({
			channel: "chrome",
			headless: false,
			slowMo: 100,
		})
		logger.debug(
			{headless: false, channel: "chrome"},
			"Browser launched successfully",
		)

		const context = await browser.newContext()
		logger.debug("Browser context created")

		const writer = new FileSystemWriter(
			`./${Date.now()}.test.json`,
		)

		logger.info("Browser initialization completed")
		return {browser, context, writer}
	} catch (error) {
		logger.error({error}, "Failed to initialize browser")
		throw error
	}
}
