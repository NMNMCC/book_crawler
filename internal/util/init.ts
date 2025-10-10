import playwright from "playwright"
import {createLogger} from "./logger.ts"

const logger = createLogger("init")

export const init = async () => {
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

		logger.info("Browser initialization completed")
		return {browser, context}
	} catch (error) {
		logger.error({error}, "Failed to initialize browser")
		throw error
	}
}
