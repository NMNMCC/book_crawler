import {Result} from "../util/result.ts"

export abstract class Platform {
	public abstract url(url: string): Promise<Result<Book>>
	public abstract keyword(keyword: string): AsyncGenerator<Result<Book>>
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
