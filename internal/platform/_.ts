import {Result} from "../util/result.ts"

export interface Platform {
	url(url: string): Promise<Result<Book>>
	keyword(keyword: string): AsyncGenerator<Result<Book>>
}

export type Book = {
	title: string
	cover: string // base64url encoded
	description: string
	status: BookStatus
	author: string
	parts: Part[]
}

export type BookStatus =
	| "Serializing"
	| "Finished"
	| "Paused"
	| "Cancelled"

export type Part = {
	title: string
	chapters: Chapter[]
}

export type Chapter = {
	title: string
	sections: Section[]
}

export type Section = {
	title: string
}
