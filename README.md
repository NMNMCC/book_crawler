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
  - Includes operation duration and the step where the error occurred
  - Automatically tracked by performance timers
- **warn**: Warning messages for non-implemented features or potential issues
- **info**: High-level information about operations
  - Operation start: "Fetching book information", "Starting keyword search"
  - Operation completion: Includes duration in milliseconds and key metadata
  - Browser initialization events
- **debug**: Detailed information for debugging
  - Individual step completions (page creation, navigation, data fetching)
  - Data values (titles, authors, counts)
  - Intermediate processing steps

### Performance Tracking

All major operations are automatically timed and logged:

```typescript
// Example log output for successful operation
{
  "level": "info",
  "module": "ciweimao",
  "operation": "fetch_book",
  "duration": 2847,  // milliseconds
  "title": "Book Title",
  "author": "Author Name",
  "status": "Finished",
  "partsCount": 5,
  "msg": "Operation completed"
}

// Example log output for failed operation
{
  "level": "error",
  "module": "ciweimao",
  "operation": "fetch_book",
  "duration": 523,  // milliseconds
  "step": "fetch_title",
  "error": {...},
  "msg": "Operation failed"
}
```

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
