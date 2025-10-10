import {Ciweimao} from "./ciweimao.ts"
import playwright from "playwright"

Deno.test("ciweimao", async () => {
	const browser = await playwright.chromium.launch({
		channel: "chrome",
		headless: false,
	})
	const context = await browser.newContext()

	const platform = new Ciweimao(context)

	const book = await platform.url("https://www.ciweimao.com/book/100340129")
	if ("error" in book) {
		throw book.error
	}

	console.log(book.value)

	await context.close()
	await browser.close()
})
