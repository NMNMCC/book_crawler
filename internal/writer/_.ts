import {Book} from "../platform/_.ts"
import {Result} from "../util/result.ts"

export abstract class Writer {
	public abstract write(book: Book): Result
}
