import {Book} from "../platform/_.ts"
import {Writer} from "./_.ts"
import {LowSync} from "lowdb"
import {JSONFileSyncPreset} from "lowdb/node"

export class FileSystemWriter implements Writer {
	db: LowSync<Book[]>

	constructor(path: string) {
		this.db = JSONFileSyncPreset<Book[]>(path, [])
	}

	write(book: Book) {
		this.db.data.push(book)
		this.db.write()
		return {value: undefined}
	}
}
