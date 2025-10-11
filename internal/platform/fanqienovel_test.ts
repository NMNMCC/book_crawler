import {test_init} from "./test_init.ts"
import {Fanqienovel} from "./fanqienovel.ts"

Deno.test("fanqienovel url", async () => {
	const {browser, context, writer} = await test_init()

	const platform = new Fanqienovel(context)

	const book = await platform.url("https://fanqienovel.com/page/7143038691944959011")
	if ("error" in book) {
		throw book.error
	}

	// Validate book structure
	console.log("Book title:", book.value.title)
	console.log("Book author:", book.value.author)
	console.log("Book status:", book.value.status)
	console.log("Description length:", book.value.description.length)
	console.log("Parts count:", book.value.parts.length)
	console.log("Total chapters:", book.value.parts.reduce((sum, p) => sum + p.chapters.length, 0))

	// Write book to storage
	writer.write(book.value)

	await context.close()
	await browser.close()
})

Deno.test("fanqienovel keyword", async () => {
	const {browser, context, writer} = await test_init()

	const platform = new Fanqienovel(context)

	// Test with the homepage or a category page
	for await (
		const book of platform.keyword("https://fanqienovel.com")
	) {
		if ("error" in book) {
			console.error("Error fetching book:", book.error)
			continue
		}

		console.log(`Found book: ${book.value.title} by ${book.value.author}`)
		writer.write(book.value)

		// Limit to 3 books for testing
		break
	}

	await context.close()
	await browser.close()
})