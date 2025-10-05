import {Effect} from "effect"

export interface Platform {
	url(url: string): Effect.Effect<Book, Error>
	keyword(keyword: string): AsyncGenerator<Effect.Effect<Book[], Error>>
}

export type Book = {
	title: string
	cover: string // base64url encoded
	description: string
	status: BookStatus
	author: string
	chapter: Chapter[]
}

export type BookStatus = "Serializing" | "Finished" | "Paused" | "Cancelled"

export type Chapter = {
	title: string
	depth: number
	index: number
}
