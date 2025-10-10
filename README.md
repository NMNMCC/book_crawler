# Book Crawler

A web crawler for extracting book information from various platforms.

## Features

- Extract book metadata (title, author, cover, description, status)
- Parse chapter structure
- Structured logging with Pino

## Logging

The project uses [Pino](https://github.com/pinojs/pino) for structured logging.

### Log Levels

The following log levels are used throughout the application:

- **error**: Critical errors that prevent operations from completing
- **warn**: Warning messages for non-implemented features or potential issues
- **info**: High-level information about operations (e.g., "Fetching book
  information", "Book information fetched successfully")
- **debug**: Detailed information for debugging (e.g., individual step
  completions, data values)

### Configuration

Control logging behavior with environment variables:

```bash
# Set log level (debug, info, warn, error)
export LOG_LEVEL=debug

# Set environment (development uses pretty printing, production uses JSON)
export DENO_ENV=production
```

### Development Mode

In development mode (default), logs are formatted with `pino-pretty` for better
readability:

```bash
deno run --allow-net --allow-env main.ts
```

### Production Mode

In production mode, logs are output as JSON for structured log aggregation:

```bash
DENO_ENV=production deno run --allow-net --allow-env main.ts
```

## Usage

```typescript
import {Ciweimao} from "./internal/platform/ciweimao.ts"
import {chromium} from "playwright"

const browser = await chromium.launch()
const context = await browser.newContext()
const platform = new Ciweimao(context)

const result = await platform.url("https://example.com/book/123")
if ("value" in result) {
	console.log(result.value)
} else {
	console.error(result.error)
}

await browser.close()
```

## License

MIT
