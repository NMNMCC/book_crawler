import pino from "pino"

// Create global logger instance
const isDevelopment = Deno.env.get("DENO_ENV") !== "production"

export const logger = pino({
	level: Deno.env.get("LOG_LEVEL") || (isDevelopment ? "debug" : "info"),
	...(isDevelopment && {
		transport: {
			target: "pino-pretty",
			options: {
				colorize: true,
				translateTime: "SYS:standard",
				ignore: "pid,hostname",
				singleLine: false,
			},
		},
	}),
})

// Create child logger for different modules
export const createLogger = (name: string) => {
	return logger.child({module: name})
}

// Helper to create a timer for performance tracking
export const createTimer = (logger: pino.Logger, operation: string) => {
	const start = performance.now()
	return {
		end: (metadata?: Record<string, unknown>) => {
			const duration = Math.round(performance.now() - start)
			logger.info(
				{...metadata, duration, operation},
				"Operation completed",
			)
		},
		fail: (error: Error, metadata?: Record<string, unknown>) => {
			const duration = Math.round(performance.now() - start)
			logger.error(
				{...metadata, duration, operation, error},
				"Operation failed",
			)
		},
	}
}
