import playwright from "playwright"

const browser = await playwright.chromium.launch({
	channel: "chrome",
	headless: false,
})

const page = await browser.newPage()
