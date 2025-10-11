import {test_init} from "./test_init.ts"
import {Ciweimao} from "./ciweimao.ts"

Deno.test("url", async () => {
	const {browser, context, writer} = await test_init()

	const platform = new Ciweimao(context)

	const book = await platform.url("https://www.ciweimao.com/book/100340129")
	if ("error" in book) {
		throw book.error
	}

	writer.write(book.value)

	await context.close()
	await browser.close()
})

Deno.test("keyword", async () => {
	const {browser, context, writer} = await test_init()

	const platform = new Ciweimao(context)

	for await (
		const book of platform.keyword(
			"https://www.ciweimao.com/book_list/zhandou",
		)
	) {
		if ("error" in book) {
			console.error("Error fetching book:", book.error)
			continue
		}

		writer.write(book.value)
	}

	await context.close()
	await browser.close()
})
